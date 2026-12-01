let selectedAvatar = '👑', selectedGender = 'ذكر', currentUser = null;
let createPrivacy = 'public', createMicCount = 10;
let activeRoom = null, micSlots = [], isSelfMuted = false;
let activeGiftTab = 'standard', selectedGiftId = 'heart', giftMultiplier = 1;
let selectedTarget = { type: 'host', index: 0, name: 'المالك', label: 'المالك' };

const ROOM_THEMES = [
  { id: 'queen', name: 'الملكة حكاوي', bgClass: 'from-[#230945] via-[#130426] to-[#090212]', img: 'welcome.png', previewBg: 'bg-gradient-to-br from-[#4A148C] to-[#1A0536]' },
  { id: 'royalGold', name: 'القصر الذهبي', bgClass: 'from-[#3D2606] via-[#1F1104] to-[#0D0502]', img: '', previewBg: 'bg-gradient-to-br from-[#B8860B] to-[#2B1803]' },
  { id: 'neonNight', name: 'ليلة النيون', bgClass: 'from-[#18084A] via-[#2B0945] to-[#090214]', img: '', previewBg: 'bg-gradient-to-br from-[#B026FF] to-[#140533]' },
  { id: 'emeraldPalace', name: 'زمرد الشرق', bgClass: 'from-[#06362D] via-[#071F24] to-[#040D12]', img: '', previewBg: 'bg-gradient-to-br from-[#0D9488] to-[#042F2E]' },
  { id: 'crimsonVelvet', name: 'مخمل ملكي', bgClass: 'from-[#4A0822] via-[#240516] to-[#0F0209]', img: '', previewBg: 'bg-gradient-to-br from-[#BE123C] to-[#2E0412]' },
  { id: 'midnightBlue', name: 'سماء الليل', bgClass: 'from-[#0B1D4D] via-[#0B0D2E] to-[#050514]', img: '', previewBg: 'bg-gradient-to-br from-[#1D4ED8] to-[#0A0F2C]' }
];

const GIFT_SVGS = {
  rubyHeart: `<svg viewBox="0 0 64 64" class="w-11 h-11 drop-shadow-[0_4px_10px_rgba(255,40,120,0.75)]"><defs><linearGradient id="rubyG" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="#FF7EB3"/><stop offset="50%" stop-color="#FF1E56"/><stop offset="100%" stop-color="#8A0032"/></linearGradient></defs><path d="M32 56C32 56 8 40 8 22C8 14 14 8 22 8C26.5 8 30.2 10.2 32 13.5C33.8 10.2 37.5 8 42 8C50 8 56 14 56 22C56 40 32 56 32 56Z" fill="url(#rubyG)" stroke="#FFD700" stroke-width="2.5"/><polygon points="32,16 20,24 32,48 44,24" fill="#FFFFFF" fill-opacity="0.25"/></svg>`,
  goldRose: `<svg viewBox="0 0 64 64" class="w-11 h-11 drop-shadow-[0_4px_10px_rgba(255,215,0,0.7)]"><defs><linearGradient id="roseG" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="#FFF099"/><stop offset="50%" stop-color="#FFB703"/><stop offset="100%" stop-color="#B87400"/></linearGradient></defs><path d="M32 34V58" stroke="#2EC4B6" stroke-width="3.5" stroke-linecap="round"/><path d="M32 46C24 46 20 40 20 40C20 40 26 38 32 43" fill="#2EC4B6"/><path d="M18 22C18 13 24 8 32 8C40 8 46 13 46 22C46 30 39 35 32 35C25 35 18 30 18 22Z" fill="url(#roseG)"/></svg>`,
  diamondMic: `<svg viewBox="0 0 64 64" class="w-11 h-11 drop-shadow-[0_4px_12px_rgba(176,38,255,0.85)]"><defs><linearGradient id="micG" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="#E0AAFF"/><stop offset="50%" stop-color="#9D4EDD"/><stop offset="100%" stop-color="#3C096C"/></linearGradient></defs><rect x="23" y="8" width="18" height="28" rx="9" fill="url(#micG)" stroke="#FFD700" stroke-width="2.5"/><path d="M16 26C16 35 23 42 32 42C41 42 48 35 48 26" fill="none" stroke="#FFD700" stroke-width="3" stroke-linecap="round"/><line x1="32" y1="42" x2="32" y2="54" stroke="#FFD700" stroke-width="3.5"/><line x1="22" y1="54" x2="42" y2="54" stroke="#FFD700" stroke-width="3.5" stroke-linecap="round"/></svg>`,
  queenCrown: `<svg viewBox="0 0 64 64" class="w-11 h-11 drop-shadow-[0_4px_12px_rgba(255,215,0,0.85)]"><defs><linearGradient id="crownG" x1="0%" y1="0%" x2="0%" y2="100%"><stop offset="0%" stop-color="#FFF5B8"/><stop offset="50%" stop-color="#FFD700"/><stop offset="100%" stop-color="#B87A00"/></linearGradient></defs><path d="M10 46L6 20L21 31L32 12L43 31L58 20L54 46H10Z" fill="url(#crownG)" stroke="#FFF" stroke-width="1.5" stroke-linejoin="round"/><rect x="10" y="46" width="44" height="6" rx="3" fill="#D99614"/><circle cx="32" cy="34" r="4" fill="#FF1E56"/></svg>`,
  goldFalcon: `<svg viewBox="0 0 64 64" class="w-11 h-11 drop-shadow-[0_4px_14px_rgba(255,190,0,0.85)]"><defs><linearGradient id="falconG" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="#FFF099"/><stop offset="50%" stop-color="#F59E0B"/><stop offset="100%" stop-color="#78350F"/></linearGradient></defs><path d="M32 12C20 12 8 22 6 34C14 30 20 31 24 35L20 50L32 44L44 50L40 35C44 31 50 30 58 34C56 22 44 12 32 12Z" fill="url(#falconG)" stroke="#FFF3B0" stroke-width="1.5"/></svg>`,
  royalCar: `<svg viewBox="0 0 64 64" class="w-11 h-11 drop-shadow-[0_4px_14px_rgba(255,215,0,0.85)]"><defs><linearGradient id="carG" x1="0%" y1="0%" x2="100%" y2="0%"><stop offset="0%" stop-color="#FFD700"/><stop offset="50%" stop-color="#FF9F1C"/><stop offset="100%" stop-color="#FFD700"/></linearGradient></defs><path d="M12 36L20 22H44L52 36H58V45H6V36H12Z" fill="url(#carG)" stroke="#FFF" stroke-width="1.5" stroke-linejoin="round"/><polygon points="22,25 42,25 47,34 17,34" fill="#1A0833"/><circle cx="17" cy="46" r="6" fill="#111" stroke="#FFD700" stroke-width="2.5"/><circle cx="47" cy="46" r="6" fill="#111" stroke="#FFD700" stroke-width="2.5"/></svg>`,
  royalYacht: `<svg viewBox="0 0 64 64" class="w-11 h-11 drop-shadow-[0_4px_14px_rgba(0,245,212,0.75)]"><polygon points="26,14 42,14 48,28 20,28" fill="#B026FF" stroke="#FFD700" stroke-width="1.5"/><polygon points="8,30 56,30 48,46 14,46" fill="#FFFFFF" stroke="#FFD700" stroke-width="2"/><path d="M6 50Q18 45 32 50T58 50" fill="none" stroke="#00F5D4" stroke-width="3" stroke-linecap="round"/></svg>`,
  queenPalace: `<svg viewBox="0 0 64 64" class="w-11 h-11 drop-shadow-[0_4px_16px_rgba(255,215,0,0.95)]"><path d="M32 8C24 14 22 20 22 24H42C42 20 40 14 32 8Z" fill="#B026FF" stroke="#FFD700" stroke-width="1.5"/><rect x="14" y="24" width="36" height="30" rx="2" fill="#FFD700"/><rect x="8" y="18" width="6" height="36" fill="#D99614"/><rect x="50" y="18" width="6" height="36" fill="#D99614"/><path d="M27 54V40C27 37 37 37 37 40V54H27Z" fill="#1A0833"/></svg>`
};

