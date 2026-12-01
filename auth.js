let currentUser = null;
let selectedAv = '👑';

window.addEventListener('DOMContentLoaded', () => {
  renderAuthScreens();
  showScreen('login-screen');
});

function renderAuthScreens() {
  document.getElementById('auth-container').innerHTML = `
    <!-- 1. شاشة تسجيل الدخول -->
    <div id="login-screen" class="relative w-full h-[100dvh]">
      <img src="welcome.png" class="absolute inset-0 w-full h-full object-cover object-top" />
      <div class="absolute inset-x-0 bottom-0 h-[36%] bg-gradient-to-t from-[#0D041A] via-[#130526]/80 to-transparent"></div>
      <div class="absolute inset-x-0 bottom-6 px-6 flex flex-col gap-2 z-20">
        <button type="button" onclick="goSetup()" class="w-full py-2.5 rounded-xl bg-white text-gray-900 font-bold text-sm shadow-lg active:scale-95 transition">المتابعة باستخدام جوجل</button>
        <button type="button" onclick="openPhoneModal()" class="w-full py-2.5 rounded-xl gold-gradient text-[#1A0833] font-extrabold text-sm gold-glow active:scale-95 transition">📱 تسجيل الدخول برقم الهاتف</button>
        <button type="button" onclick="quickDemoLogin()" class="w-full py-2 rounded-xl bg-[#2A0D4E] border border-[#FFD700]/50 text-[#FFD700] font-bold text-xs active:scale-95 transition">✨ دخول تجريبي سريع</button>
      </div>
    </div>

    <!-- نافذة الهاتف -->
    <div id="phone-modal" class="hidden fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-5">
      <div class="royal-card w-full max-w-sm rounded-3xl p-5 relative space-y-3">
        <button type="button" onclick="closePhoneModal()" class="absolute top-3 left-4 text-purple-300 font-bold">✕</button>
        <h3 class="text-lg font-black gold-text text-center">الدخول برقم الهاتف</h3>
        <input id="phone-inp" type="tel" placeholder="010xxxxxxxx" class="w-full bg-[#1A0733] border border-[#F5B82E]/40 rounded-xl px-4 py-2.5 text-white text-sm text-center outline-none" />
        <button type="button" onclick="confirmPhoneLogin()" class="w-full py-2.5 rounded-xl gold-gradient text-[#1A0833] font-black text-sm">تأكيد ودخول</button>
      </div>
    </div>

    <!-- 2. شاشة استكمال البيانات -->
    <div id="setup-screen" class="hidden w-full h-[100dvh] flex flex-col justify-between p-5">
      <div class="mt-4 space-y-4">
        <h2 class="text-xl font-black text-center gold-text">أكمل ملفك الشخصي</h2>
        <div class="grid grid-cols-4 gap-3">
          <button type="button" onclick="pickAvatar('👑',this)" class="av-btn aspect-square rounded-2xl bg-[#2A0D4E] border-2 border-[#FFD700] text-2xl">👑</button>
          <button type="button" onclick="pickAvatar('🦁',this)" class="av-btn aspect-square rounded-2xl bg-[#2A0D4E] border border-purple-500/30 text-2xl">🦁</button>
          <button type="button" onclick="pickAvatar('🦋',this)" class="av-btn aspect-square rounded-2xl bg-[#2A0D4E] border border-purple-500/30 text-2xl">🦋</button>
          <button type="button" onclick="pickAvatar('🦅',this)" class="av-btn aspect-square rounded-2xl bg-[#2A0D4E] border border-purple-500/30 text-2xl">🦅</button>
        </div>
        <input id="nick-inp" type="text" placeholder="اكتب اسمك المستعار..." class="w-full bg-[#1C0836] border border-[#F5B82E]/40 rounded-2xl px-4 py-3 text-white text-sm outline-none" />
      </div>
      <button type="button" onclick="finishSetup()" class="w-full py-3.5 rounded-2xl gold-gradient text-[#1A0833] font-black text-sm gold-glow">ابدأ الآن واستلم 5,000 كوينز 🎁</button>
    </div>
  `;
}

function showScreen(id) {
  ['login-screen', 'setup-screen', 'main-app'].forEach(s => {
    const el = document.getElementById(s);
    if (el) el.classList.add('hidden');
  });
  const target = document.getElementById(id);
  if (target) target.classList.remove('hidden');
}

function goSetup() { showScreen('setup-screen'); }
function openPhoneModal() { document.getElementById('phone-modal').classList.remove('hidden'); }
function closePhoneModal() { document.getElementById('phone-modal').classList.add('hidden'); }
function confirmPhoneLogin() {
  if (document.getElementById('phone-inp').value.trim().length < 8) return alert('أدخل رقم هاتف صحيح');
  closePhoneModal();
  goSetup();
}

function pickAvatar(emoji, btn) {
  selectedAv = emoji;
  document.querySelectorAll('.av-btn').forEach(b => b.classList.remove('border-2', 'border-[#FFD700]'));
  btn.classList.add('border-2', 'border-[#FFD700]');
}

function quickDemoLogin() {
  startMainApp({ name: 'وليد الصعيدي', av: '👑', id: 100055, coins: 5000 });
}

function finishSetup() {
  const name = document.getElementById('nick-inp').value.trim();
  if (!name) return alert('اكتب اسمك المستعار أولاً');
  startMainApp({ name, av: selectedAv, id: Math.floor(100000 + Math.random() * 900000), coins: 5000 });
}

function startMainApp(userObj) {
  currentUser = userObj;
  syncUserUI();
  if (typeof initRooms === 'function') initRooms();
  if (typeof initLive === 'function') initLive();
  if (typeof initMoments === 'function') initMoments();
  if (typeof initGames === 'function') initGames();
  if (typeof initMessages === 'function') initMessages();
  showScreen('main-app');
}

function syncUserUI() {
  if (!currentUser) return;
  document.getElementById('u-id').innerText = 'ID: ' + currentUser.id;
  document.getElementById('u-coins').innerText = currentUser.coins.toLocaleString();
  if (typeof renderProfileTab === 'function') renderProfileTab();
}

function addCoins() {
  if (!currentUser) return;
  currentUser.coins += 2000;
  syncUserUI();
  alert('🎁 تم شحن 2,000 كوينز مجانية!');
}

function switchTab(tabName, btn) {
  document.querySelectorAll('.tab-sec').forEach(s => s.classList.add('hidden'));
  document.getElementById('tab-' + tabName).classList.remove('hidden');
  document.querySelectorAll('.nav-b').forEach(b => b.classList.replace('text-[#FFD700]', 'text-purple-300'));
  btn.classList.replace('text-purple-300', 'text-[#FFD700]');
}

function logoutUser() {
  currentUser = null;
  showScreen('login-screen');
}
