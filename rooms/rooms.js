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

  window.openRoomUserCardById = function (userId) {
    var uid = String(userId || '').trim();
    if (!uid || typeof window.openInspectedUserCard !== 'function') return;
    var room = getActiveRoom();
    var m = roomMembersMap[uid] || {};
    var isHost = Boolean(room && room.host && String(room.host.id) === uid);

    window.openInspectedUserCard({
      id: uid,
      name: m.name || (isHost ? room.host.name : ('عضو ' + uid)),
      av: m.av || (isHost ? room.host.av : '👤'),
      bio: m.bio || (isHost ? (room.host.bio || 'مضيف الغرفة') : 'عضو متواجد في الغرفة'),
      currentRoomId: room ? String(room.id) : '',
      currentRoomTitle: room ? (room.title || ('غرفة ' + room.id)) : '',
      isSpeaking: Boolean(m.speaking)
    });
  };

  window.inspectRoomHost = function (roomId) {
    var room = roomsState.find(function (r) { return Number(r.id) === Number(roomId); });
    if (!room || !room.host) return;
    var hostId = String(room.host.id || room.id);
    var m = roomMembersMap[hostId] || {};
    var hostObj = {
      id: hostId,
      name: room.host.name || 'مضيف الغرفة',
      av: room.host.av || '👑',
      bio: room.host.bio || ('مضيف غرفة ' + (room.title || '')),
      currentRoomId: String(room.id),
      currentRoomTitle: room.title || ('غرفة ' + room.id),
      isSpeaking: Boolean(m.speaking)
    };
    if (typeof window.openInspectedUserCard === 'function') {
      window.openInspectedUserCard(hostObj);
    }
  };

  function renderRoomMembersList() {
    var box = document.getElementById('room-members-list');
    if (!box) return;

    var ids = Object.keys(roomMembersMap);
    var room = getActiveRoom();
    if (!ids.length && room && room.host && room.host.id) {
      ids = [String(room.host.id)];
    }

    if (!ids.length) {
      box.innerHTML = '<div class="text-[11px] text-purple-300/75">لا يوجد أعضاء ظاهرون في الغرفة حالياً</div>';
      return;
    }

    box.innerHTML = ids.map(function (uid) {
      var m = roomMembersMap[uid] || {};
      var isHost = Boolean(room && room.host && String(room.host.id) === String(uid));
      var name = m.name || (isHost ? room.host.name : ('عضو ' + uid));
      var av = m.av || (isHost ? room.host.av : '👤');
      var speaking = Boolean(m.speaking);

      return '<button type="button" onclick="openRoomUserCardById(\'' + escHtml(uid) + '\')" class="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-full border text-[11px] font-bold transition ' +
        (speaking
          ? 'bg-emerald-500/25 border-emerald-400 text-emerald-200'
          : 'bg-[#240944] border-[#FFD700]/35 text-white hover:border-[#FFD700]') + '">' +
        '<span>' + escHtml(av) + '</span>' +
        '<span class="truncate max-w-[90px]">' + escHtml(name) + '</span>' +
        '<span class="text-[10px]">' + (speaking ? '🎙️' : '🎧') + '</span>' +
      '</button>';
    }).join('');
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

  function triggerFlyingGiftAnimation(msgObj) {
    var stage = document.getElementById('room-flying-gift-stage');
    if (!stage || !msgObj) return;

    var iconMatch = String(msgObj.text || '').match(/(🌹|❤️|🎙️|👑|🦅|🏎️|🛥️|🏰|🎁|💎)/);
    var giftIcon = iconMatch ? iconMatch[1] : '🎁';

    var flyer = document.createElement('div');
    flyer.style.cssText =
      'position:absolute;bottom:14%;right:12%;z-index:45;pointer-events:none;' +
      'display:flex;flex-direction:column;align-items:center;gap:4px;' +
      'transition:transform 1.2s cubic-bezier(0.22, 1, 0.36, 1), opacity 1.2s ease;' +
      'transform:translate3d(0, 0, 0) scale(0.85);opacity:1;';
    flyer.innerHTML =
      '<div style="font-size:54px;filter:drop-shadow(0 0 20px rgba(255,215,0,0.98));">' + giftIcon + '</div>' +
      '<div style="background:rgba(20,4,38,0.92);border:1px solid rgba(255,215,0,0.75);color:#FFD700;' +
      'padding:3px 10px;border-radius:999px;font-size:11px;font-weight:900;white-space:nowrap;">' +
      (msgObj.sender || 'عضو') + ' أرسل هدية!</div>';

    stage.appendChild(flyer);

    requestAnimationFrame(function () {
      requestAnimationFrame(function () {
        flyer.style.transform = 'translate3d(-155px, -250px, 0) scale(1.35)';
        flyer.style.opacity = '0';
      });
    });

    setTimeout(function () {
      try { flyer.remove(); } catch (e) {}
    }, 1300);
  }

  function appendRoomMessage(roomId, msgObj) {
    var listEl = document.getElementById('room-chat-list');
    if (!listEl || !msgObj) return;
    var msgId = String(msgObj.id || (msgObj.sender + '_' + (msgObj.ts || Date.now())));
    if (renderedMessageIds[msgId]) return;
    renderedMessageIds[msgId] = true;

    var row = document.createElement('div');
    row.className = msgObj.isGift
      ? 'bg-[#2E1052]/90 border border-[#FFD700]/45 rounded-xl px-2.5 py-1.5 text-[11px] text-[#FFD700] font-bold'
      : 'bg-black/35 rounded-xl px-2.5 py-1.5 text-[11px] text-purple-100';
    row.innerHTML = '<span class="font-black text-[#FFD700]">' + (msgObj.sender || 'عضو') + ': </span>' + (msgObj.text || '');
    listEl.appendChild(row);
    listEl.scrollTop = listEl.scrollHeight;

    if (msgObj.isGift && !seenGiftIds[msgId]) {
      seenGiftIds[msgId] = true;
      triggerFlyingGiftAnimation(msgObj);
    }

    var database = initFirestore();
    if (database && roomId && !msgObj._fromRemote) {
      database.collection('rooms').doc(String(roomId)).collection('messages').doc(msgId).set({
        id: msgId,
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
    var giftMsgId = 'gift_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6);
    var giftMsgObj = {
      id: giftMsgId,
      sender: senderName,
      text: 'أرسل ' + gift.icon + ' ' + gift.name + ' (' + price.toLocaleString() + ' 💎)',
      isGift: true,
      ts: Date.now()
    };

    seenGiftIds[giftMsgId] = true;
    triggerFlyingGiftAnimation(giftMsgObj);
    appendRoomMessage(roomId, giftMsgObj);
    closeRoomSubModal();
  };

  function renderGiftModalContent() {
    var subBox = document.getElementById('room-submodal-box');
    if (!subBox || !activeRoomId) return;
    var room = getActiveRoom();
    var hostName = (room && room.host && room.host.name) || 'المضيف';

    var giftsHtml = ROOM_GIFTS.map(function (g, i) {
      var active = i === selectedGiftIndex;
      return '<button type="button" onclick="selectGiftItem(' + i + ')" class="p-2 rounded-2xl border text-center transition ' +
        (active ? 'bg-[#361163] border-[#FFD700] scale-[1.02]' : 'bg-[#140426] border-purple-500/25') + '">' +
        '<div class="text-2xl">' + g.icon + '</div>' +
        '<div class="text-[11px] font-black text-white mt-0.5 truncate">' + g.name + '</div>' +
        '<div class="text-[10px] font-bold text-[#FFD700]">🪙 ' + g.price.toLocaleString() + '</div>' +
      '</button>';
    }).join('');

    subBox.innerHTML =
      '<div class="fixed inset-0 z-[60] bg-black/80 flex items-end justify-center p-3" onclick="if(event.target===this)closeRoomSubModal()">' +
        '<div class="royal-card w-full max-w-md rounded-3xl p-4 space-y-3 border border-[#FFD700]/50">' +
          '<div class="flex items-center justify-between">' +
            '<span class="text-sm font-black text-[#FFD700]">🎁 إرسال هدية وألماس</span>' +
            '<button type="button" onclick="closeRoomSubModal()" class="text-xs px-2.5 py-1 rounded-xl bg-white/10">إغلاق ✕</button>' +
          '</div>' +
          '<div class="grid grid-cols-2 gap-2">' +
            '<button type="button" onclick="selectGiftTarget(\'host\')" class="py-2 rounded-xl text-xs font-black border ' +
              (selectedGiftTarget === 'host' ? 'gold-gradient text-[#1A0833] border-[#FFD700]' : 'bg-[#140426] text-purple-200 border-purple-500/30') + '">🎤 المضيف (' + hostName + ')</button>' +
            '<button type="button" onclick="selectGiftTarget(\'self\')" class="py-2 rounded-xl text-xs font-black border ' +
              (selectedGiftTarget === 'self' ? 'gold-gradient text-[#1A0833] border-[#FFD700]' : 'bg-[#140426] text-purple-200 border-purple-500/30') + '">👑 نفسي</button>' +
          '</div>' +
          '<div class="grid grid-cols-4 gap-2 max-h-56 overflow-y-auto">' + giftsHtml + '</div>' +
          '<button type="button" onclick="confirmSendRoomGift(' + activeRoomId + ')" class="w-full py-2.5 rounded-2xl gold-gradient text-[#1A0833] font-black text-xs shadow-lg">إرسال الهدية الآن 🚀</button>' +
        '</div>' +
      '</div>';
  }

  window.openRoomGiftModal = function (roomId) {
    activeRoomId = Number(roomId || activeRoomId || ADMIN_ROOM_ID);
    renderGiftModalContent();
  };

  window.closeRoomSubModal = function () {
    var subBox = document.getElementById('room-submodal-box');
    if (subBox) subBox.innerHTML = '';
  };

  function updateVoiceBarUI() {
    var micBtn = document.getElementById('room-mic-btn');
    var spkBtn = document.getElementById('room-speaker-btn');
    var statusEl = document.getElementById('room-voice-status');

    if (micBtn) {
      micBtn.innerText = micEnabled ? '🎙️ المايك مفتوح' : '🎤 افتح المايك';
      micBtn.className = micEnabled
        ? 'px-2.5 py-1 rounded-xl bg-emerald-400 text-[#140426] text-[11px] font-black'
        : 'px-2.5 py-1 rounded-xl bg-amber-400 text-[#1A0833] text-[11px] font-black';
    }
    if (spkBtn) {
      spkBtn.innerText = speakerMuted ? '🔇' : '🔊';
    }
    if (statusEl) {
      var speakersCount = Object.keys(activeSpeakersMap).filter(function (k) { return activeSpeakersMap[k]; }).length;
      if (micEnabled) {
        statusEl.innerText = '🎙️ متحدث الآن — تكلم ليسمعك الطرف الآخر';
      } else if (speakersCount > 0) {
        statusEl.innerText = '🔊 يوجد متحدث بالغرفة — أنت مستمع الآن';
      } else {
        statusEl.innerText = speakerMuted ? '🔇 الصوت مكتوم لديك' : '🎧 مستمع بالغرفة — اضغط «افتح المايك» للتحدث';
      }
    }
  }

  function playRemoteStream(remotePeerId, stream) {
    var audioId = 'hikawi-remote-audio-' + remotePeerId;
    var el = document.getElementById(audioId);
    if (!el) {
      el = document.createElement('audio');
      el.id = audioId;
      el.autoplay = true;
      el.playsInline = true;
      el.controls = false;
      document.body.appendChild(el);
    }
    el.muted = speakerMuted;
    el.volume = 1.0;
    el.srcObject = stream;
    var p = el.play();
    if (p && p.catch) {
      p.catch(function () {
        var statusEl = document.getElementById('room-voice-status');
        if (statusEl) statusEl.innerText = '🔊 اضغط على زر السماعة 🔊 لتفعيل الصوت';
      });
    }
  }

  function removeRemoteStream(remotePeerId) {
    var el = document.getElementById('hikawi-remote-audio-' + remotePeerId);
    if (el) {
      el.srcObject = null;
      el.remove();
    }
  }

  function sendOfferToPeer(remotePeerId) {
    var database = initFirestore();
    var pc = peerConnections[remotePeerId];
    if (!database || !activeVoiceRoomId || !pc) return;
    pc.createOffer().then(function (offer) {
      return pc.setLocalDescription(offer).then(function () {
        return database.collection('rooms').doc(String(activeVoiceRoomId))
          .collection('voice_signals').add({
            from: myPeerId,
            to: remotePeerId,
            type: 'offer',
            sdp: offer,
            createdAt: Date.now()
          });
      });
    }).catch(function () {});
  }

  function createVoicePeer(remotePeerId, isCaller) {
    if (peerConnections[remotePeerId]) return peerConnections[remotePeerId];
    var database = initFirestore();
    if (!database || !activeVoiceRoomId) return null;

    var pc = new RTCPeerConnection(rtcConfig);
    peerConnections[remotePeerId] = pc;

    if (localStream) {
      localStream.getAudioTracks().forEach(function (track) {
        track.enabled = micEnabled;
        pc.addTrack(track, localStream);
      });
    }

    pc.ontrack = function (event) {
      if (event.streams && event.streams[0]) {
        playRemoteStream(remotePeerId, event.streams[0]);
      } else if (event.track) {
        var ms = new MediaStream([event.track]);
        playRemoteStream(remotePeerId, ms);
      }
    };

    pc.onicecandidate = function (event) {
      if (event.candidate && activeVoiceRoomId) {
        database.collection('rooms').doc(String(activeVoiceRoomId))
          .collection('voice_signals').add({
            from: myPeerId,
            to: remotePeerId,
            type: 'candidate',
            candidate: event.candidate.toJSON(),
            createdAt: Date.now()
          }).catch(function () {});
      }
    };

    pc.oniceconnectionstatechange = function () {
      if ((pc.iceConnectionState === 'failed' || pc.iceConnectionState === 'disconnected') && isCaller) {
        sendOfferToPeer(remotePeerId);
      }
    };

    if (isCaller) {
      sendOfferToPeer(remotePeerId);
    }

    return pc;
  }

  window.toggleRoomMic = function () {
    var database = initFirestore();
    if (!activeVoiceRoomId || !database) return;

    document.querySelectorAll('audio[id^="hikawi-remote-audio-"]').forEach(function (el) {
      el.muted = speakerMuted;
      el.play().catch(function () {});
    });

    if (!localStream) {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        return alert('المتصفح لا يدعم تشغيل الميكروفون');
      }
      navigator.mediaDevices.getUserMedia({ audio: true, video: false }).then(function (stream) {
        localStream = stream;
        micEnabled = true;

        var uid = String((window.currentUser && window.currentUser.id) || myPeerId);
        roomMembersMap[uid] = Object.assign({}, roomMembersMap[uid] || {
          id: uid,
          name: (window.currentUser && window.currentUser.name) || 'عضو',
          av: (window.currentUser && window.currentUser.av) || '👑'
        }, { speaking: true });
        renderRoomMembersList();
        updateSpeakingSafe(true);

        Object.keys(peerConnections).forEach(function (pid) {
          var pc = peerConnections[pid];
          var senders = pc.getSenders ? pc.getSenders() : [];
          var hasAudio = senders.some(function (s) { return s.track && s.track.kind === 'audio'; });
          if (!hasAudio) {
            stream.getAudioTracks().forEach(function (track) {
              track.enabled = true;
              pc.addTrack(track, stream);
            });
          } else {
            senders.forEach(function (s) {
              if (s.track && s.track.kind === 'audio') s.track.enabled = true;
            });
          }
          sendOfferToPeer(pid);
        });

        database.collection('rooms').doc(String(activeVoiceRoomId))
          .collection('voice_members').doc(myPeerId).set({
            speaking: true,
            updatedAt: Date.now()
          }, { merge: true }).catch(function () {});

        updateVoiceBarUI();
      }).catch(function () {
        alert('يرجى السماح بصلاحية الميكروفون من المتصفح لتتمكن من التحدث');
      });
      return;
    }

    micEnabled = !micEnabled;
    localStream.getAudioTracks().forEach(function (track) {
      track.enabled = micEnabled;
    });

    var uid = String((window.currentUser && window.currentUser.id) || myPeerId);
    if (roomMembersMap[uid]) {
      roomMembersMap[uid].speaking = micEnabled;
      renderRoomMembersList();
    }
    updateSpeakingSafe(micEnabled);

    database.collection('rooms').doc(String(activeVoiceRoomId))
      .collection('voice_members').doc(myPeerId).set({
        speaking: micEnabled,
        updatedAt: Date.now()
      }, { merge: true }).catch(function () {});

    updateVoiceBarUI();
  };

  window.toggleRoomSpeaker = function () {
    speakerMuted = !speakerMuted;
    document.querySelectorAll('audio[id^="hikawi-remote-audio-"]').forEach(function (el) {
      el.muted = speakerMuted;
      el.volume = 1.0;
      if (!speakerMuted) el.play().catch(function () {});
    });
    updateVoiceBarUI();
  };

  function joinRoomVoiceChannel(roomId) {
    var database = initFirestore();
    var cleanId = String(roomId || '').trim();
    if (!cleanId || !database) return;

    if (activeVoiceRoomId === cleanId) {
      updateVoiceBarUI();
      return;
    }

    window.leaveRoomVoice();
    activeVoiceRoomId = cleanId;
    activeSpeakersMap = {};
    roomMembersMap = {};

    var myUserId = String((window.currentUser && window.currentUser.id) || myPeerId);
    roomMembersMap[myUserId] = {
      id: myUserId,
      name: (window.currentUser && window.currentUser.name) || 'عضو',
      av: (window.currentUser && window.currentUser.av) || '👑',
      bio: (window.currentUser && window.currentUser.bio) || 'عضو في حكاوي كوين ✨',
      speaking: false
    };
    renderRoomMembersList();
    updateVoiceBarUI();

    var roomRef = database.collection('rooms').doc(cleanId);
    roomRef.collection('voice_members').doc(myPeerId).set({
      peerId: myPeerId,
      userId: myUserId,
      name: (window.currentUser && window.currentUser.name) || 'عضو',
      av: (window.currentUser && window.currentUser.av) || '👑',
      speaking: false,
      joinedAt: Date.now()
    }).catch(function () {});

    unsubVoiceMembers = roomRef.collection('voice_members').onSnapshot(function (snap) {
      var nextSpeakers = {};
      var nextMembers = {};

      var room = getActiveRoom();
      if (room && room.host && room.host.id) {
        var hid = String(room.host.id);
        nextMembers[hid] = {
          id: hid,
          name: room.host.name || 'مضيف الغرفة',
          av: room.host.av || '👑',
          bio: room.host.bio || 'مضيف الغرفة',
          speaking: false
        };
      }

      snap.forEach(function (doc) {
        var d = doc.data() || {};
        if (d.speaking) nextSpeakers[doc.id] = true;
        var memberKey = String(d.userId || doc.id);
        var prevM = nextMembers[memberKey] || {};
        nextMembers[memberKey] = {
          id: memberKey,
          name: d.name || prevM.name || ('عضو ' + memberKey),
          av: d.av || prevM.av || '👤',
          bio: d.bio || prevM.bio || 'عضو متواجد في الغرفة',
          speaking: Boolean(prevM.speaking || d.speaking)
        };
      });

      activeSpeakersMap = nextSpeakers;
      roomMembersMap = nextMembers;
      renderRoomMembersList();
      updateVoiceBarUI();

      snap.docChanges().forEach(function (change) {
        var remoteId = change.doc.id;
        if (remoteId === myPeerId) return;

        if (change.type === 'added' || change.type === 'modified') {
          if (!peerConnections[remoteId] && myPeerId > remoteId) {
            createVoicePeer(remoteId, true);
          }
        } else if (change.type === 'removed') {
          if (peerConnections[remoteId]) {
            try { peerConnections[remoteId].close(); } catch (e) {}
            delete peerConnections[remoteId];
          }
          removeRemoteStream(remoteId);
        }
      });
    }, function () {});

    var startTs = Date.now() - 8000;
    unsubVoiceSignals = roomRef.collection('voice_signals')
      .where('to', '==', myPeerId)
      .onSnapshot(function (snap) {
        snap.docChanges().forEach(function (change) {
          if (change.type !== 'added') return;
          var sig = change.doc.data() || {};
          if (sig.createdAt && sig.createdAt < startTs) return;
          var senderId = sig.from;
          if (!senderId || senderId === myPeerId) return;

          var pc = peerConnections[senderId] || createVoicePeer(senderId, false);
          if (!pc) return;

          if (sig.type === 'offer' && sig.sdp) {
            pc.setRemoteDescription(new RTCSessionDescription(sig.sdp))
              .then(function () { return pc.createAnswer(); })
              .then(function (answer) {
                return pc.setLocalDescription(answer).then(function () {
                  return roomRef.collection('voice_signals').add({
                    from: myPeerId,
                    to: senderId,
                    type: 'answer',
                    sdp: answer,
                    createdAt: Date.now()
                  });
                });
              }).catch(function () {});
          } else if (sig.type === 'answer' && sig.sdp) {
            pc.setRemoteDescription(new RTCSessionDescription(sig.sdp)).catch(function () {});
          } else if (sig.type === 'candidate' && sig.candidate) {
            pc.addIceCandidate(new RTCIceCandidate(sig.candidate)).catch(function () {});
          }
        });
      }, function () {});
  }

  window.leaveRoomVoice = function () {
    updateSpeakingSafe(false);
    if (typeof unsubVoiceMembers === 'function') { try { unsubVoiceMembers(); } catch (e) {} unsubVoiceMembers = null; }
    if (typeof unsubVoiceSignals === 'function') { try { unsubVoiceSignals(); } catch (e) {} unsubVoiceSignals = null; }

    var database = initFirestore();
    if (database && activeVoiceRoomId) {
      database.collection('rooms').doc(String(activeVoiceRoomId))
        .collection('voice_members').doc(myPeerId).delete().catch(function () {});
    }

    Object.keys(peerConnections).forEach(function (pid) {
      try { peerConnections[pid].close(); } catch (e) {}
      delete peerConnections[pid];
      removeRemoteStream(pid);
    });

    if (localStream) {
      localStream.getTracks().forEach(function (t) { t.stop(); });
      localStream = null;
    }

    micEnabled = false;
    activeVoiceRoomId = null;
    activeSpeakersMap = {};
  };

  window.openRoomModal = function (roomId) {
    var idNum = Number(roomId || ADMIN_ROOM_ID);
    var room = roomsState.find(function (r) { return Number(r.id) === idNum; }) || DEFAULT_ROOMS[0];
    activeRoomId = Number(room.id);
    renderedMessageIds = {};
    seenGiftIds = {};

    updatePresenceSafe(room.id, room.title || ('غرفة ' + room.id), false);

    if (typeof activeRoomUnsubscribe === 'function') { try { activeRoomUnsubscribe(); } catch (e) {} }
    if (typeof messagesUnsubscribe === 'function') { try { messagesUnsubscribe(); } catch (e) {} }

    var theme = getThemeObj(room.theme);
    var micCount = Math.max(5, Math.min(25, Number(room.mics || 10)));

    var micsHtml = '';
    for (var i = 1; i <= micCount; i++) {
      micsHtml +=
        '<div onclick="toggleRoomMic()" class="cursor-pointer bg-black/35 border border-[#FFD700]/30 rounded-2xl p-2 text-center active:scale-95 transition">' +
          '<div class="w-8 h-8 mx-auto rounded-full bg-[#240944] border border-[#FFD700]/40 flex items-center justify-center text-sm">🎙️</div>' +
          '<div class="text-[9px] text-purple-200 mt-1 truncate">مايك ' + i + '</div>' +
        '</div>';
    }

    var modalBox = document.getElementById('modals-container');
    if (!modalBox) return;

    modalBox.innerHTML =
      '<div id="room-active-stage" class="fixed inset-0 z-50 bg-gradient-to-b ' + theme.bg + ' flex flex-col">' +
        '<div id="room-flying-gift-stage" class="fixed inset-0 pointer-events-none z-[55] overflow-hidden"></div>' +
        '<div class="px-3 py-2.5 bg-black/45 border-b border-[#FFD700]/30 flex items-center justify-between gap-2">' +
          '<div class="min-w-0">' +
            '<div class="text-sm font-black text-[#FFD700] truncate">' + (room.title || 'غرفة صوتية') + ' <span class="text-[10px] text-purple-200">(ID: ' + room.id + ')</span></div>' +
            '<div id="room-voice-status" class="text-[10px] text-emerald-300 truncate">🎧 جاري ربط الصوت المباشر...</div>' +
          '</div>' +
          '<div class="flex items-center gap-1 shrink-0">' +
            '<button id="room-mic-btn" type="button" onclick="toggleRoomMic()" class="px-2.5 py-1 rounded-xl bg-amber-400 text-[#1A0833] text-[11px] font-black">🎤 افتح المايك</button>' +
            '<button id="room-speaker-btn" type="button" onclick="toggleRoomSpeaker()" class="px-2.5 py-1 rounded-xl bg-white/15 text-white text-[11px] font-black">🔊</button>' +
            '<button type="button" onclick="leaveRoomVoice(); closeRoomModal();" class="px-2.5 py-1 rounded-xl bg-red-600/85 text-white text-[11px] font-black">خروج</button>' +
          '</div>' +
        '</div>' +

        '<div class="p-3 flex-1 overflow-y-auto space-y-3">' +
          '<div class="bg-black/30 border border-[#FFD700]/35 rounded-2xl p-2.5 flex items-center justify-between">' +
            '<div onclick="inspectRoomHost(' + room.id + ')" class="cursor-pointer flex items-center gap-2 min-w-0">' +
              '<span class="text-2xl">' + ((room.host && room.host.av) || '👑') + '</span>' +
              '<div class="min-w-0">' +
                '<div class="text-xs font-black text-[#FFD700] truncate">مضيف الغرفة: ' + ((room.host && room.host.name) || 'المضيف') + '</div>' +
                '<div class="text-[10px] text-purple-200">💎 ألماس الغرفة: ' + Number(room.diamonds || 0).toLocaleString() + '</div>' +
              '</div>' +
            '</div>' +
            '<button type="button" onclick="openRoomGiftModal(' + room.id + ')" class="px-3 py-1.5 rounded-xl gold-gradient text-[#1A0833] text-xs font-black shrink-0">🎁 هدية</button>' +
          '</div>' +

          '<div class="bg-black/30 border border-purple-500/25 rounded-2xl p-2.5 space-y-1.5">' +
            '<div class="text-[11px] font-black text-[#FFD700]">👥 المتواجدون في الغرفة (اضغط لفتح البطاقة)</div>' +
            '<div id="room-members-list" class="flex flex-wrap gap-1.5"></div>' +
          '</div>' +

          '<div class="grid grid-cols-5 gap-2">' + micsHtml + '</div>' +

          '<div id="room-chat-list" class="space-y-1.5 max-h-48 overflow-y-auto bg-black/25 rounded-2xl p-2.5 border border-white/10"></div>' +
        '</div>' +

        '<div class="p-2.5 bg-black/55 border-t border-[#FFD700]/25 flex gap-2">' +
          '<input id="room-chat-inp" type="text" placeholder="اكتب رسالتك في الغرفة..." class="flex-1 bg-[#140426] border border-[#FFD700]/35 rounded-xl px-3 py-2 text-xs text-white outline-none" />' +
          '<button type="button" onclick="sendRoomChat(' + room.id + ')" class="px-4 py-2 rounded-xl gold-gradient text-[#1A0833] text-xs font-black">إرسال</button>' +
        '</div>' +
        '<div id="room-submodal-box"></div>' +
      '</div>';

    joinRoomVoiceChannel(room.id);

    var database = initFirestore();
    if (database) {
      messagesUnsubscribe = database.collection('rooms').doc(String(room.id))
        .collection('messages').orderBy('ts', 'asc').limit(60)
        .onSnapshot(function (snap) {
          snap.docChanges().forEach(function (ch) {
            if (ch.type === 'added') {
              var d = ch.doc.data() || {};
              appendRoomMessage(room.id, Object.assign({ _fromRemote: true }, d));
            }
          });
        }, function () {});
    }
  };

  window.closeRoomModal = function () {
    updatePresenceSafe('', '', false);
    window.leaveRoomVoice();
    if (typeof activeRoomUnsubscribe === 'function') { try { activeRoomUnsubscribe(); } catch (e) {} activeRoomUnsubscribe = null; }
    if (typeof messagesUnsubscribe === 'function') { try { messagesUnsubscribe(); } catch (e) {} messagesUnsubscribe = null; }
    activeRoomId = null;
    roomMembersMap = {};
    var modalBox = document.getElementById('modals-container');
    if (modalBox) modalBox.innerHTML = '';
  };

  window.openCreateRoom = function () {
    var modalBox = document.getElementById('modals-container');
    if (!modalBox) return;
    var themeOpts = ROOM_THEMES.map(function (t) {
      return '<option value="' + t.id + '">' + t.name + '</option>';
    }).join('');

    modalBox.innerHTML =
      '<div class="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4" onclick="if(event.target===this)closeRoomModal()">' +
        '<div class="royal-card w-full max-w-sm rounded-3xl p-4 space-y-3 border border-[#FFD700]/50">' +
          '<div class="text-sm font-black text-[#FFD700] text-center">🎙️ إنشاء غرفة صوتية جديدة</div>' +
          '<input id="new-room-title" type="text" placeholder="اسم الغرفة..." class="w-full bg-[#140426] border border-[#FFD700]/40 rounded-xl px-3 py-2 text-xs text-white outline-none" />' +
          '<select id="new-room-mics" class="w-full bg-[#140426] border border-[#FFD700]/40 rounded-xl px-3 py-2 text-xs text-white outline-none">' +
            '<option value="5">5 مايكات</option>' +
            '<option value="10" selected>10 مايكات</option>' +
            '<option value="15">15 مايك</option>' +
            '<option value="25">25 مايك</option>' +
          '</select>' +
          '<select id="new-room-theme" class="w-full bg-[#140426] border border-[#FFD700]/40 rounded-xl px-3 py-2 text-xs text-white outline-none">' + themeOpts + '</select>' +
          '<div class="grid grid-cols-2 gap-2">' +
            '<button type="button" onclick="createNewRoom()" class="py-2 rounded-xl gold-gradient text-[#1A0833] text-xs font-black">إنشاء ودخول 🚀</button>' +
            '<button type="button" onclick="closeRoomModal()" class="py-2 rounded-xl bg-white/10 text-xs font-bold">إلغاء</button>' +
          '</div>' +
        '</div>' +
      '</div>';
  };

  window.createNewRoom = function () {
    var titleInp = document.getElementById('new-room-title');
    var micsSel = document.getElementById('new-room-mics');
    var themeSel = document.getElementById('new-room-theme');
    var title = String((titleInp && titleInp.value) || '').trim() || 'غرفة حكاوي';
    var mics = parseInt((micsSel && micsSel.value) || '10', 10);
    var theme = String((themeSel && themeSel.value) || 'queen');
    var newId = Math.floor(2000 + Math.random() * 7999);

    var newRoom = {
      id: newId,
      title: title,
      isLocked: false,
      mics: mics,
      theme: theme,
      img: '',
      host: {
        id: (window.currentUser && window.currentUser.id) || String(newId),
        name: (window.currentUser && window.currentUser.name) || 'مضيف الغرفة',
        av: (window.currentUser && window.currentUser.av) || '👑',
        bio: (window.currentUser && window.currentUser.bio) || ('مضيف غرفة ' + title)
      },
      mutedUsers: [],
      bannedUsers: [],
      diamonds: 0
    };

    roomsState.push(newRoom);
    saveRoomsLocal();
    syncRoomToFirestore(newRoom);
    renderRoomsGrid();
    openRoomModal(newId);
  };

  window.initRooms = function () {
    roomsState = loadRoomsLocal();
    renderRoomsGrid();

    var database = initFirestore();
    if (database && !roomsUnsubscribe) {
      roomsUnsubscribe = database.collection('rooms').onSnapshot(function (snap) {
        if (!snap || snap.empty) {
          DEFAULT_ROOMS.forEach(function (dr) { syncRoomToFirestore(dr); });
          return;
        }
        var mapById = {};
        roomsState.forEach(function (r) { mapById[Number(r.id)] = r; });

        snap.forEach(function (doc) {
          var d = doc.data() || {};
          var rid = Number(d.id || doc.id);
          if (!rid) return;
          if (rid === 1001) {
            rid = ADMIN_ROOM_ID;
            d.id = ADMIN_ROOM_ID;
            d.title = d.title || 'غرفة الإدارة';
            d.pinned = true;
          }
          mapById[rid] = Object.assign({}, mapById[rid] || {}, d, { id: rid });
        });

        roomsState = Object.keys(mapById).map(function (k) { return mapById[k]; });
        saveRoomsLocal();
        renderRoomsGrid();
      }, function () {});
    }
  };

  window.addEventListener('beforeunload', function () {
    updatePresenceSafe('', '', false);
    window.leaveRoomVoice();
  });

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', window.initRooms);
  } else {
    window.initRooms();
  }
})();
