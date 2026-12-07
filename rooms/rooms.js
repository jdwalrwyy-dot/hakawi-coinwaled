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
      { urls: 'stun:stun1.l.google.com:19302' }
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

  var DEFAULT_ROOMS = [
    {
      id: ADMIN_ROOM_ID,
      title: 'غرفة الإدارة',
      pinned: true,
      isLocked: false,
      mics: 10,
      theme: 'queen',
      img: 'welcome.png',
      host: { id: '111', name: 'الملكة حكاوي', av: '👸' },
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
      host: { id: 'host_1002', name: 'أبو الفوارس', av: '🦁' },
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
      host: { id: 'host_1003', name: 'كابتن مصر', av: '🦅' },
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
      host: { id: 'host_1004', name: 'نور الهدى', av: '🦋' },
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
      host: { id: 'host_1005', name: 'وليد الصعيدي', av: '👑' },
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
      host: { id: 'host_1006', name: 'صوت الليل', av: '🎙️' },
      mutedUsers: [],
      bannedUsers: [],
      diamonds: 0
    }
  ];

  var ROOM_THEMES = [
    { id: 'queen', name: 'الملكة حكاوي', bg: 'from-[#230945] via-[#130426] to-[#090212]', prev: 'bg-gradient-to-br from-[#4A148C] to-[#1A0536]' },
    { id: 'gold', name: 'القصر الذهبي', bg: 'from-[#3D2606] via-[#1F1104] to-[#0D0502]', prev: 'bg-gradient-to-br from-[#B8860B] to-[#2B1803]' },
    { id: 'neon', name: 'ليلة النيون', bg: 'from-[#18084A] via-[#2B0945] to-[#090214]', prev: 'bg-gradient-to-br from-[#B026FF] to-[#140533]' },
    { id: 'emerald', name: 'زمرد الشرق', bg: 'from-[#06362D] via-[#071F24] to-[#040D12]', prev: 'bg-gradient-to-br from-[#0D9488] to-[#042F2E]' },
    { id: 'crimson', name: 'مخمل ملكي', bg: 'from-[#4A0822] via-[#240516] to-[#0F0209]', prev: 'bg-gradient-to-br from-[#BE123C] to-[#2E0412]' },
    { id: 'blue', name: 'سماء الليل', bg: 'from-[#0B1D4D] via-[#0B0D2E] to-[#050514]', prev: 'bg-gradient-to-br from-[#1D4ED8] to-[#0A0F2C]' }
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

  function renderRoomsGrid() {
    var grid = document.getElementById('rooms-grid');
    if (!grid) return;
    if (!roomsState.length) roomsState = loadRoomsLocal();

    roomsState.sort(function (a, b) {
      if (a.pinned && !b.pinned) return -1;
      if (!a.pinned && b.pinned) return 1;
      return Number(a.id || 0) - Number(b.id || 0);
    });

    grid.innerHTML = roomsState.map(function (r) {
      var theme = getThemeObj(r.theme);
      var hostName = (r.host && r.host.name) || 'مضيف';
      var hostAv = (r.host && r.host.av) || '👑';
      return '<div onclick="openRoomModal(' + r.id + ')" class="cursor-pointer rounded-2xl p-3 bg-gradient-to-br ' + theme.bg + ' border border-[#FFD700]/35 shadow-lg active:scale-[0.98] transition space-y-2">' +
        '<div class="flex items-center justify-between gap-1">' +
          '<span class="text-[10px] px-2 py-0.5 rounded-full bg-black/40 text-[#FFD700] font-bold">🎙️ ' + (r.mics || 10) + ' مايك</span>' +
          '<span class="text-[10px] text-emerald-300 font-bold">● مباشر</span>' +
        '</div>' +
        '<div class="text-xs font-black text-white truncate">' + (r.title || 'غرفة صوتية') + '</div>' +
        '<div class="flex items-center justify-between pt-1 border-t border-white/10">' +
          '<span class="text-[11px] text-purple-200 truncate">' + hostAv + ' ' + hostName + '</span>' +
          '<span class="text-[10px] text-[#FFD700] font-bold">💎 ' + Number(r.diamonds || 0).toLocaleString() + '</span>' +
        '</div>' +
      '</div>';
    }).join('');
  }

  function appendRoomMessage(roomId, msgObj) {
    var listEl = document.getElementById('room-chat-list');
    if (!listEl || !msgObj) return;
    var msgId = msgObj.id || (msgObj.sender + '_' + (msgObj.ts || Date.now()));
    if (renderedMessageIds[msgId]) return;
    renderedMessageIds[msgId] = true;

    var row = document.createElement('div');
    row.className = msgObj.isGift
      ? 'bg-[#2E1052]/90 border border-[#FFD700]/45 rounded-xl px-2.5 py-1.5 text-[11px] text-[#FFD700] font-bold'
      : 'bg-black/35 rounded-xl px-2.5 py-1.5 text-[11px] text-purple-100';
    row.innerHTML = '<span class="font-black text-[#FFD700]">' + (msgObj.sender || 'عضو') + ': </span>' + (msgObj.text || '');
    listEl.appendChild(row);
    listEl.scrollTop = listEl.scrollHeight;

    var database = initFirestore();
    if (database && roomId && !msgObj._fromRemote) {
      database.collection('rooms').doc(String(roomId)).collection('messages').doc(String(msgId)).set({
        id: String(msgId),
        sender: msgObj.sender || 'عضو',
        text: msgObj.text || '',
        isGift: Boolean(msgObj.isGift),
        ts: msgObj.ts || Date.now()
      }).catch(function () {});
    }
  }

  window.sendRoomChat = function (roomId) {
    var inp = document.getElementById('room-chat-inp');
    if (!inp) return;
    var txt = String(inp.value || '').trim();
    if (!txt) return;
    var senderName = (window.currentUser && window.currentUser.name) || 'عضو';
    appendRoomMessage(roomId, {
      id: 'msg_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
      sender: senderName,
      text: txt,
      isGift: false,
      ts: Date.now()
    });
    inp.value = '';
  };

  function recordDiamondsAndCoins(giftPrice, recipientId, roomId) {
    var price = Math.max(0, Number(giftPrice || 0));
    if (!price) return;

    var curCoins = Math.max(0, Number((window.currentUser && window.currentUser.coins) || 0));
    var nextCoins = Math.max(0, curCoins - price);

    if (typeof window.setHikawiCoins === 'function') {
      window.setHikawiCoins(nextCoins);
    } else if (window.currentUser) {
      window.currentUser.coins = nextCoins;
      if (typeof window.saveUserState === 'function') window.saveUserState(false);
      if (typeof window.syncUserUI === 'function') window.syncUserUI();
    }

    var targetId = String(recipientId || (window.currentUser && window.currentUser.id) || ADMIN_ROOM_ID);
    if (typeof window.recordHikawiGiftDiamonds === 'function') {
      window.recordHikawiGiftDiamonds(targetId, price);
    } else {
      var database = initFirestore();
      if (database) {
        database.collection('diamond_targets').doc(targetId).set({
          userId: targetId,
          diamonds: firebase.firestore.FieldValue.increment(price),
          updatedAt: Date.now()
        }, { merge: true }).catch(function () {});
      }
    }

    var room = roomsState.find(function (r) { return Number(r.id) === Number(roomId); });
    if (room) {
      room.diamonds = Math.max(0, Number(room.diamonds || 0)) + price;
      saveRoomsLocal();
      syncRoomToFirestore(room);
    }
  }

  window.selectGiftItem = function (idx) {
    selectedGiftIndex = Number(idx) || 0;
    renderGiftModalContent();
  };

  window.selectGiftTarget = function (target) {
    selectedGiftTarget = target || 'host';
    renderGiftModalContent();
  };

  window.confirmSendRoomGift = function (roomId) {
    var gift = ROOM_GIFTS[selectedGiftIndex] || ROOM_GIFTS[0];
    if (!gift) return;
    var price = Number(gift.price || 0);
    var curCoins = Math.max(0, Number((window.currentUser && window.currentUser.coins) || 0));

    if (curCoins < price) {
      return alert('رصيد الكوينز غير كافٍ لإرسال ' + gift.name + ' (' + price + ' كوينز)');
    }

    var room = getActiveRoom() || roomsState.find(function (r) { return Number(r.id) === Number(roomId); });
    var recipientId = selectedGiftTarget === 'self'
      ? String((window.currentUser && window.currentUser.id) || ADMIN_ROOM_ID)
      : String((room && room.host && room.host.id) || ADMIN_ROOM_ID);

    recordDiamondsAndCoins(price, recipientId, roomId);

    var senderName = (window.currentUser && window.currentUser.name) || 'عضو';
    appendRoomMessage(roomId, {
      id: 'gift_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
      sender: senderName,
      text: 'أرسل ' + gift.icon + ' ' + gift.name + ' (' + price.toLocaleString() + ' 💎)',
      isGift: true,
      ts: Date.now()
    });

    closeRoomSubModal();
  };

  function renderGiftModalContent() {
    var subBox = document.getElementById('room-submodal-box');
    if (!subBox ||
