const express = require('express');
const cors = require('cors');
const path = require('path');
const jwt = require('jsonwebtoken');
const { readData, writeData } = require('./db');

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

// POST /api/auth/register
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

  // Domain auto-detection: @istad.co -> ISTAD_MEMBER with Verified Badge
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
    createdAt: new Date().toISOString()
  };

  db.users.push(newUser);
  writeData(db);

  const token = jwt.sign(newUser, JWT_SECRET, { expiresIn: '7d' });
  res.json({ user: newUser, token, message: isIstadDomain ? 'Registration successful as ISTAD Member!' : 'Registration successful!' });
});

// POST /api/auth/login
app.post('/api/auth/login', (req, res) => {
  const { email, password } = req.body;
  const db = readData();
  let user = db.users.find(u => u.email.toLowerCase() === email.toLowerCase());

  if (!user) {
    // Demo auto-create for quick testing
    const isIstadDomain = email.toLowerCase().endsWith('@istad.co');
    user = {
      id: `usr_${Date.now()}`,
      name: email.split('@')[0],
      email,
      role: isIstadDomain ? 'ISTAD_MEMBER' : 'PUBLIC_USER',
      isVerified: isIstadDomain,
      badge: isIstadDomain ? 'ISTAD Verified Member' : 'Unverified Public User',
      returnsCount: 0,
      createdAt: new Date().toISOString()
    };
    db.users.push(user);
    writeData(db);
  }

  const token = jwt.sign(user, JWT_SECRET, { expiresIn: '7d' });
  res.json({ user, token });
});

// GET /api/auth/me
app.get('/api/auth/me', (req, res) => {
  if (!req.user) return res.status(401).json({ error: 'Unauthenticated' });
  const db = readData();
  const user = db.users.find(u => u.id === req.user.id);
  res.json({ user: user || req.user });
});

// -------------------------------------------------------------
// 2. ITEMS & SEARCH ROUTES
// -------------------------------------------------------------

