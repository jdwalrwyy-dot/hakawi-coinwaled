(function () {
  var AVATARS = ['👑', '🦁', '🦅', '👸', '💎', '🔥', '🎙️', '🌟'];
  var BLOCKED_PREFIX = 'hikawi_queen_blocked_v2_';
  var REPORTS_KEY = 'hikawi_queen_reports_v1';
  var STATS_PREFIX = 'hikawi_queen_stats_v2_';
  var PURCHASE_LOG_KEY = 'hikawi_queen_gp_purchases_v1';
  var USD_RATE = 50;

  var FIREBASE_CONFIG = {
    apiKey: "AIzaSyD-gSaq6GIuHeVUO-ZVLT3qBO-zPMouRtU",
    authDomain: "waled-8d03c.firebaseapp.com",
    projectId: "waled-8d03c",
    storageBucket: "waled-8d03c.firebasestorage.app",
    messagingSenderId: "687999441241",
    appId: "1:687999441241:web:9d3f1ff22720a91a63d448",
    measurementId: "G-W1F3F7T39J"
  };

  var PLAY_COIN_PACKS = [
    { sku: 'coins_25000', coins: 25000, usd: 1, egp: 50, label: '25,000 كوينز — $1 (50 ج)' },
    { sku: 'coins_50000', coins: 50000, usd: 2, egp: 100, label: '50,000 كوينز — $2 (100 ج)' },
    { sku: 'coins_125000', coins: 125000, usd: 5, egp: 250, label: '125,000 كوينز — $5 (250 ج)' },
    { sku: 'coins_250000', coins: 250000, usd: 10, egp: 500, label: '250,000 كوينز — $10 (500 ج)' }
  ];

  var SAMPLE_USERS = [
    { id: '111', name: 'الملكة حكاوي', av: '👸', photo: '', bio: 'إدارة حكاوي كوين الرسمية 👑', commentsCount: 142, giftsCount: 380 },
    { id: '1002', name: 'أبو الفوارس', av: '🦁', photo: '', bio: 'صاحب سهرة الصعيد والجدعان 🔥', commentsCount: 89, giftsCount: 215 },
    { id: '1003', name: 'كابتن مصر', av: '🦅', photo: '', bio: 'مجلس الملوك VIP 🦅', commentsCount: 64, giftsCount: 150 },
    { id: '1004', name: 'نور الهدى', av: '🦋', photo: '', bio: 'سهرة النجوم والمواهب 🌟', commentsCount: 112, giftsCount: 290 }
  ];

  var REPORT_REASONS = [
    'محتوى غير لائق أو مخالف',
    'إزعاج أو سبام مستمر',
    'إساءة أو مضايقة',
    'احتيال أو انتحال شخصية',
    'سبب آخر'
  ];

  var db = null;
  var observerReady = false;
  var inspectedUser = null;
  var pendingReportUser = null;
  var blockedUsers = [];
  var userStats = { commentsCount: 0, giftsCount: 0 };
  var processedPurchaseTokens = {};
  var lastBoundUserId = '';

  function initFirestore() {
    if (db) return db;
    try {
      if (typeof firebase !== 'undefined') {
        if (!firebase.apps || !firebase.apps.length) {
          firebase.initializeApp(FIREBASE_CONFIG);
        }
        db = firebase.firestore();
      }
    } catch (e) {
      console.error('Profile Firestore init error:', e);
    }
    return db;
  }

  function esc(s) {
    return String(s || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function getUser() {
    if (window.currentUser && window.currentUser.id) {
      window.currentUser.id = String(window.currentUser.id).trim();
      if (!window.currentUser.name) window.currentUser.name = 'عضو ' + window.currentUser.id;
      if (typeof window.currentUser.commentsCount !== 'number') {
        window.currentUser.commentsCount = Number(userStats.commentsCount || 0);
      }
      if (typeof window.currentUser.giftsCount !== 'number') {
        window.currentUser.giftsCount = Number(userStats.giftsCount || 0);
      }
      if (typeof window.currentUser.coins !== 'number') {
        window.currentUser.coins = 0;
      }
      return window.currentUser;
    }

    try {
      var raw = JSON.parse(localStorage.getItem('hikawi_queen_user_v1') || 'null');
      if (raw && raw.id) {
        raw.id = String(raw.id).trim();
        window.currentUser = raw;
        return window.currentUser;
      }
