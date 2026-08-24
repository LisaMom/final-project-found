const express = require('express');
const cors = require('cors');
const path = require('path');
const jwt = require('jsonwebtoken');
const { readData, writeData } = require('./db.cjs');

const app = express();
const PORT = process.env.PORT || 5001;
const JWT_SECRET = 'istad_lost_found_jwt_secret_key_2026';

app.use(cors());
app.use(express.json({ limit: '10mb' }));

// Static images directory
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Helper: JWT verification middleware
function authenticateToken(req, res, next) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];
  if (!token) {
    req.user = null;
    return next();
  }
  jwt.verify(token, JWT_SECRET, (err, user) => {
    if (err) req.user = null;
    else req.user = user;
    next();
  });
}

app.use(authenticateToken);

// PII Regex filter check (blocks phone numbers/emails in free text fields)
function containsPII(text) {
  if (!text) return false;
  const emailRegex = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/i;
  const phoneRegex = /(\+?\d{1,4}[-.\s]?)?\(?\d{2,4}\)?[-.\s]?\d{3,4}[-.\s]?\d{3,4}/;
  return emailRegex.test(text) || phoneRegex.test(text);
}

// -------------------------------------------------------------
// 1. AUTH ROUTES
// -------------------------------------------------------------

app.post('/api/auth/register', (req, res) => {
  const { name, email, password } = req.body;
  if (!name || !email || !password) {
    return res.status(400).json({ error: 'Name, email, and password are required' });
  }

  const db = readData();
  const existing = db.users.find(u => u.email.toLowerCase() === email.toLowerCase());
  if (existing) {
    return res.status(400).json({ error: 'Email already registered' });
  }

  const isIstadDomain = email.toLowerCase().endsWith('@istad.co');
  const role = isIstadDomain ? 'ISTAD_MEMBER' : 'PUBLIC_USER';
  const badge = isIstadDomain ? 'ISTAD Verified Member' : 'Unverified Public User';

  const newUser = {
    id: `usr_${Date.now()}`,
    name,
    email,
    role,
    isVerified: isIstadDomain,
    badge,
    returnsCount: 0,
    reputation: 10,
    status: 'active',
    createdAt: new Date().toISOString()
  };

  db.users.push(newUser);
  writeData(db);

  const token = jwt.sign(newUser, JWT_SECRET, { expiresIn: '7d' });
  res.json({ user: newUser, token, message: isIstadDomain ? 'Registration successful as ISTAD Member!' : 'Registration successful!' });
});

app.post('/api/auth/login', (req, res) => {
  const { email, password } = req.body;
  const db = readData();
  let user = db.users.find(u => u.email.toLowerCase() === email.toLowerCase());

  if (!user) {
    const isIstadDomain = email.toLowerCase().endsWith('@istad.co');
    user = {
      id: `usr_${Date.now()}`,
      name: email.split('@')[0],
      email,
      role: isIstadDomain ? 'ISTAD_MEMBER' : 'PUBLIC_USER',
      isVerified: isIstadDomain,
      badge: isIstadDomain ? 'ISTAD Verified Member' : 'Unverified Public User',
      returnsCount: 0,
      reputation: 10,
      status: 'active',
      createdAt: new Date().toISOString()
    };
    db.users.push(user);
    writeData(db);
  }

  if (user.status === 'suspended') {
    return res.status(403).json({ error: 'Account Suspended: Your access has been restricted by an administrator due to policy violations.' });
  }

  const token = jwt.sign(user, JWT_SECRET, { expiresIn: '7d' });
  res.json({ user, token });
});

app.get('/api/auth/me', (req, res) => {
  if (!req.user) return res.status(401).json({ error: 'Unauthenticated' });
  const db = readData();
  const user = db.users.find(u => u.id === req.user.id);
  res.json({ user: user || req.user });
});

// -------------------------------------------------------------
// 2. ITEMS & SEARCH ROUTES
// -------------------------------------------------------------

app.get('/api/items', (req, res) => {
  const { search, category, type, scope, status, page = 1, limit = 12 } = req.query;
  const db = readData();
  let results = [...db.items];

  results = results.filter(item => item.status !== 'hidden');

  if (search) {
    const q = search.toLowerCase();
    results = results.filter(i => 
      i.title.toLowerCase().includes(q) || 
      i.description.toLowerCase().includes(q) ||
      (i.location?.building && i.location.building.toLowerCase().includes(q)) ||
      (i.location?.address && i.location.address.toLowerCase().includes(q))
    );
  }

  if (category && category !== 'all') {
    results = results.filter(i => i.categoryId === category || i.categoryName === category);
  }

  if (type && type !== 'all') {
    results = results.filter(i => i.type === type);
  }

  if (scope && scope !== 'all') {
    results = results.filter(i => i.scope.toLowerCase() === scope.toLowerCase());
  }

  if (status && status !== 'all') {
    results = results.filter(i => i.status === status);
  } else {
    results = results.filter(i => i.status === 'active' || i.status === 'claimed' || i.status === 'returned');
  }

  const safeResults = results.map(item => {
    const { hiddenDetail, ownerPhone, ...rest } = item;
    return rest;
  });

  const total = safeResults.length;
  const startIndex = (page - 1) * limit;
  const paginated = safeResults.slice(startIndex, startIndex + Number(limit));

  res.json({
    items: paginated,
    total,
    page: Number(page),
    totalPages: Math.ceil(total / limit)
  });
});

