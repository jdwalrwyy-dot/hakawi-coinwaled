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
  rubyHeart: `<svg viewBox="0 0 64 64" class="w-8 h-8 drop-shadow-[0_3px_8px_rgba(255,40,120,0.8)]"><defs><linearGradient id="rubyG" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="#FF7EB3"/><stop offset="50%" stop-color="#FF1E56"/><stop offset="100%" stop-color="#8A0032"/></linearGradient></defs><path d="M32 56C32 56 8 40 8 22C8 14 14 8 22 8C26.5 8 30.2 10.2 32 13.5C33.8 10.2 37.5 8 42 8C50 8 56 14 56 22C56 40 32 56 32 56Z" fill="url(#rubyG)" stroke="#FFD700" stroke-width="2.5"/><polygon points="32,16 20,24 32,48 44,24" fill="#FFFFFF" fill-opacity="0.25"/></svg>`,
  goldRose: `<svg viewBox="0 0 64 64" class="w-8 h-8 drop-shadow-[0_3px_8px_rgba(255,215,0,0.75)]"><defs><linearGradient id="roseG" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="#FFF099"/><stop offset="50%" stop-color="#FFB703"/><stop offset="100%" stop-color="#B87400"/></linearGradient></defs><path d="M32 34V58" stroke="#2EC4B6" stroke-width="3.5" stroke-linecap="round"/><path d="M32 46C24 46 20 40 20 40C20 40 26 38 32 43" fill="#2EC4B6"/><path d="M18 22C18 13 24 8 32 8C40 8 46 13 46 22C46 30 39 35 32 35C25 35 18 30 18 22Z" fill="url(#roseG)"/></svg>`,
  diamondMic: `<svg viewBox="0 0 64 64" class="w-8 h-8 drop-shadow-[0_3px_10px_rgba(176,38,255,0.85)]"><defs><linearGradient id="micG" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="#E0AAFF"/><stop offset="50%" stop-color="#9D4EDD"/><stop offset="100%" stop-color="#3C096C"/></linearGradient></defs><rect x="23" y="8" width="18" height="28" rx="9" fill="url(#micG)" stroke="#FFD700" stroke-width="2.5"/><path d="M16 26C16 35 23 42 32 42C41 42 48 35 48 26" fill="none" stroke="#FFD700" stroke-width="3" stroke-linecap="round"/><line x1="32" y1="42" x2="32" y2="54" stroke="#FFD700" stroke-width="3.5"/><line x1="22" y1="54" x2="42" y2="54" stroke="#FFD700" stroke-width="3.5" stroke-linecap="round"/></svg>`,
  queenCrown: `<svg viewBox="0 0 64 64" class="w-8 h-8 drop-shadow-[0_3px_10px_rgba(255,215,0,0.85)]"><defs><linearGradient id="crownG" x1="0%" y1="0%" x2="0%" y2="100%"><stop offset="0%" stop-color="#FFF5B8"/><stop offset="50%" stop-color="#FFD700"/><stop offset="100%" stop-color="#B87A00"/></linearGradient></defs><path d="M10 46L6 20L21 31L32 12L43 31L58 20L54 46H10Z" fill="url(#crownG)" stroke="#FFF" stroke-width="1.5" stroke-linejoin="round"/><rect x="10" y="46" width="44" height="6" rx="3" fill="#D99614"/><circle cx="32" cy="34" r="4" fill="#FF1E56"/></svg>`,
  goldFalcon: `<svg viewBox="0 0 64 64" class="w-8 h-8 drop-shadow-[0_3px_12px_rgba(255,190,0,0.85)]"><defs><linearGradient id="falconG" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="#FFF099"/><stop offset="50%" stop-color="#F59E0B"/><stop offset="100%" stop-color="#78350F"/></linearGradient></defs><path d="M32 12C20 12 8 22 6 34C14 30 20 31 24 35L20 50L32 44L44 50L40 35C44 31 50 30 58 34C56 22 44 12 32 12Z" fill="url(#falconG)" stroke="#FFF3B0" stroke-width="1.5"/></svg>`,
  royalCar: `<svg viewBox="0 0 64 64" class="w-8 h-8 drop-shadow-[0_3px_12px_rgba(255,215,0,0.85)]"><defs><linearGradient id="carG" x1="0%" y1="0%" x2="100%" y2="0%"><stop offset="0%" stop-color="#FFD700"/><stop offset="50%" stop-color="#FF9F1C"/><stop offset="100%" stop-color="#FFD700"/></linearGradient></defs><path d="M12 36L20 22H44L52 36H58V45H6V36H12Z" fill="url(#carG)" stroke="#FFF" stroke-width="1.5" stroke-linejoin="round"/><polygon points="22,25 42,25 47,34 17,34" fill="#1A0833"/><circle cx="17" cy="46" r="6" fill="#111" stroke="#FFD700" stroke-width="2.5"/><circle cx="47" cy="46" r="6" fill="#111" stroke="#FFD700" stroke-width="2.5"/></svg>`,
  royalYacht: `<svg viewBox="0 0 64 64" class="w-8 h-8 drop-shadow-[0_3px_12px_rgba(0,245,212,0.8)]"><polygon points="26,14 42,14 48,28 20,28" fill="#B026FF" stroke="#FFD700" stroke-width="1.5"/><polygon points="8,30 56,30 48,46 14,46" fill="#FFFFFF" stroke="#FFD700" stroke-width="2"/><path d="M6 50Q18 45 32 50T58 50" fill="none" stroke="#00F5D4" stroke-width="3" stroke-linecap="round"/></svg>`,
  queenPalace: `<svg viewBox="0 0 64 64" class="w-8 h-8 drop-shadow-[0_3px_14px_rgba(255,215,0,0.95)]"><path d="M32 8C24 14 22 20 22 24H42C42 20 40 14 32 8Z" fill="#B026FF" stroke="#FFD700" stroke-width="1.5"/><rect x="14" y="24" width="36" height="30" rx="2" fill="#FFD700"/><rect x="8" y="18" width="6" height="36" fill="#D99614"/><rect x="50" y="18" width="6" height="36" fill="#D99614"/><path d="M27 54V40C27 37 37 37 37 40V54H27Z" fill="#1A0833"/></svg>`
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
  currentUser = { name: 'وليد الصعيدي', avatar: '👑', gender: 'ذكر
function renderMics() {
  const isCompact = micSlots.length >= 15;
  document.getElementById('host-mic-slot').innerHTML = `
    <div onclick="openGiftModalForTarget({type:'host',index:0,name:activeRoom.host.name,label:'👑 المالك'})" id="mic-node-host" class="cursor-pointer relative ${isCompact ? 'w-12 h-12 text-2xl' : 'w-14 h-14 text-3xl'} rounded-full p-1 gold-gradient gold-glow mic-speaking flex items-center justify-center bg-[#1A0733] transition-transform">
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
  document.getElementById('set-public-btn').className = activeRoom.privacy === 'public' ? 'py-2
