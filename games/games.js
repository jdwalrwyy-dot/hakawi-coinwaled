(function () {
  var GAMES_STORAGE_KEY = 'hikawi_queen_games_v1';

  var GAMES_LIST = [
    { id: 'wheel', name: 'عجلة الحظ الملكية', icon: '🎡', minBet: 50, desc: 'لف العجلة واربح حتى 5 أضعاف' },
    { id: 'dice', name: 'نرد الملوك', icon: '🎲', minBet: 100, desc: 'توقع الرقم وضاعف كوينزك' },
    { id: 'box', name: 'صندوق الكنز', icon: '🧰', minBet: 200, desc: 'افتح الصندوق الذهبي المخفي' },
    { id: 'slot', name: 'تاج الحظ 777', icon: '🎰', minBet: 150, desc: 'طابق الرموز الملكية واربح فوراً' }
  ];

  var gameHistory = [];
  var lastGameResult = '';

  function getGameUser() {
    if (window.currentUser && window.currentUser.name) return window.currentUser;
    window.currentUser = { id: '809764', name: 'وليد', av: '👑', coins: 5000 };
    return window.currentUser;
  }

  function loadGamesState() {
    try {
      var raw = localStorage.getItem(GAMES_STORAGE_KEY);
      if (raw) {
        var parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) gameHistory = parsed;
      }
    } catch (e) {}
  }

  function saveGamesState() {
    try {
      localStorage.setItem(GAMES_STORAGE_KEY, JSON.stringify(gameHistory.slice(0, 15)));
    } catch (e) {}
  }

  function esc(s) {
    return String(s || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  window.initGames = function () {
    try {
      var sec = document.getElementById('tab-games');
      if (!sec) return;
      loadGamesState();
      var u = getGameUser();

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

          ${lastGameResult ? `
            <div class="rounded-2xl p-3 bg-[#2B0C52] border border-[#FFD700] text-center space-y-1 shadow-lg">
              <p class="text-xs font-black text-[#FFD700]">${esc(lastGameResult)}</p>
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
                  <button type="button" onclick="playQuickGame('${g.id}')" class="w-full py-1.5 rounded-xl gold-gradient text-[#1A0833] text-[11px] font-black active:scale-95 transition">
                    العب (🪙 ${g.minBet})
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
    } catch (err) {
      console.error('initGames error:', err);
    }
  };

  window.playQuickGame = function (gameId) {
    var game = GAMES_LIST.find(function (x) { return x.id === gameId; });
    if (!game) return;
    var u = getGameUser();

    if (Number(u.coins || 0) < game.minBet) {
      alert('رصيد الكوينز غير كافٍ، اضغط على + في الأعلى لشحن الكوينز');
      return;
    }

    u.coins = Number(u.coins) - game.minBet;
    var multipliers = [0, 0, 1.5, 2, 3, 5];
    var mult = multipliers[Math.floor(Math.random() * multipliers.length)];
    var winAmount = Math.round(game.minBet * mult);

    if (winAmount > 0) {
      u.coins += winAmount;
      lastGameResult = `🎉 مبروك! ربحت 🪙 ${winAmount} كوينز في ${game.name} (×${mult})`;
    } else {
      lastGameResult = `حظ أوفر في المرة القادمة في ${game.name} 🎲`;
    }

    if (typeof window.saveUserState === 'function') window.saveUserState();
    if (typeof window.syncUserUI === 'function') window.syncUserUI();

    gameHistory.unshift({ text: lastGameResult, time: 'الآن' });
    saveGamesState();
    window.initGames();
  };

  window.initGames();
  document.addEventListener('DOMContentLoaded', window.initGames);
})();