app.get('/api/items/:id', (req, res) => {
  const db = readData();
  const item = db.items.find(i => i.id === req.params.id);
  if (!item) return res.status(404).json({ error: 'Item not found' });

  const isOwner = req.user && (req.user.id === item.ownerId || req.user.role === 'ADMIN');
  const hasApprovedClaim = req.user && db.claims.some(
    c => c.itemId === item.id && c.claimantId === req.user.id && c.status === 'approved'
  );

  const safeItem = { ...item };
  if (!isOwner) delete safeItem.hiddenDetail;
  if (!isOwner && !hasApprovedClaim) {
    delete safeItem.ownerPhone;
    delete safeItem.ownerEmail;
  }

  res.json({ item: safeItem, hasApprovedClaim });
});

app.post('/api/items', (req, res) => {
  if (!req.user) return res.status(401).json({ error: 'Authentication required to report an item' });

  const { title, type, categoryId, description, hiddenDetail, date, scope, location, imageUrl } = req.body;

  if (!title || !type || !categoryId || !description || !hiddenDetail || !date || !scope) {
    return res.status(400).json({ error: 'Missing required item details' });
  }

  const db = readData();
  const todayStr = new Date().toISOString().split('T')[0];
  const userTodayPosts = db.items.filter(
    i => i.ownerId === req.user.id && i.createdAt.startsWith(todayStr)
  );

  if (userTodayPosts.length >= 5) {
    return res.status(429).json({ error: 'Rate limit reached: Maximum 5 item reports allowed per day.' });
  }

  if (containsPII(description)) {
    return res.status(400).json({ error: 'Security Warning: Please do not include phone numbers or email addresses in the description field.' });
  }

  const categoryObj = db.categories.find(c => c.id === categoryId) || { nameEn: 'Others' };
  const isPublicScope = scope === 'Public';
  const initialStatus = isPublicScope ? 'pending' : 'active';

  const newItem = {
    id: `item_${Date.now()}`,
    title,
    type,
    categoryId,
    categoryName: categoryObj.nameEn,
    description,
    hiddenDetail,
    date,
    scope,
    location,
    imageUrl: imageUrl || 'https://images.unsplash.com/photo-1584438784894-089d6a62b8fa?w=800&auto=format&fit=crop',
    status: initialStatus,
    ownerId: req.user.id,
    ownerName: req.user.name,
    ownerEmail: req.user.email,
    ownerPhone: req.body.ownerPhone || '+855 12 000 111',
    flags: 0,
    expiryDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    createdAt: new Date().toISOString()
  };

  db.items.unshift(newItem);

  const matches = findMatchesForItem(newItem, db.items);
  if (matches.length > 0 && matches[0].confidence >= 70) {
    db.notifications.push({
      id: `notif_${Date.now()}`,
      userId: req.user.id,
      title: 'Potential Item Match!',
      message: `We found a ${matches[0].item.type} item "${matches[0].item.title}" with a ${matches[0].confidence}% match score.`,
      read: false,
      createdAt: new Date().toISOString()
    });
  }

  writeData(db);
  res.status(201).json({ item: newItem, matches });
});

app.get('/api/items/:id/matches', (req, res) => {
  const db = readData();
  const target = db.items.find(i => i.id === req.params.id);
  if (!target) return res.status(404).json({ error: 'Item not found' });

  const matches = findMatchesForItem(target, db.items);
  res.json({ matches });
});

