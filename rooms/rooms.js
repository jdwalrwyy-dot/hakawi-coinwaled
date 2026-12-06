(function () {
  var ROOMS_STORAGE_KEY = 'hikawi_queen_rooms_v3';
  var REPORTS_STORAGE_KEY = 'hikawi_queen_reports_v1';
  var BIG_GIFT_THRESHOLD = 250;
  var DAILY_SUBDOMAIN = 'hikawi-queen';
  var DAILY_SDK_URL = 'https://unpkg.com/@daily-co/daily-js';
  var HIKAWI_ADMIN_EMAILS = ['jdwalrwyy@gmail.com', 'waledwwwz41@gmail.com'];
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
  var adminAutoEnterHandled = false;

  // حالة اتصال الصوت الحقيقي عبر Daily
  var roomDailyCall = null;
  var roomDailyConnected = false;
  var roomDailyJoining = false;
  var roomDailyStatus = '';
  var roomRemoteAudioEls = {};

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

  var ROOM_BANNERS = [
    {
      badge: 'إعلان ملكي',
      title: 'سهرات حكاوي كوين الصوتية',
      subtitle: 'افتح غرفتك واجمع أصحابك على المايك من 5 لـ 25 مايك',
      cta: 'غرفتي',
      action: 'my_room',
      icon: '👑'
    },
    {
      badge: 'هدايا وألماس',
      title: 'أرسل هداياك وتصدّر تارجت الألماس',
      subtitle: 'كل هدية بتخصم كوينزك فوراً وتسجل ألماس للمضيف والوكيل',
      cta: 'تصفح الغرف',
      action: 'rooms',
      icon: '💎'
    },
    {
      badge: 'رصيد الكوينز',
      title: 'اشحن كوينزك وادعم حبايبك',
      subtitle: 'اضغط على عداد الكوينز في الأعلى لشحن رصيدك فوراً',
      cta: 'شحن الكوينز',
      action: 'coins',
      icon: '🪙'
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
  var bannerIndex = 0;
  var bannerTimer = null;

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

  function recordDiamondsAndCoins(giftPrice, recipientId, roomId) {
    var price = Math.max(0, Number(giftPrice || 0));
    if (!price) return;

    var curCoins = Math.max(0, Number((window.currentUser && window.currentUser.coins) || 0));
    var nextCoins = Math.max(0, curCoins - price);

    if (typeof window.setHikawiCoins === 'function') {
      window.setHikawiCoins(nextCoins);
    } else if (window.currentUser) {
      window.currentUser.coins = nextCoins;
      window.currentUser._coinUpdatedAt = Date.now();
      if (typeof window.saveUserState === 'function') {
        window.saveUserState(false);
      }
      if (typeof window.syncUserUI === 'function') {
        window.syncUserUI();
      }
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

  function getThemeObj(themeId) {
    return ROOM_THEMES.find(function (t) { return t.id === themeId; }) || ROOM_THEMES[0];
  }

  function getActiveRoom() {
    return roomsState.find(function (r) { return Number(r.id) === Number(activeRoomId); }) || null;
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

    closeRoomModal();
  };

  function renderGiftModalContent() {
    var modalBox = document.getElementById('modals-container');
    if (!modalBox || !activeRoomId) return;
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

    modalBox.innerHTML =
      '<div class="fixed inset-0 z-50 bg-black/80 flex items-end justify-center p-3" onclick="if(event.target===this)closeRoomModal()">' +
        '<div class="royal-card w-full max-w-md rounded-3xl p-4 space-y-3 border border-[#FFD700]/50">' +
          '<div class="flex items-center justify-between">' +
            '<span class="text-sm font-black text-[#FFD700]">🎁 إرسال هدية وألماس</span>' +
            '<button type="button" onclick="closeRoomModal()" class="text-xs px-2.5 py-1 rounded-xl bg-white/10">إغلاق ✕</button>' +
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

  window.closeRoomModal = function () {
    var modalBox = document.getElementById('modals-container');
    if (modalBox) modalBox.innerHTML = '';
  };

  function ensureDailyScript(cb) {
    if (window.DailyIframe) {
      if (typeof cb === 'function') cb();
      return;
    }
    var existing = document.getElementById('daily-js-sdk');
    if (existing) {
      existing.addEventListener('load', function () { if (typeof cb === 'function') cb(); }, { once: true });
      return;
    }
    var s = document.createElement('script');
    s.id = 'daily-js-sdk';
    s.src = DAILY_SDK_URL;
    s.async = true;
    s.onload = function () { if (typeof cb === 'function') cb(); };
    s.onerror = function () { if (typeof cb === 'function') cb(); };
    document.head.appendChild(s);
  }

  function updateVoiceStatusLabel() {
    var el = document.getElementById('room-voice-status');
    if (!el) return;
    if (roomDailyJoining) {
      el.innerText = '⏳ جاري الاتصال الصوتي...';
    } else if (roomDailyConnected) {
      el.innerText = '🎙️ الصوت متصل عبر Daily';
    } else if (roomDailyStatus) {
      el.innerText = roomDailyStatus;
    } else {
      el.innerText = '🔇 الصوت غير متصل';
    }
  }

  window.connectRoomVoice = function (roomId) {
    if (roomDailyJoining || roomDailyConnected) return;
    roomDailyJoining = true;
    updateVoiceStatusLabel();

    ensureDailyScript(function () {
      if (!window.DailyIframe) {
        roomDailyJoining = false;
        roomDailyStatus = '⚠️ تعذر تحميل مكتبة الصوت';
        updateVoiceStatusLabel();
        return;
      }
      try {
        if (!roomDailyCall) {
          roomDailyCall = window.DailyIframe.createCallObject({
            audioSource: true,
            videoSource: false
          });
          roomDailyCall.on('joined-meeting', function () {
            roomDailyJoining = false;
            roomDailyConnected = true;
            roomDailyStatus = '🎙️ متصل بالغرفة الصوتية';
            updateVoiceStatusLabel();
          });
          roomDailyCall.on('left-meeting', function () {
            roomDailyJoining = false;
            roomDailyConnected = false;
            roomDailyStatus = '🔇 تم الخروج من الصوت';
            updateVoiceStatusLabel();
          });
          roomDailyCall.on('error', function () {
            roomDailyJoining = false;
            roomDailyConnected = false;
            roomDailyStatus = '⚠️ راجع إعدادات غرفة Daily';
            updateVoiceStatusLabel();
          });
        }
        var roomUrl = 'https://' + DAILY_SUBDOMAIN + '.daily.co/hikawi-room-' + String(roomId || ADMIN_ROOM_ID);
        roomDailyCall.join({ url: roomUrl, startVideoOff: true, startAudioOff: false }).catch(function () {
          roomDailyJoining = false;
          roomDailyConnected = false;
          roomDailyStatus = '🔇 غرفة الصوت قيد التجهيز';
          updateVoiceStatusLabel();
        });
      } catch (e) {
        roomDailyJoining = false;
        roomDailyStatus = '🔇 وضع الاستماع المحلي';
        updateVoiceStatusLabel();
      }
    });
  };

  window.leaveRoomVoice = function () {
    roomDailyJoining = false;
    roomDailyConnected = false;
    roomDailyStatus = '';
    if (roomDailyCall) {
      try {
        roomDailyCall.leave().catch(function () {});
        roomDailyCall.destroy();
      } catch (e) {}
      roomDailyCall = null;
    }
    Object.keys(roomRemoteAudioEls).forEach(function (k) {
      try { roomRemoteAudioEls[k].remove(); } catch (e) {}
    });
    roomRemoteAudioEls = {};
    updateVoiceStatusLabel();
  };

  window.openRoomModal = function (roomId) {
    var idNum = Number(roomId || ADMIN_ROOM_ID);
    var room = roomsState.find(function (r) { return Number(r.id) === idNum; });
    if (!room) {
      room = DEFAULT_ROOMS[0];
    }
    activeRoomId = Number(room.id);
    renderedMessageIds = {};
    var theme = getThemeObj(room.theme);
    var micCount = Math.max(5, Math.min(25, Number(room.mics || 10)));

    var micsHtml = '';
    for (var i = 1; i <= micCount; i++) {
      micsHtml +=
        '<div class="bg-black/35 border border-[#FFD700]/30 rounded-2xl p-2 text-center">' +
          '<div class="w-8 h-8 mx-auto rounded-full bg-[#240944] border border-[#FFD700]/40 flex items-center justify-center text-sm">🎙️</div>' +
          '<div class="text-[9px] text-purple-200 mt-1 truncate">مايك ' + i + '</div>' +
        '</div>';
    }

    var modalBox = document.getElementById('modals-container');
    if (!modalBox) return;

    modalBox.innerHTML =
      '<div class="fixed inset-0 z-50 bg-gradient-to-b ' + theme.bg + ' flex flex-col">' +
        '<div class="px-3 py-2.5 bg-black/45 border-b border-[#FFD700]/30 flex items-center justify-between">' +
          '<div>' +
            '<div class="text-sm font-black text-[#FFD700]">' + (room.title || 'غرفة صوتية') + ' <span class="text-[10px] text-purple-200">(ID: ' + room.id + ')</span></div>' +
            '<div id="room-voice-status" class="text-[10px] text-emerald-300">🔇 جاهز للاتصال الصوتي</div>' +
          '</div>' +
          '<div class="flex items-center gap-1.5">' +
            '<button type="button" onclick="connectRoomVoice(' + room.id + ')" class="px-2.5 py-1 rounded-xl bg-emerald-600 text-white text-[11px] font-black">🎙️ مايك</button>' +
            '<button type="button" onclick="leaveRoomVoice(); closeRoomModal();" class="px-2.5 py-1 rounded-xl bg-red-600/85 text-white text-[11px] font-black">خروج</button>' +
          '</div>' +
        '</div>' +

        '<div class="p-3 flex-1 overflow-y-auto space-y-3">' +
          '<div class="bg-black/30 border border-[#FFD700]/35 rounded-2xl p-2.5 flex items-center justify-between">' +
            '<div class="flex items-center gap-2">' +
              '<span class="text-2xl">' + ((room.host && room.host.av) || '👑') + '</span>' +
              '<div>' +
                '<div class="text-xs font-black text-[#FFD700]">مضيف الغرفة: ' + ((room.host && room.host.name) || 'المضيف') + '</div>' +
                '<div class="text-[10px] text-purple-200">💎 ألماس الغرفة: ' + Number(room.diamonds || 0).toLocaleString() + '</div>' +
              '</div>' +
            '</div>' +
            '<button type="button" onclick="openRoomGiftModal(' + room.id + ')" class="px-3 py-1.5 rounded-xl gold-gradient text-[#1A0833] text-xs font-black">🎁 هدية</button>' +
          '</div>' +

          '<div class="grid grid-cols-5 gap-2">' + micsHtml + '</div>' +

          '<div id="room-chat-list" class="space-y-1.5 max-h-48 overflow-y-auto bg-black/25 rounded-2xl p-2.5 border border-white/10"></div>' +
        '</div>' +

        '<div class="p-2.5 bg-black/55 border-t border-[#FFD700]/25 flex gap-2">' +
          '<input id="room-chat-inp" type="text" placeholder="اكتب رسالتك في الغرفة..." class="flex-1 bg-[#140426] border border-[#FFD700]/35 rounded-xl px-3 py-2 text-xs text-white outline-none" />' +
          '<button type="button" onclick="sendRoomChat(' + room.id + ')" class="px-4 py-2 rounded-xl gold-gradient text-[#1A0833] text-xs font-