const GIFTS_CATALOG = [
  { id: 'heart', name: 'قلب الياقوت', price: 10, category: 'standard', svg: GIFT_SVGS.rubyHeart },
  { id: 'rose', name: 'وردة الذهب', price: 50, category: 'standard', svg: GIFT_SVGS.goldRose },
  { id: 'mic', name: 'مايك الألماس', price: 150, category: 'standard', svg: GIFT_SVGS.diamondMic },
  { id: 'crown', name: 'تاج الملكة', price: 300, category: 'standard', svg: GIFT_SVGS.queenCrown },
  { id: 'falcon', name: 'صقر الذهب', price: 500, category: 'vip', svg: GIFT_SVGS.goldFalcon },
  { id: 'car', name: 'سيارة ملكية', price: 1000, category: 'vip', svg: GIFT_SVGS.royalCar },
  { id: 'yacht', name: 'يخت الملوك', price: 2500, category: 'vip', svg: GIFT_SVGS.royalYacht },
  { id: 'palace', name: 'قصر حكاوي', price: 5000, category: 'vip', svg: GIFT_SVGS.queenPalace }
];

let roomsData = [
  { id: 1001, title: 'ديوانية حكاوي كوين', desc: 'أهلاً بالجميع في لمتنا الملكية', category: 'مصر', privacy: 'public', password: '', micCount: 10, themeId: 'queen', listeners: 145, img: 'welcome.png', host: { name: 'الملكة حكاوي', avatar: '👸' } },
  { id: 1002, title: 'سهرة الصعيد والجدعان', desc: 'مواويل وطرب ومسابقات كوينز', category: 'طرب', privacy: 'public', password: '', micCount: 15, themeId: 'royalGold', listeners: 98, img: '', host: { name: 'أبو الفوارس', avatar: '🦁' } },
  { id: 1003, title: 'مجلس كبار الشخصيات VIP', desc: 'غرفة خاصة للأصدقاء (الرمز: 1234)', category: 'مسابقات', privacy: 'private', password: '1234', micCount: 5, themeId: 'crimsonVelvet', listeners: 24, img: '', host: { name: 'كابتن مصر', avatar: '🦅' } },
  { id: 1004, title: 'سهرة الملوك الكبرى', desc: 'تحديات ومنافسات 25 مايك', category: 'مصر', privacy: 'public', password: '', micCount: 25, themeId: 'neonNight', listeners: 210, img: '', host: { name: 'نور الهدى', avatar: '🦋' } }
];

