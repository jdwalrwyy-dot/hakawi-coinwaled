(function () {
  'use strict';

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
      arr.push({ index: i, user: null, muted: false, speaking: false });
    }
    return arr;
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
    r.host = Object.assign(
      { id: String(r.id), name: 'مضيف الغرفة', av: '👑', bio: 'مضيف الغرفة الصوتية ✨' },
      r.host || {}
    );
    var slots = Array.isArray(r.micSlots) ? r.micSlots.slice(0, r.mics) : [];
    while (slots.length < r.mics) {
      slots.push({ index: slots.length, user: null, muted: false, speaking: false });
    }
    r.micSlots = slots.map(function (s, idx) {
      return {
        index: idx,
        user: s && s.user && s.user.id ? {
          id: String(s.user.id),
          name: String(s.user.name || ('عضو ' + s.user.id)),
          av: String(s.user.av || '👤')
        } : null,
        muted: Boolean(s && s.muted),
        speaking: Boolean(s && s.speaking)
      };
    });
    return r;
  }

  function saveLocalRooms(list) {
    localRoomsCache = list.map(normalizeRoom);
    window.rooms = localRoomsCache;
    try {
      localStorage.setItem(ROOMS_STORAGE_KEY, JSON.stringify(localRoomsCache));
    } catch (e) {}
  }

  function loadLocalRooms() {
    try {
      var raw = localStorage.getItem(ROOMS_STORAGE_KEY);
      if (raw) {
        var parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length) {
          localRoomsCache = parsed.map(normalizeRoom);
          window.rooms = localRoomsCache;
          return localRoomsCache;
        }
      }
    } catch (e) {}
    localRoomsCache = DEFAULT_ROOMS.map(normalizeRoom);
    window.rooms = localRoomsCache;
    return localRoomsCache;
  }

  function findRoom(roomId) {
    var target = String(roomId || '');
    return localRoomsCache.find(function (r) { return String(r.id) === target; }) || null;
  }

  function syncRoomToFirestore(room) {
    var database = initFirestore();
    if (!database || !room || !room.id) return;
    var clean = normalizeRoom(room);
    database.collection('rooms').doc(String(clean.id)).set(clean, { merge: true }).catch(function (err) {
      console.warn('Room sync error:', err && err.message);
    });
  }

  function setPresence(roomId, roomTitle, isSpeaking) {
    if (typeof window.setHikawiUserRoomPresence === 'function') {
      window.setHikawiUserRoomPresence(roomId, roomTitle, Boolean(isSpeaking));
      return;
    }
    var me = getMe();
    var database = initFirestore();
    if (!me.id || !database) return;
    var cleanId = roomId ? String(roomId) : '';
    database.collection('users').doc(me.id).set({
      id: me.id,
      name: me.name,
      av: me.av,
      currentRoomId: cleanId || null,
      currentRoomTitle: cleanId ? (roomTitle || ('غرفة #' + cleanId)) : '',
      isSpeaking: cleanId ? Boolean(isSpeaking) : false,
      roomUpdatedAt: Date.now()
    }, { merge: true }).catch(function () {});
  }

  function renderRoomsGrid() {
    var grid = document.getElementById('rooms-grid');
    if (!grid) return;

    var sorted = localRoomsCache.slice().sort(function (a, b) {
      if (a.pinned && !b.pinned) return -1;
      if (!a.pinned && b.pinned) return 1;
      return Number(a.id) - Number(b.id);
    });

    grid.innerHTML = sorted.map(function (room) {
      var themeClass = THEMES[room.theme] || THEMES.queen;
      var activeSpeakers = room.micSlots.filter(function (s) { return s && s.user; }).length;
      return (
        '<div class="rounded-2xl bg-gradient-to-b ' + themeClass + ' border p-2.5 flex flex-col justify-between space-y-2 shadow-lg">' +
          '<div class="flex items-start justify-between gap-1.5">' +
            '<button type="button" onclick="openRoomHostCard(' + room.id + ')" class="flex items-center gap-1.5 min-w-0 text-right">' +
              '<span class="w-8 h-8 rounded-full bg-black/40 border border-[#FFD700]/40 flex items-center justify-center text-base shrink-0">' + escHtml(room.host.av || '👑') + '</span>' +
              '<span class="min-w-0">' +
                '<span class="block text-[11px] font-black text-white truncate">' + escHtml(room.title) + '</span>' +
                '<span class="block text-[9px] text-purple-200/80 truncate">' + escHtml(room.host.name || 'مضيف') + '</span>' +
              '</span>' +
            '</button>' +
            (room.isLocked ? '<span class="text-xs" title="مقفلة">🔒</span>' : '') +
          '</div>' +

          '<div class="flex items-center justify-between text-[10px] text-purple-200/85 bg-black/30 rounded-xl px-2 py-1">' +
            '<span>🎙️ ' + activeSpeakers + '/' + room.mics + '</span>' +
            '<span>💎 ' + Number(room.diamonds || 0).toLocaleString() + '</span>' +
          '</div>' +

          '<button type="button" onclick="enterRoom(' + room.id + ')" class="w-full py-1.5 rounded-xl gold-gradient text-[#1A0833] text-xs font-black shadow active:scale-95 transition">دخول الغرفة</button>' +
        '</div>'
      );
    }).join('');
  }

  function ensureRoomScreen() {
    var existing = document.getElementById('room-screen');
    if (existing) return existing;

    var container = document.getElementById('modals-container') || document.body;
    var el = document.createElement('div');
    el.id = 'room-screen';
    el.className = 'hidden fixed inset-0 z-50 bg-[#0D041A] flex flex-col max-w-md mx-auto';
    el.innerHTML =
      '<div class="px-3 py-2.5 bg-[#17062E] border-b border-[#FFD700]/30 flex items-center justify-between gap-2">' +
        '<button type="button" id="room-host-btn" class="flex items-center gap-2 min-w-0 text-right">' +
          '<span id="room-host-av" class="w-9 h-9 rounded-full bg-black/40 border border-[#FFD700]/50 flex items-center justify-center text-lg shrink-0">👑</span>' +
          '<span class="min-w-0">' +
            '<span id="room-title-el" class="block text-xs font-black text-[#FFD700] truncate">غرفة صوتية</span>' +
            '<span id="room-host-name-el" class="block text-[10px] text-purple-200 truncate">المضيف</span>' +
          '</span>' +
        '</button>' +
        '<button type="button" onclick="leaveRoom()" class="px-3 py-1.5 rounded-xl bg-red-600/85 text-white text-xs font-black shrink-0">خروج</button>' +
      '</div>' +

      '<div id="room-mics-grid" class="flex-1 overflow-y-auto p-3 grid grid-cols-5 gap-2 content-start"></div>' +

      '<div class="p-2.5 bg-[#140526] border-t border-[#FFD700]/30 flex items-center justify-around gap-2">' +
        '<button type="button" id="mute-btn" onclick="toggleMute()" class="flex-1 py-2 rounded-xl bg-[#260B47] border border-[#FFD700]/40 text-xs font-black text-[#FFD700]">🎙️ المايك مفتوح</button>' +
        '<button type="button" onclick="leaveRoom()" class="py-2 px-4 rounded-xl bg-white/10 text-xs font-black">مغادرة</button>' +
      '</div>';

    container.appendChild(el);
    return el;
  }

  function renderRoomMics(room) {
    roomMics = room.micSlots.slice();
    window.roomMics = roomMics;

    var grid = document.getElementById('room-mics-grid');
    if (!grid) return;

    var me = getMe();
    grid.innerHTML = roomMics.map(function (slot, idx) {
      if (slot.user) {
        var uid = String(slot.user.id);
        var isMe = me.id && uid === me.id;
        return (
          '<div class="flex flex-col items-center gap-1">' +
            '<button type="button" onclick="openRoomMicUserCard(' + idx + ')" class="w-12 h-12 rounded-full bg-[#2A0D4E] border-2 ' + (slot.speaking ? 'border-emerald-400 mic-hit' : 'border-[#FFD700]') + ' flex items-center justify-center text-xl">' +
              escHtml(slot.user.av || '👤') +
            '</button>' +
            '<span class="text-[10px] font-bold text-white truncate max-w-full">' + escHtml(slot.user.name) + '</span>' +
            (isMe
              ? '<button type="button" onclick="leaveMicSlot(' + idx + ')" class="text-[9px] text-rose-300 underline">نزول</button>'
              : '<span class="text-[9px] text-purple-300">مايك #' + (idx + 1) + '</span>') +
          '</div>'
        );
      }

      return (
        '<button type="button" onclick="takeMicSlot(' + idx + ')" class="flex flex-col items-center gap-1 group">' +
          '<span class="w-12 h-12 rounded-full bg-white/5 border border-dashed border-[#FFD700]/40 flex items-center justify-center text-base text-[#FFD700] group-hover:bg-white/10">🎙️</span>' +
          '<span class="text-[10px] text-purple-300">مايك #' + (idx + 1) + '</span>' +
        '</button>'
      );
    }).join('');
  }

  function renderActiveRoomHeader(room) {
    var titleEl = document.getElementById('room-title-el');
    var hostNameEl = document.getElementById('room-host-name-el');
    var hostAvEl = document.getElementById('room-host-av');
    var hostBtn = document.getElementById('room-host-btn');

    if (titleEl) titleEl.innerText = room.title || ('غرفة #' + room.id);
    if (hostNameEl) hostNameEl.innerText = 'المضيف: ' + ((room.host && room.host.name) || 'مضيف') + ' • ID: ' + ((room.host && room.host.id) || room.id);
    if (hostAvEl) hostAvEl.innerText = (room.host && room.host.av) || '👑';
    if (hostBtn) {
      hostBtn.onclick = function () {
        openRoomHostCard(room.id);
      };
    }
  }

  function subscribeToActiveRoom(roomId) {
    if (typeof unsubscribeActiveRoom === 'function') {
      try { unsubscribeActiveRoom(); } catch (e) {}
      unsubscribeActiveRoom = null;
    }
    var database = initFirestore();
    if (!database || !roomId) return;

    unsubscribeActiveRoom = database.collection('rooms').doc(String(roomId)).onSnapshot(function (doc) {
      if (!doc || !doc.exists || String(activeRoomId) !== String(roomId)) return;
      var updated = normalizeRoom(Object.assign({ id: roomId }, doc.data() || {}));
      var idx = localRoomsCache.findIndex(function (r) { return String(r.id) === String(roomId); });
      if (idx >= 0) localRoomsCache[idx] = updated;
      else localRoomsCache.push(updated);
      saveLocalRooms(localRoomsCache);
      renderActiveRoomHeader(updated);
      renderRoomMics(updated);
      renderRoomsGrid();
    }, function () {});
  }

  window.openRoomHostCard = function (roomId) {
    var room = findRoom(roomId) || normalizeRoom({ id: roomId || ADMIN_ROOM_ID });
    var host = room.host || { id: String(room.id), name: 'مضيف الغرفة', av: '👑', bio: 'مضيف الغرفة الصوتية ✨' };
    var me = getMe();
    var onMic = room.micSlots.some(function (s) { return s && s.user && String(s.user.id) === String(host.id); });

    if (typeof window.openInspectedUserCard === 'function') {
      window.openInspectedUserCard({
        id: String(host.id || room.id),
        name: host.name || ('مضيف ' + room.id),
        av: host.av || '👑',
        bio: host.bio || 'مضيف الغرفة الصوتية ✨',
        currentRoomId: String(room.id),
        currentRoomTitle: room.title || ('غرفة #' + room.id),
        isSpeaking: Boolean(onMic && String(host.id) === me.id && window.HikawiVoice && window.HikawiVoice.status().speaker)
      });
    }
  };

  window.openRoomMicUserCard = function (slotIndex) {
    var slot = roomMics[slotIndex];
    if (!slot || !slot.user) return;
    var room = findRoom(activeRoomId);
    if (typeof window.openInspectedUserCard === 'function') {
      window.openInspectedUserCard({
        id: String(slot.user.id),
        name: slot.user.name || ('عضو ' + slot.user.id),
        av: slot.user.av || '👤',
        bio: 'عضو في الغرفة الصوتية ✨',
        currentRoomId: room ? String(room.id) : (activeRoomId ? String(activeRoomId) : ''),
        currentRoomTitle: room ? room.title : '',
        isSpeaking: Boolean(slot.speaking)
      });
    }
  };

  window.takeMicSlot = function (slotIndex) {
    var room = findRoom(activeRoomId);
    if (!room) return;
    var me = getMe();
    if (!me.id) {
      alert('سجّل دخولك أولاً لاستلام المايك 🎙️');
      return;
    }

    var idx = Number(slotIndex);
    if (idx < 0 || idx >= room.micSlots.length) return;
    if (room.micSlots[idx].user && String(room.micSlots[idx].user.id) !== me.id) {
      alert('هذا المايك مشغول حالياً');
      return;
    }

    room.micSlots = room.micSlots.map(function (s, i) {
      var sameUser = s.user && String(s.user.id) === me.id;
      if (i === idx) {
        return { index: i, user: { id: me.id, name: me.name, av: me.av }, muted: false, speaking: true };
      }
      return sameUser ? { index: i, user: null, muted: false, speaking: false } : s;
    });

    saveLocalRooms(localRoomsCache);
    syncRoomToFirestore(room);
    renderRoomMics(room);
    setPresence(room.id, room.title, true);
  };

  window.leaveMicSlot = function (slotIndex) {
    var room = findRoom(activeRoomId);
    if (!room) return;
    var me = getMe();
    var idx = Number(slotIndex);

    room.micSlots = room.micSlots.map(function (s, i) {
      if (i === idx || (s.user && String(s.user.id) === me.id)) {
        return { index: i, user: null, muted: false, speaking: false };
      }
      return s;
    });

    saveLocalRooms(localRoomsCache);
    syncRoomToFirestore(room);
    renderRoomMics(room);
    setPresence(room.id, room.title, false);
  };

  window.toggleMute = function () {
    var btn = document.getElementById('mute-btn');
    var mutedNow = false;
    if (btn) {
      var isCurrentlyMuted = String(btn.innerText || '').indexOf('🔇') !== -1;
      mutedNow = !isCurrentlyMuted;
      btn.innerText = mutedNow ? '🔇 المايك مكتوم' : '🎙️ المايك مفتوح';
    }
    if (activeRoomId) {
      var room = findRoom(activeRoomId);
      setPresence(activeRoomId, room ? room.title : '', !mutedNow);
    }
  };

  window.enterRoom = function (roomId) {
    var room = findRoom(roomId) || normalizeRoom({ id: roomId || ADMIN_ROOM_ID });
    if (room.isLocked) {
      var me = getMe();
      if (!me.id || String(room.host.id) !== me.id) {
        alert('هذه الغرفة مقفلة 🔒');
        return;
      }
    }

    activeRoomId = room.id;
    window.activeRoomId = room.id;
    var screen = ensureRoomScreen();
    screen.classList.remove('hidden');

    renderActiveRoomHeader(room);
    renderRoomMics(room);
    syncRoomToFirestore(room);
    subscribeToActiveRoom(room.id);
    setPresence(room.id, room.title, false);

    if (window.HikawiVoice && typeof window.HikawiVoice.join === 'function') {
      window.HikawiVoice.join(room.id);
    }
  };

  window.leaveRoom = function () {
    var prevId = activeRoomId;
    var me = getMe();

    if (prevId) {
      var room = findRoom(prevId);
      if (room && me.id) {
        room.micSlots = room.micSlots.map(function (s) {
          return (s.user && String(s.user.id) === me.id)
            ? { index: s.index, user: null, muted: false, speaking: false }
            : s;
        });
        saveLocalRooms(localRoomsCache);
        syncRoomToFirestore(room);
      }
    }

    if (typeof unsubscribeActiveRoom === 'function') {
      try { unsubscribeActiveRoom(); } catch (e) {}
      unsubscribeActiveRoom = null;
    }

    activeRoomId = null;
    window.activeRoomId = null;

    var screen = document.getElementById('room-screen');
    if (screen) screen.classList.add('hidden');

    if (window.HikawiVoice && typeof window.HikawiVoice.leave === 'function') {
      window.HikawiVoice.leave();
    }

    setPresence('', '', false);
  };

  window.openCreateRoom = function () {
    var me = getMe();
    var title = prompt('اكتب اسم الغرفة الجديدة:', 'سهرة ' + (me.name || 'حكاوي'));
    if (title === null) return;
    var cleanTitle = String(title || '').trim();
    if (!cleanTitle) {
      alert('اكتب اسماً للغرفة أولاً');
      return;
    }

    var micsInput = prompt('عدد المايكات (من 5 إلى 25):', '10');
    var micsCount = Math.max(5, Math.min(25, Number(micsInput || 10) || 10));
    var newId = Math.floor(100000 + Math.random() * 899999);

    var newRoom = normalizeRoom({
      id: newId,
      title: cleanTitle,
      mics: micsCount,
      theme: 'queen',
      host: {
        id: me.id || String(newId),
        name: me.name || 'مضيف الغرفة',
        av: me.av || '👑',
        bio: 'منشئ الغرفة الصوتية ✨'
      },
      micSlots: buildEmptySlots(micsCount)
    });

    localRoomsCache.unshift(newRoom);
    saveLocalRooms(localRoomsCache);
    syncRoomToFirestore(newRoom);
    renderRoomsGrid();
    window.enterRoom(newRoom.id);
  };

  function subscribeToRoomsList() {
    if (typeof unsubscribeRooms === 'function') {
      try { unsubscribeRooms(); } catch (e) {}
      unsubscribeRooms = null;
    }
    var database = initFirestore();
    if (!database) return;

    unsubscribeRooms = database.collection('rooms').onSnapshot(function (snap) {
      if (!snap || snap.empty) return;
      var byId = {};
      localRoomsCache.forEach(function (r) {
        byId[String(r.id)] = normalizeRoom(r);
      });
      snap.forEach(function (doc) {
        var data = doc.data() || {};
        var rid = String(data.id || doc.id || '');
        if (rid) {
          byId[rid] = normalizeRoom(Object.assign({ id: rid }, data));
        }
      });
      localRoomsCache = Object.keys(byId).map(function (k) { return byId[k]; });
      saveLocalRooms(localRoomsCache);
      renderRoomsGrid();
    }, function () {});
  }

  window.initRooms = function () {
    initFirestore();
    loadLocalRooms();
    renderRoomsGrid();
    subscribeToRoomsList();
  };

  window.HikawiRoomsHelpers = {
    initFirestore: initFirestore,
    getRoom: findRoom
  };

  if (document.readyState !== 'loading') {
    window.initRooms();
  } else {
    document.addEventListener('DOMContentLoaded', window.initRooms);
  }
})();