function findMatchesForItem(targetItem, allItems) {
  const oppositeType = targetItem.type === 'lost' ? 'found' : 'lost';
  const candidates = allItems.filter(
    i => i.id !== targetItem.id && i.type === oppositeType && i.status === 'active'
  );

  return candidates.map(candidate => {
    let score = 0;
    if (candidate.categoryId === targetItem.categoryId) score += 40;

    const targetDate = new Date(targetItem.date).getTime();
    const candDate = new Date(candidate.date).getTime();
    const diffDays = Math.abs(targetDate - candDate) / (1000 * 3600 * 24);
    if (diffDays <= 1) score += 20;
    else if (diffDays <= 3) score += 15;
    else if (diffDays <= 7) score += 10;

    if (targetItem.scope === candidate.scope) {
      score += 10;
      if (targetItem.scope === 'ISTAD' && targetItem.location?.building === candidate.location?.building) {
        score += 10;
      } else score += 10;
    }

    const targetWords = (targetItem.title + ' ' + targetItem.description).toLowerCase().split(/\s+/);
    const candText = (candidate.title + ' ' + candidate.description).toLowerCase();
    let wordMatches = 0;
    targetWords.forEach(w => {
      if (w.length > 3 && candText.includes(w)) wordMatches++;
    });
    if (wordMatches >= 3) score += 20;
    else if (wordMatches === 2) score += 14;
    else if (wordMatches === 1) score += 8;

    const confidence = Math.min(Math.round(score), 99);
    const { hiddenDetail, ownerPhone, ...safeCandidate } = candidate;

    return { item: safeCandidate, confidence };
  }).filter(m => m.confidence >= 35)
    .sort((a, b) => b.confidence - a.confidence);
}

// -------------------------------------------------------------
// 3. CLAIMS & VERIFICATION ROUTES
// -------------------------------------------------------------

app.post('/api/claims', (req, res) => {
  if (!req.user) return res.status(401).json({ error: 'Authentication required' });
  const { itemId, proofDescription } = req.body;
  if (!itemId || !proofDescription) {
    return res.status(400).json({ error: 'Missing item ID or secret proof description' });
  }

  const db = readData();
  const item = db.items.find(i => i.id === itemId);
  if (!item) return res.status(404).json({ error: 'Item not found' });

  const existingClaims = db.claims.filter(
    c => c.itemId === itemId && c.claimantId === req.user.id
  );
  const failedAttempts = existingClaims.filter(c => c.status === 'rejected').length;

  if (failedAttempts >= 3) {
    return res.status(403).json({
      error: 'Maximum claim attempts (3) exceeded for this item. Claim button is disabled.'
    });
  }

  const newClaim = {
    id: `clm_${Date.now()}`,
    itemId,
    itemTitle: item.title,
    claimantId: req.user.id,
    claimantName: req.user.name,
    claimantEmail: req.user.email,
    finderId: item.ownerId,
    proofDescription,
    status: 'pending',
    failedAttempts,
    createdAt: new Date().toISOString()
  };

  db.claims.push(newClaim);

  db.notifications.push({
    id: `notif_${Date.now()}`,
    userId: item.ownerId,
    title: 'New Claim Received',
    message: `${req.user.name} submitted a claim for "${item.title}". Review their verification detail in your inbox.`,
    read: false,
    createdAt: new Date().toISOString()
  });

  writeData(db);
  res.status(201).json({ claim: newClaim, attemptsRemaining: 3 - failedAttempts });
});

app.get('/api/claims/my-claims', (req, res) => {
  if (!req.user) return res.status(401).json({ error: 'Unauthenticated' });
  const db = readData();
  const claims = db.claims.filter(c => c.claimantId === req.user.id);
  res.json({ claims });
});

app.get('/api/claims/finder-inbox', (req, res) => {
  if (!req.user) return res.status(401).json({ error: 'Unauthenticated' });
  const db = readData();
  const claims = db.claims.filter(c => c.finderId === req.user.id);
  res.json({ claims });
});

app.put('/api/claims/:id/status', (req, res) => {
  if (!req.user) return res.status(401).json({ error: 'Unauthenticated' });
  const { status } = req.body;
  if (!['approved', 'rejected'].includes(status)) {
    return res.status(400).json({ error: 'Invalid status' });
  }

  const db = readData();
  const claim = db.claims.find(c => c.id === req.params.id);
  if (!claim) return res.status(404).json({ error: 'Claim not found' });

  if (claim.finderId !== req.user.id && req.user.role !== 'ADMIN') {
    return res.status(403).json({ error: 'Not authorized to verify this claim' });
  }

  claim.status = status;
  if (status === 'approved') {
    const item = db.items.find(i => i.id === claim.itemId);
    if (item) item.status = 'claimed';
  }

  db.notifications.push({
    id: `notif_${Date.now()}`,
    userId: claim.claimantId,
    title: `Claim ${status.toUpperCase()}`,
    message: status === 'approved' 
      ? `Your claim for "${claim.itemTitle}" was APPROVED! Contact details are now unhidden on the item page.`
      : `Your claim for "${claim.itemTitle}" was not approved by the finder.`,
    read: false,
    createdAt: new Date().toISOString()
  });

  writeData(db);
  res.json({ claim });
});

