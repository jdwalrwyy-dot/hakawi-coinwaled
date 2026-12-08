(function () {
  'use strict';

  var AVATARS = ['👑', '🦁', '🦅', '👸', '💎', '🔥', '🎙️', '🌟'];
  var BLOCKED_PREFIX = 'hikawi_queen_blocked_v2_';
  var STATS_PREFIX = 'hikawi_queen_stats_v2_';
  var ADMIN_EMAILS = [
    'jdwalrwyy@gmail.com',
    'waledwwwz41@gmail.com'
  ];

  var FIREBASE_CONFIG = {
    apiKey: "AIzaSyD-gSaq6GIuHeVUO-ZVLT3qBO-zPMouRtU",
    authDomain: "waled-8d03c.firebaseapp.com",
    projectId: "waled-8d03c",
    storageBucket: "waled-8d03c.firebasestorage.app",
    messagingSenderId: "687999441241",
    appId: "1:687999441241:web:9d3f1ff22720a91a63d448",
    measurementId: "G-W1F3F7T39J"
  };

  var SAMPLE_USERS = [
    { id: '111', name: 'الملكة حكاوي', av: '👸', photo: '', bio: 'إدارة حكاوي كوين الرسمية 👑', commentsCount: 142, giftsCount: 380 },
    { id: '1002', name: 'أبو الفوارس', av: '🦁', photo: '', bio: 'صاحب سهرة الصعيد والجدعان 🔥', commentsCount: 89, giftsCount: 215 },
    { id: '1003', name: 'كابتن مصر', av: '🦅', photo: '', bio: 'مجلس الملوك VIP 🦅', commentsCount: 64, giftsCount: 150 },
    { id: '1004', name: 'نور الهدى', av: '🦋', photo: '', bio: 'سهرة النجوم والمواهب 🌟', commentsCount: 112, giftsCount: 290 }
  ];

  var db = null;
  var userStats = { commentsCount: 0, giftsCount: 0 };
  var unsubscribeStats = null;
  var lastBoundUserId = '';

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
      console.warn('Profile Firestore init error:', e && e.message);
    }
    return db;
  }

  function esc(s) {
    return String(s || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function normalizeEmail(e) {
    return String(e || '').trim().toLowerCase();
  }

  function isAdminAccount(u) {
    var authEmail = (window.firebase && firebase.auth && firebase.auth().currentUser && firebase.auth().currentUser.email) || '';
    var clean = normalizeEmail(authEmail || (u && u.email) || '');
    return ADMIN_EMAILS.indexOf(clean) !== -1;
  }

  function getUser() {
    if (window.currentUser && window.currentUser.id) {
      window.currentUser.id = String(window.currentUser.id).trim();
      if (!window.currentUser.name) window.currentUser.name = 'عضو ' + window.currentUser.id;
      if (!window.currentUser.av) window.currentUser.av = '👑';
      if (typeof window.currentUser.coins !== 'number') window.currentUser.coins = 0;
      if (typeof window.currentUser.commentsCount !== 'number') {
        window.currentUser.commentsCount = Number(userStats.commentsCount || 0);
      }
      if (typeof window.currentUser.giftsCount !== 'number') {
        window.currentUser.giftsCount = Number(userStats.giftsCount || 0);
      }
      return window.currentUser;
    }

    try {
      var raw = JSON.parse(localStorage.getItem('hikawi_queen_user_v1') || 'null');
      if (raw && raw.id) {
        raw.id = String(raw.id).trim();
        if (!raw.name) raw.name = 'عضو ' + raw.id;
        if (!raw.av) raw.av = '👑';
        if (typeof raw.coins !== 'number') raw.coins = 0;
        window.currentUser = raw;
        return window.currentUser;
      }
    } catch (e) {}

    return {
      id: '',
      name: 'ضيف',
      av: '👑',
      bio: 'عضو في حكاوي كوين ✨',
      coins: 0,
      email: '',
      commentsCount: 0,
      giftsCount: 0
    };
  }

  function loadLocalStats(uid) {
    if (!uid) return { commentsCount: 0, giftsCount: 0 };
    try {
      var raw = JSON.parse(localStorage.getItem(STATS_PREFIX + uid) || 'null');
      if (raw && typeof raw === 'object') {
        return {
          commentsCount: Math.max(0, Number(raw.commentsCount || 0)),
          giftsCount: Math.max(0, Number(raw.giftsCount || 0))
        };
      }
    } catch (e) {}
    return { commentsCount: 0, giftsCount: 0 };
  }

  function saveLocalStats(uid, st) {
    if (!uid) return;
    try {
      localStorage.setItem(STATS_PREFIX + uid, JSON.stringify({
        commentsCount: Math.max(0, Number(st.commentsCount || 0)),
        giftsCount: Math.max(0, Number(st.giftsCount || 0))
      }));
    } catch (e) {}
  }

  function getBlockedList(uid) {
    if (!uid) return [];
    try {
      var raw = JSON.parse(localStorage.getItem(BLOCKED_PREFIX + uid) || '[]');
      return Array.isArray(raw) ? raw : [];
    } catch (e) {
      return [];
    }
  }

  function subscribeUserStats(uid) {
    if (!uid || lastBoundUserId === uid) return;
    lastBoundUserId = uid;
    userStats = loadLocalStats(uid);

    if (typeof unsubscribeStats === 'function') {
      try { unsubscribeStats(); } catch (e) {}
      unsubscribeStats = null;
    }

    var database = initFirestore();
    if (!database) return;

    unsubscribeStats = database.collection('diamond_targets').doc(uid).onSnapshot(function (doc) {
      if (!doc || !doc.exists) return;
      var d = doc.data() || {};
      var remoteGifts = Math.max(0, Number(d.diamonds || 0));
      if (remoteGifts > userStats.giftsCount) {
        userStats.giftsCount = remoteGifts;
        saveLocalStats(uid, userStats);
        if (window.currentUser && String(window.currentUser.id) === uid) {
          window.currentUser.giftsCount = remoteGifts;
        }
        renderProfile();
      }
    }, function () {});
  }

  function showNotice(msg) {
    var box = document.getElementById('profile-notice-msg');
    if (box) {
      box.innerText = msg;
      box.classList.remove('hidden');
      setTimeout(function () {
        if (box) box.classList.add('hidden');
      }, 3000);
    } else {
      alert(msg);
    }
  }

  function openUserCardSafe(userObj) {
    if (typeof window.openInspectedUserCard === 'function') {
      window.openInspectedUserCard(userObj);
    } else {
      alert('البطاقة غير متاحة حالياً، تأكد من تحميل social-user-modal.js');
    }
  }

  function renderProfile() {
    var sec = document.getElementById('tab-profile');
    if (!sec) return;

    var u = getUser();
    var uid = String(u.id || '').trim();
    if (uid) subscribeUserStats(uid);

    var stats = uid ? loadLocalStats(uid) : { commentsCount: 0, giftsCount: 0 };
    var coinsVal = Math.max(0, Number(u.coins || 0));
    var diamondsVal = Math.max(0, Number(u.giftsCount || stats.giftsCount || 0));
    var blocked = getBlockedList(uid);
    var adminAllowed = isAdminAccount(u);
    var cleanEmail = normalizeEmail((window.firebase && window.firebase.auth && window.firebase.auth().currentUser && window.firebase.auth().currentUser.email) || u.email || '');

    var avatarsHtml = AVATARS.map(function (av) {
      var active = (u.av || '👑') === av;
      return '<button type="button" onclick="selectProfileAvatar(\'' + esc(av) + '\')" class="w-9 h-9 rounded-xl flex items-center justify-center text-lg border ' +
        (active ? 'bg-[#FFD700]/20 border-[#FFD700] scale-105' : 'bg-black/30 border-white/10') + '">' +
        esc(av) +
      '</button>';
    }).join('');

    var communityUsersHtml = SAMPLE_USERS.map(function (item) {
      return '<div class="flex items-center justify-between bg-black/30 border border-white/10 rounded-xl px-3 py-2">' +
        '<button type="button" onclick="inspectProfileUserById(\'' + esc(item.id) + '\')" class="flex items-center gap-2 min-w-0 text-right flex-1">' +
          '<span class="w-8 h-8 rounded-full bg-[#2A0D4E] border border-[#FFD700]/40 flex items-center justify-center text-base shrink-0">' + esc(item.av) + '</span>' +
          '<span class="min-w-0">' +
            '<span class="block text-xs font-black text-white truncate">' + esc(item.name) + '</span>' +
            '<span class="block text-[10px] text-purple-300 truncate">ID: ' + esc(item.id) + '</span>' +
          '</span>' +
        '</button>' +
        '<button type="button" onclick="inspectProfileUserById(\'' + esc(item.id) + '\')" class="px-2.5 py-1 rounded-lg bg-white/10 text-[10px] font-bold text-[#FFD700] shrink-0">عرض الكارت</button>' +
      '</div>';
    }).join('');

    var blockedHtml = blocked.length
      ? blocked.map(function (b) {
          return '<div class="flex items-center justify-between bg-black/30 border border-red-500/20 rounded-xl px-3 py-2 text-xs">' +
            '<button type="button" onclick="inspectProfileUserById(\'' + esc(b.id) + '\')" class="font-bold text-white text-right truncate">' + esc(b.av || '👤') + ' ' + esc(b.name || b.id) + ' <span class="text-[10px] text-purple-300">(ID: ' + esc(b.id) + ')</span></button>' +
            '<button type="button" onclick="unblockProfileUser(\'' + esc(b.id) + '\')" class="px-2.5 py-1 rounded-lg bg-emerald-500/20 border border-emerald-400/40 text-emerald-200 text-[10px] font-black shrink-0">فك الحظر</button>' +
          '</div>';
        }).join('')
      : '<p class="text-[11px] text-purple-300/75">لا يوجد مستخدمون محظورون حالياً.</p>';

    sec.innerHTML =
      '<div id="profile-notice-msg" class="hidden rounded-2xl bg-emerald-500/20 border border-emerald-400/50 px-3 py-2 text-xs font-bold text-emerald-200 text-center"></div>' +

      '<div class="royal-card rounded-2xl p-4 space-y-3 border border-[#FFD700]/45">' +
        '<div class="flex items-center justify-between gap-2">' +
          '<div class="flex items-center gap-3 min-w-0">' +
            '<div class="w-14 h-14 rounded-full bg-[#2A0D4E] border-2 border-[#FFD700] flex items-center justify-center text-3xl shrink-0">' + esc(u.av || '👑') + '</div>' +
            '<div class="min-w-0">' +
              '<h2 class="text-sm font-black text-white truncate">' + esc(u.name || 'ضيف') + '</h2>' +
              '<p class="text-[11px] text-[#FFD700] font-bold">ID: ' + esc(uid || '---') + '</p>' +
              '<p class="text-[10px] text-purple-300 truncate">' + esc(cleanEmail || 'غير مرتبط بحساب Google') + '</p>' +
            '</div>' +
          '</div>' +
          (uid
            ? '<button type="button" onclick="inspectProfileUserById(\'' + esc(uid) + '\')" class="px-3 py-1.5 rounded-xl bg-white/10 border border-[#FFD700]/30 text-[11px] font-black text-[#FFD700] shrink-0">بطاقتي</button>'
            : '') +
        '</div>' +

        '<div class="grid grid-cols-2 gap-2 pt-1">' +
          '<div class="bg-black/35 border border-[#FFD700]/30 rounded-xl p-2.5 text-center">' +
            '<div class="text-[10px] text-purple-300">رصيد الكوينز</div>' +
            '<div class="text-sm font-black text-[#FFD700]">🪙 ' + coinsVal.toLocaleString() + '</div>' +
          '</div>' +
          '<div class="bg-black/35 border border-cyan-400/30 rounded-xl p-2.5 text-center">' +
            '<div class="text-[10px] text-purple-300">رصيد الألماس</div>' +
            '<div class="text-sm font-black text-cyan-300">💎 ' + diamondsVal.toLocaleString() + '</div>' +
          '</div>' +
        '</div>' +
      '</div>' +

      '<div id="google-login-box" class="royal-card rounded-2xl p-3.5 space-y-2 border border-[#FFD700]/40">' +
        '<div class="flex items-center justify-between">' +
          '<span class="text-xs font-black text-[#FFD700]">حساب Google</span>' +
          '<span id="google-user-email-badge" class="text-[10px] text-purple-300">' + esc(cleanEmail || 'غير مسجل') + '</span>' +
        '</div>' +
        '<div class="flex gap-2">' +
          '<button type="button" id="google-signin-btn" onclick="signInWithGoogleHikawi()" class="flex-1 py-2.5 px-3 rounded-xl bg-white text-[#1A0833] font-black text-xs flex items-center justify-center gap-1.5 shadow active:scale-95 transition">' +
            '<span>' + (cleanEmail ? '✅' : '🔐') + '</span>' +
            '<span>' + (cleanEmail ? ('متصل (' + esc(cleanEmail) + ')') : 'تسجيل الدخول بحساب جوجل') + '</span>' +
          '</button>' +
          (cleanEmail
            ? '<button type="button" onclick="logoutHikawiAccount()" class="py-2.5 px-3 rounded-xl bg-red-600/80 text-white font-black text-xs shrink-0">خروج</button>'
            : '') +
        '</div>' +
      '</div>' +

      '<div id="admin-profile-entry" class="' + (adminAllowed ? '' : 'hidden') + '">' +
        '<a href="admin.html" class="w-full py-3 px-4 rounded-2xl gold-gradient text-[#1A0833] font-black text-sm flex items-center justify-between shadow-lg border border-yellow-200/70 active:scale-95 transition">' +
          '<span class="flex items-center gap-2">' +
            '<span class="text-xl">👑</span>' +
            '<span>لوحة تحكم الإدارة</span>' +
          '</span>' +
          '<span class="text-xs bg-[#1A0833]/15 px-2.5 py-1 rounded-xl">دخول ⚡</span>' +
        '</a>' +
      '</div>' +

      '<div class="royal-card rounded-2xl p-3.5 space-y-2.5 border border-[#FFD700]/30">' +
        '<h3 class="text-xs font-black text-[#FFD700]">✏️ تعديل بيانات الحساب</h3>' +
        '<input id="profile-name-inp" type="text" value="' + esc(u.name || '') + '" placeholder="الاسم الظاهر..." class="w-full bg-[#140426] border border-[#FFD700]/30 rounded-xl px-3 py-2 text-xs text-white outline-none" />' +
        '<input id="profile-bio-inp" type="text" value="' + esc(u.bio || '') + '" placeholder="نبذة تعريفية..." class="w-full bg-[#140426] border border-[#FFD700]/30 rounded-xl px-3 py-2 text-xs text-white outline-none" />' +
        '<div class="flex flex-wrap gap-1.5">' + avatarsHtml + '</div>' +
        '<button type="button" onclick="saveProfileDetails()" class="w-full py-2 rounded-xl gold-gradient text-[#1A0833] text-xs font-black">حفظ التعديلات</button>' +
      '</div>' +

      '<div class="royal-card rounded-2xl p-3.5 space-y-2 border border-[#FFD700]/30">' +
        '<h3 class="text-xs font-black text-[#FFD700]">👑 حسابات وتفاعلات التطبيق</h3>' +
        '<div class="space-y-2">' + communityUsersHtml + '</div>' +
      '</div>' +

      '<div class="royal-card rounded-2xl p-3.5 space-y-2 border border-red-500/25">' +
        '<h3 class="text-xs font-black text-rose-300">🚫 قائمة المحظورين</h3>' +
        '<div class="space-y-2">' + blockedHtml + '</div>' +
      '</div>';

    if (typeof window.applyRoleAndGoogleUI === 'function') {
      window.applyRoleAndGoogleUI(cleanEmail);
    }
  }

  window.selectProfileAvatar = function (av) {
    var u = getUser();
    u.av = av || '👑';
    window.currentUser = u;
    if (typeof window.saveUserState === 'function') {
      window.saveUserState(true);
    }
    renderProfile();
  };

  window.saveProfileDetails = function () {
    var nameInp = document.getElementById('profile-name-inp');
    var bioInp = document.getElementById('profile-bio-inp');
    var u = getUser();
    var cleanName = String((nameInp && nameInp.value) || '').trim();
    var cleanBio = String((bioInp && bioInp.value) || '').trim();

    if (cleanName) u.name = cleanName;
    u.bio = cleanBio || 'عضو في حكاوي كوين ✨';
    window.currentUser = u;

    if (typeof window.saveUserState === 'function') {
      window.saveUserState(true);
    }

    var database = initFirestore();
    if (database && u.id) {
      database.collection('users').doc(String(u.id)).set({
        id: String(u.id),
        name: u.name,
        av: u.av || '👑',
        bio: u.bio,
        updatedAt: Date.now()
      }, { merge: true }).catch(function () {});
    }

    renderProfile();
    showNotice('تم حفظ بيانات الحساب بنجاح ✅');
  };

  window.inspectProfileUserById = function (userId) {
    var targetId = String(userId || '').trim();
    if (!targetId) return;
    var found = SAMPLE_USERS.find(function (x) { return String(x.id) === targetId; });
    var me = getUser();

    if (String(me.id) === targetId) {
      openUserCardSafe({
        id: targetId,
        name: me.name || ('عضو ' + targetId),
        av: me.av || '👑',
        bio: me.bio || 'عضو في حكاوي كوين ✨'
      });
      return;
    }

    openUserCardSafe(found || {
      id: targetId,
      name: 'عضو ' + targetId,
      av: '👤',
      bio: 'عضو في حكاوي كوين ✨'
    });
  };

  window.unblockProfileUser = function (userId) {
    var targetId = String(userId || '').trim();
    var me = getUser();
    if (!me.id || !targetId) return;

    var list = getBlockedList(me.id).filter(function (b) {
      return String(b.id) !== targetId;
    });
    try {
      localStorage.setItem(BLOCKED_PREFIX + me.id, JSON.stringify(list));
    } catch (e) {}

    var database = initFirestore();
    if (database && typeof firebase !== 'undefined' && firebase.firestore && firebase.firestore.FieldValue) {
      database.collection('users').doc(me.id).set({
        blockedIds: firebase.firestore.FieldValue.arrayRemove(targetId),
        updatedAt: Date.now()
      }, { merge: true }).catch(function () {});
    }

    renderProfile();
    showNotice('تم فك الحظر ✅');
  };

  window.logoutHikawiAccount = function () {
    if (window.firebase && window.firebase.auth) {
      window.firebase.auth().signOut().catch(function () {});
    }
    try {
      localStorage.removeItem('hikawi_queen_user_v1');
    } catch (e) {}
    window.currentUser = { id: '', uid: '', name: '', av: '👑', coins: 0, email: '' };
    if (typeof window.syncUserUI === 'function') {
      window.syncUserUI();
    }
    renderProfile();
  };

  window.initProfile = function () {
    initFirestore();
    renderProfile();
  };

  if (document.readyState !== 'loading') {
    window.initProfile();
  } else {
    document.addEventListener('DOMContentLoaded', window.initProfile);
  }
})();
