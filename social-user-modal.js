(function () {
  var SOCIAL_STATE_KEY = 'hikawi_social_relations_v1';
  var FIREBASE_CFG = {
    apiKey: "AIzaSyD-gSaq6GIuHeVUO-ZVLT3qBO-zPMouRtU",
    authDomain: "waled-8d03c.firebaseapp.com",
    projectId: "waled-8d03c",
    storageBucket: "waled-8d03c.firebasestorage.app",
    messagingSenderId: "687999441241",
    appId: "1:687999441241:web:9d3f1ff22720a91a63d448",
    measurementId: "G-W1F3F7T39J"
  };

  var ALL_KNOWN_USERS = [
    { id: '111', name: 'الملكة حكاوي', av: '👸', bio: 'إدارة حكاوي كوين الرسمية 👑', friends: ['809764', '103418', 'host_1002'] },
    { id: 'host_1002', name: 'أبو الفوارس', av: '🦁', bio: 'صاحب سهرة الصعيد والجدعان 🔥', friends: ['809764', '111'] },
    { id: 'host_1003', name: 'كابتن مصر', av: '🦅', bio: 'مجلس الملوك VIP 🦅', friends: ['103418', 'host_1004'] },
    { id: 'host_1004', name: 'نور الهدى', av: '🦋', bio: 'سهرة النجوم والمواهب 🌟', friends: ['809764', '103418'] }
  ];

  var relState = {
    following: {},
    friendRequestsSent: {},
    friends: {},
    userFriendsMap: {}
  };

  var currentTarget = null;
  var db = null;

  function getDb() {
    if (db) return db;
    try {
      if (window.firebase && firebase.firestore) {
        if (!firebase.apps || !firebase.apps.length) {
          firebase.initializeApp(FIREBASE_CFG);
        }
        db = firebase.firestore();
      }
    } catch (e) {}
    return db;
  }

  function escHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function getActiveUserId() {
    var u = window.currentUser || {};
    return String(u.id || '').trim() || 'guest_user';
  }

  function getUserBucket() {
    var uid = getActiveUserId();
    if (!relState.following[uid]) relState.following[uid] = [];
    if (!relState.friendRequestsSent[uid]) relState.friendRequestsSent[uid] = [];
    if (!relState.friends[uid]) relState.friends[uid] = ['host_1002', 'host_1004'];
    return {
      following: relState.following[uid],
      requests: relState.friendRequestsSent[uid],
      friends: relState.friends[uid]
    };
  }

  function loadRelState() {
    try {
      var raw = localStorage.getItem(SOCIAL_STATE_KEY);
      if (raw) {
        var parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') {
          relState = Object.assign({
            following: {},
            friendRequestsSent: {},
            friends: {},
            userFriendsMap: {}
          }, parsed);
        }
      }
    } catch (e) {}

    ALL_KNOWN_USERS.forEach(function (u) {
      if (!relState.userFriendsMap[u.id]) {
        relState.userFriendsMap[u.id] = u.friends || [];
      }
    });
  }

  function saveRelState() {
    try {
      localStorage.setItem(SOCIAL_STATE_KEY, JSON.stringify(relState));
    } catch (e) {}
  }

  function getMutualFriends(targetId) {
    var bucket = getUserBucket();
    var myFriends = new Set(bucket.friends || []);
    var theirFriends = relState.userFriendsMap[String(targetId)] || [];
    var mutualIds = theirFriends.filter(function (fid) {
      return myFriends.has(String(fid)) && String(fid) !== getActiveUserId();
    });

    return mutualIds.map(function (mid) {
      var found = ALL_KNOWN_USERS.find(function (x) { return String(x.id) === String(mid); });
      return found || { id: mid, name: 'عضو ' + mid, av: '👤' };
    });
  }

  // تسجيل وتحديث وجود المستخدم داخل غرفة أو خروجه منها في Firestore
  window.setHikawiUserRoomPresence = function (roomId, roomTitle) {
    var uid = String((window.currentUser && window.currentUser.id) || '').trim();
    var database = getDb();
    if (!uid || !database) return;

    var cleanRoomId = roomId ? String(roomId).trim() : '';
    database.collection('users').doc(uid).set({
      id: uid,
      name: (window.currentUser && window.currentUser.name) || 'عضو',
      av: (window.currentUser && window.currentUser.av) || '👑',
      currentRoomId: cleanRoomId || null,
      currentRoomTitle: cleanRoomId ? (roomTitle || ('غرفة ' + cleanRoomId)) : '',
      roomUpdatedAt: Date.now()
    }, { merge: true }).catch(function () {});
  };

  function refreshTargetPresenceFromFirestore(target) {
    var database = getDb();
    if (!database || !target || !target.id) return;

    database.collection('users').doc(String(target.id)).get().then(function (doc) {
      if (!doc || !doc.exists || !currentTarget || String(currentTarget.id) !== String(target.id)) return;
      var d = doc.data() || {};
      currentTarget.currentRoomId = d.currentRoomId || '';
      currentTarget.currentRoomTitle = d.currentRoomTitle || '';
      if (d.name) currentTarget.name = d.name;
      if (d.av) currentTarget.av = d.av;
      if (d.bio) currentTarget.bio = d.bio;
      renderCard();
    }).catch(function () {});
  }

  function ensureModalContainer() {
    var container = document.getElementById('modals-container');
    if (!container) {
      container = document.createElement('div');
      container.id = 'modals-container';
      document.body.appendChild(container);
    }
    var modal = document.getElementById('hikawi-user-card-modal');
    if (!modal) {
      modal = document.createElement('div');
      modal.id = 'hikawi-user-card-modal';
      modal.className = 'hidden fixed inset-0 z-[70] bg-black/85 backdrop-blur-sm flex items-center justify-center p-4';
      modal.setAttribute('onclick', 'if(event.target===this)closeInspectedUserCard()');
      container.appendChild(modal);
    }
    return modal;
  }

  function renderCard() {
    if (!currentTarget) return;
    var modal = ensureModalContainer();
    var bucket = getUserBucket();
    var tid = String(currentTarget.id);

    var isFollowing = bucket.following.indexOf(tid) !== -1;
    var isFriend = bucket.friends.indexOf(tid) !== -1;
    var isRequested = bucket.requests.indexOf(tid) !== -1;
    var mutuals = getMutualFriends(tid);
    var inRoom = Boolean(currentTarget.currentRoomId);

    var friendBtnLabel = isFriend
      ? '✅ صديق'
      : (isRequested ? '⏳ تم الإرسال' : '➕ إضافة صديق');

    var mutualsHtml = mutuals.length
      ? mutuals.map(function (m) {
          return '<span class="inline-flex items-center gap-1 px-2 py-1 rounded-full bg-[#240944] border border-[#FFD700]/30 text-[10px] font-bold text-purple-100">' +
            '<span>' + escHtml(m.av || '👤') + '</span>' +
            '<span>' + escHtml(m.name) + '</span>' +
          '</span>';
        }).join('')
      : '<span class="text-[11px] text-purple-300/75">لا يوجد أصدقاء مشتركين حالياً</span>';

    modal.innerHTML =
      '<div class="royal-card w-full max-w-sm rounded-3xl p-4 space-y-3 border border-[#FFD700]/60 relative">' +
        '<button type="button" onclick="closeInspectedUserCard()" class="absolute top-3 left-3 w-7 h-7 rounded-full bg-white/10 text-xs font-bold">✕</button>' +

        '<div class="flex flex-col items-center text-center pt-1 space-y-1.5">' +
          (currentTarget.photo
            ? '<img src="' + escHtml(currentTarget.photo) + '" class="w-16 h-16 rounded-full object-cover border-2 border-[#FFD700]" />'
            : '<div class="w-16 h-16 rounded-full bg-[#2A0D4E] border-2 border-[#FFD700] flex items-center justify-center text-3xl">' + escHtml(currentTarget.av || '👑') + '</div>') +
          '<h3 class="text-sm font-black text-white">' + escHtml(currentTarget.name) + '</h3>' +
          '<div class="flex items-center gap-1.5 bg-black/35 border border-[#FFD700]/35 px-3 py-1 rounded-full">' +
            '<span class="text-[11px] font-black text-[#FFD700]">ID: ' + escHtml(tid) + '</span>' +
            '<button type="button" onclick="copyInspectedUserId(\'' + escHtml(tid) + '\')" class="text-xs px-1.5 py-0.5 rounded-md bg-white/10 hover:bg-white/20 text-white" title="نسخ الـ ID">📋 نسخ</button>' +
          '</div>' +
          '<p class="text-[11px] text-purple-200/85">' + escHtml(currentTarget.bio || 'عضو في حكاوي كوين ✨') + '</p>' +
        '</div>' +

        '<div class="bg-black/35 border border-[#FFD700]/30 rounded-2xl p-2.5 flex items-center justify-between gap-2">' +
          '<div class="min-w-0">' +
            '<div class="text-[10px] font-bold text-purple-300">الموقع الحالي</div>' +
            '<div class="text-xs font-black truncate ' + (inRoom ? 'text-emerald-300' : 'text-purple-200/75') + '">' +
              (inRoom ? ('🎙️ داخل غرفة: ' + escHtml(currentTarget.currentRoomTitle || ('#' + currentTarget.currentRoomId))) : 'غير متواجد في غرفة حالياً') +
            '</div>' +
          '</div>' +
          (inRoom
            ? '<button type="button" onclick="trackInspectedUserRoom()" class="px-3 py-1.5 rounded-xl gold-gradient text-[#1A0833] text-xs font-black shrink-0 shadow">📍 تتبع</button>'
            : '<span class="px-2.5 py-1 rounded-xl bg-white/10 text-[10px] text-purple-300 shrink-0">خارج الغرف</span>') +
        '</div>' +

        '<div class="grid grid-cols-2 gap-2">' +
          '<button type="button" onclick="toggleFollowInspectedUser()" class="py-2 rounded-xl text-xs font-black border ' +
            (isFollowing ? 'bg-emerald-500/20 border-emerald-400 text-emerald-200' : 'bg-[#260B47] border-[#FFD700]/45 text-[#FFD700]') + '">' +
            (isFollowing ? '✓ متابَع' : '➕ متابعة') +
          '</button>' +
          '<button type="button" onclick="toggleAddFriendInspectedUser()" class="py-2 rounded-xl text-xs font-black border ' +
            (isFriend ? 'bg-emerald-500/20 border-emerald-400 text-emerald-200' : 'gold-gradient border-[#FFD700] text-[#1A0833]') + '">' +
            friendBtnLabel +
          '</button>' +
        '</div>' +

        '<div class="grid grid-cols-2 gap-2">' +
          '<button type="button" onclick="sendGiftToInspectedUser()" class="py-2 rounded-xl bg-[#2E1052] border border-[#FFD700]/50 text-[#FFD700] text-xs font-black">🎁 إرسال هدية</button>' +
          '<button type="button" onclick="openDmWithInspectedUser()" class="py-2 rounded-xl bg-[#260B47] border border-purple-400/40 text-white text-xs font-black">💬 رسالة على الخاص</button>' +
        '</div>' +

        '<div class="bg-black/30 border border-purple-500/25 rounded-2xl p-2.5 space-y-1.5">' +
          '<div class="flex items-center justify-between">' +
            '<span class="text-[11px] font-black text-[#FFD700]">👥 الأصدقاء المشتركين</span>' +
            '<span class="text-[10px] font-bold text-purple-200">' + mutuals.length + ' مشترك</span>' +
          '</div>' +
          '<div class="flex flex-wrap gap-1.5">' + mutualsHtml + '</div>' +
        '</div>' +

        '<div class="grid grid-cols-2 gap-2 pt-1">' +
          '<button type="button" onclick="blockInspectedFromCard()" class="py-2 rounded-xl bg-red-600/85 text-white text-xs font-black">🚫 حظر</button>' +
          '<button type="button" onclick="reportInspectedFromCard()" class="py-2 rounded-xl bg-amber-5
