let selectedAvatar = '👑', selectedGender = 'ذكر', currentUser = null;
let createPrivacy = 'public', createMicCount = 10;
let activeRoom = null, micSlots = [], isSelfMuted = false;
let activeGiftTab = 'standard', selectedGiftId = 'heart', giftMultiplier = 1;
let selectedTarget = { type: 'host', index: 0, name: 'المالك', label: 'المالك' };

const ROOM_THEMES = [
  { id: 'queen', name: 'الملكة حكاوي', bgClass: 'from-[#230945] via-[#130426] to-[#090212]', img: 'welcome.png', previewBg: 'bg-gradient-to-br from-[#4A148C] to-[#1A0536]' },
  { id: 'royalGold', name: 'القصر الذهبي', bgClass: 'from-[#3D2606] via-[#1F1104] to-[#0D0502]', img: '', previewBg: 'bg-gradient-to-br from-[#B8860B] to-[#2B1803]' },
  { id: 'neonNight', name: 'ليلة النيون', bgClass: 'from-[#18084A] via-[#2B0945] to-[#090214]', img: '', previewBg: 'bg-gradient-to-br from-[#B026FF] to-[#140533]' },
  { id: 'emeraldPalace', name: 'زمرد الشرق', bgClass: 'from-[#06362D] via-[#071F24] to-[#040D12]', img: '', previewBg: 'bg-gradient-to-br from-[#0D9488] to-[#042F2E]' }
];

const GIFTS_CATALOG = [
  { id: 'heart', name: 'قلب الياقوت', price: 10, category: 'standard', icon: '❤️' },
  { id: 'rose', name: 'وردة الذهب', price: 50, category: 'standard', icon: '🌹' },
  { id: 'mic', name: 'مايك الألماس', price: 150, category: 'standard', icon: '🎙️' },
  { id: 'crown', name: 'تاج الملكة', price: 300, category: 'standard', icon: '👑' },
  { id: 'falcon', name: 'صقر الذهب', price: 500, category: 'vip', icon: '🦅' },
  { id: 'car', name: 'سيارة ملكية', price: 1000, category: 'vip', icon: '🏎️' },
  { id: 'yacht', name: 'يخت الملوك', price: 2500, category: 'vip', icon: '🛥️' },
  { id: 'palace', name: 'قصر حكاوي', price: 5000, category: 'vip', icon: '🏰' }
];

let roomsData = [
  { id: 1001, title: 'ديوانية حكاوي كوين', desc: 'أهلاً بالجميع في لمتنا الملكية', category: 'مصر', privacy: 'public', password: '', micCount: 10, themeId: 'queen', listeners: 145, img: 'welcome.png', host: { name: 'الملكة حكاوي', avatar: '👸' } },
  { id: 1002, title: 'سهرة الصعيد والجدعان', desc: 'مواويل وطرب ومسابقات كوينز', category: 'طرب', privacy: 'public', password: '', micCount: 15, themeId: 'royalGold', listeners: 98, img: '', host: { name: 'أبو الفوارس', avatar: '🦁' } },
  { id: 1003, title: 'مجلس كبار الشخصيات VIP', desc: 'غرفة خاصة للأصدقاء (الرمز: 1234)', category: 'مسابقات', privacy: 'private', password: '1234', micCount: 5, themeId: 'neonNight', listeners: 24, img: '', host: { name: 'كابتن مصر', avatar: '🦅' } },
  { id: 1004, title: 'سهرة الملوك الكبرى', desc: 'تحديات ومنافسات 25 مايك', category: 'مصر', privacy: 'public', password: '', micCount: 25, themeId: 'emeraldPalace', listeners: 210, img: '', host: { name: 'نور الهدى', avatar: '🦋' } }
];