app.post('/api/claims/:id/confirm-returned', (req, res) => {
  if (!req.user) return res.status(401).json({ error: 'Unauthenticated' });
  const db = readData();
  const claim = db.claims.find(c => c.id === req.params.id);
  if (!claim) return res.status(404).json({ error: 'Claim not found' });

  const item = db.items.find(i => i.id === claim.itemId);
  if (item) item.status = 'returned';

  const finder = db.users.find(u => u.id === claim.finderId);
  if (finder) {
    finder.returnsCount = (finder.returnsCount || 0) + 1;
    if (finder.returnsCount >= 5) finder.badge = 'Good Samaritan';
  }

  writeData(db);
  res.json({ message: 'Item successfully confirmed as returned!', item });
});

// -------------------------------------------------------------
// 4. MODERATION & SAFETY
// -------------------------------------------------------------

app.post('/api/items/:id/flag', (req, res) => {
  const db = readData();
  const item = db.items.find(i => i.id === req.params.id);
  if (!item) return res.status(404).json({ error: 'Item not found' });

  item.flags = (item.flags || 0) + 1;
  if (item.flags >= 3) item.status = 'hidden';

  writeData(db);
  res.json({ message: 'Item reported. Thank you for keeping ISTAD safe.', flags: item.flags, status: item.status });
});

app.get('/api/moderation/pending', (req, res) => {
  if (!req.user || !['ADMIN', 'MODERATOR'].includes(req.user.role)) {
    return res.status(403).json({ error: 'Access denied' });
  }
  const db = readData();
  const pendingItems = db.items.filter(i => i.status === 'pending' || i.flags >= 1);
  res.json({ pendingItems });
});

app.put('/api/moderation/:id/approve', (req, res) => {
  if (!req.user || !['ADMIN', 'MODERATOR'].includes(req.user.role)) {
    return res.status(403).json({ error: 'Access denied' });
  }
  const db = readData();
  const item = db.items.find(i => i.id === req.params.id);
  if (!item) return res.status(404).json({ error: 'Item not found' });

  item.status = 'active';
  item.flags = 0;
  writeData(db);
  res.json({ item });
});

// -------------------------------------------------------------
// 5. CUSTODY HANDOVER (ISTAD Staff only)
// -------------------------------------------------------------

app.get('/api/staff/custody', (req, res) => {
  const db = readData();
  res.json({ custody: db.custody });
});

app.post('/api/staff/custody', (req, res) => {
  if (!req.user || !['ADMIN', 'MODERATOR', 'ISTAD_MEMBER'].includes(req.user.role)) {
    return res.status(403).json({ error: 'Staff access required' });
  }

  const { itemId, action, collectorName, collectorIdCard } = req.body;
  const db = readData();
  const item = db.items.find(i => i.id === itemId);
  if (!item) return res.status(404).json({ error: 'Item not found' });

  let entry = db.custody.find(c => c.itemId === itemId);
  if (!entry) {
    entry = {
      id: `cst_${Date.now()}`,
      itemId,
      itemTitle: item.title,
      status: 'held_at_office',
      heldByStaff: req.user.name,
      collectorName: null,
      collectorIdCard: null,
      logs: []
    };
    db.custody.push(entry);
  }

  if (action === 'MARK_COLLECTED') {
    entry.status = 'collected';
    entry.collectorName = collectorName;
    entry.collectorIdCard = collectorIdCard;
    item.status = 'returned';
    entry.logs.push({
      action: `Collected by ${collectorName} (ID: ${collectorIdCard})`,
      timestamp: new Date().toISOString(),
      by: req.user.name
    });
  } else {
    entry.status = 'held_at_office';
    entry.logs.push({
      action: 'Marked as Held at Institute Office',
      timestamp: new Date().toISOString(),
      by: req.user.name
    });
  }

  writeData(db);
  res.json({ entry, item });
});

// -------------------------------------------------------------
// 6. ADMIN & ANALYTICS
// -------------------------------------------------------------

app.get('/api/admin/stats', (req, res) => {
  const db = readData();

  const totalPosts = db.items.length;
  const returnedCount = db.items.filter(i => i.status === 'returned').length;
  const activeCount = db.items.filter(i => i.status === 'active').length;
  const returnRate = totalPosts > 0 ? Math.round((returnedCount / totalPosts) * 100) : 0;

  const monthlyTrend = [
    { month: 'Mar', lost: 12, found: 18, returned: 14 },
    { month: 'Apr', lost: 19, found: 22, returned: 18 },
    { month: 'May', lost: 15, found: 25, returned: 21 },
    { month: 'Jun', lost: 28, found: 31, returned: 26 },
    { month: 'Jul', lost: 22, found: 29, returned: 25 },
    { month: 'Aug', lost: 34, found: 42, returned: 36 }
  ];

  const categoryStats = db.categories.map(cat => {
    const count = db.items.filter(i => i.categoryId === cat.id).length;
    return { name: cat.nameEn, count };
  });

  const locationHotspots = [
    { location: 'Building A (Computer Labs)', count: 28 },
    { location: 'Cafeteria & Lounge', count: 19 },
    { location: 'Innovation Center', count: 14 },
    { location: 'Motorcycle Parking Zone', count: 11 }
  ];

  res.json({
    totalPosts,
    returnedCount,
    activeCount,
    returnRate,
    monthlyTrend,
    categoryStats,
    locationHotspots,
    usersCount: db.users.length
  });
});

