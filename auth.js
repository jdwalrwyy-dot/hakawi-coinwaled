(function () {
  var USER_STORAGE_KEY = 'hikawi_queen_user_v1';
  var MIN_AGE = 18;
  window.currentUser = window.currentUser || null;
  var selectedAv = '👑';

  function toggleAuthOverlay(show) {
    var authBox = document.getElementById('auth-container');
    if (!authBox) return;
    if (show) {
      authBox.classList.remove('hidden');
    } else {
      authBox.classList.add('hidden');
    }
  }

  window.renderAuthScreens = function () {
    var container = document.getElementById('auth-container');
    if (!container) return;

    container.innerHTML =
      '<div id="login-screen" class="relative w-full h-[100dvh] flex flex-col justify-end bg-[#0D041A]">' +
        '<img src="welcome_2.png" onerror="this.style.display=\'none\'" class="absolute inset-0 w-full h-full object-cover object-top" />' +
        '<div class="relative z-10 p-6 bg-gradient-to-t from-[#0D041A] via-[#130526]/90 to-transparent flex flex-col gap-2.5">' +
          '<button type="button" onclick="window.showScreen(\'setup-screen\')" class="w-full py-3 rounded-xl gold-gradient text-[#1A0833] font-black text-sm">تسجيل دخول وإدخال العمر (+18)</button>' +
        '</div>' +
      '</div>' +

      '<div id="setup-screen" class="hidden w-full h-[100dvh] flex flex-col justify-between p-5 bg-[#0D041A]">' +
        '<div class="space-y-3.5 mt-4">' +
          '<div class="flex items-center justify-between">' +
            '<button type="button" onclick="window.showScreen(\'login-screen\')" class="text-xs text-purple-300 font-bold">← رجوع</button>' +
            '<h2 class="text-lg font-black gold-text">تسجيل الدخول</h2>' +
            '<span class="w-10"></span>' +
          '</div>' +
          '<div class="grid grid-cols-4 gap-2.5">' +
            '<button type="button" onclick="window.pickAvatar(\'👑\', this)" class="av-btn py-2.5 rounded-2xl bg-[#2A0D4E] border-2 border-[#FFD700] text-2xl">👑</button>' +
            '<button type="button" onclick="window.pickAvatar(\'🦁\', this)" class="av-btn py-2.5 rounded-2xl bg-[#2A0D4E] border border-purple-500/30 text-2xl">🦁</button>' +
            '<button type="button" onclick="window.pickAvatar(\'🦋\', this)" class="av-btn py-2.5 rounded-2xl bg-[#2A0D4E] border border-purple-500/30 text-2xl">🦋</button>' +
            '<button type="button" onclick="window.pickAvatar(\'🦅\', this)" class="av-btn py-2.5 rounded-2xl bg-[#2A0D4E] border border-purple-500/30 text-2xl">🦅</button>' +
          '</div>' +
          '<input id="nick-inp" type="text" placeholder="اكتب اسمك..." class="w-full bg-[#1C0836] border border-[#F5B82E]/40 rounded-2xl px-4 py-3 text-white text-sm outline-none" />' +
          '<input id="age-inp" type="number" min="1" max="120" placeholder="العمر (18 سنة فأكثر)..." class="w-full bg-[#1C0836] border border-[#F5B82E]/40 rounded-2xl px-4 py-3 text-white text-sm outline-none" />' +
          '<p id="age-error-msg" class="hidden text-xs font-bold text-red-400 text-center">عذراً، التسجيل غير مسموح لمن هم أقل من 18 سنة.</p>' +
        '</div>' +
        '<button type="button" onclick="window.finishSetup()" class="w-full py-3.5 rounded-2xl gold-gradient text-[#1A0833] font-black text-sm">تسجيل دخول</button>' +
      '</div>';
  };

  window.showScreen = function (id) {
    var loginEl = document.getElementById('login-screen');
    var setupEl = document.getElementById('setup-screen');
    var mainEl = document.getElementById('main-app');

    if (loginEl) loginEl.classList.add('hidden');
    if (setupEl) setupEl.classList.add('hidden');

    if (id === 'main-app') {
      toggleAuthOverlay(false);
      if (mainEl) mainEl.classList.remove('hidden');
      return;
    }

    toggleAuthOverlay(true);
    var target = document.getElementById(id);
    if (target) target.classList.remove('hidden');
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
    var errEl = document.getElementById('age-error-msg');

    var name = String((nickInp && nickInp.value) || '').trim();
    var age = Number((ageInp && ageInp.value) || 0);

    if (!name) {
      alert('اكتب اسمك أولاً');
      return;
    }

    if (!Number.isFinite(age) || age < MIN_AGE) {
      if (errEl) errEl.classList.remove('hidden');
      alert('عذراً، التسجيل متاح لمن يبلغ 18 سنة أو أكثر فقط.');
      return;
    }

    if (errEl) errEl.classList.add('hidden');

    var userObj = {
      id: String(Math.floor(100000 + Math.random() * 899999)),
      name: name,
      av: selectedAv,
      age: age,
      coins: 5000
    };

    window.currentUser = userObj;
    try {
      localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(userObj));
    } catch (e) {}

    if (typeof window.syncUserUI === 'function') window.syncUserUI();
    window.showScreen('main-app');
  };

  document.addEventListener('DOMContentLoaded', function () {
    window.renderAuthScreens();
    var saved = null;
    try {
      saved = JSON.parse(localStorage.getItem(USER_STORAGE_KEY) || 'null');
    } catch (e) {}

    if (saved && saved.name && Number(saved.age || 0) >= MIN_AGE) {
      window.currentUser = saved;
      if (typeof window.syncUserUI === 'function') window.syncUserUI();
      window.showScreen('main-app');
    } else {
      window.showScreen('login-screen');
    }
  });
})();