let momentsPosts = [
  { id: 101, authorName: 'الملكة حكاوي', authorAvatar: '👸', time: 'منذ 15 دقيقة', text: 'مساء الفل والجمال على كل أعضاء عائلة حكاوي كوين 👑✨ شاركونا أجمل لحظاتكم هنا!', bgClass: 'bg-gradient-to-br from-[#4A148C] via-[#7B1FA2] to-[#311B92]', likes: 48, liked: false, comments: ['منورة الدنيا يا ملكة 👑', 'أحلى تطبيق وأحلى لمة ❤️'] },
  { id: 102, authorName: 'أبو الفوارس', authorAvatar: '🦁', time: 'منذ ساعة', text: 'القهوة الصعيدي والموال الأصيل في غرفة سهرة الصعيد.. مستنيكم على المايكات! ☕🎶', bgClass: '', likes: 32, liked: false, comments: ['جايلك حالاً يا كبير 🔥'] }
];

window.onload = function() {
  injectModals();
  try {
    const saved = localStorage.getItem('hikawi_user');
    if (saved) {
      currentUser = JSON.parse(saved);
      loadUserToUI(currentUser);
      showScreen('main-app');
    } else {
      showScreen('login-screen');
    }
  } catch (e) {
    showScreen('login-screen');
  }
  renderRooms('الكل');
  renderMoments();
};

function showScreen(id) {
  ['login-screen', 'setup-screen', 'main-app'].forEach(s => document.getElementById(s).classList.add('hidden'));
  document.getElementById(id).classList.remove('hidden');
}

function startLogin() { showScreen('setup-screen'); }
function openPhoneModal() { document.getElementById('phone-modal').classList.remove('hidden'); }
function closePhoneModal() { document.getElementById('phone-modal').classList.add('hidden'); }
function sendOtp() {
  if (document.getElementById('phone-input').value.length < 8) return alert('أدخل رقم هاتف صحيح');
  document.getElementById('phone-step-1').classList.add('hidden');
  document.getElementById('phone-step-2').classList.remove('hidden');
}
function verifyOtp() {
  if (document.getElementById('otp-input').value.length < 4) return alert('أدخل كود التحقق');
  closePhoneModal();
  showScreen('setup-screen');
}

function quickDemoLogin() {
  currentUser = { name: 'وليد الصعيدي', avatar: '👑', gender: 'ذكر', id: Math.floor(1000000 + Math.random() * 9000000), coins: 5000 };
  localStorage.setItem('hikawi_user', JSON.stringify(currentUser));
  loadUserToUI(currentUser);
  showScreen('main-app');
}

function selectAvatar(emoji, btn) {
  selectedAvatar = emoji;
  document.querySelectorAll('.avatar-btn').forEach(b => b.className = 'avatar-btn aspect-square rounded-2xl bg-[#2A0D4E] border border-purple-500/30 flex items-center justify-center text-2xl');
  btn.className = 'avatar-btn aspect-square rounded-2xl bg-[#2A0D4E] border-2 border-[#FFD700] flex items-center justify-center text-2xl';
}

function selectGender(g) {
  selectedGender = g;
  document.getElementById('gender-male').className = g === 'ذكر' ? 'py-2.5 rounded-2xl bg-[#2A0D4E] border-2 border-[#FFD700] text-white font-bold text-sm' : 'py-2.5 rounded-2xl bg-[#1C0836] border border-purple-500/30 text-purple-200 font-bold text-sm';
  document.getElementById('gender-female').className = g === 'أنثى' ? 'py-2.5 rounded-2xl bg-[#2A0D4E] border-2 border-[#FFD700] text-white font-bold text-sm' : 'py-2.5 rounded-2xl bg-[#1C0836] border border-purple-500/30 text-purple-200 font-bold text-sm';
}

function completeSetup() {
  const name = document.getElementById('nickname-input').value.trim();
  if (!name) return alert('اكتب الاسم المستعار أولاً');
  currentUser = { name, avatar: selectedAvatar, gender: selectedGender, id: Math.floor(1000000 + Math.random() * 9000000), coins: 5000 };
  localStorage.setItem('hikawi_user', JSON.stringify(currentUser));
  loadUserToUI(currentUser);
  showScreen('main-app');
}

