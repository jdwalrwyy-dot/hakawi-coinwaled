(function () {
  'use strict';

  var ROOMS_STORAGE_KEY = 'hikawi_queen_rooms_v3';
  var ADMIN_ROOM_ID = 111;
  var ACTIVE_WINDOW_MS = 25000;
  var HEARTBEAT_MS = 12000;
  var AGORA_APP_ID = '3cffcd6d1d8e421f94e329c440bd976b';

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
  var unsubscribeKickListener = null;
  var seatHeartbeatTimer = null;
  var activeRoomId = null;
  var localRoomsCache = [];
  var roomMics = [];

  var agoraClient = null;
  var localAudioTrack = null;
  var joinedAgoraChannel = null;
  var isAgoraJoining = false;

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

  function getAgoraTokenForRoom(roomId, userId) {
    if (typeof window.getHikawiAgoraToken === 'function') {
      return window.getHikawiAgoraToken(roomId, userId) || null;
    }
    if (window.HIKAWI_AGORA_TOKEN) {
      return String(window.HIKAWI_AGORA_TOKEN);
    }
    try {
      var saved = localStorage.getItem('hikawi_agora_token_' + String(roomId)) ||
                  localStorage.getItem('hikawi_agora_token');
      return saved ? String(saved).trim() : null;
    } catch (e) {
      return null;
    }
  }

  function ensureAgoraClient() {
    if (!window.AgoraRTC) return null;
    if (!agoraClient) {
      agoraClient = window.AgoraRTC.createClient({ mode: 'rtc', codec: 'vp8' });
      agoraClient.on('user-published', async function (user, mediaType) {
        try {
          await agoraClient.subscribe(user, mediaType);
          if (mediaType === 'audio' && user.audioTrack) {
            user.audioTrack.play();
          }
        } catch (e) {}
      });
      agoraClient.on('user-unpublished', function (user) {
        try {
          if (user && user.audioTrack) {
            user.audioTrack.stop();
          }
        } catch (e) {}
      });
    }
    return agoraClient;
  }

  async function joinAgoraChannel(roomId, userId) {
    if (!window.AgoraRTC || !AGORA_APP_ID || isAgoraJoining) return;
    var client = ensureAgoraClient();
    if (!client) return;

    var channelName = 'hikawi_room_' + String(roomId);
    if (joinedAgoraChannel === channelName && client.connectionState === 'CONNECTED') {
      return;
    }

    isAgoraJoining = true;
    try {
      if (joinedAgoraChannel && joinedAgoraChannel !== channelName) {
        await leaveAgoraChannelOnly();
      }
      var token = getAgoraTokenForRoom(roomId, userId);
      var numericUid = Number(userId);
      var joinUid = Number.isFinite(numericUid) && numericUid > 0 ? numericUid : null;
      await client.join(AGORA_APP_ID, channelName, token, joinUid);
      joinedAgoraChannel = channelName;
    } catch (e) {
      console.warn('Agora join warning:', e && e.message);
    } finally {
      isAgoraJoining = false;
    }
  }

  async function publishAgoraMic(roomId, userId) {
    await joinAgoraChannel(roomId, userId);
    if (!agoraClient || joinedAgoraChannel !== ('hikawi_room_' + String(roomId))) return;

    try {
      if (!localAudioTrack) {
        localAudioTrack = await window.AgoraRTC.createMicrophoneAudioTrack({
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true
        });
      }
      await agoraClient.publish([localAudioTrack]);
    } catch (e) {
      console.warn('Agora publish mic warning:', e && e.message);
    }
  }

  async function setAgoraMicMuted(muted) {
    if (!localAudioTrack) return;
    try {
      await localAudioTrack.setMuted(Boolean(muted));
    } catch (e) {}
  }

  async function unpublishAndStopMic() {
    try {
      if (localAudioTrack) {
        if (agoraClient && joinedAgoraChannel) {
          try { await agoraClient.unpublish([localAudioTrack]); } catch (e) {}
        }
        try { localAudioTrack.stop(); } catch (e) {}
        try { localAudioTrack.close(); } catch (e) {}
        localAudioTrack = null;
      }
    } catch (e) {}
  }

  async function leaveAgoraChannelOnly() {
    await unpublishAndStopMic();
    if (agoraClient) {
      try {
        await agoraClient.leave();
      } catch (e) {}
    }
    joinedAgoraChannel = null;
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
    var stamp = Number(slot.lastSeen || slot.updatedAt || 0);
    if (!stamp) return (nowMs - Number(roomStamp || 0)) <= ACTIVE_WINDOW_MS;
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
    r.mutedUsers = Array.isArray(r.mutedUsers) ? r.mutedUsers.map(String) : [];
    r.bannedUsers = Array.isArray(r.bannedUsers) ? r.bannedUsers.map(String) : [];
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
        lastSeen: active ? Number((s && s.lastSeen) || now) : 0
      };
    });

    return r;
  }

  function loadLocalRooms() {
    try {
      var raw = localStorage.getItem(ROOMS_STORAGE_KEY);
      var parsed = raw ? JSON.parse(raw) : null;
      if (Array.isArray(parsed) && parsed.length) {
        return parsed.map(normalizeRoom);
      }
    } catch (e) {}
    return DEFAULT_ROOMS.map(normalizeRoom);
  }

  function saveLocalRooms(list) {
    try {
      localStorage.setItem(ROOMS_STORAGE_KEY, JSON.stringify((list || []).map(normalizeRoom)));
    } catch (e) {}
  }

  function syncRoomPresence(roomObj, isSpeaking) {
    if (typeof window.setHikawiUserRoomPresence !== 'function') return;
    if (!roomObj) {
      window.setHikawiUserRoomPresence(null, '', false);
      return;
    }
    var speakingFlag = typeof isSpeaking === 'boolean'
      ? isSpeaking
      : roomMics.some(function (s) {
          var me = getMe();
          return s && s.user && String(s.user.id) === String(me.id) && Boolean(s.speaking);
        });
    window.setHikawiUserRoomPresence(roomObj.id, roomObj.title, speakingFlag);
  }

  function showInstantRoomCardFallback(userPayload) {
    var existing = document.getElementById('hikawi-room-instant-card');
    if (existing) existing.remove();

    var overlay = document.createElement('div');
    overlay.id = 'hikawi-room-instant-card';
    overlay.style.cssText =
      'position:fixed;inset:0;z-index:2147483647;background:rgba(8,2,18,0.82);' +
      'display:flex;align-items:center;justify-content:center;padding:16px;';

    var card = document.createElement('div');
    card.style.cssText =
      'width:100%;max-width:340px;background:linear-gradient(145deg,#2b0d4e,#140529);' +
      'border:1px solid rgba(255,215,0,0.6);border-radius:24px;padding:20px;' +
      'text-align:center;color:#fff;box-shadow:0 20px 50px rgba(0,0,0,0.8);';

    var av = escHtml(userPayload.av || '👑');
    var name = escHtml(userPayload.name || 'عضو');
    var uid = escHtml(userPayload.id || '---');
    var bio = escHtml(userPayload.bio || ('في ' + (userPayload.currentRoomTitle || 'الغرفة الصوتية')));

    card.innerHTML =
      '<div style="width:68px;height:68px;margin:0 auto 10px;border-radius:9999px;' +
      'background:rgba(0,0,0,0.45);border:2px solid #FFD700;display:flex;align-items:center;' +
      'justify-content:center;font-size:32px;">' + av + '</div>' +
      '<div style="font-size:16px;font-weight:900;color:#FFD700;">' + name + '</div>' +
      '<div style="font-size:11px;color:#d8b4fe;margin-top:2px;">ID: ' + uid + '</div>' +
      '<div style="font-size:12px;color:#f3e8ff;background:rgba(0,0,0,0.3);' +
      'border-radius:14px;padding:10px;margin:12px 0;">' + bio + '</div>' +
      '<button type="button" id="hikawi-close-room-card-btn" style="width:100%;padding:10px;' +
      'border-radius:14px;border:none;background:linear-gradient(135deg,#FFD700,#F59E0B);' +
      'color:#1A0833;font-weight:900;font-size:13px;cursor:pointer;">إغلاق الكارت</button>';

    overlay.appendChild(card);
    document.body.appendChild(overlay);

    var closeBtn = document.getElementById('hikawi-close-room-card-btn');
    if (closeBtn) {
      closeBtn.addEventListener('click', function () {
        overlay.remove();
      });
    }
    overlay.addEventListener('click', function (e) {
      if (e.target === overlay) overlay.remove();
    });
  }

  window.openRoomUserCard = function (userObj, slotSpeaking) {
    if (!userObj || (!userObj.id && !userObj.name)) return;
    var room = (localRoomsCache || []).find(function (r) {
      return Number(r.id) === Number(activeRoomId);
    });
    var payload = Object.assign({}, userObj, {
      id: String(userObj.id || ('u_' + userObj.name)),
      name: String(userObj.name || ('عضو ' + userObj.id)),
      av: String(userObj.av || '👑')
    });
    if (room && !payload.currentRoomId) {
      payload.currentRoomId = String(room.id);
      payload.currentRoomTitle = room.title;
      payload.isSpeaking = Boolean(slotSpeaking);
    }
    showInstantRoomCardFallback(payload);
    if (typeof window.openInspectedUserCard === 'function') {
      try { window.openInspectedUserCard(payload); } catch (e) {}
    }
  };

  function renderRoomsGrid() {
    var grid = document.getElementById('rooms-grid');
    if (!grid) return;
    var list = Array.isArray(window.rooms) && window.rooms.length ? window.rooms : localRoomsCache;
    if (!Array.isArray(list) || !list.length) {
      list = DEFAULT_ROOMS.map(normalizeRoom);
    }
    window.rooms = list;

    grid.innerHTML = list.map(function (r) {
      var room = normalizeRoom(r);
      var occupied = room.micSlots.filter(function (s) { return s.user && s.user.id; }).length;
      var themeClass = THEMES[room.theme] || THEMES.queen;
      var hostJson = escHtml(JSON.stringify({
        id: String(room.host.id || room.id),
        name: String(room.host.name || 'مضيف'),
        av: String(room.host.av || '👑'),
        bio: String(room.host.bio || ('مضيف ' + room.title)),
        currentRoomId: String(room.id),
        currentRoomTitle: room.title
      }));

      return (
        '<div class="rounded-2xl bg-gradient-to-b ' + themeClass + ' border p-2.5 flex flex-col justify-between space-y-2 shadow-lg">' +
          '<div class="flex items-center gap-2 min-w-0">' +
            '<button type="button" onclick=\'openRoomUserCard(' + hostJson + ')\' class="w-8 h-8 rounded-full bg-black/40 border border-[#FFD700]/40 flex items-center justify-center text-base shrink-0">' + escHtml(room.host.av || '👑') + '</button>' +
            '<div class="min-w-0">' +
              '<div class="text-[11px] font-black text-white truncate">' + escHtml(room.title) + '</div>' +
              '<button type="button" onclick=\'openRoomUserCard(' + hostJson + ')\' class="text-[9px] text-purple-200/85 hover:text-[#FFD700] truncate block text-right">' + escHtml(room.host.name) + '</button>' +
            '</div>' +
          '</div>' +
          '<div class="text-[10px] text-purple-200/85 bg-black/30 rounded-xl px-2 py-1">🎙️ ' + occupied + '/' + room.mics + '</div>' +
          '<button type="button" onclick="enterRoom(' + room.id + ')" class="w-full py-1.5 rounded-xl gold-gradient text-[#1A0833] text-xs font-black">دخول الغرفة</button>' +
        '</div>'
      );
    }).join('');
  }

  function ensureRoomModal() {
    var modal = document.getElementById('hikawi-active-room-modal');
    if (modal) return modal;
    var container = document.getElementById('modals-container') || document.body;
    modal = document.createElement('div');
    modal.id = 'hikawi-active-room-modal';
    modal.className = 'hidden fixed inset-0 z-[40] bg-[#0B0217]/95 flex flex-col justify-between p-4';
    modal.style.setProperty('z-index', '40', 'important');
    container.appendChild(modal);
    return modal;
  }

  function renderActiveRoomModal() {
    var modal = ensureRoomModal();
    if (!activeRoomId) {
      modal.classList.add('hidden');
      return;
    }
    var room = (localRoomsCache || []).find(function (r) {
      return Number(r.id) === Number(activeRoomId);
    });
    if (!room) {
      modal.classList.add('hidden');
      return;
    }

    var me = getMe();
    var slots = roomMics.length ? roomMics : buildEmptySlots(room.mics);
    var isOnMic = slots.some(function (s) {
      return s && s.user && String(s.user.id) === String(me.id);
    });
    var hostJson = escHtml(JSON.stringify({
      id: String(room.host.id || room.id),
      name: String(room.host.name || 'مضيف'),
      av: String(room.host.av || '👑'),
      bio: String(room.host.bio || ('مضيف ' + room.title)),
      currentRoomId: String(room.id),
      currentRoomTitle: room.title
    }));

    var micsHtml = slots.map(function (slot, idx) {
      var hasUser = Boolean(slot && slot.user && slot.user.id);
      var isMine = hasUser && String(slot.user.id) === String(me.id);
      var speakRing = hasUser && slot.speaking ? 'ring-2 ring-[#FFD700] mic-hit' : '';
      var userPayload = hasUser ? escHtml(JSON.stringify({
        id: String(slot.user.id),
        name: String(slot.user.name),
        av: String(slot.user.av || '👤'),
        currentRoomId: String(room.id),
        currentRoomTitle: room.title,
        isSpeaking: Boolean(slot.speaking)
      })) : '';

      return (
        '<div class="flex flex-col items-center gap-1 bg-black/30 border border-white/10 rounded-2xl p-2">' +
          '<button type="button" ' +
            (hasUser
              ? 'onclick=\'openRoomUserCard(' + userPayload + ', ' + Boolean(slot.speaking) + ')\''
              : 'onclick="toggleRoomMicSlot(' + idx + ')"') +
            ' class="w-11 h-11 rounded-full bg-[#240944] border border-[#FFD700]/40 flex items-center justify-center text-lg ' + speakRing + '">' +
            (hasUser ? escHtml(slot.user.av || '👤') : '🎙️') +
          '</button>' +
          '<span class="text-[9px] font-bold truncate max-w-full ' + (hasUser ? 'text-white' : 'text-purple-300/70') + '">' +
            (hasUser ? escHtml(slot.user.name) : ('مايك ' + (idx + 1))) +
          '</span>' +
          (hasUser
            ? (isMine
                ? '<button type="button" onclick="toggleRoomMicSlot(' + idx + ')" class="text-[9px] px-1.5 py-0.5 rounded bg-rose-600/80 text-white font-bold">نزول</button>'
                : '<button type="button" onclick=\'openRoomUserCard(' + userPayload + ', ' + Boolean(slot.speaking) + ')\' class="text-[9px] px-1.5 py-0.5 rounded bg-white/10 text-[#FFD700] font-bold">الكارت</button>')
            : '<button type="button" onclick="toggleRoomMicSlot(' + idx + ')" class="text-[9px] px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-200 font-bold">صعود</button>') +
        '</div>'
      );
    }).join('');

    modal.innerHTML =
      '<div class="space-y-3 overflow-y-auto pb-4">' +
        '<div class="royal-card rounded-2xl p-3 flex items-center justify-between gap-2">' +
          '<button type="button" onclick=\'openRoomUserCard(' + hostJson + ')\' class="flex items-center gap-2 min-w-0 text-right">' +
            '<span class="w-10 h-10 rounded-full bg-black/40 border border-[#FFD700] flex items-center justify-center text-xl shrink-0">' + escHtml(room.host.av || '👑') + '</span>' +
            '<div class="min-w-0">' +
              '<div class="text-xs font-black text-[#FFD700] truncate">' + escHtml(room.title) + '</div>' +
              '<div class="text-[10px] text-purple-200 truncate">المضيف: ' + escHtml(room.host.name) + ' (ID: ' + escHtml(room.host.id || room.id) + ')</div>' +
            '</div>' +
          '</button>' +
          '<button type="button" onclick="leaveActiveRoom()" class="px-3 py-1.5 rounded-xl bg-rose-600 text-white text-xs font-black shrink-0">خروج</button>' +
        '</div>' +

        '<div class="grid grid-cols-5 gap-2">' + micsHtml + '</div>' +
      '</div>' +

      '<div class="grid grid-cols-2 gap-2 pt-2 border-t border-white/10">' +
        '<button type="button" onclick="toggleMySpeakingState()" class="py-2.5 rounded-xl bg-[#260B47] border border-[#FFD700]/45 text-[#FFD700] text-xs font-black">' +
          (isOnMic ? '🎙️ تبديل الصوت' : '🎙️ اصعد للمايك أولاً') +
        '</button>' +
        '<button type="button" onclick="leaveActiveRoom()" class="py-2.5 rounded-xl bg-white/10 text-white text-xs font-black">مغادرة الغرفة</button>' +
      '</div>';

    modal.classList.remove('hidden');
    modal.style.setProperty('z-index', '40', 'important');
  }

  function persistRoomUpdate(roomObj) {
    var normalized = normalizeRoom(roomObj);
    normalized.updatedAt = Date.now();
    var idx = localRoomsCache.findIndex(function (r) { return Number(r.id) === Number(normalized.id); });
    if (idx >= 0) {
      localRoomsCache[idx] = normalized;
    } else {
      localRoomsCache.unshift(normalized);
    }
    window.rooms = localRoomsCache;
    saveLocalRooms(localRoomsCache);
    renderRoomsGrid();

    var database = initFirestore();
    if (database) {
      database.collection('rooms').doc(String(normalized.id)).set(normalized, { merge: true }).catch(function () {});
    }
  }

  function stopSeatHeartbeat() {
    if (seatHeartbeatTimer) {
      clearInterval(seatHeartbeatTimer);
      seatHeartbeatTimer = null;
    }
  }

  function startSeatHeartbeat() {
    stopSeatHeartbeat();
    seatHeartbeatTimer = setInterval(function () {
      if (!activeRoomId) return;
      var me = getMe();
      if (!me.id) return;
      var room = (localRoomsCache || []).find(function (r) { return Number(r.id) === Number(activeRoomId); });
      if (!room) return;
      var changed = false;
      var now = Date.now();
      room.micSlots = (room.micSlots || []).map(function (s) {
        if (s && s.user && String(s.user.id) === String(me.id)) {
          changed = true;
          return Object.assign({}, s, { lastSeen: now });
        }
        return s;
      });
      if (changed) {
        roomMics = room.micSlots.slice();
        window.roomMics = roomMics;
        persistRoomUpdate(room);
      }
    }, HEARTBEAT_MS);
  }

  function releaseMyMicSeatSync() {
    var me = getMe();
    var targetRoomId = activeRoomId;
    if (!targetRoomId || !me.id) return false;

    var prevRoom = (localRoomsCache || []).find(function (r) { return Number(r.id) === Number(targetRoomId); });
    var released = false;

    if (prevRoom) {
      prevRoom.micSlots = (prevRoom.micSlots || []).map(function (s) {
        if (s && s.user && String(s.user.id) === String(me.id)) {
          released = true;
          return { index: s.index, user: null, muted: false, speaking: false, lastSeen: 0 };
        }
        return s;
      });
      if (released) {
        persistRoomUpdate(prevRoom);
      }
    }

    roomMics = (roomMics || []).map(function (s) {
      if (s && s.user && String(s.user.id) === String(me.id)) {
        released = true;
        return { index: s.index, user: null, muted: false, speaking: false, lastSeen: 0 };
      }
      return s;
    });
    window.roomMics = roomMics;
    return released;
  }

  window.releaseCurrentUserMicSeat = releaseMyMicSeatSync;

  window.enterRoom = function (roomId) {
    var idNum = Number(roomId);
    var room = (localRoomsCache || []).find(function (r) { return Number(r.id) === idNum; });
    if (!room) {
      room = normalizeRoom({ id: idNum, title: 'غرفة #' + idNum });
      localRoomsCache.push(room);
    }

    var me = getMe();
    if (me.id && Array.isArray(room.bannedUsers) && room.bannedUsers.indexOf(me.id) !== -1) {
      alert('🚫 تم حظرك من هذه الغرفة');
      return;
    }

    activeRoomId = idNum;
    window.activeRoomId = idNum;
    roomMics = room.micSlots.map(function (s, i) {
      return Object.assign({}, s, { index: i });
    });
    window.roomMics = roomMics;

    syncRoomPresence(room, false);
    startSeatHeartbeat();
    renderActiveRoomModal();
    attachActiveRoomListener(idNum);
    attachKickListener();
    joinAgoraChannel(idNum, me.id);
  };

  window.leaveActiveRoom = function () {
    stopSeatHeartbeat();
    releaseMyMicSeatSync();
    leaveAgoraChannelOnly();

    if (typeof unsubscribeActiveRoom === 'function') {
      try { unsubscribeActiveRoom(); } catch (e) {}
      unsubscribeActiveRoom = null;
    }
    if (typeof unsubscribeKickListener === 'function') {
      try { unsubscribeKickListener(); } catch (e) {}
      unsubscribeKickListener = null;
    }

    activeRoomId = null;
    window.activeRoomId = null;
    roomMics = [];
    window.roomMics = [];
    syncRoomPresence(null, false);
    renderActiveRoomModal();
  };

  window.leaveRoom = window.leaveActiveRoom;

  window.toggleRoomMicSlot = function (slotIndex) {
    if (!activeRoomId) return;
    var me = getMe();
    if (!me.id) {
      alert('سجّل دخولك أولاً لاستخدام المايك');
      return;
    }
    var room = (localRoomsCache || []).find(function (r) { return Number(r.id) === Number(activeRoomId); });
    if (!room) return;

    var slots = room.micSlots.slice();
    var slot = slots[slotIndex];
    if (!slot) return;

    if (slot.user && String(slot.user.id) === String(me.id)) {
      slots[slotIndex] = { index: slotIndex, user: null, muted: false, speaking: false, lastSeen: 0 };
      syncRoomPresence(room, false);
      unpublishAndStopMic();
    } else if (!slot.user) {
      for (var i = 0; i < slots.length; i++) {
        if (slots[i] && slots[i].user && String(slots[i].user.id) === String(me.id)) {
          slots[i] = { index: i, user: null, muted: false, speaking: false, lastSeen: 0 };
        }
      }
      slots[slotIndex] = {
        index: slotIndex,
        user: { id: me.id, name: me.name, av: me.av },
        muted: false,
        speaking: true,
        lastSeen: Date.now()
      };
      syncRoomPresence(room, true);
      publishAgoraMic(room.id, me.id);
    } else {
      window.openRoomUserCard(slot.user, Boolean(slot.speaking));
      return;
    }

    room.micSlots = slots;
    roomMics = slots.slice();
    window.roomMics = roomMics;
    persistRoomUpdate(room);
    renderActiveRoomModal();
  };

  window.toggleMySpeakingState = function () {
    if (!activeRoomId) return;
    var me = getMe();
    if (!me.id) return;
    var room = (localRoomsCache || []).find(function (r) { return Number(r.id) === Number(activeRoomId); });
    if (!room) return;

    var nextSpeaking = false;
    var hasMySlot = false;
    room.micSlots = (room.micSlots || []).map(function (s) {
      if (s && s.user && String(s.user.id) === String(me.id)) {
        hasMySlot = true;
        nextSpeaking = !Boolean(s.speaking);
        return Object.assign({}, s, { speaking: nextSpeaking, muted: !nextSpeaking, lastSeen: Date.now() });
      }
      return s;
    });

    if (!hasMySlot) return;

    setAgoraMicMuted(!nextSpeaking);
    roomMics = room.micSlots.slice();
    window.roomMics = roomMics;
    if (typeof window.setHikawiUserSpeakingState === 'function') {
      window.setHikawiUserSpeakingState(nextSpeaking);
    }
    syncRoomPresence(room, nextSpeaking);
    persistRoomUpdate(room);
    renderActiveRoomModal();
  };

  window.openCreateRoom = function () {
    var title = prompt('اكتب اسم الغرفة الجديدة:');
    if (!title || !String(title).trim()) return;
    var me = getMe();
    var newRoom = normalizeRoom({
      id: Math.floor(2000 + Math.random() * 7000),
      title: String(title).trim(),
      mics: 10,
      theme: 'queen',
      host: {
        id: me.id || '111',
        name: me.name || 'مضيف الغرفة',
        av: me.av || '👑',
        bio: 'غرفة حكاوي كوين ✨'
      }
    });
    persistRoomUpdate(newRoom);
    window.enterRoom(newRoom.id);
  };

  function attachActiveRoomListener(roomId) {
    if (typeof unsubscribeActiveRoom === 'function') {
      try { unsubscribeActiveRoom(); } catch (e) {}
      unsubscribeActiveRoom = null;
    }
    var database = initFirestore();
    if (!database || !roomId) return;

    unsubscribeActiveRoom = database.collection('rooms').doc(String(roomId)).onSnapshot(function (doc) {
      if (!doc || !doc.exists || Number(activeRoomId) !== Number(roomId)) return;
      var updated = normalizeRoom(doc.data() || {});
      var idx = localRoomsCache.findIndex(function (r) { return Number(r.id) === Number(updated.id); });
      if (idx >= 0) localRoomsCache[idx] = updated;
      window.rooms = localRoomsCache;
      roomMics = updated.micSlots.slice();
      window.roomMics = roomMics;
      renderRoomsGrid();
      renderActiveRoomModal();
    }, function () {});
  }

  function attachKickListener() {
    if (typeof unsubscribeKickListener === 'function') {
      try { unsubscribeKickListener(); } catch (e) {}
      unsubscribeKickListener = null;
    }
    var me = getMe();
    var database = initFirestore();
    if (!database || !me.id) return;

    var enteredAt = Date.now();
    unsubscribeKickListener = database.collection('users').doc(String(me.id)).onSnapshot(function (doc) {
      if (!doc || !doc.exists || !activeRoomId) return;
      var d = doc.data() || {};
      var kickedAt = Number(d.kickedAt || 0);
      if (kickedAt > enteredAt) {
        alert('👢 تم إخراجك من الغرفة بواسطة الإدارة');
        window.leaveActiveRoom();
        if (typeof window.closeInspectedUserCard === 'function') {
          window.closeInspectedUserCard();
        }
      }
    }, function () {});
  }

  function attachRoomsCollectionListener() {
    if (typeof unsubscribeRooms === 'function') {
      try { unsubscribeRooms(); } catch (e) {}
      unsubscribeRooms = null;
    }
    var database = initFirestore();
    if (!database) return;

    unsubscribeRooms = database.collection('rooms').limit(40).onSnapshot(function (snap) {
      if (!snap || snap.empty) return;
      var mapById = {};
      localRoomsCache.forEach(function (r) {
        mapById[Number(r.id)] = normalizeRoom(r);
      });
      snap.forEach(function (doc) {
        var norm = normalizeRoom(doc.data() || {});
        mapById[Number(norm.id)] = norm;
      });
      localRoomsCache = Object.keys(mapById).map(function (k) { return mapById[k]; });
      window.rooms = localRoomsCache;
      saveLocalRooms(localRoomsCache);
      renderRoomsGrid();
    }, function () {});
  }

  function autoReleaseOnExit() {
    if (!activeRoomId) return;
    stopSeatHeartbeat();
    releaseMyMicSeatSync();
    unpublishAndStopMic();
    syncRoomPresence(null, false);
    renderActiveRoomModal();
  }

  document.addEventListener('visibilitychange', function () {
    if (document.hidden && activeRoomId) {
      autoReleaseOnExit();
    }
  });

  window.addEventListener('pagehide', function () {
    if (activeRoomId) {
      autoReleaseOnExit();
      leaveAgoraChannelOnly();
    }
  });

  window.addEventListener('beforeunload', function () {
    if (activeRoomId) {
      autoReleaseOnExit();
    }
  });

  window.initRooms = function () {
    initFirestore();
    localRoomsCache = loadLocalRooms();
    window.rooms = localRoomsCache;
    renderRoomsGrid();
    attachRoomsCollectionListener();
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', window.initRooms);
  } else {
    window.initRooms();
  }
})();
