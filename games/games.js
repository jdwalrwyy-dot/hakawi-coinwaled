(function () {
  var GAMES = [
    { id: 'wheel', name: 'عجلة الحظ الملكية', icon: '🎡', bet: 50 },
    { id: 'dice', name: 'نرد الملوك', icon: '🎲', bet: 100 },
    { id: 'box', name: 'صندوق الكنز', icon: '🧰', bet: 200 },
    { id: 'slot', name: 'تاج الحظ 777', icon: '🎰', bet: 150 }
  ];
  var resultMsg = '';
  var observerReady = false;

  function esc(s) {
    return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function getUser() {
    if (window.currentUser && window.currentUser.name) return window.currentUser;
    window.currentUser = { id: '809764', name: 'وليد', av: '👑', coins: 5000 };
    return window.currentUser;
  }

  function attachObserver() {
    if (observerReady) return;
    var sec = document.getElementById('tab-games');
    if (!sec || typeof MutationObserver === 'undefined') return;
    var obs = new MutationObserver(function () {
      if (!sec.classList.contains('hidden')) window.initGames();
    });
    obs.observe(sec, { attributes: true, attributeFilter: ['class'] });
    observerReady = true;
  }

  window.initGames = function () {
    try {
      var sec = document.getElementById('tab-games');
      if (!sec) return;
      attachObserver();
      var u = getUser();

      sec.innerHTML = `
        <div class="space-y-3">
          <div class="royal-card rounded-2xl p-3 flex items-center justify-between">
            <span class="text-xs font-black text-[#FFD700]">🎮 صالة الألعاب</span>
            <span class="text-xs font-black text-[#FFD700]">🪙 ${Number(u.coins || 0).toLocaleString()}</span>
          </div>

          ${resultMsg ? `<div class="rounded-2xl p-2.5 bg-[#2B0C52] border border-[#FFD700] text-center text-xs font-black text-[#FFD700]">${esc(resultMsg)}</div>` : ''}

          <div class="grid grid-cols-2 gap-2.5">
            ${GAMES.map(function (g) {
              return `
                <div class="royal-card rounded-2xl p-3 text-center space-y-2">
                  <div class="text-3xl">${g.icon}</div>
                  <h4 class="text-xs font-black text-white">${esc(g.name)}</h4>
                  <button type="button" onclick="runGame('${g.id}')" class="w-full py-1.5 rounded-xl gold-gradient text-[#1A0833] text-[11px] font-black">العب (🪙 ${g.bet})</button>
                </div>
              `;
            }).join('')}
          </div>
        </div>
      `;
    } catch (e) {
      console.error('initGames:', e);
    }
  };

  window.runGame = function (id) {
    var g = GAMES.find(function (x) { return x.id === id; });
    if (!g) return;
    var u = getUser();
    if (Number(u.coins || 0) < g.bet) return alert('رصيد الكوينز غير كافٍ');
    u.coins = Number(u.coins) - g.bet;
    var mults = [0, 0, 2, 3, 5];
    var m = mults[Math.floor(Math.random() * mults.length)];
    var win = g.bet * m;
    if (win > 0) {
      u.coins += win;
      resultMsg = '🎉 مبروك! ربحت 🪙 ' + win + ' في ' + g.name;
    } else {
      resultMsg = 'حظ أوفر في ' + g.name + ' 🎲';
    }
    if (typeof window.saveUserState === 'function') window.saveUserState();
    if (typeof window.syncUserUI === 'function') window.syncUserUI();
    window.initGames();
  };

  window.initGames();
  document.addEventListener('DOMContentLoaded', window.initGames);
  setTimeout(window.initGames, 250);
  setTimeout(window.initGames, 800);
})();