function loadUserToUI(user) {
  document.getElementById('header-user-id').innerText = 'ID: ' + user.id;
  document.getElementById('header-coins').innerText = user.coins.toLocaleString();
  document.getElementById('profile-avatar').innerText = user.avatar;
  document.getElementById('profile-name').innerText = user.name;
  document.getElementById('profile-id').innerText = 'ID: ' + user.id;
  document.getElementById('profile-coins').innerText = '🪙 ' + user.coins.toLocaleString();
}

function addFreeCoins() {
  if (!currentUser) return;
  currentUser.coins += 2000;
  localStorage.setItem('hikawi_user', JSON.stringify(currentUser));
  loadUserToUI(currentUser);
  alert('🎁 تم شحن 2,000 كوينز مجانية!');
}

function switchTab(tab, btn) {
  document.querySelectorAll('.tab-content').forEach(s => s.classList.add('hidden'));
  document.getElementById('tab-' + tab).classList.remove('hidden');
  document.querySelectorAll('.nav-btn').forEach(b => { b.classList.remove('text-[#FFD700]'); b.classList.add('text-purple-300/70'); });
  btn.classList.remove('text-purple-300/70');
  btn.classList.add('text-[#FFD700]');
}

function logout() { localStorage.removeItem('hikawi_user'); showScreen('login-screen'); }

// ==================== الغرف والمايكات والهدايا ====================
function renderRooms(cat) {
  const grid = document.getElementById('rooms-grid');
  const list = cat === 'الكل' ? roomsData : roomsData.filter(r => r.category === cat);
  grid.innerHTML = list.map(r => `
    <div onclick="attemptEnterRoom(${r.id})" class="royal-card rounded-2xl overflow-hidden cursor-pointer active:scale-95 transition">
      <div class="h-28 relative bg-gradient-to-br from-[#3B1073] to-[#180533] flex items-center justify-center">
        ${r.img ? `<img src="${r.img}" class="w-full h-full object-cover object-top" />` : `<span class="text-4xl">${r.host.avatar}</span>`}
        <span class="absolute top-2 right-2 bg-black/65 text-[#FFD700] text-[10px] font-bold px-2 py-0.5 rounded-full">🔥 ${r.listeners}</span>
        <span class="absolute top-2 left-2 ${r.privacy === 'private' ? 'bg-amber-500' : 'bg-emerald-500'} text-black text-[9px] font-black px-2 py-0.5 rounded-full">${r.privacy === 'private' ? '🔒 خاصة' : '🌍 عامة'}</span>
        <span class="absolute bottom-2 left-2 bg-[#B026FF] text-white text-[9px] font-bold px-2 py-0.5 rounded-full">🎙️ ${r.micCount}</span>
      </div>
      <div class="p-2.5"><h4 class="text-xs font-extrabold text-white truncate">${r.title}</h4><p class="text-[10px] text-purple-300 mt-0.5 truncate">${r.desc}</p></div>
    </div>`).join('');
}

function filterRooms(cat, btn) {
  document.querySelectorAll('.cat-btn').forEach(b => b.className = 'cat-btn px-3 py-1 rounded-full bg-[#240B44] border border-purple-500/30 text-purple-200 text-xs font-semibold shrink-0');
  btn.className = 'cat-btn px-3 py-1 rounded-full gold-gradient text-[#1A0833] text-xs font-extrabold shrink-0';
  renderRooms(cat);
}

