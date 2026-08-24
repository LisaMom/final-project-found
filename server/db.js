const fs = require('fs');
const path = require('path');

const DATA_FILE = path.join(__dirname, 'data_store.json');

// Default initial state for ISTAD Lost & Found platform
const initialState = {
  users: [
    {
      id: 'usr_admin',
      name: 'ISTAD Admin',
      email: 'admin@istad.co',
      role: 'ADMIN',
      isVerified: true,
      badge: 'ISTAD Verified Staff',
      returnsCount: 12,
      createdAt: '2026-01-10T08:00:00Z'
    },
    {
      id: 'usr_staff',
      name: 'Campus Security Office',
      email: 'office@istad.co',
      role: 'MODERATOR',
      isVerified: true,
      badge: 'ISTAD Security',
      returnsCount: 25,
      createdAt: '2026-01-15T09:00:00Z'
    },
    {
      id: 'usr_student1',
      name: 'Sokha Chan',
      email: 'sokhachan@istad.co',
      role: 'ISTAD_MEMBER',
      isVerified: true,
      badge: 'Good Samaritan',
      returnsCount: 6,
      createdAt: '2026-02-01T10:00:00Z'
    },
    {
      id: 'usr_public1',
      name: 'Vannak Heng',
      email: 'vannak@gmail.com',
      role: 'PUBLIC_USER',
      isVerified: false,
      badge: 'Unverified Public User',
      returnsCount: 1,
      createdAt: '2026-02-10T11:00:00Z'
    }
  ],
  categories: [
    { id: 'cat_1', nameEn: 'Electronics & Gadgets', nameKh: 'ឧបករណ៍អេឡិចត្រូនិក', icon: 'Laptop' },
    { id: 'cat_2', nameEn: 'ID & Documents', nameKh: 'កាតសម្គាល់ និងឯកសារ', icon: 'IdCard' },
    { id: 'cat_3', nameEn: 'Keys & Wallets', nameKh: 'សោ និងកាបូបលុយ', icon: 'Key' },
    { id: 'cat_4', nameEn: 'Bags & Backpacks', nameKh: 'កាតាប និងស្ពាយ', icon: 'ShoppingBag' },
    { id: 'cat_5', nameEn: 'Books & Stationary', nameKh: 'សៀវភៅ និងសម្ភារៈសិក្សា', icon: 'BookOpen' },
    { id: 'cat_6', nameEn: 'Clothing & Accessories', nameKh: 'សម្លៀកបំពាក់ និងគ្រឿងអលង្ការ', icon: 'Shirt' },
    { id: 'cat_7', nameEn: 'Others', nameKh: 'ផ្សេងៗ', icon: 'HelpCircle' }
  ],
  istadLocations: [
    { building: 'Building A (Main Academic)', floors: ['Floor 1 (Lobby)', 'Floor 2 (Computer Lab 201-205)', 'Floor 3 (Auditorium)', 'Floor 4 (Faculty Office)'] },
    { building: 'Building B (Innovation Center)', floors: ['Floor 1 (Co-working)', 'Floor 2 (Robotics & AI Lab)', 'Floor 3 (Conference Room)'] },
    { building: 'Cafeteria & Student Lounge', floors: ['Ground Floor (Main Dining)', 'Mezzanine Lounge'] },
    { building: 'Sports Complex & Parking', floors: ['Basketball Court', 'Motorcycle Parking Zone 1', 'Car Parking Zone 2'] }
  ],
  items: [
    {
      id: 'item_101',
      title: 'MacBook Pro M2 Space Gray (14-inch)',
      type: 'found', // 'lost' | 'found'
      categoryId: 'cat_1',
      categoryName: 'Electronics & Gadgets',
      description: 'Found a space gray MacBook Pro on the table near Lab 204. It has a distinctive dark blue protective sleeve.',
      hiddenDetail: 'There is a small sticker of a rocket ship on the bottom left corner near the trackpad.',
      date: '2026-08-20',
      scope: 'ISTAD',
      location: {
        building: 'Building A (Main Academic)',
        floor: 'Floor 2 (Computer Lab 201-205)',
        room: 'Lab 204'
      },
      imageUrl: 'https://images.unsplash.com/photo-1517336714731-489689fd1ca8?w=800&auto=format&fit=crop',
      status: 'active', // 'active' | 'pending' | 'claimed' | 'returned' | 'expired' | 'hidden'
      ownerId: 'usr_staff',
      ownerName: 'Campus Security Office',
      ownerEmail: 'office@istad.co',
      ownerPhone: '+855 12 345 678',
      flags: 0,
      expiryDate: '2026-09-20',
      createdAt: '2026-08-20T09:30:00Z'
    },
    {
      id: 'item_102',
      title: 'Lost Student ID Card & Key Ring',
      type: 'lost',
      categoryId: 'cat_2',
      categoryName: 'ID & Documents',
      description: 'Lost my ISTAD Student ID card attached to a leather keychain with 3 keys.',
      hiddenDetail: 'The student ID number ends with 8849 and has a blue lanyard attached.',
      date: '2026-08-19',
      scope: 'ISTAD',
      location: {
        building: 'Cafeteria & Student Lounge',
        floor: 'Ground Floor (Main Dining)',
        room: 'Table #12'
      },
      imageUrl: 'https://images.unsplash.com/photo-1589829545856-d10d557cf95f?w=800&auto=format&fit=crop',
      status: 'active',
      ownerId: 'usr_student1',
      ownerName: 'Sokha Chan',
      ownerEmail: 'sokhachan@istad.co',
      ownerPhone: '+855 98 765 432',
      flags: 0,
      expiryDate: '2026-09-19',
      createdAt: '2026-08-19T14:15:00Z'
    },
    {
      id: 'item_103',
      title: 'Black Anker PowerBank 20000mAh',
      type: 'found',
      categoryId: 'cat_1',
      categoryName: 'Electronics & Gadgets',
      description: 'Found an Anker portable battery pack on a bench outside the Innovation Center.',
      hiddenDetail: 'Contains a scratch near the USB-C port and a short red cable wrapped around it.',
      date: '2026-08-21',
      scope: 'ISTAD',
      location: {
        building: 'Building B (Innovation Center)',
        floor: 'Floor 1 (Co-working)',
        room: 'Outdoor Bench'
      },
      imageUrl: 'https://images.unsplash.com/photo-1609592424109-dd9892f1b177?w=800&auto=format&fit=crop',
      status: 'active',
      ownerId: 'usr_student1',
      ownerName: 'Sokha Chan',
      ownerEmail: 'sokhachan@istad.co',
      ownerPhone: '+855 98 765 432',
      flags: 0,
      expiryDate: '2026-09-21',
      createdAt: '2026-08-21T11:00:00Z'
    },
    {
      id: 'item_104',
      title: 'Brown Leather Wallet (Public Bus Station)',
      type: 'found',
      categoryId: 'cat_3',
      categoryName: 'Keys & Wallets',
      description: 'Found a brown bi-fold wallet at the bus stop right outside ISTAD main gate.',
      hiddenDetail: 'Contains a driver license with surname Chea and 3 bus ticket stubs.',
      date: '2026-08-21',
      scope: 'Public',
      location: {
        address: 'Russian Federation Blvd (Bus Stop outside ISTAD)',
        lat: 11.5685,
        lng: 104.8922
      },
      imageUrl: 'https://images.unsplash.com/photo-1627123424574-724758594e93?w=800&auto=format&fit=crop',
      status: 'active', // Approved by moderator
      ownerId: 'usr_public1',
      ownerName: 'Vannak Heng',
      ownerEmail: 'vannak@gmail.com',
      ownerPhone: '+855 87 112 233',
      flags: 0,
      expiryDate: '2026-09-21',
      createdAt: '2026-08-21T08:20:00Z'
    }
  ],
  claims: [
    {
      id: 'clm_1',
      itemId: 'item_101',
      itemTitle: 'MacBook Pro M2 Space Gray (14-inch)',
      claimantId: 'usr_student1',
      claimantName: 'Sokha Chan',
      claimantEmail: 'sokhachan@istad.co',
      finderId: 'usr_staff',
      proofDescription: 'It has a small rocket ship sticker on the bottom left corner near the trackpad.',
      status: 'approved', // 'pending' | 'approved' | 'rejected'
      failedAttempts: 0,
      createdAt: '2026-08-21T10:00:00Z'
    }
  ],
  custody: [
    {
      id: 'cst_1',
      itemId: 'item_101',
      itemTitle: 'MacBook Pro M2 Space Gray (14-inch)',
      status: 'held_at_office', // 'held_at_office' | 'collected'
      heldByStaff: 'Campus Security Office',
      collectorName: null,
      collectorIdCard: null,
      logs: [
        { action: 'Marked as Held at Office', timestamp: '2026-08-20T10:00:00Z', by: 'Campus Security Office' }
      ]
    }
  ],
  notifications: [
    {
      id: 'notif_1',
      userId: 'usr_student1',
      title: 'Possible Match Found!',
      message: 'A found MacBook Pro M2 matches your recent search criteria with 92% confidence.',
      read: false,
      createdAt: '2026-08-21T10:05:00Z'
    }
  ]
};

function readData() {
  try {
    if (!fs.existsSync(DATA_FILE)) {
      fs.writeFileSync(DATA_FILE, JSON.stringify(initialState, null, 2));
      return initialState;
    }
    const content = fs.readFileSync(DATA_FILE, 'utf8');
    return JSON.parse(content);
  } catch (err) {
    console.error('Error reading DB file, returning initial state:', err);
    return initialState;
  }
}

function writeData(data) {
  try {
    fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2));
  } catch (err) {
    console.error('Error writing DB file:', err);
  }
}

module.exports = {
  readData,
  writeData
};
