(function () {
  var PROFILE_AVATARS = ['👑', '🦁', '🦅', '👸', '💎', '🔥', '🎙️', '🌟'];

  function getProfileUser() {
    if (window.currentUser && window.currentUser.name) return window.currentUser;
    window.currentUser = { id: '809764', name: 'وليد', av: '👑', coins: 5000, bio: 'ملك حكاوي كوين 👑' };
    return window.currentUser;
  }

  function esc(s) {
    return String(s || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  window.initProfile = function () {
    try {
      var sec = document.getElementById('tab-profile');
      if (!sec) return;
      var u = getProfileUser();

      sec.innerHTML = `
        <div class="space-y-3">
          <div class="royal-card rounded-2xl p-4 text-center space-y-2.5">
            <div class="w-16 h-16 mx-auto rounded-full bg-[#2A0D4E] border-2 border-[#FFD700] flex items-center justify-center text-3xl shadow-lg">
              ${esc(u.av || '👑')}
            </div>
            <div>
              <h3 class="text-base font-black text-white">${esc(u.name)}</h3>
              <p class="text-[11px] text-[#FFD700] font-bold">ID: ${esc(u.id || '809764')} • VIP ملكي</p>
              <p class="text-[11px] text-purple-200/80 mt-1">${esc(u.bio || 'أهلاً بكم في ملفي الشخصي على حكاوي كوين ✨')}</p>
            </div>

            <div class="grid grid-cols-3 gap-2 pt-2 border-t border-purple-500/20">
              <div class="bg-[#180630] rounded-xl p-2">
                <div class="text-xs font-black text-[#FFD700]">🪙 ${Number(u.coins || 0).toLocaleString()}</div>
                <div class="text-[9px] text-purple-300">الكوينز</div>
              </div>
              <div class="bg-[#180630] rounded-xl p-2">
                <div class="text-xs font-black text-white">128</div>
                <div class="text-[9px] text-purple-300">المتابِعون</div>
              </div>
              <div class="bg-[#180630] rounded-xl p-2">
                <div class="text-xs font-black text-white">VIP 5</div>
                <div class="text-[9px] text-purple-300">المستوى</div>
              </div>
            </div>
          </div>

          <div class="royal-card rounded-2xl p-3.5 space-y-2.5">
            <h4 class="text-xs font-black text-[#FFD700]">✏️ تعديل بيانات الحساب</h4>

            <div>
              <label class="block text-[10px] text-purple-300 mb-1">اختر رمزك الملكي:</label>
              <div class="grid grid-cols-8 gap-1">
                ${PROFILE_AVATARS.map(function (av) {
                  return `<button type="button" onclick="pickProfileAvatar('${av}')" class="py-1.5 rounded-xl border text-base ${u.av === av ? 'border-[#FFD700] bg-[#33105E]' : 'border-purple-500/25 bg-[#1B0736]'}">${av}</button>`;
                }).join('')}
              </div>
            </div>

            <div>
              <label class="block text-[10px] text-purple-300 mb-1">الاسم الظاهر:</label>
              <input id="prof-name-inp" type="text" value="${esc(u.name)}" class="w-full bg-[#16062C] border border-[#F5B82E]/35 rounded-xl px-3 py-2 text-xs text-white outline-none" />
            </div>

            <div>
              <label class="block text-[10px] text-purple-300 mb-1">النبذة الشخصية:</label>
              <input id="prof-bio-inp" type="text" value="${esc(u.bio || '')}" placeholder="اكتب نبذة قصيرة عنك..." class="w-full bg-[#16062C] border border-[#F5B82E]/35 rounded-xl px-3 py-2 text-xs text-white outline-none" />
            </div>

            <div class="flex gap-2 pt-1">
              <button type="button" onclick="saveProfileData()" class="flex-1 py-2 rounded-xl gold-gradient text-[#1A0833] text-xs font-black">💾 حفظ التعديلات</button>
              <button type="button" onclick="addCoins(); initProfile();" class="px-3 py-2 rounded-xl bg-[#2A0D4E] border border-[#FFD700]/40 text-xs font-black text-[#FFD700]">+ 1,000 🪙</button>
            </div>
          </div>
        </div>
      `;
    } catch (err) {
      console.error('initProfile error:', err);
    }
  };

  window.pickProfileAvatar = function (av) {
    var u = getProfileUser();
    u.av = av;
    if (typeof window.saveUserState === 'function') window.saveUserState();
    window.initProfile();
  };

  window.saveProfileData = function () {
    var u = getProfileUser();
    var nameInp = document.getElementById('prof-name-inp');
    var bioInp = document.getElementById('prof-bio-inp');
    if (nameInp && nameInp.value.trim()) {
      u.name = nameInp.value.trim();
    }
    if (bioInp) {
      u.bio = bioInp.value.trim();
    }
    if (typeof window.saveUserState === 'function') window.saveUserState();
    if (typeof window.syncUserUI === 'function') window.syncUserUI();
    window.initProfile();
    alert('تم حفظ بيانات حسابك بنجاح ✅');
  };

  window.initProfile();
  document.addEventListener('DOMContentLoaded', window.initProfile);
})();