app.get('/api/admin/export-csv', (req, res) => {
  const db = readData();
  let csv = 'ID,Title,Type,Category,Scope,Status,Date,Owner,CreatedAt\n';
  db.items.forEach(i => {
    csv += `"${i.id}","${i.title.replace(/"/g, '""')}","${i.type}","${i.categoryName}","${i.scope}","${i.status}","${i.date}","${i.ownerName}","${i.createdAt}"\n`;
  });
  res.setHeader('Content-Type', 'text/csv');
  res.setHeader('Content-Disposition', 'attachment; filename="istad_lost_found_records.csv"');
  res.send(csv);
});

// -------------------------------------------------------------
// 7. NOTIFICATIONS
// -------------------------------------------------------------

app.get('/api/notifications', (req, res) => {
  if (!req.user) return res.status(401).json({ error: 'Unauthenticated' });
  const db = readData();
  const userNotifs = db.notifications.filter(n => n.userId === req.user.id);
  const unreadCount = userNotifs.filter(n => !n.read).length;
  res.json({ notifications: userNotifs, unreadCount });
});

app.put('/api/notifications/read-all', (req, res) => {
  if (!req.user) return res.status(401).json({ error: 'Unauthenticated' });
  const db = readData();
  db.notifications.forEach(n => {
    if (n.userId === req.user.id) n.read = true;
  });
  writeData(db);
  res.json({ message: 'All notifications marked as read' });
});

// -------------------------------------------------------------
// 8. COMMUNITY Q&A MODULE & ENHANCEMENTS (Requirement 14)
// -------------------------------------------------------------

