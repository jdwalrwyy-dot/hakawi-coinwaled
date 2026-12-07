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

  var localStream = null;
  var micEnabled = false;
  var speakerMuted = false;
  var activeVoiceRoomId = null;
  var peerConnections = {};
  var unsubVoiceMembers = null;
  var unsubVoiceSignals = null;
  var activeSpeakersMap = {};
  var roomMembersMap = {};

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

  function escHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function updatePresenceSafe(roomId, roomTitle, isSpeaking) {
    if (typeof window.setHikawiUserRoomPresence === 'function') {
      window.setHikawiUserRoomPresence(roomId, roomTitle, isSpeaking);
      return;
    }
    var uid = String((window.currentUser && window.currentUser.id) || '').trim();
    var database = initFirestore();
    if (!uid || !database) return;
    var cleanId = roomId ? String(roomId).trim() : '';
    database.collection('users').doc(uid).set({
      currentRoomId: cleanId || null,
      currentRoomTitle: cleanId ? (roomTitle || ('غرفة ' + cleanId)) : '',
      isSpeaking: cleanId ? Boolean(isSpeaking) : false,
      roomUpdatedAt: Date.now()
    }, { merge: true }).catch(function () {});
  }

  function updateSpeakingSafe(isSpeaking) {
    if (typeof window.setHikawiUserSpeakingState === 'function') {
      window.setHikawiUserSpeakingState(Boolean(isSpeaking));
      return;
    }
    var uid = String((window.currentUser && window.currentUser.id) || '').trim();
    var database = initFirestore();
    if (!uid || !database) return;
    database.collection('users').doc(uid).set({
      isSpeaking: Boolean(isSpeaking),
      speakingUpdatedAt: Date.now()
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
      host: { id: '1002', name: 'أبو الفوارس', av: '🦁', bio: 'صاحب سهرة الصعيد والجدعان 🔥' },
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
      host: { id: '1003', name: 'كابتن مصر', av: '🦅', bio: 'مجلس الملوك VIP 🦅' },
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
      host: { id: '1004', name: 'نور الهدى', av: '🦋', bio: 'سهرة النجوم والمواهب 🌟' },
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
      host: { id: '1005', name: 'وليد الصعيدي', av: '👑', bio: 'قعدة القرين والشرقية 👑' },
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
      host: { id: '1006', name: 'صوت الليل', av: '🎙️', bio: 'ليلة الطرب والمواويل 🎙️' },
      mutedUsers: [],
      bannedUsers: [],
      diamonds: 0
    }
  ];

  var ROOM_THEMES = [
    { id: 'queen', name: 'الملكة حكاوي', bg: 'from-[#230945] via-[#13
