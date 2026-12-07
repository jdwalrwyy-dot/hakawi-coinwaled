(function () {
  var ROOMS_STORAGE_KEY = 'hikawi_queen_rooms_v3';
  var ADMIN_ROOM_ID = 111;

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
  var roomsUnsubscribe = null;
  var activeRoomUnsubscribe = null;
  var messagesUnsubscribe = null;
  var renderedMessageIds = {};
  var seenGiftIds = {};

  // حالة الصوت الحقيقي عبر WebRTC + Firestore
  var localStream = null;
  var micEnabled = false;
  var speakerMuted = false;
  var activeVoiceRoomId = null;
  var peerConnections = {};
  var unsubVoiceMembers = null;
  var unsubVoiceSignals = null;
  var activeSpeakersMap = {};

  var myPeerId = (window.currentUser && window.currentUser.id)
    ? String(window.currentUser.id) + '_' + Math.random().toString(36).slice(2, 6)
    : 'user_' + Math.random().toString(36).slice(2, 8);

  var rtcConfig = {
    iceServers: [
      { urls: 'stun:stun.l.google.com:19302' },
      { urls: 'stun:stun1.l.google.com:19302' },
      { urls: 'stun:stun2.l.google.com:19302' },
      {
        urls: 'turn:openrelay.metered.ca:80',
        username: 'openrelayproject',
        credential: 'openrelayproject'
      },
      {
        urls: 'turn:openrelay.metered.ca:443',
        username: 'openrelayproject',
        credential: 'openrelayproject'
      },
      {
        urls: 'turn:openrelay.metered.ca:443?transport=tcp',
        username: 'openrelayproject',
        credential: 'openrelayproject'
      }
    ]
  };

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
      console.error('Firestore init error:', e);
    }
    return db;
  }

  function updatePresenceSafe(roomId, roomTitle) {
    if (typeof window.setHikawiUserRoomPresence === 'function') {
      window.setHikawiUserRoomPresence(roomId, roomTitle);
      return;
    }
    var uid = String((window.currentUser && window.currentUser.id) || '').trim();
    var database = initFirestore();
    if (!uid || !database) return;
    var cleanId = roomId ? String(roomId).trim() : '';
    database.collection('users').doc(uid).set({
      currentRoomId: cleanId || null,
      currentRoomTitle: cleanId ? (roomTitle || ('غرفة ' + cleanId)) : '',
      roomUpdatedAt: Date.now()
    }, { merge: true }).catch(function () {});
  }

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
      diamonds: 0
    },
    {
      id: 1002,
      title: 'سهرة الصعيد والجدعان',
      isLocked: false,
      mics: 15,
      theme: 'gold',
      img: '',
      host: { id: 'host_1002', name: 'أبو الفوارس', av: '🦁', bio: 'صاحب سهرة الصعيد والجدعان 🔥' },
      mutedUsers: [],
      bannedUsers: [],
      diamonds: 0
    },
    {
      id: 1003,
      title: 'مجلس الملوك VIP',
      isLocked: false,
      mics: 5,
      theme: 'crimson',
      img: '',
      host: { id: 'host_1003', name: 'كابتن مصر', av: '🦅', bio: 'مجلس الملوك VIP 🦅' },
      mutedUsers: [],
      bannedUsers: [],
      diamonds: 0
    },
    {
      id: 1004,
      title: 'سهرة النجوم 25 مايك',
      isLocked: false,
      mics: 25,
      theme: 'neon',
      img: '',
      host: { id: 'host_1004', name: 'نور الهدى', av: '🦋', bio: 'سهرة النجوم والمواهب 🌟' },
      mutedUsers: [],
      bannedUsers: [],
      diamonds: 0
    },
    {
      id: 1005,
      title: 'قعدة القرين والشرقية',
      isLocked: false,
      mics: 10,
      theme: 'emerald',
      img: '',
      host: { id: 'host_1005', name: 'وليد الصعيدي', av: '👑', bio: 'قعدة القرين والشرقية 👑' },
      mutedUsers: [],
      bannedUsers: [],
      diamonds: 0
    },
    {
      id: 1006,
      title: 'ليلة الطرب والمواويل',
      isLocked: false,
      mics: 10,
      theme: 'blue',
      img: '',
      host: { id: 'host_1006', name: 'صوت الليل', av: '🎙️', bio: 'ليلة الطرب والمواويل 🎙️' },
      mutedUsers: [],
      bannedUsers: [],
      diamonds: 0
    }
  ];

  var ROOM_THEMES = [
    { id: 'queen', name: 'الملكة حكاوي', bg: 'from-[#230945] via-[#130426] to-[#090212]' },
    { id: 'gold', name: 'القصر الذهبي', bg: 'from-[#3D2606] via-[#1F1104] to-[#0D0502]' },
    { id: 'neon', name: 'ليلة النيون', bg: 'from-[#18084A] via-[#2B0945] to-[#090214]' },
    { id: 'emerald', name: 'زمرد الشرق', bg: 'from-[#06362D] via-[#071F24] to-[#040D12]' },
    { id: 'crimson', name: 'مخمل ملكي', bg: 'from-[#4A0822] via-[#240516] to-[#0F0209]' },
    { id: 'blue', name: 'سماء الليل', bg: 'from-[#0B1D4D] via-[#0B0D2E] to-[#050514]' }
  ];

  var ROOM_GIFTS = [
    { name: 'وردة الذهب', price: 20, icon: '🌹' },
    { name: 'قلب الياقوت', price: 50, icon: '❤️' },
    { name: 'مايك الألماس', price: 150, icon: '🎙️' },
    { name: 'تاج الملكة', price: 300, icon: '👑' },
    { name: 'صقر الذهب', price: 500, icon: '🦅' },
    { name: 'سيارة ملكية', price: 1000, icon: '🏎️' },
    { name: 'يخت الملوك', price: 2500, icon: '🛥️' },
    { name: 'قصر حكاوي', price: 5000, icon: '🏰' }
  ];

  var roomsState = [];
  var activeRoomId = null;
  var selectedGiftIndex = 0;
  var selectedGiftTarget = 'host';

  function loadRoomsLocal() {
    try {
      var raw = localStorage.getItem(ROOMS_STORAGE_KEY);
      if (raw) {
        var parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length) {
          return parsed.map(function (r) {
            if (Number(r.id) === 1001) {
              r.id = ADMIN_ROOM_ID;
              r.title = r.title || 'غرفة الإدارة';
              r.pinned = true;
            }
            return r;
          });
        }
      }
    } catch (e) {}
    return DEFAULT_ROOMS.map(function (r) { return Object.assign({}, r); });
  }

  function saveRoomsLocal() {
    try {
      localStorage.setItem(ROOMS_STORAGE_KEY, JSON.stringify(roomsState));
    } catch (e) {}
  }

  function syncRoomToFirestore(roomObj) {
    var database = initFirestore();
    if (!database || !roomObj || !roomObj.id) return Promise.resolve();
    return database.collection('rooms').doc(String(roomObj.id)).set(Object.assign({}, roomObj, {
      id: Number(roomObj.id),
      updatedAt: Date.now()
    }), { merge: true }).catch(function () {});
  }

  function getThemeObj(themeId) {
    return ROOM_THEMES.find(function (t) { return t.id === themeId; }) || ROOM_THEMES[0];
  }

  function getActiveRoom() {
    return roomsState.find(function (r) { return Number(r.id) === Number(activeRoomId); }) || null;
  }

  window.inspectRoomHost = function (roomId) {
    var room = roomsState.find(function (r) { return Number(r.id) === Number(roomId); });
    if (!room || !room.host) return;
    var hostObj = {
      id: room.host.id || String(room.id),
      name: room.host.name || 'مضيف الغرفة',
      av