// GET /api/qa/questions (List questions with search, tag filter, & sorting)
app.get('/api/qa/questions', (req, res) => {
  const { search, tag, sort = 'newest', page = 1, limit = 10 } = req.query;
  const db = readData();
  let results = db.questions.filter(q => q.status !== 'hidden');

  if (search) {
    const q = search.toLowerCase();
    results = results.filter(item =>
      item.title.toLowerCase().includes(q) ||
      item.body.toLowerCase().includes(q) ||
      item.tags.some(t => t.toLowerCase().includes(q))
    );
  }

  if (tag && tag !== 'all') {
    const cleanTag = tag.replace(/^#/, '').toLowerCase();
    results = results.filter(item =>
      item.tags.some(t => t.toLowerCase().replace(/^#/, '') === cleanTag)
    );
  }

  if (sort === 'votes') {
    results.sort((a, b) => b.votes - a.votes);
  } else if (sort === 'unanswered') {
    results = results.filter(item => item.answersCount === 0);
  } else {
    results.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  }

  // Attach user liked status if logged in
  const enrichedResults = results.map(q => {
    let isLiked = false;
    if (req.user) {
      isLiked = db.likes.some(l => l.targetType === 'question' && l.targetId === q.id && l.userId === req.user.id);
    }
    return { ...q, isLiked };
  });

  const total = enrichedResults.length;
  const startIndex = (page - 1) * limit;
  const paginated = enrichedResults.slice(startIndex, startIndex + Number(limit));

  res.json({
    questions: paginated,
    total,
    page: Number(page),
    totalPages: Math.ceil(total / limit)
  });
});

// POST /api/qa/questions (Ask new question)
app.post('/api/qa/questions', (req, res) => {
  if (!req.user) return res.status(401).json({ error: 'Authentication required to ask a question' });
  const { title, body, tags } = req.body;

  if (!title || !body) {
    return res.status(400).json({ error: 'Question title and body description are required' });
  }

  if (containsPII(body)) {
    return res.status(400).json({ error: 'Security Warning: Please do not include phone numbers or email addresses in your question.' });
  }

  const db = readData();
  const parsedTags = Array.isArray(tags) 
    ? tags.map(t => t.replace(/^#/, ''))
    : (tags ? tags.split(',').map(t => t.trim().replace(/^#/, '')) : ['general']);

  const newQuestion = {
    id: `q_${Date.now()}`,
    title,
    body,
    tags: parsedTags.filter(Boolean),
    authorId: req.user.id,
    authorName: req.user.name,
    authorEmail: req.user.email,
    votes: 0,
    likesCount: 0,
    answersCount: 0,
    acceptedAnswerId: null,
    status: 'active',
    flags: 0,
    createdAt: new Date().toISOString()
  };

  db.questions.unshift(newQuestion);
  writeData(db);
  res.status(201).json({ question: newQuestion });
});

// GET /api/qa/questions/:id (Question detail with answers, comments, vote & like status)
app.get('/api/qa/questions/:id', (req, res) => {
  const db = readData();
  const question = db.questions.find(q => q.id === req.params.id);
  if (!question) return res.status(404).json({ error: 'Question not found' });

  const answers = db.answers.filter(a => a.questionId === question.id && a.status !== 'hidden');
  const questionComments = db.qaComments.filter(c => c.targetType === 'question' && c.targetId === question.id);

  const answersWithComments = answers.map(a => {
    const comments = db.qaComments.filter(c => c.targetType === 'answer' && c.targetId === a.id);
    let userVote = 0;
    let isLiked = false;
    if (req.user) {
      const v = db.votes.find(v => v.targetType === 'answer' && v.targetId === a.id && v.userId === req.user.id);
      if (v) userVote = v.value;
      isLiked = db.likes.some(l => l.targetType === 'answer' && l.targetId === a.id && l.userId === req.user.id);
    }
    return { ...a, comments, userVote, isLiked };
  });

  let userQuestionVote = 0;
  let isQuestionLiked = false;
  if (req.user) {
    const v = db.votes.find(v => v.targetType === 'question' && v.targetId === question.id && v.userId === req.user.id);
    if (v) userQuestionVote = v.value;
    isQuestionLiked = db.likes.some(l => l.targetType === 'question' && l.targetId === question.id && l.userId === req.user.id);
  }

  res.json({
    question: { ...question, comments: questionComments, userVote: userQuestionVote, isLiked: isQuestionLiked },
    answers: answersWithComments
  });
});

// POST /api/qa/:type/:id/like (Toggle Like/Unlike)
app.post('/api/qa/:type/:id/like', (req, res) => {
  if (!req.user) return res.status(401).json({ error: 'Authentication required to like' });
  const { type, id } = req.params; // 'questions' | 'answers'
  if (!['questions', 'answers'].includes(type)) {
    return res.status(400).json({ error: 'Invalid post type' });
  }

  const targetType = type === 'questions' ? 'question' : 'answer';
  const db = readData();
  const list = type === 'questions' ? db.questions : db.answers;
  const targetItem = list.find(i => i.id === id);
  if (!targetItem) return res.status(404).json({ error: 'Post not found' });

  const existingLikeIndex = db.likes.findIndex(
    l => l.targetType === targetType && l.targetId === id && l.userId === req.user.id
  );

  let isLiked = false;
  if (existingLikeIndex >= 0) {
    // Unlike
    db.likes.splice(existingLikeIndex, 1);
    targetItem.likesCount = Math.max(0, (targetItem.likesCount || 1) - 1);
    isLiked = false;
  } else {
    // Like
    db.likes.push({
      id: `lk_${Date.now()}`,
      targetType,
      targetId: id,
      userId: req.user.id
    });
    targetItem.likesCount = (targetItem.likesCount || 0) + 1;
    isLiked = true;
  }

  writeData(db);
  res.json({ isLiked, likesCount: targetItem.likesCount });
});

// PUT /api/qa/questions/:id (Edit Question - Own Post Only)
app.put('/api/qa/questions/:id', (req, res) => {
  if (!req.user) return res.status(401).json({ error: 'Unauthenticated' });
  const { title, body, tags } = req.body;
  const db = readData();
  const question = db.questions.find(q => q.id === req.params.id);
  if (!question) return res.status(404).json({ error: 'Question not found' });

  if (question.authorId !== req.user.id) {
    return res.status(403).json({ error: 'Permission denied: Only the question author can edit this post.' });
  }

  if (containsPII(body)) {
    return res.status(400).json({ error: 'Security Warning: Please do not include phone numbers or email addresses.' });
  }

  if (title) question.title = title;
  if (body) question.body = body;
  if (tags) {
    question.tags = Array.isArray(tags) 
      ? tags.map(t => t.replace(/^#/, ''))
      : tags.split(',').map(t => t.trim().replace(/^#/, ''));
  }

  writeData(db);
  res.json({ question });
});

// PUT /api/qa/answers/:id (Edit Answer - Own Post Only)
app.put('/api/qa/answers/:id', (req, res) => {
  if (!req.user) return res.status(401).json({ error: 'Unauthenticated' });
  const { body } = req.body;
  const db = readData();
  const answer = db.answers.find(a => a.id === req.params.id);
  if (!answer) return res.status(404).json({ error: 'Answer not found' });

  if (answer.authorId !== req.user.id) {
    return res.status(403).json({ error: 'Permission denied: Only the answer author can edit this post.' });
  }

  if (containsPII(body)) {
    return res.status(400).json({ error: 'Security Warning: Please do not include phone numbers or email addresses.' });
  }

  answer.body = body;
  writeData(db);
  res.json({ answer });
});

// DELETE /api/qa/:type/:id (Delete Question / Answer - Owner or Admin)
app.delete('/api/qa/:type/:id', (req, res) => {
  if (!req.user) return res.status(401).json({ error: 'Unauthenticated' });
  const { type, id } = req.params; // 'questions' | 'answers' | 'comments'
  const db = readData();

  if (type === 'questions') {
    const qIndex = db.questions.findIndex(q => q.id === id);
    if (qIndex === -1) return res.status(404).json({ error: 'Question not found' });
    const q = db.questions[qIndex];
    if (q.authorId !== req.user.id && req.user.role !== 'ADMIN') {
      return res.status(403).json({ error: 'Permission denied: You can only delete your own question.' });
    }
    db.questions.splice(qIndex, 1);
  } else if (type === 'answers') {
    const aIndex = db.answers.findIndex(a => a.id === id);
    if (aIndex === -1) return res.status(404).json({ error: 'Answer not found' });
    const a = db.answers[aIndex];
    if (a.authorId !== req.user.id && req.user.role !== 'ADMIN') {
      return res.status(403).json({ error: 'Permission denied: You can only delete your own answer.' });
    }
    db.answers.splice(aIndex, 1);
  } else if (type === 'comments') {
    const cIndex = db.qaComments.findIndex(c => c.id === id);
    if (cIndex === -1) return res.status(404).json({ error: 'Comment not found' });
    const c = db.qaComments[cIndex];
    if (c.authorId !== req.user.id && req.user.role !== 'ADMIN') {
      return res.status(403).json({ error: 'Permission denied: You can only delete your own comment.' });
    }
    db.qaComments.splice(cIndex, 1);
  }

  writeData(db);
  res.json({ message: 'Post deleted successfully.' });
});

// GET /api/qa/user-activity (User Personal Q&A Dashboard Data for /dashboard/qa)
app.get('/api/qa/user-activity', (req, res) => {
  if (!req.user) return res.status(401).json({ error: 'Unauthenticated' });
  const db = readData();

  const myQuestions = db.questions.filter(q => q.authorId === req.user.id);
  const myAnswers = db.answers.filter(a => a.authorId === req.user.id);
  const myComments = db.qaComments.filter(c => c.authorId === req.user.id);

  const totalLikesReceived = myQuestions.reduce((acc, q) => acc + (q.likesCount || 0), 0) +
                             myAnswers.reduce((acc, a) => acc + (a.likesCount || 0), 0);

  const currentUser = db.users.find(u => u.id === req.user.id) || req.user;

  res.json({
    questions: myQuestions,
    answers: myAnswers,
    comments: myComments,
    stats: {
      questionsAsked: myQuestions.length,
      answersGiven: myAnswers.length,
      likesReceived: totalLikesReceived,
      reputation: currentUser.reputation || 10
    }
  });
});

// GET /api/admin/qa/posts (Admin Q&A Management Overview for /admin/qa)
app.get('/api/admin/qa/posts', (req, res) => {
  if (!req.user || req.user.role !== 'ADMIN') {
    return res.status(403).json({ error: 'Admin access required' });
  }

  const db = readData();
  const questions = db.questions.map(q => ({ ...q, itemType: 'question' }));
  const answers = db.answers.map(a => ({ ...a, itemType: 'answer' }));
  const allPosts = [...questions, ...answers].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

  const flaggedQueue = allPosts.filter(p => p.flags >= 1 || p.status === 'hidden');

  res.json({
    posts: allPosts,
    flaggedQueue,
    users: db.users
  });
});

// PUT /api/admin/users/:id/suspend (Admin Toggle User Ban/Suspension)
app.put('/api/admin/users/:id/suspend', (req, res) => {
  if (!req.user || req.user.role !== 'ADMIN') {
    return res.status(403).json({ error: 'Admin access required' });
  }

  const { status } = req.body; // 'active' | 'suspended'
  const db = readData();
  const targetUser = db.users.find(u => u.id === req.params.id);
  if (!targetUser) return res.status(404).json({ error: 'User not found' });

  targetUser.status = status;
  writeData(db);
  res.json({ user: targetUser, message: `User status set to ${status}.` });
});

// POST /api/qa/questions/:id/vote & POST /api/qa/answers/:id/vote
app.post('/api/qa/:type/:id/vote', (req, res) => {
  if (!req.user) return res.status(401).json({ error: 'Authentication required to vote' });
  const { type, id } = req.params;
  const { value } = req.body;

  if (!['questions', 'answers'].includes(type) || ![-1, 1].includes(value)) {
    return res.status(400).json({ error: 'Invalid vote parameters' });
  }

  const targetType = type === 'questions' ? 'question' : 'answer';
  const db = readData();
  const targetList = type === 'questions' ? db.questions : db.answers;
  const targetItem = targetList.find(i => i.id === id);
  if (!targetItem) return res.status(404).json({ error: 'Post not found' });

  let existingVote = db.votes.find(
    v => v.targetType === targetType && v.targetId === id && v.userId === req.user.id
  );

  if (existingVote) {
    if (existingVote.value === value) {
      targetItem.votes -= value;
      db.votes = db.votes.filter(v => v.id !== existingVote.id);
    } else {
      targetItem.votes += value * 2;
      existingVote.value = value;
    }
  } else {
    targetItem.votes += value;
    db.votes.push({
      id: `v_${Date.now()}`,
      targetType,
      targetId: id,
      userId: req.user.id,
      value
    });

    if (value === 1) {
      const author = db.users.find(u => u.id === targetItem.authorId);
      if (author) author.reputation = (author.reputation || 0) + 5;
    }
  }

  writeData(db);
  res.json({ votes: targetItem.votes });
});

// POST /api/qa/questions/:id/answers (Submit Answer)
app.post('/api/qa/questions/:id/answers', (req, res) => {
  if (!req.user) return res.status(401).json({ error: 'Authentication required to post an answer' });
  const { body } = req.body;
  if (!body) return res.status(400).json({ error: 'Answer body cannot be empty' });

  if (containsPII(body)) {
    return res.status(400).json({ error: 'Security Warning: Please do not include phone numbers or email addresses in your answer.' });
  }

  const db = readData();
  const question = db.questions.find(q => q.id === req.params.id);
  if (!question) return res.status(404).json({ error: 'Question not found' });

  const newAnswer = {
    id: `ans_${Date.now()}`,
    questionId: question.id,
    body,
    authorId: req.user.id,
    authorName: req.user.name,
    authorEmail: req.user.email,
    votes: 0,
    likesCount: 0,
    isAccepted: false,
    status: 'active',
    flags: 0,
    createdAt: new Date().toISOString()
  };

  db.answers.push(newAnswer);
  question.answersCount = (question.answersCount || 0) + 1;

  if (question.authorId !== req.user.id) {
    db.notifications.push({
      id: `notif_${Date.now()}`,
      userId: question.authorId,
      title: 'New Answer to your Question',
      message: `${req.user.name} answered your question "${question.title.substring(0, 40)}..."`,
      read: false,
      createdAt: new Date().toISOString()
    });
  }

  writeData(db);
  res.status(201).json({ answer: newAnswer });
});

// PUT /api/qa/answers/:id/accept (Mark Answer as Accepted)
app.put('/api/qa/answers/:id/accept', (req, res) => {
  if (!req.user) return res.status(401).json({ error: 'Unauthenticated' });
  const db = readData();
  const answer = db.answers.find(a => a.id === req.params.id);
  if (!answer) return res.status(404).json({ error: 'Answer not found' });

  const question = db.questions.find(q => q.id === answer.questionId);
  if (!question) return res.status(404).json({ error: 'Question not found' });

  if (question.authorId !== req.user.id && req.user.role !== 'ADMIN') {
    return res.status(403).json({ error: 'Only the question author can accept an answer' });
  }

  db.answers.forEach(a => {
    if (a.questionId === question.id) a.isAccepted = false;
  });

  answer.isAccepted = true;
  question.acceptedAnswerId = answer.id;

  const answerAuthor = db.users.find(u => u.id === answer.authorId);
  if (answerAuthor) {
    answerAuthor.reputation = (answerAuthor.reputation || 0) + 10;
    if (!answerAuthor.badge || answerAuthor.badge === 'Unverified Public User') {
      answerAuthor.badge = 'Helper';
    }
  }

  writeData(db);
  res.json({ message: 'Answer marked as accepted!', answer });
});

// POST /api/qa/comments (Add comment)
app.post('/api/qa/comments', (req, res) => {
  if (!req.user) return res.status(401).json({ error: 'Authentication required to comment' });
  const { targetType, targetId, text } = req.body;
  if (!targetType || !targetId || !text) {
    return res.status(400).json({ error: 'Missing comment parameters' });
  }

  const db = readData();
  const newComment = {
    id: `cmt_${Date.now()}`,
    targetType,
    targetId,
    authorId: req.user.id,
    authorName: req.user.name,
    text,
    createdAt: new Date().toISOString()
  };

  db.qaComments.push(newComment);
  writeData(db);
  res.status(201).json({ comment: newComment });
});

app.listen(PORT, () => {
  console.log(`ISTAD Lost & Found Backend API running on http://localhost:${PORT}`);
});