let momentsPosts = [
  { id: 101, authorName: 'الملكة حكاوي', authorAvatar: '👸', time: 'منذ 15 دقيقة', text: 'مساء الفل والجمال على كل أعضاء عائلة حكاوي كوين 👑✨ شاركونا أجمل لحظاتكم هنا!', bgClass: 'bg-gradient-to-br from-[#4A148C] via-[#7B1FA2] to-[#311B92]', likes: 48, liked: false, comments: ['منورة الدنيا يا ملكة 👑', 'أحلى تطبيق وأحلى لمة ❤️'] },
  { id: 102, authorName: 'أبو الفوارس', authorAvatar: '🦁', time: 'منذ ساعة', text: 'القهوة الصعيدي والموال الأصيل في غرفة سهرة الصعيد.. مستنيكم على المايكات! ☕🎶', bgClass: '', likes: 32, liked: false, comments: ['جايلك حالاً يا كبير 🔥'] }
];

window.onload = function() {
  injectModals();
  showScreen('login-screen');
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

// ==================== الغرف والمايكات والإعدادات ====================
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
function setCreatePrivacy(t) { createPrivacy = t; document.getElementById('create-password-box').classList.toggle('hidden', t === 'public'); }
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

function applyRoomTheme(themeId) {
  const theme = ROOM_THEMES.find(t => t.id === themeId) || ROOM_THEMES[0];
  document.getElementById('active-room-screen').className = `fixed inset-0 z-50 w-full max-w-md mx-auto h-[100dvh] flex flex-col justify-between bg-gradient-to-b ${theme.bgClass} overflow-hidden transition-all duration-500`;
  const bgImg = document.getElementById('room-bg-image');
  if (theme.img) { bgImg.src = theme.img; bgImg.classList.remove('hidden'); } else { bgImg.classList.add('hidden'); }
}

function updateRoomHeaderUI() {
  if (!activeRoom) return;
  document.getElementById('room-header-title').innerText = activeRoom.title;
  document.getElementById('room-header-id').innerText = 'ID: ' + activeRoom.id;
  document.getElementById('room-listeners').innerText = '👥 ' + (activeRoom.listeners + 1);
  document.getElementById('room-mic-badge').innerText = '🎙️ ' + activeRoom.micCount;
  document.getElementById('room-privacy-badge').innerText = activeRoom.privacy === 'private' ? '🔒' : '🌍';
}

function enterRoom(id) {
  activeRoom = roomsData.find(x => x.id === id);
  if (!activeRoom) return;
  applyRoomTheme(activeRoom.themeId || 'queen');
  updateRoomHeaderUI();
  micSlots = Array.from({ length: activeRoom.micCount }, (_, i) => {
    if (i === 1) return { user: { name: 'سارة', avatar: '🦋' }, muted: false };
    if (i === 2) return { user: { name: 'أحمد', avatar: '🦁' }, muted: true };
    return { user: null, muted: false };
  });
  renderMics();
  document.getElementById('room-messages-list').innerHTML = `<div class="bg-[#2A0D4E]/80 border border-[#FFD700]/30 rounded-2xl px-3 py-1.5 text-[11px] text-[#FFD700]">👑 مرحباً بك في <b>${activeRoom.title}</b> • اضغط على مايك رقم 1 للصعود وجرب إرسال هدية لأي مايك!</div>`;
  document.getElementById('active-room-screen').classList.remove('hidden');
}

function leaveRoom() { document.getElementById('active-room-screen').classList.add('hidden'); activeRoom = null; renderRooms('الكل'); }

function renderMics() {
  const isCompact = micSlots.length >= 15;
  document.getElementById('host-mic-slot').innerHTML = `
    <div id="mic-node-host" class="relative ${isCompact ? 'w-12 h-12 text-2xl' : 'w-14 h-14 text-3xl'} rounded-full p-1 gold-gradient gold-glow mic-speaking flex items-center justify-center bg-[#1A0733] transition-transform">
      ${activeRoom.host.avatar}<span class="absolute -bottom-1 bg-[#FFD700] text-[#1A0833] text-[8px] font-black px-1.5 rounded-full">المالك</span>
    </div><span class="text-[11px] font-extrabold text-white mt-1">${activeRoom.host.name}</span>`;

  const circleSize = isCompact ? 'w-10 h-10 text-lg' : 'w-11 h-11 text-xl';
  document.getElementById('guest-mics-grid').innerHTML = micSlots.map((slot, i) => {
    if (slot.user) {
      return `<div onclick="handleMicClick(${i})" class="flex flex-col items-center cursor-pointer">
        <div id="mic-node-${i}" class="relative ${circleSize} rounded-full p-[1.5px] ${slot.muted ? 'bg-purple-500/40' : 'gold-gradient mic-speaking'} flex items-center justify-center bg-[#1C0736] transition-transform">
          ${slot.user.avatar}<span class="absolute -top-1 -left-1 bg-[#140526] border border-[#FFD700]/60 text-[#FFD700] text-[8px] font-black w-3.5 h-3.5 rounded-full flex items-center justify-center">${i + 1}</span>
        </div><span class="text-[9px] font-bold text-purple-100 mt-0.5 truncate max-w-[54px]">${slot.user.name}</span></div>`;
    }
    return `<div onclick="handleMicClick(${i})" class="flex flex-col items-center cursor-pointer active:scale-90 transition">
      <div id="mic-node-${i}" class="${circleSize} rounded-full bg-[#240B44]/80 border border-dashed border-[#F5B82E]/40 flex items-center justify-center text-purple-300 text-xs transition-transform">🎙️</div>
      <span class="text-[9px] text-purple-300/70 mt-0.5">مايك ${i + 1}</span></div>`;
  }).join('');
}

function handleMicClick(i) {
  const slot = micSlots[i];
  if (slot.user && slot.user.id === currentUser.id) {
    if (confirm('النزول من مايك ' + (i + 1) + '؟')) { micSlots[i].user = null; renderMics(); }
    return;
  }
  if (!slot.user) {
    micSlots.forEach(s => { if (s.user && s.user.id === currentUser.id) s.user = null; });
    micSlots[i].user = currentUser;
    micSlots[i].muted = isSelfMuted;
    renderMics();
    appendSystemChat(`🎙️ صعد <b>${currentUser.name}</b> على <b class="text-[#FFD700]">مايك ${i + 1}</b>`);
  } else {
    openGiftModalForTarget({ type: 'mic', index: i, name: slot.user.name, label: `مايك ${i + 1} (${slot.user.name})` });
  }
}

function toggleSelfMute() {
  isSelfMuted = !isSelfMuted;
  document.getElementById('toggle-self-mute-btn').innerText = isSelfMuted ? '🔇' : '🎙️';
  micSlots.forEach(s => { if (s.user && s.user.id === currentUser.id) s.muted = isSelfMuted; });
  renderMics();
}

function openRoomSettings() {
  if (!activeRoom) return;
  document.getElementById('settings-room-title').value = activeRoom.title;
  document.getElementById('settings-room-pass').value = activeRoom.password || '';
  updateSettingsModalUI();
  document.getElementById('room-settings-modal').classList.remove('hidden');
}
function closeRoomSettings() { document.getElementById('room-settings-modal').classList.add('hidden'); }

function updateSettingsModalUI() {
  document.getElementById('set-public-btn').className = activeRoom.privacy === 'public' ? 'py-2 rounded-xl bg-[#2A0D4E] border-2 border-[#FFD700] text-white text-xs font-black' : 'py-2 rounded-xl bg-[#140426] border border-purple-500/30 text-purple-300 text-xs font-bold';
  document.getElementById('set-private-btn').className = activeRoom.privacy === 'private' ? 'py-2 rounded-xl bg-[#2A0D4E] border-2 border-[#FFD700] text-white text-xs font-black' : 'py-2 rounded-xl bg-[#140426] border border-purple-500/30 text-purple-300 text-xs font-bold';
  document.getElementById('settings-password-area').classList.toggle('hidden', activeRoom.privacy === 'public');
  document.querySelectorAll('.set-mic-btn').forEach(btn => {
    const c = parseInt(btn.getAttribute('data-count'));
    btn.className = c === activeRoom.micCount ? 'set-mic-btn py-2 rounded-xl text-xs font-black gold-gradient text-[#1A0833]' : 'set-mic-btn py-2 rounded-xl text-xs font-bold bg-[#140426] text-purple-200 border border-purple-500/30';
  });
  document.getElementById('room-themes-grid').innerHTML = ROOM_THEMES.map(t => `
    <button type="button" onclick="changeRoomTheme('${t.id}')" class="rounded-xl p-1.5 flex flex-col items-center border ${(activeRoom.themeId || 'queen') === t.id ? 'border-2 border-[#FFD700] bg-[#2D0E54]' : 'border-purple-500/30 bg-[#140426]'}">
      <div class="w-full h-10 rounded-lg ${t.previewBg} overflow-hidden flex items-center justify-center">${t.img ? `<img src="${t.img}" class="w-full h-full object-cover object-top" />` : '✨'}</div>
      <span class="text-[10px] font-bold text-white mt-1 truncate w-full text-center">${t.name}</span>
    </button>`).join('');
}

function saveRoomTitle() {
  const val = document.getElementById('settings-room-title').value.trim();
  if (!val) return;
  activeRoom.title = val;
  updateRoomHeaderUI();
  appendSystemChat(`⚙️ تم تغيير اسم الغرفة إلى <b class="text-[#FFD700]">${val}</b>`);
}

function changeRoomPrivacy(type) {
  activeRoom.privacy = type;
  if (type === 'public') { activeRoom.password = ''; appendSystemChat(`🌍 تم تحويل الغرفة إلى <b>غرفة عامة</b>`); }
  else { if (!activeRoom.password) activeRoom.password = '1234'; appendSystemChat(`🔒 تم تحويل الغرفة إلى <b class="text-[#FFD700]">غرفة خاصة</b> (الرمز: ${activeRoom.password})`); }
  updateRoomHeaderUI();
  updateSettingsModalUI();
}

function saveRoomPassword() {
  const pass = document.getElementById('settings-room-pass').value.trim();
  if (pass) { activeRoom.password = pass; alert('تم حفظ رمز الدخول: ' + pass); }
}

function changeRoomMicCount(newCount) {
  if (activeRoom.micCount === newCount) return;
  activeRoom.micCount = newCount;
  const users = micSlots.filter(s => s.user).map(s => s.user);
  micSlots = Array.from({ length: newCount }, (_, i) => ({ user: users[i] || null, muted: false }));
  renderMics();
  updateRoomHeaderUI();
  updateSettingsModalUI();
  appendSystemChat(`🎙️ تم تغيير عدد مايكات الغرفة إلى <b class="text-[#FFD700]">${newCount} مايك</b>`);
}

function changeRoomTheme(themeId) {
  activeRoom.themeId = themeId;
  applyRoomTheme(themeId);
  updateSettingsModalUI();
}

function sendRoomChat(e) {
  e.preventDefault();
  const inp = document.getElementById('room-chat-input');
  if (!inp.value.trim()) return;
  const list = document.getElementById('room-messages-list');
  list.innerHTML += `<div class="bg-[#240B44]/85 border border-purple-500/20 rounded-2xl px-3 py-1.5 text-xs"><b class="text-[#FFD700]">${currentUser.avatar} ${currentUser.name}:</b> ${inp.value}</div>`;
  list.scrollTop = list.scrollHeight;
  inp.value = '';
}

function appendSystemChat(html) {
  const list = document.getElementById('room-messages-list');
  list.innerHTML += `<div class="bg-black/45 border border-[#F5B82E]/15 rounded-xl px-3 py-1 text-[11px] text-purple-100">${html}</div>`;
  list.scrollTop = list.scrollHeight;
}

// ==================== الهدايا الـ 3D والطيران بين المايكات ====================
function openGiftModal() {
  let target = { type: 'host', index: 0, name: activeRoom.host.name, label: `المالك (${activeRoom.host.name})` };
  const idx = micSlots.findIndex(s => s.user && s.user.id !== currentUser.id);
  if (idx !== -1) target = { type: 'mic', index: idx, name: micSlots[idx].user.name, label: `مايك ${idx + 1} (${micSlots[idx].user.name})` };
  openGiftModalForTarget(target);
}

function openGiftModalForTarget(targetObj) {
  selectedTarget = targetObj;
  document.getElementById('gift-modal-coins').innerText = currentUser.coins.toLocaleString();
  renderRecipientsBar();
  renderGiftsGrid();
  updateTotalCostDisplay();
  document.getElementById('gift-modal').classList.remove('hidden');
}
function closeGiftModal() { document.getElementById('gift-modal').classList.add('hidden'); }

function renderRecipientsBar() {
  const targets = [{ type: 'host', index: 0, name: activeRoom.host.name, label: `👑 المالك` }];
  micSlots.forEach((s, idx) => {
    if (s.user && s.user.id === currentUser.id) return;
    targets.push({ type: 'mic', index: idx, name: s.user ? s.user.name : 'فارغ', label: `🎙️ مايك ${idx + 1}${s.user ? ' (' + s.user.name + ')' : ''}` });
  });
  document.getElementById('gift-recipients-bar').innerHTML = `<span class="text-[10px] text-purple-300 shrink-0">إلى:</span>` + targets.map(t => {
    const isSel = selectedTarget.type === t.type && selectedTarget.index === t.index;
    return `<button type="button" onclick='selectRecipientTarget(${JSON.stringify(t)})' class="shrink-0 px-2.5 py-1 rounded-full text-[11px] font-bold transition ${isSel ? 'gold-gradient text-[#1A0833]' : 'bg-[#2A0D4E] text-purple-200 border border-purple-500/30'}">${t.label}</button>`;
  }).join('');
}

function selectRecipientTarget(t) { selectedTarget = t; renderRecipientsBar(); }

function switchGiftTab(tab, btn) {
  activeGiftTab = tab;
  document.querySelectorAll('.gift-tab-btn').forEach(b => b.className = 'gift-tab-btn px-3 py-1 rounded-full bg-[#2A0D4E] border border-[#FFD700]/30 text-[#FFD700] text-xs font-bold');
  btn.className = 'gift-tab-btn px-3 py-1 rounded-full gold-gradient text-[#1A0833] text-xs font-black';
  const first = GIFTS_CATALOG.find(g => g.category === tab);
  if (first) selectedGiftId = first.id;
  renderGiftsGrid();
  updateTotalCostDisplay();
}

function renderGiftsGrid() {
  document.getElementById('gifts-grid').innerHTML = GIFTS_CATALOG.filter(g => g.category === activeGiftTab).map(g => `
    <button type="button" onclick="selectedGiftId='${g.id}';renderGiftsGrid();updateTotalCostDisplay()" class="rounded-2xl p-2 flex flex-col items-center justify-between transition ${g.id === selectedGiftId ? 'bg-gradient-to-b from-[#3E1375] to-[#230847] border-2 border-[#FFD700] gold-glow scale-[1.03]' : 'royal-card opacity-85'}">
      <div class="h-12 flex items-center justify-center">${g.svg}</div>
      <span class="text-[10px] font-extrabold text-white mt-1 truncate w-full text-center">${g.name}</span>
      <span class="text-[10px] text-[#FFD700] font-black mt-0.5">${g.price.toLocaleString()} 🪙</span>
    </button>`).join('');
}

function setGiftMultiplier(m, btn) {
  giftMultiplier = m;
  document.querySelectorAll('.mult-btn').forEach(b => b.className = 'mult-btn px-2.5 py-1 rounded-full text-purple-200 text-[11px] font-bold');
  btn.className = 'mult-btn px-2.5 py-1 rounded-full gold-gradient text-[#1A0833] text-[11px] font-black';
  updateTotalCostDisplay();
}

function updateTotalCostDisplay() {
  const g = GIFTS_CATALOG.find(x => x.id === selectedGiftId);
  if (g) document.getElementById('send-gift-total-cost').innerText = `(${(g.price * giftMultiplier).toLocaleString()} 🪙)`;
}

function animateGiftFlight(giftSvg, fromEl, toEl, onArrive) {
  const container = document.getElementById('active-room-screen'), layer = document.getElementById('flying-gift-layer');
  if (!container || !layer || !fromEl || !toEl) return;
  const cRect = container.getBoundingClientRect(), fRect = fromEl.getBoundingClientRect(), tRect = toEl.getBoundingClientRect();
  const startX = (fRect.left - cRect.left) + fRect.width / 2, startY = (fRect.top - cRect.top) + fRect.height / 2;
  const endX = (tRect.left - cRect.left) + tRect.width / 2, endY = (tRect.top - cRect.top) + tRect.height / 2;
  const midX = (startX + endX) / 2 + (startX < endX ? -35 : 35), midY = Math.min(startY, endY) - 45;

  const svgNS = "http://www.w3.org/2000/svg";
  const trailSvg = document.createElementNS(svgNS, "svg");
  trailSvg.setAttribute("class", "absolute inset-0 w-full h-full pointer-events-none");
  const path = document.createElementNS(svgNS, "path");
  path.setAttribute("d", `M ${startX} ${startY} Q ${midX} ${midY} ${endX} ${endY}`);
  path.setAttribute("fill", "none"); path.setAttribute("stroke", "#FFD700"); path.setAttribute("stroke-width", "2.5"); path.setAttribute("stroke-dasharray", "6 6");
  trailSvg.appendChild(path); layer.appendChild(trailSvg);

  const flyer = document.createElement('div');
  flyer.className = 'absolute z-50 flex items-center justify-center pointer-events-none';
  flyer.style.cssText = `width:56px;height:56px;left:${startX - 28}px;top:${startY - 28}px;`;
  flyer.innerHTML = giftSvg.replace('w-11 h-11', 'w-14 h-14');
  layer.appendChild(flyer);

  const anim = flyer.animate([
    { transform: 'translate(0px, 0px) scale(0.6)', opacity: 0.9 },
    { transform: `translate(${midX - startX}px, ${midY - startY}px) scale(1.35)`, opacity: 1, offset: 0.5 },
    { transform: `translate(${endX - startX}px, ${endY - startY}px) scale(1.15)`, opacity: 1, offset: 0.88 },
    { transform: `translate(${endX - startX}px, ${endY - startY}px) scale(0.3)`, opacity: 0 }
  ], { duration: 1350, easing: 'cubic-bezier(0.25, 0.9, 0.35, 1)', fill: 'forwards' });

  anim.onfinish = () => { flyer.remove(); trailSvg.remove(); if (onArrive) onArrive(); };
}

function confirmSendSelectedGift() {
  const gift = GIFTS_CATALOG.find(g => g.id === selectedGiftId);
  if (!gift) return;
  const total = gift.price * giftMultiplier;
  if (currentUser.coins < total) return alert('رصيدك غير كافٍ! اضغط على علامة (+) بجانب الكوينز لشحن كوينز مجانية.');
  currentUser.coins -= total;
  localStorage.setItem('hikawi_user', JSON.stringify(currentUser));
  loadUserToUI(currentUser);
  closeGiftModal();

  const senderIdx = micSlots.findIndex(s => s.user && s.user.id === currentUser.id);
  const fromEl = senderIdx !== -1 ? document.getElementById(`mic-node-${senderIdx}`) : document.getElementById('room-gift-btn');
  const senderText = senderIdx !== -1 ? `مايك ${senderIdx + 1}` : 'المستمعين';
  const toEl = selectedTarget.type === 'host' ? document.getElementById('mic-node-host') : document.getElementById(`mic-node-${selectedTarget.index}`);
  const receiverText = selectedTarget.type === 'host' ? `المالك (${activeRoom.host.name})` : `مايك ${selectedTarget.index + 1}`;

  animateGiftFlight(gift.svg, fromEl, toEl, () => {
    if (toEl) { toEl.classList.remove('mic-gift-hit'); void toEl.offsetWidth; toEl.classList.add('mic-gift-hit'); }
  });

  const bannerOverlay = document.getElementById('gift-banner-overlay'), bannerCard = document.getElementById('gift-banner-card');
  document.getElementById('gift-banner-icon').innerHTML = gift.svg.replace('w-11 h-11', 'w-8 h-8');
  document.getElementById('gift-banner-route').innerText = `من ${senderText} (${currentUser.name}) ➔ إلى ${receiverText}`;
  document.getElementById('gift-banner-title').innerText = `${gift.name} x${giftMultiplier}`;
  bannerOverlay.classList.remove('hidden');
  bannerCard.classList.remove('gift-banner-anim');
  void bannerCard.offsetWidth;
  bannerCard.classList.add('gift-banner-anim');
  setTimeout(() => bannerOverlay.classList.add('hidden'), 3200);

  appendSystemChat(`🎁 طارت هدية <b class="text-[#FFD700]">${gift.name} (x${giftMultiplier})</b> من <b>${senderText}</b> إلى <b class="text-[#FFD700]">${receiverText}</b>!`);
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
      <div id="room-bg-layer" class="absolute inset-0 pointer-events-none"><img id="room-bg-image" src="welcome.png" class="w-full h-full object-cover opacity-15" /></div>
      <div id="flying-gift-layer" class="absolute inset-0 z-50 pointer-events-none overflow-hidden"></div>
      <div id="gift-banner-overlay" class="hidden absolute top-16 inset-x-3 z-40 pointer-events-none flex justify-center">
        <div id="gift-banner-card" class="gift-banner-anim flex items-center gap-2.5 bg-gradient-to-l from-[#3B1073]/95 via-[#220742]/95 to-[#3B1073]/95 border border-[#FFD700] rounded-full px-4 py-1.5 shadow-[0_0_25px_rgba(255,215,0,0.5)]">
          <div id="gift-banner-icon" class="w-8 h-8 flex items-center justify-center shrink-0"></div>
          <div class="text-right"><p id="gift-banner-route" class="text-[11px] font-black text-white leading-tight"></p><p id="gift-banner-title" class="text-[10px] font-bold text-[#FFD700] leading-tight"></p></div>
        </div>
      </div>

      <div class="relative z-10 px-3 pt-2.5 pb-2 flex items-center justify-between border-b border-[#F5B82E]/20 bg-[#140526]/80 backdrop-blur-md">
        <div class="flex items-center gap-2 overflow-hidden">
          <div class="w-9 h-9 rounded-xl p-[1.5px] gold-gradient shrink-0 overflow-hidden"><img src="welcome.png" class="w-full h-full object-cover object-top rounded-[10px]" /></div>
          <div class="overflow-hidden">
            <div class="flex items-center gap-1"><span id="room-privacy-badge" class="text-xs">🌍</span><h2 id="room-header-title" class="text-xs font-black text-white truncate">الغرفة</h2></div>
            <p class="text-[10px] text-purple-300"><span id="room-header-id"></span> • <span id="room-listeners" class="text-[#FFD700]"></span> • <span id="room-mic-badge"></span></p>
          </div>
        </div>
        <div class="flex items-center gap-1.5 shrink-0">
          <button type="button" onclick="openRoomSettings()" class="w-8 h-8 rounded-full bg-[#2A0D4E] border border-[#FFD700]/40 text-[#FFD700] flex items-center justify-center text-sm">⚙️</button>
          <button type="button" onclick="leaveRoom()" class="w-8 h-8 rounded-full bg-red-500/20 border border-red-500/40 text-red-300 font-bold">✕</button>
        </div>
      </div>

      <div class="relative z-10 px-2.5 py-2 flex flex-col items-center max-h-[48dvh] overflow-y-auto"><div id="host-mic-slot" class="mb-2 flex flex-col items-center"></div><div id="guest-mics-grid" class="w-full grid grid-cols-5 gap-y-2 gap-x-1"></div></div>
      <div class="relative z-10 flex-1 overflow-y-auto px-3 py-1.5 flex flex-col justify-end"><div id="room-messages-list" class="space-y-1.5 max-h-full overflow-y-auto"></div></div>

      <div class="relative z-20 px-3 py-2 bg-[#120424]/95 border-t border-[#F5B82E]/25 flex items-center gap-2">
        <form onsubmit="sendRoomChat(event)" class="flex-1 flex items-center bg-[#230945] border border-purple-500/30 rounded-full px-3 py-1.5"><input id="room-chat-input" type="text" placeholder="اكتب رسالة للغرفة..." class="flex-1 bg-transparent text-white text-xs outline-none" /><button type="submit" class="text-[#FFD700] font-black text-xs">إرسال</button></form>
        <button type="button" id="toggle-self-mute-btn" onclick="toggleSelfMute()" class="w-9 h-9 rounded-full bg-[#230945] border border-purple-500/40 flex items-center justify-center">🎙️</button>
        <button type="button" id="room-gift-btn" onclick="openGiftModal()" class="w-10 h-10 rounded-full gold-gradient text-[#1A0833] font-black flex items-center justify-center shadow-lg gold-glow">🎁</button>
      </div>

      <!-- إعدادات الغرفة -->
      <div id="room-settings-modal" class="hidden absolute inset-0 z-40 bg-black/80 backdrop-blur-sm flex items-end justify-center">
        <div class="w-full bg-gradient-to-b from-[#210940] to-[#110324] border-t-2 border-[#FFD700] rounded-t-3xl p-4 max-h-[85dvh] overflow-y-auto space-y-4">
          <div class="flex items-center justify-between border-b border-purple-500/20 pb-2.5"><h3 class="text-base font-black gold-text">⚙️ إعدادات الغرفة الملكية</h3><button type="button" onclick="closeRoomSettings()" class="w-7 h-7 rounded-full bg-white/10 text-purple-200 text-xs font-bold">✕</button></div>
          <div><label class="block text-xs font-bold text-[#FFD700] mb-1">اسم الغرفة:</label><div class="flex gap-2"><input id="settings-room-title" type="text" class="flex-1 bg-[#140426] border border-[#F5B82E]/40 rounded-xl px-3 py-2 text-white text-xs outline-none" /><button type="button" onclick="saveRoomTitle()" class="px-3 py-2 rounded-xl gold-gradient text-[#1A0833] font-black text-xs">حفظ</button></div></div>
          <div><label class="block text-xs font-bold text-[#FFD700] mb-1.5">نوع الغرفة:</label><div class="grid grid-cols-2 gap-2"><button type="button" id="set-public-btn" onclick="changeRoomPrivacy('public')">🌍 غرفة عامة</button><button type="button" id="set-private-btn" onclick="changeRoomPrivacy('private')">🔒 غرفة خاصة</button></div><div id="settings-password-area" class="hidden mt-2 flex gap-2"><input id="settings-room-pass" type="number" placeholder="الرمز (4 أرقام)" class="flex-1 bg-[#140426] border border-[#FFD700]/50 rounded-xl px-3 py-2 text-white text-xs text-center" /><button type="button" onclick="saveRoomPassword()" class="px-3 py-2 rounded-xl bg-[#B026FF] text-white font-bold text-xs">تعيين</button></div></div>
          <div><label class="block text-xs font-bold text-[#FFD700] mb-1.5">عدد المايكات:</label><div class="grid grid-cols-5 gap-2">${[5,10,15,20,25].map(n => `<button type="button" onclick="changeRoomMicCount(${n})" class="set-mic-btn" data-count="${n}">${n}</button>`).join('')}</div></div>
          <div><label class="block text-xs font-bold text-[#FFD700] mb-1.5">خلفية الغرفة:</label><div class="grid grid-cols-3 gap-2" id="room-themes-grid"></div></div>
        </div>
      </div>

      <!-- صندوق الهدايا الـ 3D -->
      <div id="gift-modal" class="hidden absolute inset-x-0 bottom-0 z-30 bg-gradient-to-b from-[#1E083B] to-[#110324] border-t-2 border-[#FFD700]/60 rounded-t-3xl p-4 space-y-3 shadow-[0_-10px_40px_rgba(0,0,0,0.8)]">
        <div class="flex items-center justify-between gap-2 pb-2 border-b border-purple-500/20"><div class="flex items-center gap-1.5 overflow-x-auto" id="gift-recipients-bar"></div><button type="button" onclick="closeGiftModal()" class="w-7 h-7 rounded-full bg-white/10 text-purple-200 text-xs font-bold shrink-0">✕</button></div>
        <div class="flex items-center justify-between"><div class="flex gap-2"><button type="button" onclick="switchGiftTab('standard', this)" class="gift-tab-btn px-3 py-1 rounded-full gold-gradient text-[#1A0833] text-xs font-black">هدايا شائعة</button><button type="button" onclick="switchGiftTab('vip', this)" class="gift-tab-btn px-3 py-1 rounded-full bg-[#2A0D4E] border border-[#FFD700]/30 text-[#FFD700] text-xs font-bold">ملكي VIP 👑</button></div><div class="bg-[#140426] border border-[#FFD700]/40 px-2.5 py-1 rounded-full text-xs font-black text-[#FFD700]">🪙 <span id="gift-modal-coins"></span></div></div>
        <div id="gifts-grid" class="grid grid-cols-4 gap-2"></div>
        <div class="flex items-center justify-between gap-2 pt-1">
          <div class="flex items-center bg-[#140426] border border-purple-500/30 rounded-full p-0.5"><button type="button" onclick="setGiftMultiplier(1, this)" class="mult-btn px-2.5 py-1 rounded-full gold-gradient text-[#1A0833] text-[11px] font-black">x1</button><button type="button" onclick="setGiftMultiplier(10, this)" class="mult-btn px-2.5 py-1 rounded-full text-purple-200 text-[11px] font-bold">x10</button><button type="button" onclick="setGiftMultiplier(99, this)" class="mult-btn px-2.5 py-1 rounded-full text-purple-200 text-[11px] font-bold">x99</button></div>
          <button type="button" onclick="confirmSendSelectedGift()" class="flex-1 py-2.5 px-4 rounded-full gold-gradient text-[#1A0833] font-black text-xs flex items-center justify-center gap-1.5 gold-glow"><span>إرسال الهدية</span><span id="send-gift-total-cost" class="bg-[#1A0833]/15 px-2 py-0.5 rounded-full text-[11px]">(10 🪙)</span></button>
        </div>
      </div>
    </div>`;
}
