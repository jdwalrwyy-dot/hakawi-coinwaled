(function () {
  var ROOMS_STORAGE_KEY = 'hikawi_queen_rooms_v3';
  var REPORTS_STORAGE_KEY = 'hikawi_queen_reports_v1';
  var BIG_GIFT_THRESHOLD = 250;
  var DAILY_SUBDOMAIN = 'hikawi-queen';
  var DAILY_SDK_URL = 'https://unpkg.com/@daily-co/daily-js';

  var FIREBASE_CONFIG = {
    apiKey: "AIzaSyD-gSaq6GTuHeVUO-ZVLT3q8O-zPMouRtU",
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
    { id: 1001, title: 'غرفة الإدارة', pinned: true, mics: 10, theme: 'queen', img: 'welcome.png', host: { id: 'host_1001', name: 'الملكة حكاوي', av: '👸' }, mutedUsers: [], bannedUsers: [] },
    { id: 1002, title: 'سهرة الصعيد والجدعان', mics: 15, theme: 'gold', img: '', host: { id: 'host_1002', name: 'أبو الفوارس', av: '🦁' }, mutedUsers: [], bannedUsers: [] },
    { id: 1003, title: 'مجلس الملوك VIP', mics: 5, theme: 'crimson', img: '', host: { id: 'host_1003', name: 'كابتن مصر', av: '🦅' }, mutedUsers: [], bannedUsers: [] },
    { id: 1004, title: 'سهرة النجوم 25 مايك', mics: 25, theme: 'neon', img: '', host: { id: 'host_1004', name: 'نور الهدى', av: '🦋' }, mutedUsers: [], bannedUsers: [] },
    { id: 1005, title: 'قعدة القرين والشرقية', mics: 10, theme: 'emerald', img: '', host: { id: 'host_1005', name: 'وليد الصعيدي', av: '👑' }, mutedUsers: [], bannedUsers: [] },
    { id: 1006, title: 'ليلة الطرب والمواويل', mics: 10, theme: 'blue', img: '', host: { id: 'host_1006', name: 'صوت الليل', av: '🎙️' }, mutedUsers: [], bannedUsers: [] }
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
      badge: 'هدايا ومنافسات',
      title: 'أرسل هداياك وتصدّر الشريط الذهبي',
      subtitle: 'الهدايا الكبرى بتظهر في الشريط المتحرك وتولّع أجواء الغرفة',
      cta: 'تصفح الغرف',
      action: 'rooms',
      icon: '🎁'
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

  var REPORT_REASONS = [
    'محتوى غير لائق أو مخالف',
    'إزعاج أو سبام مستمر',
    'إساءة أو مضايقة',
    'احتيال أو انتحال شخصية',
    'سبب آخر'
  ];

  var roomsArr = [];
  var activeRoom = null;
  var roomMics = [];
  var micMuted = false;
  var selectedGiftIdx = 0;
  var giftTarget = { type: 'host', idx: 0, label: '👑 المضيف' };
  var inspectedMicIdx = null;
  var reportContext = null;
  var roomObserverAttached = false;
  var marqueeTimer = null;
  var adBannerIdx = 0;
  var adBannerTimer = null;

  function esc(s) {
    return String(s || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function getUser() {
    if (window.currentUser && window.currentUser.name) {
      return window.currentUser;
    }
    window.currentUser = { id: '809764', name: 'وليد', av: '👑', coins: 0 };
    return window.currentUser;
  }

  function samePerson(a, b) {
    if (!a || !b) return false;
    if (a.id && b.id && String(a.id) === String(b.id)) return true;
    if (a.name && b.name && String(a.name).trim() === String(b.name).trim()) return true;
    return false;
  }

  function isRoomOwner(room) {
    var u = getUser();
    if (!room || !room.host) return false;
    return samePerson(room.host, u);
  }

  function ensureModerationArrays(room) {
    if (!room) return;
    if (!Array.isArray(room.mutedUsers)) room.mutedUsers = [];
    if (!Array.isArray(room.bannedUsers)) room.bannedUsers = [];
  }

  function isUserMutedInRoom(room, targetUser) {
    if (!room || !targetUser) return false;
    ensureModerationArrays(room);
    return room.mutedUsers.some(function (m) {
      return samePerson(m, targetUser);
    });
  }

  function isUserBannedFromRoom(room, targetUser) {
    if (!room || !targetUser) return false;
    ensureModerationArrays(room);
    return room.bannedUsers.some(function (b) {
      return samePerson(b, targetUser);
    });
  }

  function isUserOnAnyMic() {
    var u = getUser();
    return Array.isArray(roomMics) && roomMics.some(function (s) {
      return s && s.user && samePerson(s.user, u);
    });
  }

  function loadRoomDailySdk() {
    return new Promise(function (resolve, reject) {
      if (window.DailyIframe) {
        resolve(window.DailyIframe);
        return;
      }
      var existing = document.getElementById('daily-js-sdk');
      if (existing) {
        existing.addEventListener('load', function () {
          window.DailyIframe ? resolve(window.DailyIframe) : reject(new Error('DailyIframe unavailable'));
        });
        existing.addEventListener('error', function () {
          reject(new Error('Failed to load Daily SDK'));
        });
        return;
      }
      var sc = document.createElement('script');
      sc.id = 'daily-js-sdk';
      sc.src = DAILY_SDK_URL;
      sc.async = true;
      sc.onload = function () {
        window.DailyIframe ? resolve(window.DailyIframe) : reject(new Error('DailyIframe unavailable'));
      };
      sc.onerror = function () {
        reject(new Error('Failed to load Daily SDK'));
      };
      document.head.appendChild(sc);
    });
  }

  function clearRoomRemoteAudio() {
    Object.keys(roomRemoteAudioEls).forEach(function (pid) {
      var el = roomRemoteAudioEls[pid];
      if (el) {
        el.srcObject = null;
        if (el.parentNode) el.parentNode.removeChild(el);
      }
    });
    roomRemoteAudioEls = {};
  }

  function updateRoomVoiceStatusUI() {
    var bar = document.getElementById('room-voice-status');
    if (!bar || !activeRoom) return;
    var u = getUser();
    var mutedByHost = isUserMutedInRoom(activeRoom, u);
    var onMic = isUserOnAnyMic();

    if (mutedByHost) {
      bar.innerText = '🔇 تم كتم صوتك من صاحب الغرفة';
      bar.className = 'relative z-10 px-3 py-1 bg-red-950/85 border-b border-red-400/40 text-[10px] font-black text-red-200 text-center shrink-0';
      return;
    }

    if (roomDailyJoining) {
      bar.innerText = '⏳ جاري ربط الصوت المباشر (Daily)...';
      bar.className = 'relative z-10 px-3 py-1 bg-[#240947] border-b border-[#FFD700]/25 text-[10px] font-bold text-amber-300 text-center shrink-0';
      return;
    }

    if (roomDailyConnected) {
      if (onMic && !micMuted) {
        bar.innerText = '🎙️ أنت على المايك الآن — صوتك مسموع للغرفة عبر Daily';
        bar.className = 'relative z-10 px-3 py-1 bg-emerald-950/85 border-b border-emerald-400/40 text-[10px] font-black text-emerald-200 text-center shrink-0';
      } else if (onMic && micMuted) {
        bar.innerText = '🔇 أنت على المايك (المايك مكتوم حالياً)';
        bar.className = 'relative z-10 px-3 py-1 bg-amber-950/80 border-b border-amber-400/35 text-[10px] font-bold text-amber-200 text-center shrink-0';
      } else {
        bar.innerText = '🎧 متصل صوتياً بالروم — اضغط على مايك فارغ للتحدث';
        bar.className = 'relative z-10 px-3 py-1 bg-[#1D0738] border-b border-[#FFD700]/25 text-[10px] font-bold text-[#FFD700] text-center shrink-0';
      }
      return;
    }

    bar.innerText = roomDailyStatus || '🔊 غرفة صوتية جاهزة';
    bar.className = 'relative z-10 px-3 py-1 bg-[#1A0633] border-b border-purple-500/20 text-[10px] text-purple-200/80 text-center shrink-0';
  }

  async function syncRoomLocalMicWithDaily() {
    var u = getUser();
    var mutedByHost = activeRoom ? isUserMutedInRoom(activeRoom, u) : false;
    var shouldTransmit = isUserOnAnyMic() && !micMuted && !mutedByHost;
    updateRoomVoiceStatusUI();
    if (!roomDailyCall || !roomDailyConnected) return;
    try {
      await roomDailyCall.setLocalAudio(shouldTransmit);
    } catch (e) {
      console.warn('setLocalAudio error:', e);
    }
  }

  async function joinDailyForAudioRoom(room) {
    if (!room || roomDailyJoining) return;
    roomDailyJoining = true;
    roomDailyConnected = false;
    roomDailyStatus = 'جاري الاتصال بغرفة الصوت...';
    updateRoomVoiceStatusUI();

    try {
      var DailyIframe = await loadRoomDailySdk();
      if (roomDailyCall) {
        try { await roomDailyCall.leave(); } catch (e) {}
        try { await roomDailyCall.destroy(); } catch (e) {}
        roomDailyCall = null;
      }

      var u = getUser();
      var safeRoomSlug = 'hikawi-room-' + String(room.id).replace(/[^a-zA-Z0-9_-]/g, '');
      var roomUrl = 'https://' + DAILY_SUBDOMAIN + '.daily.co/' + safeRoomSlug;
      var startWithMic = isUserOnAnyMic() && !micMuted && !isUserMutedInRoom(room, u);

      roomDailyCall = DailyIframe.createCallObject({
        audioSource: startWithMic,
        videoSource: false
      });

      roomDailyCall.on('joined-meeting', function () {
        roomDailyJoining = false;
        roomDailyConnected = true;
        roomDailyStatus = 'متصل صوتياً عبر Daily';
        syncRoomLocalMicWithDaily();
      });

      roomDailyCall.on('track-started', function (ev) {
        if (!ev || !ev.participant || ev.participant.local || !ev.track || ev.track.kind !== 'audio') return;
        var pid = ev.participant.session_id || 'peer';
        var audioEl = roomRemoteAudioEls[pid];
        if (!audioEl) {
          audioEl = document.createElement('audio');
          audioEl.autoplay = true;
          audioEl.playsInline = true;
          document.body.appendChild(audioEl);
          roomRemoteAudioEls[pid] = audioEl;
        }
        audioEl.srcObject = new MediaStream([ev.track]);
        audioEl.play().catch(function () {});
      });

      roomDailyCall.on('track-stopped', function (ev) {
        if (!ev || !ev.participant || !ev.track || ev.track.kind !== 'audio') return;
        var pid = ev.participant.session_id;
        var audioEl = roomRemoteAudioEls[pid];
        if (audioEl) {
          audioEl.srcObject = null;
          if (audioEl.parentNode) audioEl.parentNode.removeChild(audioEl);
          delete roomRemoteAudioEls[pid];
        }
      });

      roomDailyCall.on('participant-left', function (ev) {
        if (!ev || !ev.participant) return;
        var pid = ev.participant.session_id;
        var audioEl = roomRemoteAudioEls[pid];
        if (audioEl) {
          audioEl.srcObject = null;
          if (audioEl.parentNode) audioEl.parentNode.removeChild(audioEl);
          delete roomRemoteAudioEls[pid];
        }
      });

      roomDailyCall.on('left-meeting', function () {
        roomDailyConnected = false;
        roomDailyJoining = false;
        clearRoomRemoteAudio();
        updateRoomVoiceStatusUI();
      });

      roomDailyCall.on('error', function (err) {
        roomDailyJoining = false;
        roomDailyConnected = false;
        roomDailyStatus = 'وضع الروم نشط (تأكد من إذن المايكروفون أو إعداد الغرفة في Daily)';
        updateRoomVoiceStatusUI();
        console.warn('Room Daily error:', err);
      });

      await roomDailyCall.join({
        url: roomUrl,
        userName: (u.av ? u.av + ' ' : '') + (u.name || 'عضو')
      });
    } catch (err) {
      roomDailyJoining = false;
      roomDailyConnected = false;
      roomDailyStatus = 'وضع الروم نشط (تعذر فتح صوت Daily حالياً)';
      updateRoomVoiceStatusUI();
      console.warn('joinDailyForAudioRoom error:', err);
    }
  }

  function leaveDailyForAudioRoom() {
    clearRoomRemoteAudio();
    roomDailyConnected = false;
    roomDailyJoining = false;
    roomDailyStatus = '';
    var instance = roomDailyCall;
    roomDailyCall = null;
    if (instance) {
      instance.leave().catch(function () {}).finally(function () {
        instance.destroy().catch(function () {});
      });
    }
  }

  function isAdminRoom(r) {
    return !!(r && (r.pinned || Number(r.id) === 1001 || r.img === 'welcome.png'));
  }

  function normalizeRoomsOrder(list) {
    var arr = Array.isArray(list) ? list.slice() : [];
    var adminIdx = arr.findIndex(isAdminRoom);
    var adminRoom;

    if (adminIdx !== -1) {
      adminRoom = arr.splice(adminIdx, 1)[0];
      adminRoom.title = 'غرفة الإدارة';
      adminRoom.pinned = true;
      if (!adminRoom.img) adminRoom.img = 'welcome.png';
    } else {
      adminRoom = JSON.parse(JSON.stringify(DEFAULT_ROOMS[0]));
    }

    ensureModerationArrays(adminRoom);
    arr.forEach(ensureModerationArrays);
    arr.unshift(adminRoom);
    return arr;
  }

  function buildMicsArray(count, existingList) {
    var total = Number(count) || 10;
    var old = Array.isArray(existingList) ? existingList : [];
    return Array.from({ length: total }, function (_, i) {
      var prev = old[i];
      return {
        idx: i + 1,
        user: prev && prev.user ? prev.user : null
      };
    });
  }

  function getUserOwnedRoom() {
    var u = getUser();
    if (!roomsArr.length) loadRoomsLocal();
    return roomsArr.find(function (r) {
      return !isAdminRoom(r) && r.host && samePerson(r.host, u);
    }) || null;
  }

  function loadRoomsLocal() {
    try {
      var raw = localStorage.getItem(ROOMS_STORAGE_KEY);
      if (raw) {
        var parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length) {
          roomsArr = normalizeRoomsOrder(parsed);
          saveRoomsLocal();
          return;
        }
      }
    } catch (e) {}
    roomsArr = normalizeRoomsOrder(JSON.parse(JSON.stringify(DEFAULT_ROOMS)));
    saveRoomsLocal();
  }

  function saveRoomsLocal() {
    try {
      roomsArr = normalizeRoomsOrder(roomsArr);
      localStorage.setItem(ROOMS_STORAGE_KEY, JSON.stringify(roomsArr));
    } catch (e) {}
  }

  function syncRoomToFirestore(room) {
    var firestore = initFirestore();
    if (!firestore || !room || !room.id) return;
    ensureModerationArrays(room);
    var docData = {
      id: Number(room.id),
      title: room.title || 'غرفة صوتية',
      pinned: !!isAdminRoom(room),
      mics: Number(room.mics || 10),
      theme: room.theme || 'queen',
      img: room.img || '',
      host: room.host || { id: 'host', name: 'مضيف', av: '👑' },
      micSlots: Array.isArray(room.micSlots) ? room.micSlots : buildMicsArray(room.mics || 10, []),
      mutedUsers: room.mutedUsers,
      bannedUsers: room.bannedUsers,
      updatedAt: Date.now()
    };
    firestore.collection('rooms').doc(String(room.id)).set(docData, { merge: true }).catch(function (err) {
      console.error('Firestore room sync error:', err);
    });
  }

  function subscribeToFirestoreRooms() {
    var firestore = initFirestore();
    if (!firestore || roomsUnsubscribe) return;

    roomsUnsubscribe = firestore.collection('rooms').onSnapshot(function (snapshot) {
      if (snapshot.empty) {
        var seedList = normalizeRoomsOrder(JSON.parse(JSON.stringify(DEFAULT_ROOMS)));
        seedList.forEach(function (r) {
          r.micSlots = buildMicsArray(r.mics || 10, []);
          syncRoomToFirestore(r);
        });
        roomsArr = seedList;
        saveRoomsLocal();
        window.renderRoomsGrid();
        return;
      }

      var fetched = [];
      snapshot.forEach(function (doc) {
        var data = doc.data();
        if (data && data.id) {
          ensureModerationArrays(data);
          fetched.push(data);
        }
      });

      fetched.sort(function (a, b) {
        return Number(b.updatedAt || 0) - Number(a.updatedAt || 0);
      });

      roomsArr = normalizeRoomsOrder(fetched);
      saveRoomsLocal();
      window.renderRoomsGrid();
    }, function (err) {
      console.error('Firestore rooms listener error:', err);
    });
  }

  function subscribeToActiveRoom(roomId) {
    if (activeRoomUnsubscribe) {
      activeRoomUnsubscribe();
      activeRoomUnsubscribe = null;
    }
    if (messagesUnsubscribe) {
      messagesUnsubscribe();
      messagesUnsubscribe = null;
    }
    renderedMessageIds = {};

    var firestore = initFirestore();
    if (!firestore || !roomId) return;

    activeRoomUnsubscribe = firestore.collection('rooms').doc(String(roomId)).onSnapshot(function (doc) {
      if (!doc.exists || !activeRoom || Number(activeRoom.id) !== Number(roomId)) return;
      var data = doc.data();
      activeRoom.title = data.title || activeRoom.title;
      activeRoom.mics = Number(data.mics || activeRoom.mics || 10);
      activeRoom.theme = data.theme || activeRoom.theme || 'queen';
      activeRoom.img = data.img !== undefined ? data.img : activeRoom.img;
      activeRoom.host = data.host || activeRoom.host;
      activeRoom.mutedUsers = Array.isArray(data.mutedUsers) ? data.mutedUsers : [];
      activeRoom.bannedUsers = Array.isArray(data.bannedUsers) ? data.bannedUsers : [];

      var currentUser = getUser();
      if (!isRoomOwner(activeRoom) && isUserBannedFromRoom(activeRoom, currentUser)) {
        alert('تم طردك من هذه الغرفة بواسطة صاحب الغرفة 🚫');
        window.leaveRoom();
        return;
      }

      var head = document.getElementById('r-head');
      var sub = document.getElementById('r-sub');
      if (head) head.innerText = activeRoom.title;
      if (sub) sub.innerText = 'ID: ' + activeRoom.id + ' • ' + activeRoom.mics + ' مايك';

      applyRoomTheme(activeRoom);

      if (Array.isArray(data.micSlots) && data.micSlots.length === activeRoom.mics) {
        roomMics = data.micSlots;
      } else {
        roomMics = buildMicsArray(activeRoom.mics, roomMics);
      }
      window.renderMics();
      syncRoomLocalMicWithDaily();
      refreshRoomSetModalIfOpen();
    });

    messagesUnsubscribe = firestore.collection('rooms').doc(String(roomId))
      .collection('messages')
      .orderBy('createdAt', 'asc')
      .limitToLast(30)
      .onSnapshot(function (snapshot) {
        var list = document.getElementById('chat-list');
        if (!list) return;

        snapshot.docChanges().forEach(function (change) {
          if (change.type !== 'added') return;
          var msgId = change.doc.id;
          if (renderedMessageIds[msgId]) return;
          renderedMessageIds[msgId] = true;

          var m = change.doc.data() || {};
          if (m.type === 'gift') {
            list.innerHTML += `<div class="text-[11px] bg-[#2D0E54]/85 border border-[#FFD700]/40 text-[#FFD700] rounded-xl px-2.5 py-1">🎁 ${esc(m.text)}</div>`;
          } else if (m.type === 'report') {
            list.innerHTML += `<div class="text-[11px] bg-red-950/60 border border-red-400/30 text-red-200 rounded-xl px-2.5 py-1">🚩 ${esc(m.text)}</div>`;
          } else if (m.type === 'mod') {
            list.innerHTML += `<div class="text-[11px] bg-amber-950/75 border border-amber-400/40 text-amber-200 rounded-xl px-2.5 py-1">🛡️ ${esc(m.text)}</div>`;
          } else {
            list.innerHTML += `<div class="text-[11px] bg-black/35 rounded-xl px-2.5 py-1"><span class="font-black text-[#FFD700]">${esc(m.senderName || 'عضو')}:</span> <span class="text-white">${esc(m.text)}</span></div>`;
          }
          list.scrollTop = list.scrollHeight;
        });
      });
  }

  function saveReportEntry(entry) {
    try {
      var raw = localStorage.getItem(REPORTS_STORAGE_KEY);
      var list = raw ? JSON.parse(raw) : [];
      if (!Array.isArray(list)) list = [];
      list.unshift(entry);
      localStorage.setItem(REPORTS_STORAGE_KEY, JSON.stringify(list.slice(0, 50)));
    } catch (e) {}

    var firestore = initFirestore();
    if (firestore) {
      firestore.collection('reports').doc(entry.id).set(entry).catch(function (err) {
        console.error('Firestore report save error:', err);
      });
    }
  }

  function ensureMarqueeStyles() {
    if (document.getElementById('hikawi-room-extra-style')) return;
    var st = document.createElement('style');
    st.id = 'hikawi-room-extra-style';
    st.innerHTML = `
      @keyframes hikawiMarqueeSlide {
        0% { transform: translateX(-110%); }
        100% { transform: translateX(110%); }
      }
      .hikawi-marquee-run {
        display: inline-flex;
        align-items: center;
        white-space: nowrap;
        animation: hikawiMarqueeSlide 6.5s linear 1;
      }
      @keyframes micPulseRing {
        0%, 100% { box-shadow: 0 0 0 0 rgba(255, 215, 0, 0.55); }
        50% { box-shadow: 0 0 0 6px rgba(255, 215, 0, 0); }
      }
      .mic-live-pulse {
        animation: micPulseRing 1.6s infinite;
      }
    `;
    document.head.appendChild(st);
  }

  function renderAdBannerHTML() {
    var item = ROOM_BANNERS[adBannerIdx] || ROOM_BANNERS[0];
    var myRoom = getUserOwnedRoom();
    var ctaLabel = item.action === 'my_room' ? (myRoom ? 'غرفتي' : '+ إنشاء غرفة') : item.cta;

    return `
      <div id="hikawi-rooms-ad-banner" class="mb-2.5">
        <div onclick="handleRoomBannerClick('${esc(item.action)}')" class="cursor-pointer rounded-2xl p-3 bg-gradient-to-r from-[#3B126B] via-[#240947] to-[#4A2508] border border-[#FFD700]/60 shadow-lg relative overflow-hidden active:scale-[0.99] transition">
          <div class="flex items-center justify-between gap-2.5">
            <div class="w-11 h-11 rounded-2xl bg-black/35 border border-[#FFD700]/50 flex items-center justify-center text-2xl shrink-0 shadow">
              ${esc(item.icon)}
            </div>
            <div class="flex-1 min-w-0">
              <div class="flex items-center gap-1.5 mb-0.5">
                <span class="px-2 py-0.5 rounded-full bg-[#FFD700] text-[#1A0833] text-[9px] font-black">${esc(item.badge)}</span>
                <span class="text-xs font-black text-white truncate">${esc(item.title)}</span>
              </div>
              <p class="text-[10px] text-purple-100/85 leading-4 line-clamp-2">${esc(item.subtitle)}</p>
            </div>
            <span class="px-2.5 py-1.5 rounded-xl gold-gradient text-[#1A0833] text-[10px] font-black shrink-0 shadow">
              ${esc(ctaLabel)}
            </span>
          </div>

          <div class="flex items-center justify-center gap-1.5 mt-2" onclick="event.stopPropagation()">
            ${ROOM_BANNERS.map(function (_, i) {
              var active = i === adBannerIdx;
              return `<button type="button" onclick="setRoomAdBanner(${i})" class="h-1.5 rounded-full transition-all ${active ? 'w-5 bg-[#FFD700]' : 'w-1.5 bg-white/30'}"></button>`;
            }).join('')}
          </div>
        </div>
      </div>
    `;
  }

  function updateRoomsActionButton() {
    var btn = document.getElementById('room-create-or-my-btn');
    if (!btn) return;
    var myRoom = getUserOwnedRoom();
    btn.innerText = myRoom ? '🏠 غرفتي' : '+ إنشاء غرفة';
  }

  function ensureRoomsSection() {
    var sec = document.getElementById('tab-rooms');
    if (!sec) return null;

    if (!document.getElementById('rooms-grid')) {
      sec.innerHTML = `
        <div id="rooms-ad-banner-slot"></div>
        <div class="flex justify-between items-center mb-2.5">
          <span class="text-xs font-black text-[#FFD700]">🎙️ الغرف الصوتية</span>
          <button id="room-create-or-my-btn" type="button" onclick="handleCreateOrMyRoom()" class="px-3.5 py-1.5 rounded-xl gold-gradient text-[#1A0833] text-xs font-black gold-glow">+ إنشاء غرفة</button>
        </div>
        <div id="rooms-grid" class="grid grid-cols-2 gap-2.5"></div>
      `;
    }

    var bannerSlot = document.getElementById('rooms-ad-banner-slot');
    if (bannerSlot) {
      bannerSlot.innerHTML = renderAdBannerHTML();
    }

    updateRoomsActionButton();
    return document.getElementById('rooms-grid');
  }

  window.setRoomAdBanner = function (idx) {
    adBannerIdx = idx % ROOM_BANNERS.length;
    var bannerSlot = document.getElementById('rooms-ad-banner-slot');
    if (bannerSlot) bannerSlot.innerHTML = renderAdBannerHTML();
  };

  window.handleRoomBannerClick = function (action) {
    if (action === 'my_room') {
      window.handleCreateOrMyRoom();
      return;
    }
    if (action === 'coins') {
      if (typeof window.openGooglePlayTopup === 'function') {
        window.openGooglePlayTopup();
      } else {
        alert('الشحن متاح من Google Play فقط 🔒');
      }
      return;
    }
    var grid = document.getElementById('rooms-grid');
    if (grid) grid.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  };

  function startAdBannerRotation() {
    if (adBannerTimer) clearInterval(adBannerTimer);
    adBannerTimer = setInterval(function () {
      var sec = document.getElementById('tab-rooms');
      if (sec && !sec.classList.contains('hidden')) {
        adBannerIdx = (adBannerIdx + 1) % ROOM_BANNERS.length;
        var bannerSlot = document.getElementById('rooms-ad-banner-slot');
        if (bannerSlot) bannerSlot.innerHTML = renderAdBannerHTML();
      }
    }, 4500);
  }

  function ensureRoomModals() {
    ensureMarqueeStyles();
    var box = document.getElementById('modals-container');
    if (!box) {
      box = document.createElement('div');
      box.id = 'modals-container';
      document.body.appendChild(box);
    }

    if (!document.getElementById('create-modal')) {
      var createEl = document.createElement('div');
      createEl.id = 'create-modal';
      createEl.className = 'hidden fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-4';
      createEl.innerHTML = `
        <div class="royal-card w-full max-w-sm rounded-3xl p-5 relative space-y-3">
          <button type="button" onclick="closeCreateRoom()" class="absolute top-3 left-4 text-purple-300 font-bold">✕</button>
          <h3 class="text-base font-black gold-text text-center">إنشاء غرفة صوتية</h3>
          <input id="r-title" type="text" placeholder="اسم الغرفة..." class="w-full bg-[#16062C] border border-[#F5B82E]/40 rounded-xl px-3 py-2 text-white text-sm outline-none" />
          <select id="r-mics" class="w-full bg-[#16062C] border border-[#F5B82E]/40 rounded-xl px-3 py-2 text-white text-xs">
            <option value="5">5 مايكات (صف واحد)</option>
            <option value="10" selected>10 مايكات (صفين × 5)</option>
            <option value="15">15 مايك (3 صفوف × 5)</option>
            <option value="20">20 مايك (4 صفوف × 5)</option>
            <option value="25">25 مايك (5 صفوف × 5)</option>
          </select>
          <button type="button" onclick="createNewRoom()" class="w-full py-2.5 rounded-xl gold-gradient text-[#1A0833] font-black text-sm">🚀 افتح الغرفة</button>
        </div>
      `;
      box.appendChild(createEl);
    }

    if (!document.getElementById('room-screen')) {
      var roomEl = document.createElement('div');
      roomEl.id = 'room-screen';
      roomEl.className = 'hidden fixed inset-0 z-50 w-full max-w-md mx-auto h-[100dvh] flex flex-col justify-between bg-gradient-to-b from-[#230945] via-[#130426] to-[#090212] overflow-hidden';
      roomEl.innerHTML = `
        <img id="room-bg-cover" src="" class="hidden absolute inset-0 w-full h-full object-cover opacity-20 pointer-events-none" />
        <div id="fly-layer" class="absolute inset-0 z-50 pointer-events-none overflow-hidden"></div>

        <div id="big-gift-marquee" class="hidden absolute top-12 inset-x-0 z-40 pointer-events-none overflow-hidden bg-gradient-to-r from-[#4A148C]/95 via-[#7B1FA2]/95 to-[#4A148C]/95 border-y border-[#FFD700] py-1.5 shadow-xl">
          <div id="marquee-track" class="hikawi-marquee-run text-xs font-black text-[#FFD700] px-4"></div>
        </div>

        <div id="gift-banner" class="hidden absolute top-20 inset-x-3 z-40 pointer-events-none flex justify-center">
          <div class="bg-[#2D0E54]/95 border border-[#FFD700] rounded-full px-4 py-1 text-[11px] font-black text-[#FFD700] shadow-lg" id="banner-txt"></div>
        </div>

        <div class="relative z-10 px-3 py-2 flex justify-between items-center border-b border-[#F5B82E]/20 bg-[#140526]/90 shrink-0">
          <div class="flex items-center gap-2 overflow-hidden">
            <img id="room-header-cover" src="welcome.png" onerror="this.style.display='none'" class="w-8 h-8 rounded-xl object-cover border border-[#FFD700] shrink-0" />
            <div class="overflow-hidden">
              <h2 id="r-head" class="text-xs font-black text-white truncate"></h2>
              <p id="r-sub" class="text-[10px] text-purple-300"></p>
            </div>
          </div>
          <div class="flex gap-1.5 shrink-0">
            <button type="button" onclick="openRoomReportModal()" title="إبلاغ عن الغرفة" class="px-2 h-8 rounded-full bg-amber-500/20 border border-amber-400/50 text-amber-200 text-[10px] font-black">🚩 بلاغ</button>
            <button type="button" onclick="openRoomSet()" class="w-8 h-8 rounded-full bg-[#2A0D4E] border border-[#FFD700]/40 text-xs">⚙️</button>
            <button type="button" onclick="leaveRoom()" class="w-8 h-8 rounded-full bg-red-500/20 text-red-300 font-bold text-xs">✕</button>
          </div>
        </div>

        <div id="room-voice-status" class="relative z-10 px-3 py-1 bg-[#1A0633] border-b border-purple-500/20 text-[10px] text-purple-200/80 text-center shrink-0">🔊 غرفة صوتية جاهزة</div>

        <div class="relative z-10 flex-1 px-2 pt-2 pb-1 flex flex-col items-center justify-start overflow-y-auto">
          <div id="host-slot" class="mb-2 flex flex-col items-center"></div>
          <div id="mics-grid" class="w-full grid grid-cols-5 gap-y-1.5 gap-x-1"></div>
        </div>

        <div id="mic-user-sheet" class="hidden absolute inset-x-3 bottom-16 z-30 bg-[#1B0736]/98 border border-[#FFD700]/60 rounded-2xl p-3 space-y-2 shadow-2xl">
          <div class="flex items-center justify-between border-b border-purple-500/25 pb-1.5">
            <span id="mic-sheet-title" class="text-xs font-black text-[#FFD700]"></span>
            <button type="button" onclick="closeMicUserSheet()" class="w-6 h-6 rounded-full bg-white/10 text-xs font-bold">✕</button>
          </div>
          <div id="mic-sheet-actions" class="grid grid-cols-2 gap-2"></div>
        </div>

        <div class="relative z-10 px-3 pb-1 shrink-0">
          <div id="chat-list" class="h-[52px] max-h-[52px] overflow-y-auto space-y-0.5 flex flex-col justify-end"></div>
        </div>

        <div class="relative z-20 px-3 py-2 bg-[#120424]/95 border-t border-[#F5B82E]/25 flex items-center gap-2 shrink-0">
          <form onsubmit="sendRoomChat(event)" class="flex-1 flex bg-[#230945] rounded-full px-3 py-1.5">
            <input id="chat-inp" type="text" placeholder="اكتب رسالة..." class="flex-1 bg-transparent text-white text-xs outline-none" />
            <button type="submit" class="text-[#FFD700] font-black text-xs">إرسال</button>
          </form>
          <button type="button" id="mute-btn" onclick="toggleMute()" class="w-9 h-9 rounded-full bg-[#230945]">🎙️</button>
          <button type="button" id="gift-btn" onclick="openGifts()" class="w-10 h-10 rounded-full gold-gradient text-[#1A0833] font-black">🎁</button>
        </div>

        <div id="report-modal" class="hidden absolute inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4">
          <div class="royal-card w-full max-w-sm rounded-3xl p-4 space-y-3 border border-[#FFD700]/60">
            <div class="flex items-center justify-between border-b border-purple-500/25 pb-2">
              <h3 id="report-modal-title" class="text-sm font-black text-[#FFD700]">🚩 إرسال بلاغ</h3>
              <button type="button" onclick="closeReportModal()" class="w-7 h-7 rounded-full bg-white/10 text-xs font-bold">✕</button>
            </div>
            <p id="report-target-info" class="text-[11px] text-purple-200"></p>
            <div class="space-y-1.5">
              <label class="block text-[11px] font-bold text-[#FFD700]">اختر سبب البلاغ:</label>
              <select id="report-reason-sel" class="w-full bg-[#140426] border border-[#FFD700]/40 rounded-xl px-3 py-2 text-xs text-white outline-none">
                ${REPORT_REASONS.map(function (r) {
                  return `<option value="${esc(r)}">${esc(r)}</option>`;
                }).join('')}
              </select>
            </div>
            <div>
              <label class="block text-[11px] font-bold text-[#FFD700] mb-1">تفاصيل إضافية (اختياري):</label>
              <input id="report-notes-inp" type="text" placeholder="اكتب ملاحظتك باختصار..." class="w-full bg-[#140426] border border-purple-500/35 rounded-xl px-3 py-2 text-xs text-white outline-none" />
            </div>
            <div class="flex gap-2 pt-1">
              <button type="button" onclick="submitRoomReport()" class="flex-1 py-2 rounded-xl bg-red-600 text-white text-xs font-black">تأكيد البلاغ</button>
              <button type="button" onclick="closeReportModal()" class="px-3.5 py-2 rounded-xl bg-white/10 text-purple-200 text-xs font-bold">إلغاء</button>
            </div>
          </div>
        </div>

        <div id="set-modal" class="hidden absolute inset-0 z-40 bg-black/85 backdrop-blur-sm flex items-end">
          <div class="w-full bg-gradient-to-b from-[#210940] to-[#110324] border-t-2 border-[#FFD700] rounded-t-3xl p-4 max-h-[85dvh] overflow-y-auto space-y-3.5">
            <div class="flex justify-between items-center border-b border-purple-500/20 pb-2">
              <h3 class="text-sm font-black gold-text">⚙️ إعدادات الغرفة</h3>
              <button type="button" onclick="closeRoomSet()" class="w-7 h-7 rounded-full bg-white/10 text-xs font-bold">✕</button>
            </div>
            <div>
              <label class="block text-[11px] font-bold text-[#FFD700] mb-1">اسم الغرفة:</label>
              <div class="flex gap-2">
                <input id="set-title" type="text" class="flex-1 bg-[#140426] border border-[#FFD700]/40 rounded-xl px-3 py-1.5 text-xs text-white outline-none" />
                <button type="button" onclick="saveRoomTitle()" class="px-3.5 py-1.5 rounded-xl gold-gradient text-[#1A0833] text-xs font-black">حفظ</button>
              </div>
            </div>
            <div>
              <label class="block text-[11px] font-bold text-[#FFD700] mb-1">عدد المايكات:</label>
              <div class="grid grid-cols-5 gap-1.5" id="set-mics-bar"></div>
            </div>
            <div>
              <label class="block text-[11px] font-bold text-[#FFD700] mb-1">لون وخلفية الغرفة:</label>
              <div class="grid grid-cols-3 gap-2" id="set-themes-grid"></div>
            </div>
            <div id="set-banned-section" class="space-y-1.5 pt-1 border-t border-purple-500/20">
              <label class="block text-[11px] font-bold text-[#FFD700]">🚫 المطرودون من الغرفة (فك الطرد):</label>
              <div id="set-banned-list" class="space-y-1.5"></div>
            </div>
          </div>
        </div>

        <div id="gift-modal" class="hidden absolute inset-x-0 bottom-0 z-30 bg-[#1A0633]/95 border-t-2 border-[#FFD700] rounded-t-2xl p-2.5 space-y-2">
          <div class="flex justify-between items-center gap-1 pb-1 border-b border-purple-500/20">
            <div id="target-bar" class="flex gap-1 overflow-x-auto"></div>
            <button type="button" onclick="closeGifts()" class="w-6 h-6 rounded-full bg-white/10 text-xs">✕</button>
          </div>
          <div id="gifts-box" class="grid grid-cols-4 gap-1.5"></div>
          <div class="flex gap-2 items-center">
            <span class="text-[11px] font-black text-[#FFD700]">🪙 <span id="g-coins"></span></span>
            <button type="button" onclick="sendGiftNow()" class="flex-1 py-2 rounded-full gold-gradient text-[#1A0833] font-black text-xs">رمي الهدية الآن 🚀</button>
          </div>
        </div>
      `;
      box.appendChild(roomEl);
    }
  }

  function attachObserver() {
    if (roomObserverAttached) return;
    var sec = document.getElementById('tab-rooms');
    if (!sec || typeof MutationObserver === 'undefined') return;
    var obs = new MutationObserver(function () {
      if (!sec.classList.contains('hidden')) {
        window.renderRoomsGrid();
      }
    });
    obs.observe(sec, { attributes: true, attributeFilter: ['class'] });
    roomObserverAttached = true;
  }

  function applyRoomTheme(room) {
    var screen = document.getElementById('room-screen');
    if (!screen) return;
    var th = ROOM_THEMES.find(function (x) { return x.id === room.theme; }) || ROOM_THEMES[0];
    ROOM_THEMES.forEach(function (item) {
      item.bg.split(' ').forEach(function (cls) { screen.classList.remove(cls); });
    });
    th.bg.split(' ').forEach(function (cls) { screen.classList.add(cls); });

    var bgCover = document.getElementById('room-bg-cover');
    if (bgCover) {
      if (room.img) {
        bgCover.src = room.img;
        bgCover.classList.remove('hidden');
      } else {
        bgCover.classList.add('hidden');
      }
    }
  }

  function triggerBigGiftMarquee(messageText) {
    var marqueeBox = document.getElementById('big-gift-marquee');
    var track = document.getElementById('marquee-track');
    if (!marqueeBox || !track) return;

    if (marqueeTimer) clearTimeout(marqueeTimer);
    track.classList.remove('hikawi-marquee-run');
    void track.offsetWidth;
    track.innerText = messageText;
    marqueeBox.classList.remove('hidden');
    track.classList.add('hikawi-marquee-run');

    marqueeTimer = setTimeout(function () {
      marqueeBox.classList.add('hidden');
      track.classList.remove('hikawi-marquee-run');
    }, 6600);
  }

  window.renderRoomsGrid = function () {
    try {
      if (!roomsArr.length) loadRoomsLocal();
      roomsArr = normalizeRoomsOrder(roomsArr);
      var grid = ensureRoomsSection();
      if (!grid) return;

      grid.innerHTML = roomsArr.map(function (r) {
        var pinnedAdmin = isAdminRoom(r);
        return `
          <div onclick="enterRoom(${r.id})" class="royal-card rounded-2xl overflow-hidden cursor-pointer active:scale-95 transition ${pinnedAdmin ? 'border border-[#FFD700]/75 shadow-lg' : ''}">
            <div class="h-24 relative bg-[#2A0D4E] flex items-center justify-center">
              ${r.img ? `<img src="${esc(r.img)}" class="w-full h-full object-cover object-top" onerror="this.style.display='none'" />` : `<span class="text-4xl">${esc((r.host && r.host.av) || '🎙️')}</span>`}
              ${pinnedAdmin ? `<span class="absolute top-1.5 right-1.5 bg-[#FFD700] text-[#1A0833] text-[9px] font-black px-2 py-0.5 rounded-full shadow">📌 مثبتة</span>` : ''}
              <span class="absolute bottom-1.5 left-1.5 bg-[#B026FF] text-[9px] font-bold px-2 py-0.5 rounded-full">🎙️ ${Number(r.mics || 10)}</span>
            </div>
            <div class="p-2 space-y-0.5">
              <h4 class="text-xs font-black truncate ${pinnedAdmin ? 'text-[#FFD700]' : ''}">${esc(r.title)}</h4>
              <p class="text-[10px] text-purple-300/80 truncate">${esc((r.host && r.host.name) || 'مضيف')}</p>
            </div>
          </div>
        `;
      }).join('');
    } catch (e) {
      console.error('renderRoomsGrid:', e);
    }
  };

  window.handleCreateOrMyRoom = function () {
    var existingRoom = getUserOwnedRoom();
    if (existingRoom) {
      window.enterRoom(existingRoom.id);
      return;
    }
    window.openCreateRoom();
  };

  window.openCreateRoom = function () {
    var existingRoom = getUserOwnedRoom();
    if (existingRoom) {
      window.enterRoom(existingRoom.id);
      return;
    }
    ensureRoomModals();
    var m = document.getElementById('create-modal');
    if (m) m.classList.remove('hidden');
  };

  window.closeCreateRoom = function () {
    var m = document.getElementById('create-modal');
    if (m) m.classList.add('hidden');
  };

  window.createNewRoom = function () {
    var existingRoom = getUserOwnedRoom();
    if (existingRoom) {
      window.closeCreateRoom();
      window.renderRoomsGrid();
      window.enterRoom(existingRoom.id);
      return;
    }

    var inp = document.getElementById('r-title');
    var sel = document.getElementById('r-mics');
    var title = inp ? inp.value.trim() : '';
    var mics = sel ? parseInt(sel.value, 10) : 10;
    if (!title) return alert('اكتب اسم الغرفة');

    var u = getUser();
    var nr = {
      id: Math.floor(2000 + Math.random() * 7000),
      title: title,
      mics: mics,
      theme: 'queen',
      img: '',
      host: { id: u.id, name: u.name, av: u.av || '👑' },
      micSlots: buildMicsArray(mics, []),
      mutedUsers: [],
      bannedUsers: []
    };

    roomsArr.splice(1, 0, nr);
    saveRoomsLocal();
    syncRoomToFirestore(nr);

    if (inp) inp.value = '';
    window.closeCreateRoom();
    window.renderRoomsGrid();
    window.enterRoom(nr.id);
  };

  window.enterRoom = function (roomId) {
    ensureRoomModals();
    var r = roomsArr.find(function (x) { return Number(x.id) === Number(roomId); });
    if (!r) return;

    ensureModerationArrays(r);
    var u = getUser();
    if (!isRoomOwner(r) && isUserBannedFromRoom(r, u)) {
      return alert('أنت مطرود من هذه الغرفة حالياً، يمكن لصاحب الغرفة فك الطرد من الإعدادات 🚫');
    }

    activeRoom = r;
    inspectedMicIdx = null;
    window.closeMicUserSheet();
    window.closeReportModal();

    roomMics = buildMicsArray(r.mics || 10, r.micSlots);
    giftTarget = { type: 'host', idx: 0, label: '👑 ' + ((r.host && r.host.name) || 'المضيف') };

    var head = document.getElementById('r-head');
    var sub = document.getElementById('r-sub');
    var chatList = document.getElementById('chat-list');

    if (head) head.innerText = r.title;
    if (sub) sub.innerText = 'ID: ' + r.id + ' • ' + (r.mics || 10) + ' مايك';
    if (chatList) {
      chatList.innerHTML = `<div class="text-[11px] text-purple-200 bg-black/30 rounded-xl px-2.5 py-1">مرحباً بكم في ${esc(r.title)} ✨</div>`;
    }

    applyRoomTheme(r);
    window.renderMics();
    subscribeToActiveRoom(r.id);

    var screen = document.getElementById('room-screen');
    if (screen) screen.classList.remove('hidden');

    joinDailyForAudioRoom(r);
  };

  window.leaveRoom = function () {
    if (activeRoom && Array.isArray(roomMics)) {
      var u = getUser();
      var changed = false;
      roomMics.forEach(function (s) {
        if (s && s.user && samePerson(s.user, u)) {
          s.user = null;
          changed = true;
        }
      });
      if (changed) {
        activeRoom.micSlots = roomMics;
        saveRoomsLocal();
        syncRoomToFirestore(activeRoom);
      }
    }

    if (activeRoomUnsubscribe) {
      activeRoomUnsubscribe();
      activeRoomUnsubscribe = null;
    }
    if (messagesUnsubscribe) {
      messagesUnsubscribe();
      messagesUnsubscribe = null;
    }

    leaveDailyForAudioRoom();

    activeRoom = null;
    inspectedMicIdx = null;
    window.closeMicUserSheet();
    window.closeReportModal();
    window.closeRoomSet();
    window.closeGifts();
    var screen = document.getElementById('room-screen');
    if (screen) screen.classList.add('hidden');
  };

  window.renderMics = function () {
    if (!activeRoom) return;
    var u = getUser();
    var hostBox = document.getElementById('host-slot');
    var grid = document.getElementById('mics-grid');
    var hostData = activeRoom.host || { id: 'host', name: 'المضيف', av: '👑' };

    if (hostBox) {
      hostBox.innerHTML = `
        <div id="slot-host" onclick="selectGiftTarget('host', 0, '👑 ${esc(hostData.name).replace(/'/g, '')}')" class="w-12 h-12 rounded-full bg-[#2A0D4E] border-2 border-[#FFD700] flex items-center justify-center text-2xl cursor-pointer shadow-lg mic-live-pulse">
          ${esc(hostData.av || '👑')}
        </div>
        <span class="text-[10px] font-black text-[#FFD700] mt-0.5">${esc(hostData.name)}</span>
      `;
    }

    if (grid) {
      grid.innerHTML = roomMics.map(function (s, idx) {
        var occupied = !!s.user;
        var isMe = occupied && samePerson(s.user, u);
        var mutedByHost = occupied && isUserMutedInRoom(activeRoom, s.user);
        var activePulse = occupied && !mutedByHost && !(isMe && micMuted) ? 'mic-live-pulse' : '';
        return `
          <div class="flex flex-col items-center relative">
            <div id="slot-${idx}" onclick="onMicClick(${idx})" class="w-10 h-10 rounded-full ${occupied ? 'bg-[#361163] border border-[#FFD700]' : 'bg-[#1D0838]/90 border border-purple-400/30'} ${activePulse} flex items-center justify-center text-base cursor-pointer active:scale-95 transition relative">
              ${occupied ? esc(s.user.av) : '🎙️'}
              ${mutedByHost ? `<span class="absolute -bottom-0.5 -right-0.5 w-4 h-4 rounded-full bg-red-600 text-[9px] flex items-center justify-center border border-white">🔇</span>` : ''}
            </div>
            <span class="text-[9px] text-purple-200 truncate max-w-[54px] mt-0.5">${occupied ? esc(s.user.name) + (isMe ? ' (أنت)' : '') : 'مايك ' + s.idx}</span>
          </div>
        `;
      }).join('');
    }
    updateRoomVoiceStatusUI();
  };

  window.onMicClick = function (idx) {
    var u = getUser();
    var s = roomMics[idx];
    if (!s || !activeRoom) return;

    if (!s.user) {
      if (!isRoomOwner(activeRoom) && isUserMutedInRoom(activeRoom, u)) {
        alert('أنت مكتوم من صاحب الغرفة حالياً 🔇');
      }
      roomMics.forEach(function (item) {
        if (item.user && samePerson(item.user, u)) item.user = null;
      });
      s.user = { id: u.id, name: u.name, av: u.av || '👑' };
      activeRoom.micSlots = roomMics;
      saveRoomsLocal();
      syncRoomToFirestore(activeRoom);

      inspectedMicIdx = null;
      window.closeMicUserSheet();
      window.selectGiftTarget('mic', idx, '🎙️ مايك ' + s.idx);
      window.renderMics();
      syncRoomLocalMicWithDaily();
      return;
    }

    if (samePerson(s.user, u)) {
      s.user = null;
      activeRoom.micSlots = roomMics;
      saveRoomsLocal();
      syncRoomToFirestore(activeRoom);

      inspectedMicIdx = null;
      window.closeMicUserSheet();
      window.renderMics();
      syncRoomLocalMicWithDaily();
      return;
    }

    openMicUserSheet(idx);
  };

  function openMicUserSheet(idx) {
    var s = roomMics[idx];
    if (!s || !s.user || !activeRoom) return;
    inspectedMicIdx = idx;

    var targetUser = s.user;
    var ownerMode = isRoomOwner(activeRoom) && !samePerson(targetUser, activeRoom.host);
    var alreadyMuted = isUserMutedInRoom(activeRoom, targetUser);

    var sheet = document.getElementById('mic-user-sheet');
    var titleEl = document.getElementById('mic-sheet-title');
    var actionsEl = document.getElementById('mic-sheet-actions');

    if (titleEl) {
      titleEl.innerText = (targetUser.av || '👤') + ' ' + targetUser.name + ' (مايك ' + s.idx + ')' + (alreadyMuted ? ' • 🔇 مكتوم' : '');
    }

    if (actionsEl) {
      if (ownerMode) {
        actionsEl.className = 'grid grid-cols-2 gap-1.5';
        actionsEl.innerHTML = `
          <button type="button" onclick="modToggleMuteUser(${idx})" class="py-2 px-2 rounded-xl ${alreadyMuted ? 'bg-emerald-600/85 border border-emerald-300/40' : 'bg-amber-600/85 border border-amber-300/40'} text-white text-[11px] font-black">${alreadyMuted ? '🔊 فك الكتم' : '🔇 كتم الصوت'}</button>
          <button type="button" onclick="modKickUser(${idx})" class="py-2 px-2 rounded-xl bg-red-600/90 border border-red-300/40 text-white text-[11px] font-black">🚫 طرد من الغرفة</button>
          <button type="button" onclick="modGiftFromSheet(${idx})" class="py-2 px-2 rounded-xl gold-gradient text-[#1A0833] text-[11px] font-black">🎁 إرسال هدية</button>
          <button type="button" onclick="modReportFromSheet(${idx})" class="py-2 px-2 rounded-xl bg-white/10 border border-white/20 text-purple-100 text-[11px] font-bold">🚩 إبلاغ</button>
        `;
      } else {
        actionsEl.className = 'grid grid-cols-2 gap-2';
        actionsEl.innerHTML = `
          <button type="button" onclick="modGiftFromSheet(${idx})" class="py-2 px-2.5 rounded-xl gold-gradient text-[#1A0833] text-xs font-black">🎁 إرسال هدية</button>
          <button type="button" onclick="modReportFromSheet(${idx})" class="py-2 px-2.5 rounded-xl bg-red-600/85 border border-red-300/40 text-white text-xs font-black">🚩 إبلاغ عن المستخدم</button>
        `;
      }
    }

    if (sheet) sheet.classList.remove('hidden');
  }

  window.modGiftFromSheet = function (idx) {
    var s = roomMics[idx];
    if (!s || !s.user) return;
    window.selectGiftTarget('mic', idx, s.user.name);
    window.closeMicUserSheet();
    window.openGifts();
  };

  window.modReportFromSheet = function (idx) {
    var s = roomMics[idx];
    if (!s || !s.user) return;
    var targetUser = s.user;
    window.closeMicUserSheet();
    openUserReportModal(targetUser.name, targetUser.id);
  };

  window.modToggleMuteUser = function (idx) {
    if (!activeRoom || !isRoomOwner(activeRoom)) return;
    var s = roomMics[idx];
    if (!s || !s.user) return;
    ensureModerationArrays(activeRoom);

    var target = s.user;
    var existingIdx = activeRoom.mutedUsers.findIndex(function (m) {
      return samePerson(m, target);
    });

    var actor = getUser();
    if (existingIdx !== -1) {
      activeRoom.mutedUsers.splice(existingIdx, 1);
      pushRoomMessage('mod', actor.name, 'فك كتم الصوت عن ' + target.name);
    } else {
      activeRoom.mutedUsers.push({ id: target.id || '', name: target.name, av: target.av || '👤' });
      pushRoomMessage('mod', actor.name, 'كتم صوت ' + target.name + ' في الغرفة');
    }

    saveRoomsLocal();
    syncRoomToFirestore(activeRoom);
    window.closeMicUserSheet();
    window.renderMics();
    syncRoomLocalMicWithDaily();
  };

  window.modKickUser = function (idx) {
    if (!activeRoom || !isRoomOwner(activeRoom)) return;
    var s = roomMics[idx];
    if (!s || !s.user) return;
    ensureModerationArrays(activeRoom);

    var target = s.user;
    if (!isUserBannedFromRoom(activeRoom, target)) {
      activeRoom.bannedUsers.push({ id: target.id || '', name: target.name, av: target.av || '👤' });
    }

    roomMics.forEach(function (slot) {
      if (slot && slot.user && samePerson(slot.user, target)) {
        slot.user = null;
      }
    });

    activeRoom.micSlots = roomMics;
    var actor = getUser();
    saveRoomsLocal();
    syncRoomToFirestore(activeRoom);
    pushRoomMessage('mod', actor.name, 'طرد ' + target.name + ' من الغرفة');

    window.closeMicUserSheet();
    window.renderMics();
    alert('تم طرد ' + target.name + ' من الغرفة، ويمكن فك الطرد من الإعدادات ⚙️');
  };

  window.unbanRoomUser = function (index) {
    if (!activeRoom || !isRoomOwner(activeRoom)) return;
    ensureModerationArrays(activeRoom);
    var removed = activeRoom.bannedUsers.splice(index, 1)[0];
    var actor = getUser();
    saveRoomsLocal();
    syncRoomToFirestore(activeRoom);
    if (removed && removed.name) {
      pushRoomMessage('mod', actor.name, 'فك الطرد عن ' + removed.name);
    }
    renderBannedUsersSection();
  };

  function renderBannedUsersSection() {
    var sec = document.getElementById('set-banned-section');
    var listEl = document.getElementById('set-banned-list');
    if (!sec || !listEl || !activeRoom) return;

    if (!isRoomOwner(activeRoom)) {
      sec.classList.add('hidden');
      return;
    }

    sec.classList.remove('hidden');
    ensureModerationArrays(activeRoom);

    if (!activeRoom.bannedUsers.length) {
      listEl.innerHTML = `<p class="text-[11px] text-purple-300/75 bg-[#140426] rounded-xl px-3 py-2">لا يوجد مطرودون في هذه الغرفة حالياً.</p>`;
      return;
    }

    listEl.innerHTML = activeRoom.bannedUsers.map(function (b, i) {
      return `
        <div class="flex items-center justify-between gap-2 bg-[#140426] border border-purple-500/25 rounded-xl px-3 py-1.5">
          <div class="flex items-center gap-1.5 min-w-0">
            <span class="text-sm">${esc(b.av || '👤')}</span>
            <span class="text-xs font-bold text-white truncate">${esc(b.name || 'مستخدم')}</span>
          </div>
          <button type="button" onclick="unbanRoomUser(${i})" class="px-2.5 py-1 rounded-lg bg-emerald-600 text-white text-[10px] font-black shrink-0">فك الطرد</button>
        </div>
      `;
    }).join('');
  }

  function refreshRoomSetModalIfOpen() {
    var modal = document.getElementById('set-modal');
    if (modal && !modal.classList.contains('hidden') && activeRoom) {
      renderBannedUsersSection();
    }
  }

  window.closeMicUserSheet = function () {
    var sheet = document.getElementById('mic-user-sheet');
    if (sheet) sheet.classList.add('hidden');
  };

  window.openRoomReportModal = function () {
    if (!activeRoom) return;
    reportContext = {
      kind: 'room',
      targetName: activeRoom.title,
      targetId: String(activeRoom.id),
      roomId: activeRoom.id
    };
    showReportModal('🚩 إبلاغ عن الغرفة', 'الغرفة: ' + activeRoom.title + ' (ID: ' + activeRoom.id + ')');
  };

  function openUserReportModal(userName, userId) {
    if (!activeRoom) return;
    reportContext = {
      kind: 'user',
      targetName: userName,
      targetId: String(userId || ''),
      roomId: activeRoom.id
    };
    showReportModal('🚩 إبلاغ عن مستخدم', 'المستخدم: ' + userName + ' داخل غرفة ' + activeRoom.title);
  }

  function showReportModal(title, info) {
    ensureRoomModals();
    var modal = document.getElementById('report-modal');
    var titleEl = document.getElementById('report-modal-title');
    var infoEl = document.getElementById('report-target-info');
    var notesInp = document.getElementById('report-notes-inp');
    if (titleEl) titleEl.innerText = title;
    if (infoEl) infoEl.innerText = info;
    if (notesInp) notesInp.value = '';
    if (modal) modal.classList.remove('hidden');
  }

  window.closeReportModal = function () {
    var modal = document.getElementById('report-modal');
    if (modal) modal.classList.add('hidden');
    reportContext = null;
  };

  window.submitRoomReport = function () {
    if (!reportContext) return;
    var sel = document.getElementById('report-reason-sel');
    var notesInp = document.getElementById('report-notes-inp');
    var u = getUser();
    var reason = sel ? sel.value : REPORT_REASONS[0];
    var notes = notesInp ? notesInp.value.trim() : '';

    var entry = {
      id: 'rep_' + Date.now(),
      kind: reportContext.kind,
      targetName: reportContext.targetName,
      targetId: reportContext.targetId,
      roomId: reportContext.roomId,
      reportedBy: u.name,
      reason: reason,
      notes: notes,
      createdAt: new Date().toISOString()
    };

    saveReportEntry(entry);

    var label = reportContext.kind === 'room'
      ? 'تم إرسال بلاغ عن الغرفة: ' + reportContext.targetName + ' (' + reason + ')'
      : 'تم إرسال بلاغ عن المستخدم: ' + reportContext.targetName + ' (' + reason + ')';

    pushRoomMessage('report', u.name, label);

    window.closeReportModal();
    alert('تم استلام بلاغك وحفظه بنجاح ✅');
  };

  window.selectGiftTarget = function (type, idx, label) {
    giftTarget = { type: type, idx: idx, label: label };
    renderTargetBar();
  };

  window.toggleMute = function () {
    var u = getUser();
    if (activeRoom && !isRoomOwner(activeRoom) && isUserMutedInRoom(activeRoom, u)) {
      micMuted = true;
      var mBtn = document.getElementById('mute-btn');
      if (mBtn) mBtn.innerText = '🔇';
      syncRoomLocalMicWithDaily();
      return alert('أنت مكتوم من صاحب الغرفة حالياً 🔇');
    }

    if (!isUserOnAnyMic()) {
      var freeIdx = roomMics.findIndex(function (s) { return !s.user; });
      if (freeIdx !== -1) {
        micMuted = false;
        var btn0 = document.getElementById('mute-btn');
        if (btn0) btn0.innerText = '🎙️';
        window.onMicClick(freeIdx);
        return;
      }
    }
    micMuted = !micMuted;
    var btn = document.getElementById('mute-btn');
    if (btn) btn.innerText = micMuted ? '🔇' : '🎙️';
    window.renderMics();
    syncRoomLocalMicWithDaily();
  };

  function pushRoomMessage(type, senderName, text) {
    if (!activeRoom) return;
    var firestore = initFirestore();
    if (firestore) {
      firestore.collection('rooms').doc(String(activeRoom.id))
        .collection('messages')
        .add({
          type: type || 'chat',
          senderName: senderName || 'عضو',
          text: text,
          createdAt: Date.now()
        })
        .catch(function (err) {
          console.error('Firestore message send error:', err);
        });
      return;
    }

    var list = document.getElementById('chat-list');
    if (!list) return;
    list.innerHTML += `<div class="text-[11px] bg-black/35 rounded-xl px-2.5 py-1"><span class="font-black text-[#FFD700]">${esc(senderName)}:</span> <span class="text-white">${esc(text)}</span></div>`;
    list.scrollTop = list.scrollHeight;
  }

  window.sendRoomChat = function (e) {
    e.preventDefault();
    var inp = document.getElementById('chat-inp');
    if (!inp) return;
    var txt = inp.value.trim();
    if (!txt) return;
    var u = getUser();
    pushRoomMessage('chat', u.name, txt);
    if (typeof window.recordUserComment === 'function') {
      window.recordUserComment(1);
    }
    inp.value = '';
  };

  window.openRoomSet = function () {
    if (!activeRoom) return;
    var modal = document.getElementById('set-modal');
    var titleInp = document.getElementById('set-title');
    var micsBar = document.getElementById('set-mics-bar');
    var themesGrid = document.getElementById('set-themes-grid');

    if (titleInp) titleInp.value = activeRoom.title;

    if (micsBar) {
      micsBar.innerHTML = [5, 10, 15, 20, 25].map(function (num) {
        return `<button type="button" onclick="changeRoomMics(${num})" class="py-1.5 rounded-xl text-xs font-black border ${activeRoom.mics === num ? 'gold-gradient text-[#1A0833] border-[#FFD700]' : 'bg-[#1D0838] text-white border-purple-500/30'}">${num}</button>`;
      }).join('');
    }

    if (themesGrid) {
      themesGrid.innerHTML = ROOM_THEMES.map(function (th) {
        return `
          <button type="button" onclick="changeRoomTheme('${th.id}')" class="p-2 rounded-xl border ${activeRoom.theme === th.id ? 'border-[#FFD700]' : 'border-white/15'} ${th.prev} text-center">
            <span class="text-[11px] font-black text-white block">${esc(th.name)}</span>
          </button>
        `;
      }).join('');
    }

    renderBannedUsersSection();
    if (modal) modal.classList.remove('hidden');
  };

  window.closeRoomSet = function () {
    var modal = document.getElementById('set-modal');
    if (modal) modal.classList.add('hidden');
  };

  window.saveRoomTitle = function () {
    if (!activeRoom) return;
    if (isAdminRoom(activeRoom)) {
      alert('غرفة الإدارة ثابتة الاسم ولا يمكن تغيير اسمها 📌');
      window.closeRoomSet();
      return;
    }
    var inp = document.getElementById('set-title');
    var head = document.getElementById('r-head');
    if (!inp) return;
    var val = inp.value.trim();
    if (!val) return;
    activeRoom.title = val;
    if (head) head.innerText = val;
    saveRoomsLocal();
    syncRoomToFirestore(activeRoom);
    window.renderRoomsGrid();
    window.closeRoomSet();
  };

  window.changeRoomMics = function (num) {
    if (!activeRoom) return;
    activeRoom.mics = num;
    var oldUsers = roomMics.map(function (s) { return s.user; }).filter(Boolean);
    roomMics = Array.from({ length: num }, function (_, i) { return { idx: i + 1, user: oldUsers[i] || null }; });
    activeRoom.micSlots = roomMics;
    var sub = document.getElementById('r-sub');
    if (sub) sub.innerText = 'ID: ' + activeRoom.id + ' • ' + activeRoom.mics + ' مايك';
    saveRoomsLocal();
    syncRoomToFirestore(activeRoom);
    window.renderMics();
    syncRoomLocalMicWithDaily();
    window.renderRoomsGrid();
    window.openRoomSet();
  };

  window.changeRoomTheme = function (themeId) {
    if (!activeRoom) return;
    activeRoom.theme = themeId;
    applyRoomTheme(activeRoom);
    saveRoomsLocal();
    syncRoomToFirestore(activeRoom);
    window.openRoomSet();
  };

  window.openGifts = function () {
    var modal = document.getElementById('gift-modal');
    renderTargetBar();
    renderGiftsBox();
    updateGiftCoinsUI();
    if (modal) modal.classList.remove('hidden');
  };

  window.closeGifts = function () {
    var modal = document.getElementById('gift-modal');
    if (modal) modal.classList.add('hidden');
  };

  function updateGiftCoinsUI() {
    var u = getUser();
    var el = document.getElementById('g-coins');
    if (el) el.innerText = Number(u.coins || 0).toLocaleString();
  }

  function renderTargetBar() {
    var bar = document.getElementById('target-bar');
    if (!bar) return;
    var targets = [{ type: 'host', idx: 0, label: '👑 المضيف' }];
    roomMics.forEach(function (s, idx) {
      targets.push({ type: 'mic', idx: idx, label: s.user ? s.user.name : 'مايك ' + s.idx });
    });
    bar.innerHTML = targets.map(function (t) {
      var active = giftTarget.type === t.type && giftTarget.idx === t.idx;
      var safeLabel = esc(t.label).replace(/'/g, '');
      return `<button type="button" onclick="selectGiftTarget('${t.type}', ${t.idx}, '${safeLabel}')" class="px-2.5 py-1 rounded-full text-[10px] font-black shrink-0 ${active ? 'gold-gradient text-[#1A0833]' : 'bg-[#280B4B] text-purple-200'}">${esc(t.label)}</button>`;
    }).join('');
  }

  function renderGiftsBox() {
    var box = document.getElementById('gifts-box');
    if (!box) return;
    box.innerHTML = ROOM_GIFTS.map(function (g, i) {
      return `
        <button type="button" onclick="pickRoomGift(${i})" class="p-1.5 rounded-xl border text-center ${selectedGiftIdx === i ? 'border-[#FFD700] bg-[#33105E]' : 'border-purple-500/25 bg-[#210840]'}">
          <div class="text-xl">${esc(g.icon)}</div>
          <div class="text-[10px] font-bold truncate">${esc(g.name)}</div>
          <div class="text-[9px] text-[#FFD700]">🪙 ${Number(g.price)}</div>
        </button>
      `;
    }).join('');
  }

  window.pickRoomGift = function (i) {
    selectedGiftIdx = i;
    renderGiftsBox();
  };

  function getGiftSenderEl() {
    try {
      var u = getUser();
      var myIdx = roomMics.findIndex(function (s) { return s && s.user && samePerson(s.user, u); });
      if (myIdx !== -1) {
        var mySlot = document.getElementById('slot-' + myIdx);
        if (mySlot) return mySlot;
      }
    } catch (e) {}
    return document.getElementById('gift-btn') || document.getElementById('slot-host');
  }

  function getGiftTargetEl() {
    if (giftTarget && giftTarget.type === 'host') {
      return document.getElementById('slot-host');
    }
    return document.getElementById('slot-' + giftTarget.idx) || document.getElementById('slot-host');
  }

  function launchGiftFlight(gift) {
    var flyLayer = document.getElementById('fly-layer');
    if (!flyLayer || !gift) return;

    var layerRect = flyLayer.getBoundingClientRect();
    var senderEl = getGiftSenderEl();
    var targetEl = getGiftTargetEl();

    var senderRect = senderEl ? senderEl.getBoundingClientRect() : null;
    var targetRect = targetEl ? targetEl.getBoundingClientRect() : null;

    var startX = senderRect ? (senderRect.left + senderRect.width / 2) - layerRect.left : layerRect.width * 0.78;
    var startY = senderRect ? (senderRect.top + senderRect.height / 2) - layerRect.top : layerRect.height * 0.85;
    var endX = targetRect ? (targetRect.left + targetRect.width / 2) - layerRect.left : layerRect.width * 0.5;
    var endY = targetRect ? (targetRect.top + targetRect.height / 2) - layerRect.top : layerRect.height * 0.22;

    var flyer = document.createElement('div');
    flyer.innerText = gift.icon;
    flyer.style.position = 'absolute';
    flyer.style.left = '0px';
    flyer.style.top = '0px';
    flyer.style.fontSize = '44px';
    flyer.style.lineHeight = '1';
    flyer.style.opacity = '1';
    flyer.style.filter = 'drop-shadow(0 6px 14px rgba(255, 215, 0, 0.85))';
    flyer.style.transform = 'translate3d(' + (startX - 22) + 'px, ' + (startY - 22) + 'px, 0) scale(0.95)';
    flyer.style.transition = 'transform 2000ms cubic-bezier(0.22, 1, 0.36, 1), opacity 350ms ease 1750ms';
    flyer.style.willChange = 'transform, opacity';

    flyLayer.appendChild(flyer);

    requestAnimationFrame(function () {
      requestAnimationFrame(function () {
        flyer.style.transform = 'translate3d(' + (endX - 22) + 'px, ' + (endY - 22) + 'px, 0) scale(1.35)';
      });
    });

    setTimeout(function () { flyer.style.opacity = '0'; }, 1800);
    setTimeout(function () { flyer.remove(); }, 2200);
  }

  window.sendGiftNow = function () {
    var g = ROOM_GIFTS[selectedGiftIdx] || ROOM_GIFTS[0];
    var u = getUser();
    if (Number(u.coins || 0) < g.price) {
      if (typeof window.openGooglePlayTopup === 'function') {
        window.openGooglePlayTopup();
        return;
      }
      return alert('رصيد الكوينز غير كافٍ، اشحن رصيدك من Google Play أولاً 🔒');
    }

    u.coins = Number(u.coins) - g.price;
    if (typeof window.saveUserState === 'function') window.saveUserState();
    if (typeof window.syncUserUI === 'function') window.syncUserUI();
    updateGiftCoinsUI();

    if (typeof window.recordUserGift === 'function') {
      window.recordUserGift(1);
    }

    var targetSlot = getGiftTargetEl();
    if (targetSlot) {
      targetSlot.classList.remove('mic-hit');
      void targetSlot.offsetWidth;
      targetSlot.classList.add('mic-hit');
    }

    var summaryText = u.name + ' أرسل ' + g.icon + ' ' + g.name + ' إلى ' + giftTarget.label + ' (🪙 ' + g.price + ')';

    var banner = document.getElementById('gift-banner');
    var bannerTxt = document.getElementById('banner-txt');
    if (banner && bannerTxt) {
      bannerTxt.innerText = summaryText;
      banner.classList.remove('hidden');
      setTimeout(function () { banner.classList.add('hidden'); }, 2600);
    }

    if (Number(g.price) >= BIG_GIFT_THRESHOLD) {
      triggerBigGiftMarquee('👑 هدية ملكية كبرى: ' + summaryText + ' ✨');
    }

    pushRoomMessage('gift', u.name, summaryText);
    launchGiftFlight(g);
  };

  window.initRooms = function () {
    initFirestore();
    loadRoomsLocal();
    subscribeToFirestoreRooms();
    ensureRoomModals();
    attachObserver();
    startAdBannerRotation();
    window.renderRoomsGrid();
  };

  window.initRooms();
  document.addEventListener('DOMContentLoaded', window.initRooms);
  setTimeout(window.initRooms, 250);
  setTimeout(window.initRooms, 800);
})();