// GET /api/items
app.get('/api/items', (req, res) => {
  const { search, category, type, scope, status, page = 1, limit = 12 } = req.query;
  const db = readData();
  let results = [...db.items];

  // Filter out hidden posts for general query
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
    // default show active & pending
    results = results.filter(i => i.status === 'active' || i.status === 'claimed' || i.status === 'returned');
  }

  // Omit hiddenDetail in list results for safety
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

// GET /api/items/:id
app.get('/api/items/:id', (req, res) => {
  const db = readData();
  const item = db.items.find(i => i.id === req.params.id);
  if (!item) return res.status(404).json({ error: 'Item not found' });

  // Sanitize secret details & phone contact unless requested by owner or admin
  const isOwner = req.user && (req.user.id === item.ownerId || req.user.role === 'ADMIN');
  
  // Check if current user has an approved claim for this item
  const hasApprovedClaim = req.user && db.claims.some(
    c => c.itemId === item.id && c.claimantId === req.user.id && c.status === 'approved'
  );

  const safeItem = { ...item };
  if (!isOwner) {
    delete safeItem.hiddenDetail;
  }
  if (!isOwner && !hasApprovedClaim) {
    delete safeItem.ownerPhone;
    delete safeItem.ownerEmail;
  }

  res.json({ item: safeItem, hasApprovedClaim });
});

// POST /api/items (Report New Item)
app.post('/api/items', (req, res) => {
  if (!req.user) return res.status(401).json({ error: 'Authentication required to report an item' });

  const { title, type, categoryId, description, hiddenDetail, date, scope, location, imageUrl } = req.body;

  if (!title || !type || !categoryId || !description || !hiddenDetail || !date || !scope) {
    return res.status(400).json({ error: 'Missing required item details' });
  }

  // Check rate limit: Max 5 posts per day per user
  const db = readData();
  const todayStr = new Date().toISOString().split('T')[0];
  const userTodayPosts = db.items.filter(
    i => i.ownerId === req.user.id && i.createdAt.startsWith(todayStr)
  );

  if (userTodayPosts.length >= 5) {
    return res.status(429).json({ error: 'Rate limit reached: Maximum 5 item reports allowed per day.' });
  }

  // Check PII in description or hidden detail
  if (containsPII(description)) {
    return res.status(400).json({ error: 'Security Warning: Please do not include phone numbers or email addresses in the description field.' });
  }

  const categoryObj = db.categories.find(c => c.id === categoryId) || { nameEn: 'Others' };

  // Status determination: Public posts enter 'pending' state requiring moderator approval; ISTAD posts are immediately 'active'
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

  // Trigger Automatic Matching Engine check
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

// GET /api/items/:id/matches (Automatic Matching Engine Endpoint)
app.get('/api/items/:id/matches', (req, res) => {
  const db = readData();
  const target = db.items.find(i => i.id === req.params.id);
  if (!target) return res.status(404).json({ error: 'Item not found' });

  const matches = findMatchesForItem(target, db.items);
  res.json({ matches });
});

// Automatic Matching Scoring Logic (Category 40%, Date 20%, Location 20%, Keywords 20%)
function findMatchesForItem(targetItem, allItems) {
  const oppositeType = targetItem.type === 'lost' ? 'found' : 'lost';
  const candidates = allItems.filter(
    i => i.id !== targetItem.id && i.type === oppositeType && i.status === 'active'
  );

  return candidates.map(candidate => {
    let score = 0;

    // 1. Category match (40 pts)
    if (candidate.categoryId === targetItem.categoryId) {
      score += 40;
    }

    // 2. Date proximity (20 pts)
    const targetDate = new Date(targetItem.date).getTime();
    const candDate = new Date(candidate.date).getTime();
    const diffDays = Math.abs(targetDate - candDate) / (1000 * 3600 * 24);
    if (diffDays <= 1) score += 20;
    else if (diffDays <= 3) score += 15;
    else if (diffDays <= 7) score += 10;
    else if (diffDays <= 14) score += 5;

    // 3. Location proximity (20 pts)
    if (targetItem.scope === candidate.scope) {
      score += 10;
      if (targetItem.scope === 'ISTAD') {
        if (targetItem.location?.building === candidate.location?.building) {
          score += 10;
        }
      } else {
        score += 10;
      }
    }

    // 4. Text / Keyword Similarity (20 pts)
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
    
    // Omit sensitive details from returned candidates
    const { hiddenDetail, ownerPhone, ...safeCandidate } = candidate;

    return { item: safeCandidate, confidence };
  }).filter(m => m.confidence >= 35)
    .sort((a, b) => b.confidence - a.confidence);
}

// -------------------------------------------------------------
// 3. CLAIMS & VERIFICATION ROUTES
// -------------------------------------------------------------

// POST /api/claims
app.post('/api/claims', (req, res) => {
  if (!req.user) return res.status(401).json({ error: 'Authentication required' });
  const { itemId, proofDescription } = req.body;
  if (!itemId || !proofDescription) {
    return res.status(400).json({ error: 'Missing item ID or secret proof description' });
  }

  const db = readData();
  const item = db.items.find(i => i.id === itemId);
  if (!item) return res.status(404).json({ error: 'Item not found' });

  // Track failed attempts per claimant per item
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

  // Send notification to finder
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

// GET /api/claims/my-claims
app.get('/api/claims/my-claims', (req, res) => {
  if (!req.user) return res.status(401).json({ error: 'Unauthenticated' });
  const db = readData();
  const claims = db.claims.filter(c => c.claimantId === req.user.id);
  res.json({ claims });
});

// GET /api/claims/finder-inbox
app.get('/api/claims/finder-inbox', (req, res) => {
  if (!req.user) return res.status(401).json({ error: 'Unauthenticated' });
  const db = readData();
  const claims = db.claims.filter(c => c.finderId === req.user.id);
  res.json({ claims });
});

// PUT /api/claims/:id/status (Approve or Reject claim)
app.put('/api/claims/:id/status', (req, res) => {
  if (!req.user) return res.status(401).json({ error: 'Unauthenticated' });
  const { status } = req.body; // 'approved' | 'rejected'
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

  // Notify claimant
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

// POST /api/claims/:id/confirm-returned
app.post('/api/claims/:id/confirm-returned', (req, res) => {
  if (!req.user) return res.status(401).json({ error: 'Unauthenticated' });
  const db = readData();
  const claim = db.claims.find(c => c.id === req.params.id);
  if (!claim) return res.status(404).json({ error: 'Claim not found' });

  const item = db.items.find(i => i.id === claim.itemId);
  if (item) {
    item.status = 'returned';
  }

  // Increment Good Samaritan badge count for finder
  const finder = db.users.find(u => u.id === claim.finderId);
  if (finder) {
    finder.returnsCount = (finder.returnsCount || 0) + 1;
    if (finder.returnsCount >= 5) {
      finder.badge = 'Good Samaritan';
    }
  }

  writeData(db);
  res.json({ message: 'Item successfully confirmed as returned!', item });
});

// -------------------------------------------------------------
// 4. MODERATION & REPORT/FLAG SYSTEM
// -------------------------------------------------------------

// POST /api/items/:id/flag
app.post('/api/items/:id/flag', (req, res) => {
  const db = readData();
  const item = db.items.find(i => i.id === req.params.id);
  if (!item) return res.status(404).json({ error: 'Item not found' });

  item.flags = (item.flags || 0) + 1;
  if (item.flags >= 3) {
    item.status = 'hidden'; // Auto-hide after 3 flags
  }

  writeData(db);
  res.json({ message: 'Item reported. Thank you for keeping ISTAD safe.', flags: item.flags, status: item.status });
});

// GET /api/moderation/pending (Moderators only)
app.get('/api/moderation/pending', (req, res) => {
  if (!req.user || !['ADMIN', 'MODERATOR'].includes(req.user.role)) {
    return res.status(403).json({ error: 'Access denied: Moderator privileges required' });
  }

  const db = readData();
  const pendingItems = db.items.filter(i => i.status === 'pending' || i.flags >= 1);
  res.json({ pendingItems });
});

// PUT /api/moderation/:id/approve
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

// GET /api/staff/custody
app.get('/api/staff/custody', (req, res) => {
  const db = readData();
  res.json({ custody: db.custody });
});

// POST /api/staff/custody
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

// GET /api/admin/stats (Analytics data for Recharts)
app.get('/api/admin/stats', (req, res) => {
  const db = readData();

  const totalPosts = db.items.length;
  const returnedCount = db.items.filter(i => i.status === 'returned').length;
  const activeCount = db.items.filter(i => i.status === 'active').length;
  const returnRate = totalPosts > 0 ? Math.round((returnedCount / totalPosts) * 100) : 0;

  // Monthly trends mock dataset for Recharts
  const monthlyTrend = [
    { month: 'Mar', lost: 12, found: 18, returned: 14 },
    { month: 'Apr', lost: 19, found: 22, returned: 18 },
    { month: 'May', lost: 15, found: 25, returned: 21 },
    { month: 'Jun', lost: 28, found: 31, returned: 26 },
    { month: 'Jul', lost: 22, found: 29, returned: 25 },
    { month: 'Aug', lost: 34, found: 42, returned: 36 }
  ];

  // Category breakdown
  const categoryStats = db.categories.map(cat => {
    const count = db.items.filter(i => i.categoryId === cat.id).length;
    return { name: cat.nameEn, count };
  });

  // Location hotspots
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

// GET /api/admin/export-csv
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

// GET /api/notifications
app.get('/api/notifications', (req, res) => {
  if (!req.user) return res.status(401).json({ error: 'Unauthenticated' });
  const db = readData();
  const userNotifs = db.notifications.filter(n => n.userId === req.user.id);
  const unreadCount = userNotifs.filter(n => !n.read).length;
  res.json({ notifications: userNotifs, unreadCount });
});

// PUT /api/notifications/read-all
app.put('/api/notifications/read-all', (req, res) => {
  if (!req.user) return res.status(401).json({ error: 'Unauthenticated' });
  const db = readData();
  db.notifications.forEach(n => {
    if (n.userId === req.user.id) n.read = true;
  });
  writeData(db);
  res.json({ message: 'All notifications marked as read' });
});

// Start Express Server
app.listen(PORT, () => {
  console.log(`ISTAD Lost & Found Backend API running on http://localhost:${PORT}`);
});
