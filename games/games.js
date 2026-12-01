(function () {
  var GAMES_STORAGE_KEY = 'hikawi_queen_games_v2';

  var GAMES_LIST = [
    { id: 'wheel', name: 'عجلة الحظ الملكية', icon: '🎡', bet: 50, desc: 'لف العجلة واربح حتى 5 أضعاف' },
    { id: 'dice', name: 'نرد الملوك', icon: '🎲', bet: 100, desc: 'توقع الرقم وضاعف كوينزك' },
    { id: 'box', name: 'صندوق الكنز', icon: '🧰', bet: 200, desc: 'افتح الصندوق الذهبي المخفي' },
    { id: 'slot', name: 'تاج الحظ 777', icon: '🎰', bet: 150, desc: 'طابق الرموز الملكية واربح فوراً' }
  ];

  var resultMsg = '';
  var gameHistory = [];
  var observerReady = false;

  function esc(s) {
    return String(s || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function getUser() {
    if (window.currentUser && window.currentUser.name) {
      return window.currentUser;
    }
    window.currentUser = { id: '809764', name: 'وليد', av: '👑', coins: 5000 };
    return window.currentUser;
  }

  function loadHistory() {
    try {
      var raw = localStorage.getItem(GAMES_STORAGE_KEY);
      if (raw) {
        var parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) gameHistory = parsed;
      }
    } catch (e) {}
  }

  function saveHistory() {
    try {
      localStorage.setItem(GAMES_STORAGE_KEY, JSON.stringify(gameHistory.slice(0, 15)));
    } catch (e) {}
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
      loadHistory();
      attachObserver();
      var u = getUser();

      sec.innerHTML = `
        <div class="space-y-3">
          <div class="royal-card rounded-2xl p-3 flex items-center justify-between">
            <div>
              <h3 class="text-xs font-black text-[#FFD700]">🎮 صالة ألعاب حكاوي كوين</h3>
              <p class="text-[10px] text-purple-300 mt-0.5">العب واربح كوينز إضافية لحسابك</p>
            </div>
            <div class="px-3 py-1 rounded-full bg-[#240B44] border border-[#FFD700]/40 text-xs font-black text-[#FFD700]">
              🪙 ${Number(u.coins || 0).toLocaleString()}
            </div>
          </div>

          ${resultMsg ? `
            <div class="rounded-2xl p-2.5 bg-[#2B0C52] border border-[#FFD700] text-center text-xs font-black text-[#FFD700] shadow-lg">
              ${esc(resultMsg)}
            </div>
          ` : ''}

          <div class="grid grid-cols-2 gap-2.5">
            ${GAMES_LIST.map(function (g) {
              return `
                <div class="royal-card rounded-2xl p-3 flex flex-col justify-between space-y-2.5">
                  <div class="text-center space-y-1">
                    <div class="text-3xl">${g.icon}</div>
                    <h4 class="text-xs font-black text-white">${esc(g.name)}</h4>
                    <p class="text-[10px] text-purple-300/80 leading-4">${esc(g.desc)}</p>
                  </div>
                  <button type="button" onclick="runGame('${g.id}')" class="w-full py-1.5 rounded-xl gold-gradient text-[#1A0833] text-[11px] font-black active:scale-95 transition">
                    العب (🪙 ${g.bet})
                  </button>
                </div>
              `;
            }).join('')}
          </div>

          ${gameHistory.length ? `
            <div class="royal-card rounded-2xl p-3 space-y-1.5">
              <h4 class="text-[11px] font-black text-[#FFD700]">📜 آخر الجولات:</h4>
              <div class="space-y-1 max-h-36 overflow-y-auto">
                ${gameHistory.map(function (h) {
                  return `<div class="text-[10px] text-purple-100 bg-black/25 rounded-lg px-2.5 py-1 flex justify-between"><span>${esc(h.text)}</span><span class="text-purple-300/70">${esc(h.time)}</span></div>`;
                }).join('')}
              </div>
            </div>
          ` : ''}
        </div>
      `;
    } catch (e) {
      console.error('initGames:', e);
    }
  };

  window.runGame = function (id) {
    var g = GAMES_LIST.find(function (x) { return x.id === id; });
    if (!g) return;
    var u = getUser();
    if (Number(u.coins || 0) < g.bet) {
      return alert('رصيد الكوينز غير كافٍ، اضغط على + في الأعلى لشحن الكوينز');
    }

    u.coins = Number(u.coins) - g.bet;
    var mults = [0, 0, 1.5, 2, 3, 5];
    var m = mults[Math.floor(Math.random() * mults.length)];
    var win = Math.round(g.bet * m);

    if (win > 0) {
      u.coins += win;
      resultMsg = '🎉 مبروك! ربحت 🪙 ' + win + ' كوينز في ' + g.name + ' (×' + m + ')';
    } else {
      resultMsg = 'حظ أوفر في المرة القادمة في ' + g.name + ' 🎲';
    }

    if (typeof window.saveUserState === 'function') window.saveUserState();
    if (typeof window.syncUserUI === 'function') window.syncUserUI();

    gameHistory.unshift({ text: resultMsg, time: 'الآن' });
    saveHistory();
    window.initGames();
  };

  window.initGames();
  document.addEventListener('DOMContentLoaded', window.initGames);
  setTimeout(window.initGames, 250);
  setTimeout(window.initGames, 800);
})();
