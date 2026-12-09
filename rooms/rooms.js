(function () {
  'use strict';

  var ROOMS_STORAGE_KEY = 'hikawi_queen_rooms_v3';
  var ADMIN_ROOM_ID = 111;
  var ACTIVE_WINDOW_MS = 35000;

  var FIREBASE_CONFIG = {
    apiKey: "AIzaSyD-gSaq6GIuHeVUO-ZVLT3qBO-zPMouRtU",
    authDomain: "waled-8d03c.firebaseapp.com",
    projectId: "waled-8d03c",
    storageBucket: "waled-8d03c.firebasestorage.app",
    messagingSenderId: "687999441241",
    appId: "1:687999441241:web:9d3f1ff22720a91a63d448",
    measurementId: "G-W1F3F7T39J"
  };

  var db = null;
  var unsubscribeRooms = null;
  var unsubscribeActiveRoom = null;
  var activeRoomId = null;
  var localRoomsCache = [];
  var roomMics = [];

  var THEMES = {
    queen: 'from-[#3B0D6E] via-[#1B0636] to-[#0D021C] border-[#FFD700]/60',
    gold: 'from-[#4A2E05] via-[#241403] to-[#0E0701] border-amber-400/60',
    crimson: 'from-[#4C0B22] via-[#240410] to-[#100107] border-rose-400/60',
    neon: 'from-[#0E2B5C] via-[#071530] to-[#030917] border-cyan-400/60',
    emerald: 'from-[#0A3D2C] via-[#051E16] to-[#020E0A] border-emerald-400/60',
    blue: 'from-[#18225C] via-[#0B1030] to-[#050817] border-indigo-400/60'
  };

  var DEFAULT_ROOMS = [
    {
      id: ADMIN_ROOM_ID,
      title: 'غرفة الإدارة',
      pinned: true,
      isLocked: false,
      mics: 10,
      theme: 'queen',
      img: 'welcome.png',
      host: { id: '111', name: 'الملكة حكاوي', av: '👸', bio: 'إدارة حكاوي كوين الرسمية 👑' },
      mutedUsers: [],
      bannedUsers: [],
      diamonds: 0,
      micSlots: []
    },
    {
      id: 1002,
      title: 'سهرة الصعيد والجدعان',
      isLocked: false,
      mics: 15,
      theme: 'gold',
      img: '',
      host: { id: '1002', name: 'أبو الفوارس', av: '🦁', bio: 'صاحب سهرة الصعيد والجدعان 🔥' },
      mutedUsers: [],
      bannedUsers: [],
      diamonds: 0,
      micSlots: []
    },
    {
      id: 1003,
      title: 'مجلس الملوك VIP',
      isLocked: false,
      mics: 5,
      theme: 'crimson',
      img: '',
      host: { id: '1003', name: 'كابتن مصر', av: '🦅', bio: 'مجلس الملوك VIP 🦅' },
      mutedUsers: [],
      bannedUsers: [],
      diamonds: 0,
      micSlots: []
    },
    {
      id: 1004,
      title: 'سهرة النجوم 25 مايك',
      isLocked: false,
      mics: 25,
      theme: 'neon',
      img: '',
      host: { id: '1004', name: 'نور الهدى', av: '🦋', bio: 'سهرة النجوم والمواهب 🌟' },
      mutedUsers: [],
      bannedUsers: [],
      diamonds: 0,
      micSlots: []
    },
    {
      id: 1005,
      title: 'قعدة القرين والشرقية',
      isLocked: false,
      mics: 10,
      theme: 'emerald',
      img: '',
      host: { id: '1005', name: 'وليد الصعيدي', av: '👑', bio: 'قعدة القرين والشرقية 👑' },
      mutedUsers: [],
      bannedUsers: [],
      diamonds: 0,
      micSlots: []
    },
    {
      id: 1006,
      title: 'ليلة الطرب والمواويل',
      isLocked: false,
      mics: 10,
      theme: 'blue',
      img: '',
      host: { id: '1006', name: 'صوت الليل', av: '🎙️', bio: 'ليلة الطرب والمواويل الأصيلة 🎶' },
      mutedUsers: [],
      bannedUsers: [],
      diamonds: 0,
      micSlots: []
    }
  ];

  function initFirestore() {
    if (db) return db;
    try {
      if (typeof firebase !== 'undefined' && firebase.firestore) {
        if (!firebase.apps || !firebase.apps.length) {
          firebase.initializeApp(FIREBASE_CONFIG);
        }
        db = firebase.firestore();
      }
    } catch (e) {
      console.warn('Firestore init error:', e && e.message);
    }
    return db;
  }

  function escHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function getMe() {
    var u = window.currentUser || {};
    var id = String(u.id || '').trim();
    return {
      id: id,
      name: String(u.name || (id ? ('عضو ' + id) : 'ضيف')),
      av: String(u.av || '👑')
    };
  }

  function buildEmptySlots(count) {
    var n = Math.max(1, Math.min(30, Number(count || 10)));
    var arr = [];
    for (var i = 0; i < n; i++) {
      arr.push({ index: i, user: null, muted: false, speaking: false, lastSeen: 0 });
    }
    return arr;
  }

  function isSlotActive(slot, roomStamp, nowMs) {
    if (!slot || !slot.user || !slot.user.id) return false;
    var stamp = Number(slot.lastSeen || slot.updatedAt || roomStamp || 0);
    if (!stamp) return true;
    return (nowMs - stamp) <= ACTIVE_WINDOW_MS;
  }

  function normalizeRoom(raw) {
    var r = Object.assign({}, raw || {});
    r.id = Number(r.id || Date.now());
    r.title = String(r.title || ('غرفة #' + r.id));
    r.mics = Math.max(1, Math.min(30, Number(r.mics || 10)));
    r.theme = THEMES[r.theme] ? r.theme : 'queen';
    r.img = String(r.img || '');
    r.isLocked = Boolean(r.isLocked);
    r.pinned = Boolean(r.pinned || Number(r.id) === ADMIN_ROOM_ID);
    r.diamonds = Math.max(0, Number(r.diamonds || 0));
    r.updatedAt = Number(r.updatedAt || Date.now());
    r.host = Object.assign(
      { id: String(r.id), name: 'مضيف الغرفة', av: '👑', bio: 'مضيف الغرفة الصوتية ✨' },
      r.host || {}
    );

    var now = Date.now();
    var slots = Array.isArray(r.micSlots) ? r.micSlots.slice(0, r.mics) : [];
    while (slots.length < r.mics) {
      slots.push({ index: slots.length, user: null, muted: false, speaking: false, lastSeen: 0 });
    }

    r.micSlots = slots.map(function (s, idx) {
      var active = isSlotActive(s, r.updatedAt, now);
      return {
        index: idx,
        user: active && s && s.user && s.user.id ? {
          id: String(s.user.id),
          name: String(s.user.name || ('عضو ' + s.user.id)),
          av: String(s.user.av || '👤')
        } : null,
        muted: active ? Boolean(s && s.muted) : false,
        speaking: active ? Boolean(s && s.speaking) : false,
        lastSeen: active ? Number((s && s.lastSeen) || r.updatedAt || now) : 0
      };
    });

    if (typeof window.