function openCreateRoomModal() { document.getElementById('create-room-modal').classList.remove('hidden'); }
function closeCreateRoomModal() { document.getElementById('create-room-modal').classList.add('hidden'); }
function setCreatePrivacy(t) {
  createPrivacy = t;
  document.getElementById('create-password-box').classList.toggle('hidden', t === 'public');
}
function setCreateMicCount(c, btn) {
  createMicCount = c;
  document.querySelectorAll('.create-mic-btn').forEach(b => b.className = 'create-mic-btn py-1.5 rounded-lg bg-[#16062C] border border-purple-500/30 text-purple-200 font-bold text-xs');
  btn.className = 'create-mic-btn py-1.5 rounded-lg gold-gradient text-[#1A0833] font-black text-xs';
}

function createNewRoom() {
  const title = document.getElementById('new-room-title').value.trim();
  const cat = document.getElementById('new-room-cat').value;
  const pass = document.getElementById('new-room-password').value.trim();
  if (!title) return alert('اكتب اسم الغرفة');
  const room = { id: Math.floor(2000 + Math.random() * 7000), title, desc: createPrivacy === 'private' ? 'غرفة خاصة' : 'أهلاً بالجميع', category: cat, privacy: createPrivacy, password: pass, micCount: createMicCount, themeId: 'queen', listeners: 1, img: 'welcome.png', host: { name: currentUser.name, avatar: currentUser.avatar, isMe: true } };
  roomsData.unshift(room);
  renderRooms('الكل');
  closeCreateRoomModal();
  enterRoom(room.id);
}

function attemptEnterRoom(id) {
  const r = roomsData.find(x => x.id === id);
  if (!r) return;
  if (r.privacy === 'private' && !r.host.isMe) {
    const p = prompt(`🔒 أدخل رمز الغرفة "${r.title}":`);
    if (p !== r.password) return alert('❌ الرمز غير صحيح');
  }
  enterRoom(id);
}

function enterRoom(id) {
  activeRoom = roomsData.find(x => x.id === id);
  if (!activeRoom) return;
  document.getElementById('room-header-title').innerText = activeRoom.title;
  document.getElementById('room-header-id').innerText = 'ID: ' + activeRoom.id;
  document.getElementById('room-listeners').innerText = '👥 ' + (activeRoom.listeners + 1);
  document.getElementById('room-mic-badge').innerText = '🎙️ ' + activeRoom.micCount;
  micSlots = Array.from({ length: activeRoom.micCount }, (_, i) => {
    if (i === 1) return { user: { name: 'سارة', avatar: '🦋' }, muted: false };
    if (i === 2) return { user: { name: 'أحمد', avatar: '🦁' }, muted: true };
    return { user: null, muted: false };
  });
  renderMics();
  document.getElementById('room-messages-list').innerHTML = `<div class="bg-[#2A0D4E]/80 border border-[#FFD700]/30 rounded-2xl px-3 py-1.5 text-[11px] text-[#FFD700]">👑 مرحباً بك في <b>${activeRoom.title}</b> • اضغط على مايك رقم 1 للصعود!</div>`;
  document.getElementById('active-room-screen').classList.remove('hidden');
}

function leaveRoom() { document.getElementById('active-room-screen').classList.add('hidden'); activeRoom = null; }

