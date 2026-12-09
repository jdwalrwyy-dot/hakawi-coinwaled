(function () {
  'use strict';

  var CORE_STORAGE_KEY = 'hikawi_queen_user_v1';

  var defaultUser = {
    id: '',
    name: '',
    av: '👑',
    coins: 0,
    email: ''
  };

  function loadCoreUser() {
    if (window.currentUser && (window.currentUser.id || window.currentUser.email)) {
      return Object.assign({}, defaultUser, window.currentUser);
    }
    try {
      var saved = JSON.parse(localStorage.getItem(CORE_STORAGE_KEY) || 'null');
      if (saved && typeof saved === 'object') {
        return Object.assign({}, defaultUser, saved);
      }
    } catch (e) {}
    return Object.assign({}, defaultUser);
  }

  window.currentUser = loadCoreUser();

  if (typeof window.saveUserState !== 'function') {
    window.saveUserState = function () {
      try {
        localStorage.setItem(CORE_STORAGE_KEY, JSON.stringify(window.currentUser || {}));
      } catch (e) {}
    };
  }

  if (typeof window.syncUserUI !== 'function') {
    window.syncUserUI = function () {
      try {
        var idEl = document.getElementById('u-id');
        var coinsEl = document.getElementById('u-coins');
        var u = window.currentUser || {};
        if (idEl) idEl.innerText = u.id ? ('ID: ' + u.id) : 'ID: ---';
        if (coinsEl) coinsEl.innerText = Number(u.coins || 0).toLocaleString();
      } catch (e) {}
    };
  }

  if (typeof window.addCoins !== 'function') {
    window.addCoins = function () {
      if (typeof window.openGooglePlayTopup === 'function') {
        window.openGooglePlayTopup();
      } else {
        alert('الشحن متاح من Google Play فقط 🔒');
      }
    };
  }

  function showModuleFallback(tabName, err) {
    try {
      var sec = document.getElementById('tab-' + tabName);
      if (!sec) return;
      sec.innerHTML =
        '<div class="royal-card rounded-2xl p-4 text-center space-y-2">' +
          '<p class="text-xs font-black text-[#FFD700]">⚠️ حدث خطأ في هذا القسم فقط</p>' +
          '<p class="text-[11px] text-purple-200">باقي أقسام التطبيق تعمل بشكل طبيعي.</p>' +
          '<p class="text-[10px] text-purple-300/70 break-all">' + String(err && err.message ? err.message : err || '') + '</p>' +
        '</div>';
    } catch (e) {}
  }

  function runSafeModuleInit(tabName, initFnName) {
    try {
      if (typeof window[initFnName] === 'function') {
        window[initFnName]();
      }
    } catch (err) {
      console.error('Module error in ' + tabName + ':', err);
      showModuleFallback(tabName, err);
    }
  }

  if (typeof window.switchTab !== 'function') {
    window.switchTab = function (tabName, btnEl) {
      try {
        document.querySelectorAll('.tab-sec').forEach(function (sec) {
          sec.classList.add('hidden');
        });

        var targetSec = document.getElementById('tab-' + tabName);
        if (targetSec) {
          targetSec.classList.remove('hidden');
        }

        document.querySelectorAll('.nav-b').forEach(function (b) {
          b.classList.remove('text-[#FFD700]');
          b.classList.add('text-purple-300');
        });

        var activeBtn = btnEl || document.querySelector('.nav-b[data-tab="' + tabName + '"]');
        if (activeBtn) {
          activeBtn.classList.remove('text-purple-300');
          activeBtn.classList.add('text-[#FFD700]');
        }

        var moduleMap = {
          rooms: 'initRooms',
          live: 'initLive',
          moments: 'initMoments',
          games: 'initGames',
          messages: 'initMessages',
          profile: 'initProfile'
        };

        if (moduleMap[tabName]) {
          runSafeModuleInit(tabName, moduleMap[tabName]);
        }
      } catch (err) {
        console.error('Tab switch error:', err);
      }
    };
  }

  window.runSafeHikawiModuleInit = runSafeModuleInit;

  function bootHikawiCore() {
    try {
      if (typeof window.syncUserUI === 'function') {
        window.syncUserUI();
      }
      runSafeModuleInit('rooms', 'initRooms');
    } catch (err) {
      console.error('Boot error:', err);
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bootHikawiCore);
  } else {
    bootHikawiCore();
  }
})();
