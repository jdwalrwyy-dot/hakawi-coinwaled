(function () {
  var USER_STORAGE_KEY = 'hikawi_queen_user_v1';
  var MIN_AGE = 18;
  var FIREBASE_CFG = {
    apiKey: "AIzaSyD-gSaq6GIuHeVUO-ZVLT3qBO-zPMouRtU",
    authDomain: "waled-8d03c.firebaseapp.com",
    projectId: "waled-8d03c",
    storageBucket: "waled-8d03c.firebasestorage.app",
    messagingSenderId: "687999441241",
    appId: "1:687999441241:web:9d3f1ff22720a91a63d448",
    measurementId: "G-W1F3F7T39J"
  };

  window.currentUser = window.currentUser || null;
  var selectedAv = '👑';
  var pendingProvider = 'google';
  var userDocUnsub = null;

  function getDb() {
    try {
      if (window.db && typeof window.db.collection === 'function') return window.db;
      if (window.firebase && firebase.firestore) {
        if (!firebase.apps || !firebase.apps.length) {
          firebase.initializeApp(FIREBASE_CFG);
        }
        window.db = firebase.firestore();
        return window.db;
      }
    } catch (e) {}
    return null;
  }

  function hashStringToId(str) {
    var clean = String(str || '').trim().toLowerCase();
    var h = 2166136261;
    for (var i = 0; i < clean.length; i++) {
      h ^= clean.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    var num = ((h >>> 0) % 899999) + 100000;
    return String(num);
  }

  function getOrCreateDeviceUserId(seedKey) {
    var key = 'hikawi_device_uid_' + String(seedKey || 'default');
    try {
      var existing = localStorage.getItem(key);
      if (existing) return existing;
      var generated = hashStringToId(seedKey + '_' + Math.random().toString(36).slice(2, 9));
      localStorage.setItem(key, generated);
      return generated;
    } catch (e) {
      return hashStringToId(seedKey || String(Date.now()));
    }
  }

  window.saveUserState = function (pushRemote) {
    if (!window.currentUser) return;
    window.currentUser.id = String(window.currentUser.id || '').trim();
    window.currentUser.coins = Math.max(0, Number(window.currentUser.coins || 0));
    window.currentUser._coinUpdatedAt = Number(window.currentUser._coinUpdatedAt || Date.now());
    try {
      localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(window.currentUser));
    } catch (e) {}

    if (pushRemote !== false) {
      var db = getDb();
      if (db && window.currentUser.id) {
        db.collection('users').doc(window.currentUser.id).set({
          id: window.currentUser.id,
          name: window.currentUser.name || 'عضو',
          av: window.currentUser.av || '👑',
          age: Number(window.currentUser.age || 0),
          email: window.currentUser.email || '',
          coins: window.currentUser.coins,
          updatedAt: window.currentUser._coinUpdatedAt
        }, { merge: true }).catch(function () {});
      }
    }
  };

  window.setHikawiCoins = function (newCoins) {
    if (!window.currentUser) return;
    window.currentUser.coins = Math.max(0, Number(newCoins || 0));
    window.currentUser._coinUpdatedAt = Date.now();
    window.saveUserState(true);
    if (typeof window.syncUserUI === 'function') window.syncUserUI();
  };

  function subscribeUserFirestore(uid) {
    if (typeof userDocUnsub === 'function') {
      try { userDocUnsub(); } catch (e) {}
      userDocUnsub = null;
    }
    var db = getDb();
    if (!db || !uid) return;

    userDocUnsub = db.collection('users').doc(String(uid)).onSnapshot(function (doc) {
      if (!doc || !doc.exists || !window.currentUser) return;
      var data = doc.data() || {};
      if (String(data.id || doc.id) !== String(window.currentUser.id)) return;

      var remoteCoins = Number(data.coins);
      var remoteTs = Number(data.updatedAt || 0);
      var localTs = Number(window.currentUser._coinUpdatedAt || 0);

      if (!isNaN(remoteCoins) && remoteTs >= localTs) {
        window.currentUser.coins = Math.max(0, remoteCoins);
        window.currentUser._coinUpdatedAt = remoteTs;
        if (data.name) window.currentUser.name = data.name;
        if (data.av) window.currentUser.av = data.av;
        window.saveUserState(false);
        if (typeof window.syncUserUI === 'function') window.syncUserUI();
      }
    }, function () {});
  }

  window.addEventListener('DOMContentLoaded', function () {
    renderAuthScreens();
    var saved = null;
    try {
      saved = JSON.parse(localStorage.getItem(USER_STORAGE_KEY) || 'null');
    } catch (e) {}

    if (saved && saved.id && saved.name && Number(saved.age || 0) >= MIN_AGE) {
      window.startMainApp(saved);
    } else {
      window.showScreen('login-screen');
    }
  });

  window.renderAuthScreens = function () {
    var container = document.getElementById('auth-container');
    if (!container) return;
    container.innerHTML =
      '<div id="login-screen" class="relative w-full h-[100dvh]">' +
        '<img src="welcome_2.png" class="absolute inset-0 w-full h-full object-cover object-top" />' +
        '<div class="absolute inset-x-0 bottom-0 h-[38%] bg-gradient-to-t from-[#0D041A] via-[#130526]/85 to-transparent"></div>' +
        '<div class="absolute inset-x-0 bottom-6 px-6 flex flex-col gap-2 z-20">' +
          '<button type="button" onclick="startGoogleSetup()" class="w-full py-2.5 rounded-xl bg-white text-gray-900 font-bold text-sm shadow-lg active:scale-95 transition">تسجيل الدخول بحساب جوجل</button>' +
          '<button type="button" onclick="openPhoneModal()" class="w-full py-2.5 rounded-xl gold-gradient text-[#1A0833] font-extrabold text-sm gold-glow active:scale-95 transition">📱 تسجيل الدخول برقم الهاتف</button>' +
          '<button type="button" onclick="openDirectLoginForm()" class="w-full py-2 rounded-xl bg-[#2A0D4E] border border-[#FFD700]/50 text-[#FFD700] font-bold text-xs active:scale-95 transition">✨ تسجيل دخول وإدخال العمر (+18)</button>' +
        '</div>' +
      '</div>' +

      '<div id="phone-modal" class="hidden fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-5">' +
        '<div class="royal-card w-full max-w-sm rounded-3xl p-5 relative space-y-3">' +
          '<button type="button" onclick="closePhoneModal()" class="absolute top-3 left-4 text-purple-300 font-bold">✕</button>' +
          '<h3 class="text-lg font-black gold-text text-center">الدخول برقم الهاتف</h3>' +
          '<input id="phone-inp" type="tel" placeholder="010xxxxxxxx" class="w-full bg-[#1A0733] border border-[#F5B82E]/40 rounded-xl px-4 py-2.5 text-white text-sm text-center outline-none" />' +
          '<button type="button" onclick="confirmPhoneLogin()" class="w-full py-2.5 rounded-xl gold-gradient text-[#1A0833] font-black text-sm">متابعة</button>' +
        '</div>' +
      '</div>' +

      '<div id="setup-screen" class="hidden w-full h-[100dvh] flex flex-col justify-between p-5 bg-[#0D041A]">' +
        '<div class="mt-3 space-y-3.5">' +
          '<div class="flex items-center justify-between">' +
            '<button type="button" onclick="window.showScreen(\'login-screen\')" class="text-xs text-purple-300 font-bold">← رجوع</button>' +
            '<h2 class="text-xl font-black text-center gold-text">تسجيل الدخول والبيانات</h2>' +
            '<span class="w-10"></span>' +
          '</div>' +
          '<div class="grid grid-cols-4 gap-3">' +
            '<button type="button" onclick="pickAvatar(\'👑\',this)" class="av-btn aspect-square rounded-2xl bg-[#2A0D4E] border-2 border-[#FFD700] text-2xl">👑</button>' +
            '<button type="button" onclick="pickAvatar(\'🦁\',this)" class="av-btn aspect-square rounded-2xl bg-[#2A0D4E] border border-purple-500/30 text-2xl">🦁</button>' +
            '<button type="button" onclick="pickAvatar(\'🦋\',this)" class="av-btn aspect-square rounded-2xl bg-[#2A0D4E] border border-purple-500/30 text-2xl">🦋</button>' +
            '<button type="button" onclick="pickAvatar(\'🦅\',this)" class="av-btn aspect-square rounded-2xl bg-[#2A0D4E] border border-purple-500/30 text-2xl">🦅</button>' +
          '</div>' +
          '<input id="nick-inp" type="text" placeholder="اكتب اسمك المستعار..." class="w-full bg-[#1C0836] border border-[#F5B82E]/40 rounded-2xl px-4 py-3 text-white text-sm outline-none" />' +
          '<input id="age-inp" type="number" min="1" max="120" placeholder="العمر (يجب أن يكون 18 سنة فأكثر)..." class="w-full bg-[#1C0836] border border-[#F5B82E]/40 rounded-2xl px-4 py-3 text-white text-sm outline-none" />' +
          '<input id="google-email-inp" type="email" placeholder="بريد جوجل (اختياري لثبات الحساب)..." class="w-full bg-[#1C0836] border border-[#F5B82E]/30 rounded-2xl px-4 py-2.5 text-white text-xs outline-none" />' +
          '<p id="age-error-msg" class="hidden text-xs font-bold text-red-400 text-center">عذراً، التسجيل مسموح لمن يبلغ 18 سنة أو أكثر فقط.</p>' +
        '</div>' +
        '<button type="button" id="submit-login-btn" onclick="finishSetup()" class="w-full py-3.5 rounded-2xl gold-gradient text-[#1A0833] font-black text-sm gold-glow">تسجيل دخول</button>' +
      '</div>';
  };

  window.showScreen = function (id) {
    ['login-screen', 'setup-screen', 'main-app'].forEach(function (s) {
      var el = document.getElementById(s);
      if (el) el.classList.add('hidden');
    });
    var target = document.getElementById(id);
    if (target) target.classList.remove('hidden');
  };

  window.startGoogleSetup = function () {
    pendingProvider = 'google';
    window.showScreen('setup-screen');
  };

  window.openDirectLoginForm = function () {
    pendingProvider = 'direct';
    window.showScreen('setup-screen');
  };

  window.goSetup = function () {
    window.showScreen('setup-screen');
  };

  window.openPhoneModal = function () {
    var m = document.getElementById('phone-modal');
    if (m) m.classList.remove('hidden');
  };

  window.closePhoneModal = function () {
    var m = document.getElementById('phone-modal');
    if (m) m.classList.add('hidden');
  };

  window.confirmPhoneLogin = function () {
    var inp = document.getElementById('phone-inp');
    var phone = String((inp && inp.value) || '').trim();
    if (phone.length < 8) return alert('أدخل رقم هاتف صحيح');
    pendingProvider = 'phone_' + phone;
    window.closePhoneModal();
    window.showScreen('setup-screen');
  };

  window.pickAvatar = function (emoji, btn) {
    selectedAv = emoji;
    document.querySelectorAll('.av-btn').forEach(function (b) {
      b.classList.remove('border-2', 'border-[#FFD700]');
    });
    if (btn) btn.classList.add('border-2', 'border-[#FFD700]');
  };

  window.finishSetup = function () {
    var nickInp = document.getElementById('nick-inp');
    var ageInp = document.getElementById('age-inp');
    var emailInp = document.getElementById('google-email-inp');
    var errEl = document.getElementById('age-error-msg');

    var name = String((nickInp && nickInp.value) || '').trim();
    var age = Number((ageInp && ageInp.value) || 0);
    var email = String((emailInp && emailInp.value) || '').trim().toLowerCase();

    if (!name) {
      alert('اكتب اسمك المستعار أولاً');
      return;
    }

    if (!Number.isFinite(age) || age < MIN_AGE) {
      if (errEl) {
        errEl.textContent = 'عذراً، التسجيل غير مسموح لمن هم أقل من 18 سنة.';
        errEl.classList.remove('hidden');
      }
      alert('عذراً، لا يمكن التسجيل أو الدخول لمن يقل عمره عن 18 سنة.');
      return;
    }

    if (errEl) errEl.classList.add('hidden');

    var seed = email || (pendingProvider + '_' + name);
    var uid = email ? hashStringToId(email) : getOrCreateDeviceUserId(seed);

    window.startMainApp({
      name: name,
      av: selectedAv,
      id: uid,
      age: age,
      email: email,
      coins: 5000,
      _coinUpdatedAt: Date.now()
    });
  };

  window.startMainApp = function (userObj) {
    if (!userObj || Number(userObj.age || 0) < MIN_AGE) {
      window.showScreen('setup-screen');
      return;
    }
    window.currentUser = userObj;
    window.saveUserState(true);
    if (typeof window.syncUserUI === 'function') window.syncUserUI();
    subscribeUserFirestore(userObj.id);

    if (typeof window.runSafeHikawiModuleInit === 'function') {
      window.runSafeHikawiModuleInit('rooms', 'initRooms');
      window.runSafeHikawiModuleInit('live', 'initLive');
      window.runSafeHikawiModuleInit('moments', 'initMoments');
      window.runSafeHikawiModuleInit('games', 'initGames');
      window.runSafeHikawiModuleInit('messages', 'initMessages');
      window.runSafeHikawiModuleInit('profile', 'initProfile');
    } else {
      ['initRooms', 'initLive', 'initMoments', 'initGames', 'initMessages', 'initProfile'].forEach(function (fn) {
        if (typeof window[fn] === 'function') {
          try { window[fn](); } catch (e) { console.error(fn, e); }
        }
      });
    }

    window.showScreen('main-app');
  };

  window.logoutUser = function () {
    if (typeof userDocUnsub === 'function') {
      try { userDocUnsub(); } catch (e) {}
      userDocUnsub = null;
    }
    window.currentUser = null;
    try { localStorage.removeItem(USER_STORAGE_KEY); } catch (e) {}
    window.showScreen('login-screen');
  };
})();
