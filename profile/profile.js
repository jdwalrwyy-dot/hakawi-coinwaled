(function () {
  var AVATARS = ['👑', '🦁', '🦅', '👸', '💎', '🔥', '🎙️', '🌟'];
  var observerReady = false;

  function esc(s) {
    return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function getUser() {
    if (window.currentUser && window.currentUser.name) return window.currentUser;
    window.currentUser = { id: '809764', name: 'وليد', av: '👑', coins: 5000, bio: 'ملك حكاوي كوين 👑' };
    return window.currentUser;
  }

  function attachObserver() {
    if (observerReady) return;
    var sec = document.getElementById('tab-profile');
    if (!sec || typeof MutationObserver === 'undefined') return;
    var obs = new MutationObserver(function () {
      if (!sec.classList.contains('hidden')) window.initProfile();
    });
    obs.observe(sec, { attributes: true, attributeFilter: ['class'] });
    observerReady = true;
  }

  window.initProfile = function () {
    try {
      var sec = document.getElementById('tab-profile');
      if (!sec) return;
      attachObserver();
      var u = getUser();

      sec.innerHTML = `
        <div class="space-y-3">
          <div class="royal-card rounded-2xl p-4 text-center space-y-2">
            <div class="w-16 h-16 mx-auto rounded-full bg-[#2A0D4E] border-2 border-[#FFD700] flex items-center justify-center text-3xl">${esc(u.av || '👑')}</div>
            <h3 class="text-base font-black text-white">${esc(u.name)}</h3>
            <p class="text-[11px] text-[#FFD700] font-bold">ID: ${esc(u.id || '809764')}</p>
            <p class="text-[11px] text-purple-200/80">${esc(u.bio || 'أهلاً بك في حكاوي كوين ✨')}</p>
            <div class="text-xs font-black text-[#FFD700] pt-1">🪙 ${Number(u.coins || 0).toLocaleString()} كوينز</div>
          </div>

          <div class="royal-card rounded-2xl p-3 space-y-2.5">
            <h4 class="text-xs font-black text-[#FFD700]">✏️ تعديل الحساب</h4>
            <div class="grid grid-cols-8 gap-1">
              ${AVATARS.map(function (a) {
                return `<button type="button" onclick="setProfAv('${a}')" class="py-1.5 rounded-xl border text-base ${u.av === a ? 'border-[#FFD700] bg-[#33105E]' : 'border-purple-500/25 bg-[#1B0736]'}">${a}</button>`;
              }).join('')}
            </div>
            <input id="p-name" type="text" value="${esc(u.name)}" class="w-full bg-[#16062C] border border-[#F5B82E]/35 rounded-xl px-3 py-2 text-xs text-white outline-none" />
            <input id="p-bio" type="text" value="${esc(u.bio || '')}" placeholder="النبذة..." class="w-full bg-[#16062C] border border-[#F5B82E]/35 rounded-xl px-3 py-2 text-xs text-white outline-none" />
            <button type="button" onclick="saveProf()" class="w-full py-2 rounded-xl gold-gradient text-[#1A0833] text-xs font-black">💾 حفظ البيانات</button>
          </div>
        </div>
      `;
    } catch (e) {
      console.error('initProfile:', e);
    }
  };

  window.setProfAv = function (a) {
    getUser().av = a;
    if (typeof window.saveUserState === 'function') window.saveUserState();
    window.initProfile();
  };

  window.saveProf = function () {
    var u = getUser();
    var n = document.getElementById('p-name');
    var b = document.getElementById('p-bio');
    if (n && n.value.trim()) u.name = n.value.trim();
    if (b) u.bio = b.value.trim();
    if (typeof window.saveUserState === 'function') window.saveUserState();
    if (typeof window.syncUserUI === 'function') window.syncUserUI();
    window.initProfile();
    alert('تم حفظ البيانات ✅');
  };

  window.initProfile();
  document.addEventListener('DOMContentLoaded', window.initProfile);
  setTimeout(window.initProfile, 250);
  setTimeout(window.initProfile, 800);
})();