function renderMics() {
  document.getElementById('host-mic-slot').innerHTML = `
    <div id="mic-node-host" class="relative w-14 h-14 text-3xl rounded-full p-1 gold-gradient gold-glow mic-speaking flex items-center justify-center bg-[#1A0733]">
      ${activeRoom.host.avatar}<span class="absolute -bottom-1 bg-[#FFD700] text-[#1A0833] text-[8px] font-black px-1.5 rounded-full">المالك</span>
    </div><span class="text-[11px] font-extrabold text-white mt-1">${activeRoom.host.name}</span>`;

  document.getElementById('guest-mics-grid').innerHTML = micSlots.map((slot, i) => {
    if (slot.user) {
      return `<div onclick="handleMicClick(${i})" class="flex flex-col items-center cursor-pointer">
        <div id="mic-node-${i}" class="relative w-11 h-11 text-xl rounded-full p-[1.5px] ${slot.muted ? 'bg-purple-500/40' : 'gold-gradient mic-speaking'} flex items-center justify-center bg-[#1C0736]">
          ${slot.user.avatar}<span class="absolute -top-1 -left-1 bg-[#140526] text-[#FFD700] text-[8px] font-black w-3.5 h-3.5 rounded-full flex items-center justify-center">${i + 1}</span>
        </div><span class="text-[9px] font-bold text-purple-100 mt-0.5 truncate max-w-[54px]">${slot.user.name}</span></div>`;
    }
    return `<div onclick="handleMicClick(${i})" class="flex flex-col items-center cursor-pointer">
      <div id="mic-node-${i}" class="w-11 h-11 text-sm rounded-full bg-[#240B44]/80 border border-dashed border-[#F5B82E]/40 flex items-center justify-center text-purple-300">🎙️</div>
      <span class="text-[9px] text-purple-300/70 mt-0.5">مايك ${i + 1}</span></div>`;
  }).join('');
}

function handleMicClick(i) {
  const slot = micSlots[i];
  if (slot.user && slot.user.id === currentUser.id) {
    if (confirm('النزول من المايك؟')) { micSlots[i].user = null; renderMics(); }
    return;
  }
  if (!slot.user) {
    micSlots.forEach(s => { if (s.user && s.user.id === currentUser.id) s.user = null; });
    micSlots[i].user = currentUser;
    micSlots[i].muted = isSelfMuted;
    renderMics();
  } else {
    selectedTarget = { type: 'mic', index: i, name: slot.user.name, label: `مايك ${i + 1} (${slot.user.name})` };
    openGiftModal();
  }
}

function toggleSelfMute() {
  isSelfMuted = !isSelfMuted;
  document.getElementById('toggle-self-mute-btn').innerText = isSelfMuted ? '🔇' : '🎙️';
  micSlots.forEach(s => { if (s.user && s.user.id === currentUser.id) s.muted = isSelfMuted; });
  renderMics();
}

function sendRoomChat(e) {
  e.preventDefault();
  const inp = document.getElementById('room-chat-input');
  if (!inp.value.trim()) return;
  const list = document.getElementById('room-messages-list');
  list.innerHTML += `<div class="bg-[#240B44]/85 rounded-2xl px-3 py-1.5 text-xs"><b class="text-[#FFD700]">${currentUser.avatar} ${currentUser.name}:</b> ${inp.value}</div>`;
  list.scrollTop = list.scrollHeight;
  inp.value = '';
}

function openGiftModal() {
  document.getElementById('gift-modal-coins').innerText = currentUser.coins.toLocaleString();
  document.getElementById('gifts-grid').innerHTML = GIFTS_CATALOG.map(g => `
    <button type="button" onclick="selectedGiftId='${g.id}';openGiftModal()" class="rounded-2xl p-2 flex flex-col items-center ${g.id === selectedGiftId ? 'border-2 border-[#FFD700] bg-[#3E1375]' : 'royal-card'}">
      <span class="text-2xl">${g.icon}</span><span class="text-[10px] font-bold mt-1">${g.name}</span><span class="text-[10px] text-[#FFD700]">${g.price} 🪙</span>
    </button>`).join('');
  document.getElementById('gift-modal').classList.remove('hidden');
}
function closeGiftModal() { document.getElementById('gift-modal').classList.add('hidden'); }

function confirmSendSelectedGift() {
  const gift = GIFTS_CATALOG.find(g => g.id === selectedGiftId);
  if (!gift || currentUser.coins < gift.price) return alert('رصيدك غير كافٍ!');
  currentUser.coins -= gift.price;
  localStorage.setItem('hikawi_user', JSON.stringify(currentUser));
  loadUserToUI(currentUser);
  closeGiftModal();
  const list = document.getElementById('room-messages-list');
  list.innerHTML += `<div class="bg-black/50 border border-[#FFD700]/40 rounded-xl px-3 py-1 text-[11px] text-[#FFD700]">🎁 أرسل <b>${currentUser.name}</b> هدية ${gift.icon} <b>${gift.name}</b> إلى <b>${selectedTarget.label}</b>!</div>`;
  list.scrollTop = list.scrollHeight;
}

