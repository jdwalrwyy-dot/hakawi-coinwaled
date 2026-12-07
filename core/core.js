const CORE_STORAGE_KEY = 'hikawi_queen_user_v1';

const defaultUser = {
  id: '809764',
  name: 'وليد',
  av: '👑',
  coins: 5000
};

let currentUser = (() => {
  try {
    const saved = JSON.parse(localStorage.getItem(CORE_STORAGE_KEY) || 'null');
    if (saved && typeof saved === 'object') {
      return { ...defaultUser, ...saved };
    }
  } catch (e) {}
  return { ...defaultUser };
})();

function saveUserState() {
  try {
    localStorage.setItem(CORE_STORAGE_KEY, JSON.stringify(currentUser));
  } catch (e) {}
}

function syncUserUI() {
  try {
    const idEl = document.getElementById('u-id');
    const coinsEl = document.getElementById('u-coins');
    if (idEl) idEl.innerText = 'ID: ' + currentUser.id;
    if (coinsEl) coinsEl.innerText = Number(currentUser.coins || 0).toLocaleString();
  } catch (e) {}
}

function addCoins(amount = 5000) {
  try {
    currentUser.coins = Number(currentUser.coins || 0) + Number(amount || 0);
    saveUserState();
    syncUserUI();
  } catch (e) {}
}

function showModuleFallback(tabName, err) {
  try {
    const sec = document.getElementById('tab-' + tabName);
    if (!sec) return;
    sec.innerHTML = `
      <div class="royal-card rounded-2xl p-4 text-center space-y-2">
        <p class="text-xs font-black text-[#FFD700]">⚠️ حدث خطأ في هذا القسم فقط</p>
        <p class="text-[11px] text-purple-200">باقي أقسام التطبيق تعمل بشكل طبيعي.</p>
        <p class="text-[10px] text-purple-300/70 break-all">${String(err && err.message ? err.message : err || '')}</p>
      </div>
    `;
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

function switchTab(tabName, btnEl) {
  try {
    document.querySelectorAll('.tab-sec').forEach(sec => {
      sec.classList.add('hidden');
    });

    const targetSec = document.getElementById('tab-' + tabName);
    if (targetSec) {
      targetSec.classList.remove('hidden');
    }

    document.querySelectorAll('.nav-b').forEach(b => {
      b.classList.remove('text-[#FFD700]');
      b.classList.add('text-purple-300');
    });

    const activeBtn = btnEl || document.querySelector('.nav-b[data-tab="' + tabName + '"]');
    if (activeBtn) {
      activeBtn.classList.remove('text-purple-300');
      activeBtn.classList.add('text-[#FFD700]');
    }

    const moduleMap = {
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
}

window.currentUser = currentUser;
window.saveUserState = saveUserState;
window.syncUserUI = syncUserUI;
window.addCoins = addCoins;
window.switchTab = switchTab;

function bootHikawiApp() {
  try {
    const authEl = document.getElementById('auth-container');
    const mainEl = document.getElementById('main-app');
    if (authEl) authEl.classList.add('hidden');
    if (mainEl) mainEl.classList.remove('hidden');
    syncUserUI();

    runSafeModuleInit('rooms', 'initRooms');
    runSafeModuleInit('moments', 'initMoments');
  } catch (err) {
    console.error('Boot error:', err);
  }
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', bootHikawiApp);
} else {
  bootHikawiApp();
}
