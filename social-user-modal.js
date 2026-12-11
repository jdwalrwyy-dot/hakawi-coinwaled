(function () {
  'use strict';

  var SOCIAL_STATE_KEY = 'hikawi_social_relations_v1';
  var BLOCKED_PREFIX = 'hikawi_queen_blocked_v2_';
  var REPORTS_KEY = 'hikawi_queen_reports_v1';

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
  var unsubscribeTargetDoc = null;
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

  function escAttr(str) {
    return escHtml(str).replace(/'/g, '&#39;');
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

  function stopTargetListener() {
    if (typeof unsubscribeTargetDoc === 'function') {
      try { unsubscribeTargetDoc(); } catch (e) {}
      unsubscribeTargetDoc = null;
    }
  }

  function removeConflictingOverlays() {
    var instant = document.getElementById('hikawi-room-instant-card');
    if (instant) instant.remove();
    if (typeof window.closeStoryViewer === 'function') {
      try { window.closeStoryViewer(); } catch (e) {}
    }
  }

  window.setHikawiUserRoomPresence = function (roomId, roomTitle, isSpeaking) {
    var uid = String((window.currentUser && window.currentUser.id) || '').trim();
    var database = getDb();
    if (!uid || !database) return;

    var cleanRoomId = roomId ? String(roomId).trim() : '';
    var payload = {
      id: uid,
      name: (window.currentUser && window.currentUser.name) || 'عضو',
      av: (window.currentUser && window.currentUser.av) || '👑',
      currentRoomId: cleanRoomId || null,
      currentRoomTitle: cleanRoomId ? (roomTitle || ('غرفة ' + cleanRoomId)) : '',
      roomUpdatedAt: Date.now()
    };
    if (typeof isSpeaking === 'boolean') {
      payload.isSpeaking = cleanRoomId ? isSpeaking : false;
    } else if (!cleanRoomId) {
      payload.isSpeaking = false;
    }

    database.collection('users').doc(uid).set(payload, { merge: true }).catch(function () {});
  };

  window.setHikawiUserSpeakingState = function (isSpeaking) {
    var uid = String((window.currentUser && window.currentUser.id) || '').trim();
    var database = getDb();
    if (!uid || !database) return;

    database.collection('users').doc(uid).set({
      isSpeaking: Boolean(isSpeaking),
      speakingUpdatedAt: Date.now()
    }, { merge: true }).catch(function () {});
  };

  function attachRealtimeTargetListener(target) {
    stopTargetListener();
    var database = getDb();
    if (!database || !target || !target.id) return;

    unsubscribeTargetDoc = database.collection('users').doc(String(target.id)).onSnapshot(function (doc) {
      if (!doc || !doc.exists || !currentTarget || String(currentTarget.id) !== String(target.id)) return;
      var d = doc.data() || {};
      currentTarget.currentRoomId = d.currentRoomId || '';
      currentTarget.currentRoomTitle = d.currentRoomTitle || '';
      currentTarget.isSpeaking = Boolean(d.isSpeaking);
      if (d.name) currentTarget.name = d.name;
      if (d.av) currentTarget.av = d.av;
      if (d.bio) currentTarget.bio = d.bio;
      if (d.photo) currentTarget.photo = d.photo;
      renderCard();
    }, function () {});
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
      modal.className = 'hidden fixed inset-0 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4';
      modal.style.setProperty('z-index', '95', 'important');
      modal.setAttribute('onclick', 'if(event.target===this)closeInspectedUserCard()');
      container.appendChild(modal);
    }
    return modal;
  }

  function renderCard() {
    if (!currentTarget) return;
    removeConflictingOverlays();
    var modal = ensureModalContainer();
    var bucket = getUserBucket();
    var tid = String(currentTarget.id);
    var myId = getActiveUserId();
    var isSelf = String(tid) === String(myId);

    var isFollowing = bucket.following.indexOf(tid) !== -1;
    var isFriend = bucket.friends.indexOf(tid) !== -1;
    var isRequested = bucket.requests.indexOf(tid) !== -1;
    var mutuals = getMutualFriends(tid);
    var inRoom = Boolean(currentTarget.currentRoomId);
    var voiceBadge = inRoom
      ? (currentTarget.isSpeaking ? ' • 🎙️ متحدث الآن' : ' • 🎧 مستمع')
      : '';

    var followBtnLabel = isFollowing ? '✓ إلغاء المتابعة' : '➕ متابعة';
    var friendBtnLabel = isFriend
      ? '✅ إلغاء الصداقة'
      : (isRequested ? '⏳ إلغاء الطلب' : '➕ إضافة صديق');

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
            ? '<img src="' + escAttr(currentTarget.photo) + '" class="w-16 h-16 rounded-full object-cover border-2 border-[#FFD700]" />'
            : '<div class="w-16 h-16 rounded-full bg-[#2A0D4E] border-2 border-[#FFD700] flex items-center justify-center text-3xl">' + escHtml(currentTarget.av || '👑') + '</div>') +
          '<h3 class="text-sm font-black text-white">' + escHtml(currentTarget.name) + '</h3>' +
          '<div class="flex items-center gap-1.5 bg-black/35 border border-[#FFD700]/35 px-3 py-1 rounded-full">' +
            '<span class="text-[11px] font-black text-[#FFD700]">ID: ' + escHtml(tid) + '</span>' +
            '<button type="button" data-copy-id="' + escAttr(tid) + '" onclick="copyInspectedUserId(this.getAttribute(\'data-copy-id\'))" class="text-xs px-1.5 py-0.5 rounded-md bg-white/10 hover:bg-white/20 text-white" title="نسخ الـ ID">📋 نسخ</button>' +
          '</div>' +
          '<p class="text-[11px] text-purple-200/85">' + escHtml(currentTarget.bio || 'عضو في حكاوي كوين ✨') + '</p>' +
        '</div>' +

        '<div class="bg-black/35 border border-[#FFD700]/30 rounded-2xl p-2.5 flex items-center justify-between gap-2">' +
          '<div class="min-w-0">' +
            '<div class="text-[10px] font-bold text-purple-300">الموقع الحالي</div>' +
            '<div class="text-xs font-black truncate ' + (inRoom ? 'text-emerald-300' : 'text-purple-200/75') + '">' +
              (inRoom ? ('غرفة: ' + escHtml(currentTarget.currentRoomTitle || ('#' + currentTarget.currentRoomId)) + escHtml(voiceBadge)) : 'غير متواجد في غرفة حالياً') +
            '</div>' +
          '</div>' +
          (inRoom
            ? '<button type="button" onclick="trackInspectedUserRoom()" class="px-3 py-1.5 rounded-xl gold-gradient text-[#1A0833] text-xs font-black shrink-0 shadow">📍 تتبع</button>'
            : '<span class="px-2.5 py-1 rounded-xl bg-white/10 text-[10px] text-purple-300 shrink-0">خارج الغرف</span>') +
        '</div>' +

        (isSelf
          ? '<div class="py-2.5 rounded-xl bg-white/5 border border-white/10 text-center text-[11px] text-purple-200 font-bold">هذا حسابك أنت 👑</div>'
          : (
        '<div class="grid grid-cols-2 gap-2">' +
          '<button type="button" onclick="toggleFollowInspectedUser()" class="py-2 rounded-xl text-xs font-black border ' +
            (isFollowing ? 'bg-emerald-500/20 border-emerald-400 text-emerald-200' : 'bg-[#260B47] border-[#FFD700]/45 text-[#FFD700]') + '">' +
            followBtnLabel +
          '</button>' +
          '<button type="button" onclick="toggleAddFriendInspectedUser()" class="py-2 rounded-xl text-xs font-black border ' +
            (isFriend
              ? 'bg-emerald-500/20 border-emerald-400 text-emerald-200'
              : (isRequested
                ? 'bg-amber-500/15 border-amber-400/60 text-amber-200'
                : 'gold-gradient border-[#FFD700] text-[#1A0833]')) + '">' +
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
          '<button type="button" onclick="reportInspectedFromCard()" class="py-2 rounded-xl bg-amber-500/25 border border-amber-400/50 text-amber-200 text-xs font-black">🚩 إبلاغ</button>' +
        '</div>'
          )) +
      '</div>';

    modal.classList.remove('hidden');
    modal.style.setProperty('z-index', '95', 'important');
  }

  window.openInspectedUserCard = function (userObj) {
    if (!userObj || (!userObj.id && !userObj.name)) return;
    loadRelState();
    var cleanId = String(userObj.id || ('u_' + userObj.name)).trim();
    var known = ALL_KNOWN_USERS.find(function (x) { return String(x.id) === cleanId; }) || {};

    currentTarget = {
      id: cleanId,
      name: userObj.name || known.name || ('عضو ' + cleanId),
      av: userObj.av || known.av || '👑',
      photo: userObj.photo || known.photo || '',
      bio: userObj.bio || known.bio || 'عضو في حكاوي كوين ✨',
      currentRoomId: userObj.currentRoomId || '',
      currentRoomTitle: userObj.currentRoomTitle || '',
      isSpeaking: Boolean(userObj.isSpeaking)
    };
    renderCard();
    attachRealtimeTargetListener(currentTarget);
  };

  window.openMessageUserCard = function (userId, name, av) {
    var cleanId = String(userId || '').trim();
    if (!cleanId && !name) return;
    window.openInspectedUserCard({
      id: cleanId || ('u_' + name),
      name: name || ('عضو ' + cleanId),
      av: av || '👤',
      bio: 'عضو في حكاوي كوين ✨'
    });
  };

  window.trackInspectedUserRoom = function () {
    if (!currentTarget || !currentTarget.currentRoomId) return;
    var rid = currentTarget.currentRoomId;
    window.closeInspectedUserCard();
    if (typeof window.switchTab === 'function') {
      window.switchTab('rooms');
    }
    if (typeof window.enterRoom === 'function') {
      window.enterRoom(rid);
    } else if (typeof window.openRoomModal === 'function') {
      window.openRoomModal(rid);
    }
  };

  window.closeInspectedUserCard = function () {
    stopTargetListener();
    removeConflictingOverlays();
    var modal = document.getElementById('hikawi-user-card-modal');
    if (modal) modal.classList.add('hidden');
    currentTarget = null;
  };

  window.copyInspectedUserId = function (uid) {
    var val = String(uid || '').trim();
    if (!val) return;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(val).then(function () {
        alert('تم نسخ الـ ID: ' + val + ' ✅');
      }).catch(function () {
        prompt('انسخ الـ ID:', val);
      });
    } else {
      prompt('انسخ الـ ID:', val);
    }
  };

  window.toggleFollowInspectedUser = function () {
    if (!currentTarget) return;
    loadRelState();
    var bucket = getUserBucket();
    var tid = String(currentTarget.id);
    var name = currentTarget.name || ('عضو ' + tid);
    var idx = bucket.following.indexOf(tid);
    if (idx === -1) {
      bucket.following.push(tid);
      saveRelState();
      renderCard();
      alert('تمت متابعة ' + name + ' ✨');
    } else {
      bucket.following.splice(idx, 1);
      saveRelState();
      renderCard();
      alert('تم إلغاء متابعة ' + name);
    }
  };

  window.toggleAddFriendInspectedUser = function () {
    if (!currentTarget) return;
    loadRelState();
    var bucket = getUserBucket();
    var tid = String(currentTarget.id);
    var name = currentTarget.name || ('عضو ' + tid);

    var friendIdx = bucket.friends.indexOf(tid);
    if (friendIdx !== -1) {
      if (!confirm('هل تريد إلغاء الصداقة مع ' + name + '؟')) return;
      bucket.friends.splice(friendIdx, 1);
      saveRelState();
      renderCard();
      alert('تم إلغاء الصداقة مع ' + name + ' ✅');
      return;
    }

    var reqIdx = bucket.requests.indexOf(tid);
    if (reqIdx === -1) {
      bucket.requests.push(tid);
      saveRelState();
      renderCard();
      alert('تم إرسال طلب صداقة إلى ' + name + ' 🤝');
    } else {
      bucket.requests.splice(reqIdx, 1);
      saveRelState();
      renderCard();
      alert('تم إلغاء طلب الصداقة');
    }
  };

  window.sendGiftToInspectedUser = function () {
    if (!currentTarget) return;
    var target = currentTarget;
    window.closeInspectedUserCard();

    if (typeof window.openGifts === 'function') {
      if (typeof window.selectGiftTarget === 'function') {
        var micIdx = -1;
        if (window.roomMics && Array.isArray(window.roomMics)) {
          for (var i = 0; i < window.roomMics.length; i++) {
            var slot = window.roomMics[i];
            if (slot && slot.user && String(slot.user.id) === String(target.id)) {
              micIdx = i;
              break;
            }
          }
        }
        if (micIdx >= 0) {
          window.selectGiftTarget('mic', micIdx, target.name);
        } else {
          window.selectGiftTarget('user', target.id, target.name);
        }
      }
      window.openGifts();
      return;
    }

    if (typeof window.openRoomGiftModal === 'function') {
      window.openRoomGiftModal(window.activeRoomId || 111);
      if (typeof window.selectGiftTarget === 'function') {
        window.selectGiftTarget(target.id);
      }
      return;
    }

    alert('🎁 إرسال هدية إلى ' + target.name + ' (ID: ' + target.id + ')');
  };

  window.openDmWithInspectedUser = function () {
    if (!currentTarget) return;
    var target = currentTarget;
    window.closeInspectedUserCard();
    if (typeof window.switchTab === 'function') {
      window.switchTab('messages');
    }
    if (typeof window.openPrivateChat === 'function') {
      window.openPrivateChat(target.id, target.name, target.av);
    } else if (typeof window.openDirectChat === 'function') {
      window.openDirectChat('dm_' + target.id);
    } else {
      alert('💬 فتح الرسائل الخاصة مع ' + target.name + ' (ID: ' + target.id + ')');
    }
  };

  window.blockInspectedFromCard = function () {
    if (!currentTarget) return;
    var target = currentTarget;
    var myId = getActiveUserId();
    try {
      var raw = localStorage.getItem(BLOCKED_PREFIX + myId);
      var list = raw ? JSON.parse(raw) : [];
      if (!Array.isArray(list)) list = [];
      if (!list.some(function (b) { return String(b.id) === String(target.id); })) {
        list.unshift({
          id: String(target.id),
          name: target.name,
          av: target.av || '👤',
          blockedAt: new Date().toISOString()
        });
        localStorage.setItem(BLOCKED_PREFIX + myId, JSON.stringify(list));
      }
    } catch (e) {}
    var database = getDb();
    if (database && myId && myId !== 'guest_user' && typeof firebase !== 'undefined' && firebase.firestore && firebase.firestore.FieldValue) {
      database.collection('users').doc(myId).set({
        blockedIds: firebase.firestore.FieldValue.arrayUnion(String(target.id)),
        updatedAt: Date.now()
      }, { merge: true }).catch(function () {});
    }
    window.closeInspectedUserCard();
    alert('تم حظر ' + target.name + ' 🚫');
  };

  window.reportInspectedFromCard = function () {
    if (!currentTarget) return;
    var target = currentTarget;
    var reporter = window.currentUser || {};
    var reason = prompt('اكتب سبب البلاغ عن ' + target.name + ':', 'محتوى غير لائق أو إزعاج');
    if (reason === null) return;
    var cleanReason = String(reason || '').trim() || 'سبب آخر';
    var entry = {
      id: 'rep_' + Date.now(),
      kind: 'user',
      targetName: target.name,
      targetId: String(target.id),
      reportedBy: reporter.name || 'عضو',
      reportedById: String(reporter.id || ''),
      reason: cleanReason,
      createdAt: new Date().toISOString()
    };
    try {
      var raw = localStorage.getItem(REPORTS_KEY);
      var list = raw ? JSON.parse(raw) : [];
      if (!Array.isArray(list)) list = [];
      list.unshift(entry);
      localStorage.setItem(REPORTS_KEY, JSON.stringify(list.slice(0, 50)));
    } catch (e) {}
    var database = getDb();
    if (database) {
      database.collection('reports').doc(entry.id).set(entry).catch(function () {});
    }
    window.closeInspectedUserCard();
    alert('تم إرسال البلاغ بنجاح ✅');
  };

  loadRelState();
})();
```[span_12](start_span)[span_12](end_span)[span_13](start_span)[span_13](end_span)[span_14](start_span)[span_14](end_span)[span_15](start_span)[span_15](end_span)

---

### خطوات الرفع والتحقق على GitHub

http://googleusercontent.com/lmdx_content/fLiJinphEfvJYyCqnkgzXIQlYyXNmeehLcOuTztQmAQYPrgsxWydloBzpigMWKbipqsKUqFsPiWLbiLGsLdhPlQYzIWwbApAadsXisDfgRsvisEmJlAUCLQlTClGDmLCtlDuiLLGNYDeHAxVuLAfSbIplmmiFiwZZZotLvjwPnTVbDUfEpkemkBDwAUrEQQdeTmgfAdynuZZYtigWdFruSsGenTIzQsgnUMvKdAgtBLndEHmUpVijRxmRtGdwCyfWFBDuJWwqBzWLPMfiJuquAHYSFJmqCVjXioGdLKxhMHzMEMooXNsNtsRaRUXbeHYiHBZeRthxXIMFjghrsfjgkqWIuwvICTsCmgctOJJfbqOeKAdcnakxJHYvTbkZTvXINCqGvwsgiOpfsPwqTLGRuMsftKsrIGgkqwbveWHoSaLAyvxTSBpNkkeTGRYShtuFCBdyOUHPTuhFYcALepEgdcQsPvtqvxyDFOSEIuGyFTkmqfldyEghtCRevnPOHANCPEQnFXaxrbDLvVZQtjIGFmqzDYstySkzbMaoUuGZeHdBAvxrXJxUeYzloaTHogtIxnZxjMcKbjNgtbKDwDgAevdCKwuxzRVKSaAPMGrFPnlFRYxBdadQsuXDFiOJogSkHHGwjIROjpYJdIYTydGlbglkIxAfeoAPFhLWnCIrpZSfyPhEFuAsWOztZHfUOnFFEIcEJvXPPgqnCNlAUtYnwvSTyftLEuUzTPhBllRsE52029

http://googleusercontent.com/lmdx_content/rlrhPUeWlUoBwLgNLUMxDRIQZRUkrXFEpVMVijZVEKRhPwpHuwAvZhChUNdnuXtoUqZTkgCQWxHtYBiwqViOAKnXtfrHHTGZbFMqJzQTdCqcpmPJiiPppDrRZotouOBjsJVuTqbaaQnTsCaOMmYAuqnGiMbZZzHktLtJmaYFBoQBvFqpKedwNBOPKQznlHZoxaQKaqpwsRJnXtXkTMtXDLABmNxbJfOaLmyZuMAjyapGmfvNmhanqjtApvoBomGwVFzjHfFpqERUf52030
