(function () {
  var observerReady = false;

  function renderComingSoonGames() {
    var sec = document.getElementById('tab-games');
    if (!sec) return;

    sec.innerHTML = `
      <div class="royal-card rounded-3xl p-6 text-center space-y-3 border border-[#FFD700]/45 my-2">
        <div class="w-16 h-16 mx-auto rounded-2xl bg-[#240B44] border border-[#FFD700]/50 flex items-center justify-center text-3xl shadow-lg">
          🎮
        </div>
        <h3 class="text-base font-black text-[#FFD700]">قريباً</h3>
        <p class="text-xs text-purple-200/85 leading-6">
          قسم الألعاب متوقف حالياً والأرباح مغلقة تماماً، وسيتم إطلاقه قريباً إن شاء الله.
        </p>
      </div>
    `;
  }

  function attachObserver() {
    if (observerReady) return;
    var sec = document.getElementById('tab-games');
    if (!sec || typeof MutationObserver === 'undefined') return;
    var obs = new MutationObserver(function () {
      if (!sec.classList.contains('hidden')) {
        renderComingSoonGames();
      }
    });
    obs.observe(sec, { attributes: true, attributeFilter: ['class'] });
    observerReady = true;
  }

  window.initGames = function () {
    attachObserver();
    renderComingSoonGames();
  };

  window.runGame = function () {
    renderComingSoonGames();
  };

  renderComingSoonGames();
  attachObserver();
  document.addEventListener('DOMContentLoaded', window.initGames);
  setTimeout(window.initGames, 250);
  setTimeout(window.initGames, 800);
})();