// ==================== قسم لحظات ====================
function renderMoments() {
  const sec = document.getElementById('tab-moments');
  sec.innerHTML = `
    <div class="royal-card rounded-2xl p-3 space-y-2">
      <div class="flex gap-2">
        <input id="moment-input" type="text" placeholder="شارك لحظتك في حكاوي كوين..." class="flex-1 bg-[#16062C] border border-purple-500/30 rounded-full px-4 py-2 text-xs text-white outline-none" />
        <button type="button" onclick="publishMoment()" class="px-4 py-2 rounded-full gold-gradient text-[#1A0833] text-xs font-black">نشر</button>
      </div>
    </div>
    ${momentsPosts.map(p => `
      <div class="royal-card rounded-2xl p-3.5 space-y-2">
        <div class="flex items-center gap-2"><span class="text-2xl">${p.authorAvatar}</span><div><h4 class="text-xs font-black">${p.authorName}</h4><p class="text-[10px] text-purple-300">${p.time}</p></div></div>
        <p class="text-xs leading-relaxed ${p.bgClass ? p.bgClass + ' p-4 rounded-xl font-bold text-center' : ''}">${p.text}</p>
        <div class="flex justify-between text-[11px] text-purple-300 pt-1 border-t border-purple-500/20">
          <button type="button" onclick="likeMoment(${p.id})" class="${p.liked ? 'text-[#FFD700] font-bold' : ''}">❤️ ${p.likes} إعجاب</button>
          <span>💬 ${p.comments.length} تعليق</span>
        </div>
      </div>`).join('')}`;
}

function publishMoment() {
  const inp = document.getElementById('moment-input');
  if (!inp.value.trim()) return;
  momentsPosts.unshift({ id: Date.now(), authorName: currentUser.name, authorAvatar: currentUser.avatar, time: 'الآن', text: inp.value.trim(), bgClass: '', likes: 1, liked: true, comments: [] });
  renderMoments();
}

function likeMoment(id) {
  const p = momentsPosts.find(x => x.id === id);
  if (p) { p.liked = !p.liked; p.likes += p.liked ? 1 : -1; renderMoments(); }
}

function injectModals() {
  document.getElementById('modals-container').innerHTML = `
    <div id="create-room-modal" class="hidden fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-4">
      <div class="royal-card w-full max-w-sm rounded-3xl p-5 relative space-y-3">
        <button type="button" onclick="closeCreateRoomModal()" class="absolute top-4 left-4 text-purple-300 font-bold">✕</button>
        <h3 class="text-lg font-black gold-text text-center">إنشاء غرفة صوتية</h3>
        <input id="new-room-title" type="text" placeholder="اسم الغرفة..." class="w-full bg-[#16062C] border border-[#F5B82E]/40 rounded-xl px-3 py-2 text-white text-sm outline-none" />
        <div class="grid grid-cols-2 gap-2">
          <button type="button" onclick="setCreatePrivacy('public')" class="py-2 rounded-xl bg-[#2A0D4E] border border-[#FFD700] text-xs font-bold">🌍 عامة</button>
          <button type="button" onclick="setCreatePrivacy('private')" class="py-2 rounded-xl bg-[#16062C] border border-purple-500/30 text-xs font-bold">🔒 خاصة</button>
        </div>
        <div id="create-password-box" class="hidden"><input id="new-room-password" type="number" placeholder="رمز الدخول (4 أرقام)" class="w-full bg-[#16062C] border border-[#FFD700] rounded-xl px-3 py-2 text-white text-xs text-center" /></div>
        <div class="grid grid-cols-5 gap-1">
          ${[5, 10, 15, 20, 25].map(n => `<button type="button" onclick="setCreateMicCount(${n}, this)" class="create-mic-btn py-1.5 rounded-lg ${n === 10 ? 'gold-gradient text-[#1A0833] font-black' : 'bg-[#16062C] text-purple-200'} text-xs">${n}</button>`).join('')}
        </div>
        <select id="new-room-cat" class="w-full bg-[#16062C] border border-[#F5B82E]/40 rounded-xl px-3 py-2 text-white text-xs"><option value="مصر">مصر 🇪🇬</option><option value="طرب">طرب 🎶</option><option value="مسابقات">مسابقات 🏆</option></select>
        <button type="button" onclick="createNewRoom()" class="w-full py-3 rounded-xl gold-gradient text-[#1A0833] font-black text-sm">🚀 افتح الغرفة</button>
      </div>
    </div>

    <div id="active-room-screen" class="hidden fixed inset-0 z-50 w-full max-w-md mx-auto h-[100dvh] flex flex-col justify-between bg-gradient-to-b from-[#230945] via-[#130426] to-[#090212] overflow-hidden">
      <div class="px-3 pt-2.5 pb-2 flex items-center justify-between border-b border-[#F5B82E]/20 bg-[#140526]/80">
        <div><h2 id="room-header-title" class="text-xs font-black text-white">الغرفة</h2><p class="text-[10px] text-purple-300"><span id="room-header-id"></span> • <span id="room-listeners"></span> • <span id="room-mic-badge"></span></p></div>
        <button type="button" onclick="leaveRoom()" class="w-8 h-8 rounded-full bg-red-500/20 text-red-300 font-bold">✕</button>
      </div>
      <div class="px-2.5 py-2 flex flex-col items-center max-h-[48dvh] overflow-y-auto"><div id="host-mic-slot" class="mb-2 flex flex-col items-center"></div><div id="guest-mics-grid" class="w-full grid grid-cols-5 gap-y-2 gap-x-1"></div></div>
      <div class="flex-1 overflow-y-auto px-3 py-1.5 flex flex-col justify-end"><div id="room-messages-list" class="space-y-1.5 max-h-full overflow-y-auto"></div></div>
      <div class="px-3 py-2 bg-[#120424] border-t border-[#F5B82E]/25 flex items-center gap-2">
        <form onsubmit="sendRoomChat(event)" class="flex-1 flex items-center bg-[#230945] rounded-full px-3 py-1.5"><input id="room-chat-input" type="text" placeholder="اكتب رسالة..." class="flex-1 bg-transparent text-white text-xs outline-none" /><button type="submit" class="text-[#FFD700] font-black text-xs">إرسال</button></form>
        <button type="button" id="toggle-self-mute-btn" onclick="toggleSelfMute()" class="w-9 h-9 rounded-full bg-[#230945] flex items-center justify-center">🎙️</button>
        <button type="button" onclick="openGiftModal()" class="w-10 h-10 rounded-full gold-gradient text-[#1A0833] font-black flex items-center justify-center">🎁</button>
      </div>
      <div id="gift-modal" class="hidden absolute inset-x-0 bottom-0 z-30 bg-[#1E083B] border-t-2 border-[#FFD700] rounded-t-3xl p-4 space-y-3">
        <div class="flex justify-between items-center"><span class="text-xs font-bold text-[#FFD700]">الرصيد: <span id="gift-modal-coins"></span> 🪙</span><button type="button" onclick="closeGiftModal()" class="text-purple-200 font-bold">✕</button></div>
        <div id="gifts-grid" class="grid grid-cols-4 gap-2"></div>
        <button type="button" onclick="confirmSendSelectedGift()" class="w-full py-2.5 rounded-full gold-gradient text-[#1A0833] font-black text-xs">إرسال الهدية الآن 🎁</button>
      </div>
    </div>`;
}
