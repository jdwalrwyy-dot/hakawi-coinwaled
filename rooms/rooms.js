var activeR = null;
var slots = [];
var muted = false;
var selGift = 0;
var target = { type: 'host', idx: 0, label: '👑 المالك' };

var ROOM_THEMES = [
  { id: 'queen', name: 'الملكة حكاوي', bg: 'from-[#230945] via-[#130426] to-[#090212]', prev: 'bg-gradient-to-br from-[#4A148C] to-[#1A0536]' },
  { id: 'gold', name: 'القصر الذهبي', bg: 'from-[#3D2606] via-[#1F1104] to-[#0D0502]', prev: 'bg-gradient-to-br from-[#B8860B] to-[#2B1803]' },
  { id: 'neon', name: 'ليلة النيون', bg: 'from-[#18084A] via-[#2B0945] to-[#090214]', prev: 'bg-gradient-to-br from-[#B026FF] to-[#140533]' },
  { id: 'emerald', name: 'زمرد الشرق', bg: 'from-[#06362D] via-[#071F24] to-[#040D12]', prev: 'bg-gradient-to-br from-[#0D9488] to-[#042F2E]' },
  { id: 'crimson', name: 'مخمل ملكي', bg: 'from-[#4A0822] via-[#240516] to-[#0F0209]', prev: 'bg-gradient-to-br from-[#BE123C] to-[#2E0412]' },
  { id: 'blue', name: 'سماء الليل', bg: 'from-[#0B1D4D] via-[#0B0D2E] to-[#050514]', prev: 'bg-gradient-to-br from-[#1D4ED8] to-[#0A0F2C]' }
];

var GIFTS = [
  { name: 'قلب الياقوت', price: 10, icon: '❤️' },
  { name: 'وردة الذهب', price: 50, icon: '🌹' },
  { name: 'مايك الألماس', price: 150, icon: '🎙️' },
  { name: 'تاج الملكة', price: 300, icon: '👑' },
  { name: 'صقر الذهب', price: 500, icon: '🦅' },
  { name: 'سيارة ملكية', price: 1000, icon: '🏎️' },
  { name: 'يخت الملوك', price: 2500, icon: '🛥️' },
  { name: 'قصر حكاوي', price: 5000, icon: '🏰' }
];

var roomsList = [
  { id: 1001, title: 'ديوانية حكاوي كوين', mics: 10, theme: 'queen', img: 'welcome.png', host: { name: 'الملكة حكاوي', av: '👸' } },
  { id: 1002, title: 'سهرة الصعيد والجدعان', mics: 15, theme: 'gold', img: '', host: { name: 'أبو الفوارس', av: '🦁' } },
  { id: 1003, title: 'مجلس الملوك VIP', mics: 5, theme: 'crimson', img: '', host: { name: 'كابتن مصر', av: '🦅' } },
  { id: 1004, title: 'سهرة النجوم 25 مايك', mics: 25, theme: 'neon', img: '', host: { name: 'نور الهدى', av: '🦋' } },
  { id: 1005, title: 'قعدة القرين والشرقية', mics: 10, theme: 'emerald', img: '', host: { name: 'وليد الصعيدي', av: '👑' } },
  { id: 1006, title: 'ليلة الطرب والمواويل', mics: 10, theme: 'blue', img: '', host: { name: 'صوت الليل', av: '🎙️' } }
];

function getRoomUser() {
  if (typeof window.currentUser !== 'undefined' && window.currentUser && window.currentUser.name) {
    return window.currentUser;
  }
  window.currentUser = { id: '809764', name: 'وليد', av: '👑', coins: 5000 };
  return window.currentUser;
}

function escapeRoomHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function initRooms() {
  try {
    var modalsBox = document.getElementById('modals-container');
    if (!modalsBox) return;

    if (!document.getElementById('create-modal') || !document.getElementById('room-screen')) {
      modalsBox.innerHTML = `
        <div id="create-modal" class="hidden fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-4">
          <div class="royal-card w-full max-w-sm rounded-3xl p-5 relative space-y-3">
            <button type="button" onclick="closeCreateRoom()" class="absolute top-3 left-4 text-purple-300 font-bold">✕</button>
            <h3 class="text-base font-black gold-text text-center">إنشاء غرفة صوتية</h3>
            <input id="r-title" type="text" placeholder="اسم الغرفة..." class="w-full bg-[#16062C] border border-[#F5B82E]/40 rounded-xl px-3 py-2 text-white text-sm outline-none" />
            <select id="r-mics" class="w-full bg-[#16062C] border border-[#F5B82E]/40 rounded-xl px-3 py-2 text-white text-xs">
              <option value="5">5 مايكات (صف واحد)</option>
              <option value="10" selected>10 مايكات (صفين × 5)</option>
              <option value="15">15 مايك (3 صفوف × 5)</option>
              <option value="20">20 مايك (4 صفوف × 5)</option>
              <option value="25">25 مايك (5 صفوف × 5)</option>
            </select>
            <button type="button" onclick="createNewRoom()" class="w-full py-2.5 rounded-xl gold-gradient text-[#1A0833] font-black text-sm">🚀 افتح الغرفة</button>
          </div>
        </div>

        <div id="room-screen" class="hidden fixed inset-0 z-50 w-full max-w-md mx-auto h-[100dvh] flex flex-col justify-between bg-gradient-to-b from-[#230945] via-[#130426] to-[#090212] overflow-hidden">
          <img id="room-bg-cover" src="" class="hidden absolute inset-0 w-full h-full object-cover opacity-20 pointer-events-none" />
          <div id="fly-layer" class="absolute inset-0 z-50 pointer-events-none overflow-hidden"></div>
          <div id="gift-banner" class="hidden absolute top-14 inset-x-3 z-40 pointer-events-none flex justify-center">
            <div class="bg-[#2D0E54]/95 border border-[#FFD700] rounded-full px-4 py-1 text-[11px] font-black text-[#FFD700] shadow-lg" id="banner-txt"></div>
          </div>

          <div class="relative z-10 px-3 py-2 flex justify-between items-center border-b border-[#F5B82E]/20 bg-[#140526]/85 shrink-0">
            <div class="flex items-center gap-2 overflow-hidden">
              <img id="room-header-cover" src="welcome.png" class="w-8 h-8 rounded-xl object-cover border border-[#FFD700] shrink-0" />
              <div class="overflow-hidden">
                <h2 id="r-head" class="text-xs font-black truncate"></h2>
                <p id="r-sub" class="text-[10px] text-purple-300"></p>
              </div>
            </div>
            <div class="flex gap-1.5 shrink-0">
              <button type="button" onclick="openRoomSet()" class="w-8 h-8 rounded-full bg-[#2A0D4E] border border-[#FFD700]/40 text-xs">⚙️</button>
              <button type="button" onclick="leaveRoom()" class="w-8 h-8 rounded-full bg-red-500/20 text-red-300 font-bold text-xs">✕</button>
            </div>
          </div>

          <div class="relative z-10 flex-1 px-2 pt-2 pb-1 flex flex-col items-center justify-start overflow-y-auto">
            <div id="host-slot" class="mb-2 flex flex-col items-center"></div>
            <div id="mics-grid" class="w-full grid grid-cols-5 gap-y-1.5 gap-x-1"></div>
          </div>

          <div class="relative z-10 px-3 pb-1 shrink-0">
            <div id="chat-list" class="h-[48px] max-h-[48px] overflow-y-auto space-y-0.5 flex flex-col justify-end"></div>
          </div>

          <div class="relative z-20 px-3 py-2 bg-[#120424]/95 border-t border-[#F5B82E]/25 flex items-center gap-2 shrink-0">
            <form onsubmit="sendRoomChat(event)" class="flex-1 flex bg-[#230945] rounded-full px-3 py-1.5">
              <input id="chat-inp" type="text" placeholder="اكتب رسالة..." class="flex-1 bg-transparent text-white text-xs outline-none" />
              <button type="submit" class="text-[#FFD700] font-black text-xs">إرسال</button>
            </form>
            <button type="button" id="mute-btn" onclick="toggleMute()" class="w-9 h-9 rounded-full bg-[#230945]">🎙️</button>
            <button type="button" id="gift-btn" onclick="openGifts()" class="w-10 h-10 rounded-full gold-gradient text-[#1A0833] font-black">🎁</button>
          </div>

          <div id="set-modal" class="hidden absolute inset-0 z-40 bg-black/85 backdrop-blur-sm flex items-end">
            <div class="w-full bg-gradient-to-b from-[#210940] to-[#110324] border-t-2 border-[#FFD700] rounded-t-3xl p-4 max-h-[85dvh] overflow-y-auto space-y-3.5">
              <div class="flex justify-between items-center border-b border-purple-500/20 pb-2">
                <h3 class="text-sm font-black gold-text">⚙️ إعدادات ضبط الغرفة</h3>
                <button type="button" onclick="closeRoomSet()" class="w-7 h-7 rounded-full bg-white/10 text-xs font-bold">✕</button>
              </div>
              <div>
                <label class="block text-[11px] font-bold text-[#FFD700] mb-1">اسم الغرفة:</label>
                <div class="flex gap-2">
                  <input id="set-title" type="text" class="flex-1 bg-[#140426] border border-[#FFD700]/40 rounded-xl px-3 py-1.5 text-xs text-white outline-none" />
                  <button type="button" onclick="saveRoomTitle()" class="px-3.5 py-1.5 rounded-xl gold-gradient text-[#1A0833] text-xs font-black">حفظ</button>
                </div>
              </div>
              <div>
                <label class="block text-[11px] font-bold text-[#FFD700] mb-1">صورة غلاف الغرفة:</label>
                <div class="flex items-center gap-2.5 bg-[#140426] border border-purple-500/30 rounded-xl p-2">
                  <img id="set-cover-preview" src="welcome.png" class="w-12 h-12 rounded-xl object-cover border border-[#FFD700]/50 shrink-0" />
                  <label class="flex-1 py-2 px-3 rounded-xl bg-[#2A0D4E] border border-[#FFD700]/40 text-center text-xs font-bold text-[#FFD700] cursor-pointer active:scale-95 transition">
                    🖼️ اختر صورة غلاف من الموبايل
                    <input type="file" accept="image/*" onchange="uploadRoomCover(event)" class="hidden" />
                  </label>
                </div>
              </div>
              <div>
                <label class="block text-[11px] font-bold text-[#FFD700] mb-1">عدد المايكات (صفوف من 5):</label>
                <div class="grid grid-cols-5 gap-1.5" id="set-mics-bar"></div>
              </div>
              <div>
                <label class="block text-[11px] font-bold text-[#FFD700] mb-1">لون وخلفية الغرفة:</label>
                <div class="grid grid-cols-3 gap-2" id="set-themes-grid"></div>
              </div>
            </div>
          </div>

          <div id="gift-modal" class="hidden absolute inset-x-0 bottom-0 z-30 bg-[#1A0633]/95 border-t-2 border-[#FFD700] rounded-t-2xl p-2.5 space-y-2">
            <div class="flex justify-between items-center gap-1 pb-1 border-b border-purple-500/20">
              <div id="target-bar" class="flex gap-1 overflow-x-auto"></div>
              <button type="button" onclick="closeGifts()" class="w-6 h-6 rounded-full bg-white/10 text-xs">✕</button>
            </div>
            <div id="gifts-box" class="grid grid-cols-4 gap-1.5"></div>
            <div class="flex gap-2 items-center">
              <span class="text-[11px] font-black text-[#FFD700]">🪙 <span id="g-coins"></span></span>
              <button type="button" onclick="sendGiftNow()" class="flex-1 py-2 rounded-full gold-gradient text-[#1A0833] font-black text-xs">رمي الهدية الآن 🚀</button>
            </div>
          </div>
        </div>
      `;
    }

    renderRoomsGrid();
  } catch (err) {
    console.error('initRooms error:', err);
  }
}

function renderRoomsGrid() {
  var grid = document.getElementById('rooms-grid');
  if (!grid) return;
  if (!Array.isArray(roomsList) || !roomsList.length) {
    roomsList = [
      { id: 1001, title: 'ديوانية حكاوي كوين', mics: 10, theme: 'queen', img: 'welcome.png', host: { name: 'الملكة حكاوي', av: '👸' } },
      { id: 1002, title: 'سهرة الصعيد والجدعان', mics: 15, theme: 'gold', img: '', host: { name: 'أبو الفوارس', av: '🦁' } }
    ];
  }
  grid.innerHTML = roomsList.map(function (r) {
    return `
      <div onclick="enterRoom(${r.id})" class="royal-card rounded-2xl overflow-hidden cursor-pointer active:scale-95 transition">
        <div class="h-24 relative bg-[#2A0D4E] flex items-center justify-center">
          ${r.img ? `<img src="${escapeRoomHtml(r.img)}" class="w-full h-full object-cover object-top" />` : `<span class="text-4xl">${escapeRoomHtml(r.host.av || '🎙️')}</span>`}
          <span class="absolute bottom-1.5 left-1.5 bg-[#B026FF] text-[9px] font-bold px-2 py-0.5 rounded-full">🎙️ ${Number(r.mics || 10)}</span>
        </div>
        <div class="p-2 space-y-0.5">
          <h4 class="text-xs font-black truncate">${escapeRoomHtml(r.title)}</h4>
          <p class="text-[10px] text-purple-300/80 truncate">${escapeRoomHtml(r.host.name || 'مضيف')}</p>
        </div>
      </div>
    `;
  }).join('');
}

function openCreateRoom() {
  initRooms();
  var m = document.getElementById('create-modal');
  if (m) m.classList.remove('hidden');
}

function closeCreateRoom() {
  var m = document.getElementById('create-modal');
  if (m) m.classList.add('hidden');
}

function createNewRoom() {
  var u = getRoomUser();
  var titleInp = document.getElementById('r-title');
  var micsSel = document.getElementById('r-mics');
  var t = titleInp ? titleInp.value.trim() : '';
  var m = micsSel ? parseInt(micsSel.value, 10) : 10;
  if (!t) return alert('اكتب اسم الغرفة');

  var nr = {
    id: Math.floor(2000 + Math.random() * 7000),
    title: t,
    mics: m,
    theme: 'queen',
    img: 'welcome.png',
    host: { name: u.name, av: u.av }
  };

  roomsList.unshift(nr);
  if (titleInp) titleInp.value = '';
  closeCreateRoom();
  renderRoomsGrid();
  enterRoom(nr.id);
}

function applyRoomTheme(room) {
  var screen = document.getElementById('room-screen');
  if (!screen) return;
  var th = ROOM_THEMES.find(function (x) { return x.id === room.theme; }) || ROOM_THEMES[0];
  ROOM_THEMES.forEach(function (item) {
    item.bg.split(' ').forEach(function (cls) { screen.classList.remove(cls); });
  });
  th.bg.split(' ').forEach(function (cls) { screen.classList.add(cls); });

  var coverImg = room.img || 'welcome.png';
  var headCover = document.getElementById('room-header-cover');
  var bgCover = document.getElementById('room-bg-cover');
  if (headCover) headCover.src = coverImg;
  if (bgCover) {
    bgCover.src = coverImg;
    bgCover.classList.remove('hidden');
  }
}

function enterRoom(roomId) {
  initRooms();
  var r = roomsList.find(function (x) { return x.id === roomId; });
  if (!r) return;

  activeR = r;
  slots = Array.from({ length: r.mics || 10 }, function (_, i) { return { idx: i + 1, user: null }; });
  target = { type: 'host', idx: 0, label: '👑 المالك' };

  var screen = document.getElementById('room-screen');
  var head = document.getElementById('r-head');
  var sub = document.getElementById('r-sub');
  var chatList = document.getElementById('chat-list');

  if (head) head.innerText = r.title;
  if (sub) sub.innerText = `ID: ${r.id} • ${r.mics} مايك`;
  if (chatList) {
    chatList.innerHTML = `<div class="text-[11px] text-purple-200 bg-black/30 rounded-xl px-2.5 py-1">مرحباً بكم في ${escapeRoomHtml(r.title)} ✨</div>`;
  }

  applyRoomTheme(r);
  renderMics();
  if (screen) screen.classList.remove('hidden');
}

function leaveRoom() {
  activeR = null;
  var screen = document.getElementById('room-screen');
  if (screen) screen.classList.add('hidden');
}

function renderMics() {
  if (!activeR) return;
  var hostBox = document.getElementById('host-slot');
  var grid = document.getElementById('mics-grid');

  if (hostBox) {
    hostBox.innerHTML = `
      <div id="slot-host" onclick="selectGiftTarget('host', 0, '👑 المالك')" class="w-12 h-12 rounded-full bg-[#2A0D4E] border-2 border-[#FFD700] flex items-center justify-center text-2xl cursor-pointer shadow-lg">
        ${escapeRoomHtml(activeR.host.av || '👑')}
      </div>
      <span class="text-[10px] font-black text-[#FFD700] mt-0.5">${escapeRoomHtml(activeR.host.name)}</span>
    `;
  }

  if (grid) {
    grid.innerHTML = slots.map(function (s, idx) {
      var occupied = !!s.user;
      return `
        <div class="flex flex-col items-center">
          <div id="slot-${idx}" onclick="onMicClick(${idx})" class="w-10 h-10 rounded-full ${occupied ? 'bg-[#361163] border border-[#FFD700]' : 'bg-[#1D0838]/90 border border-purple-400/30'} flex items-center justify-center text-base cursor-pointer active:scale-95 transition">
            ${occupied ? escapeRoomHtml(s.user.av) : '🎙️'}
          </div>
          <span class="text-[9px] text-purple-200 truncate max-w-[54px] mt-0.5">${occupied ? escapeRoomHtml(s.user.name) : `مايك ${s.idx}`}</span>
        </div>
      `;
    }).join('');
  }
}

function onMicClick(idx) {
  var u = getRoomUser();
  var s = slots[idx];
  if (!s) return;

  if (!s.user) {
    slots.forEach(function (item) {
      if (item.user && item.user.id === u.id) item.user = null;
    });
    s.user = { id: u.id, name: u.name, av: u.av };
    selectGiftTarget('mic', idx, `🎙️ مايك ${s.idx}`);
  } else if (s.user.id === u.id) {
    s.user = null;
  } else {
    selectGiftTarget('mic', idx, `${s.user.name}`);
  }
  renderMics();
}

function selectGiftTarget(type, idx, label) {
  target = { type: type, idx: idx, label: label };
  renderTargetBar();
}

function toggleMute() {
  muted = !muted;
  var btn = document.getElementById('mute-btn');
  if (btn) btn.innerText = muted ? '🔇' : '🎙️';
}

function sendRoomChat(e) {
  e.preventDefault();
  var inp = document.getElementById('chat-inp');
  var list = document.getElementById('chat-list');
  if (!inp || !list) return;
  var txt = inp.value.trim();
  if (!txt) return;
  var u = getRoomUser();
  list.innerHTML += `<div class="text-[11px] bg-black/35 rounded-xl px-2.5 py-1"><span class="font-black text-[#FFD700]">${escapeRoomHtml(u.name)}:</span> <span class="text-white">${escapeRoomHtml(txt)}</span></div>`;
  list.scrollTop = list.scrollHeight;
  inp.value = '';
}

function openRoomSet() {
  if (!activeR) return;
  var modal = document.getElementById('set-modal');
  var titleInp = document.getElementById('set-title');
  var prevImg = document.getElementById('set-cover-preview');
  var micsBar = document.getElementById('set-mics-bar');
  var themesGrid = document.getElementById('set-themes-grid');

  if (titleInp) titleInp.value = activeR.title;
  if (prevImg) prevImg.src = activeR.img || 'welcome.png';

  if (micsBar) {
    micsBar.innerHTML = [5, 10, 15, 20, 25].map(function (num) {
      return `<button type="button" onclick="changeRoomMics(${num})" class="py-1.5 rounded-xl text-xs font-black border ${activeR.mics === num ? 'gold-gradient text-[#1A0833] border-[#FFD700]' : 'bg-[#1D0838] text-white border-purple-500/30'}">${num}</button>`;
    }).join('');
  }

  if (themesGrid) {
    themesGrid.innerHTML = ROOM_THEMES.map(function (th) {
      return `
        <button type="button" onclick="changeRoomTheme('${th.id}')" class="p-2 rounded-xl border ${activeR.theme === th.id ? 'border-[#FFD700]' : 'border-white/15'} ${th.prev} text-center">
          <span class="text-[11px] font-black text-white block">${escapeRoomHtml(th.name)}</span>
        </button>
      `;
    }).join('');
  }

  if (modal) modal.classList.remove('hidden');
}

function closeRoomSet() {
  var modal = document.getElementById('set-modal');
  if (modal) modal.classList.add('hidden');
}

function saveRoomTitle() {
  if (!activeR) return;
  var inp = document.getElementById('set-title');
  var head = document.getElementById('r-head');
  if (!inp) return;
  var val = inp.value.trim();
  if (!val) return;
  activeR.title = val;
  if (head) head.innerText = val;
  renderRoomsGrid();
  closeRoomSet();
}

function uploadRoomCover(event) {
  if (!activeR) return;
  var file = event && event.target && event.target.files && event.target.files[0];
  if (!file) return;
  var reader = new FileReader();
  reader.onload = function (e) {
    var src = e.target.result || 'welcome.png';
    activeR.img = src;
    applyRoomTheme(activeR);
    renderRoomsGrid();
    var prev = document.getElementById('set-cover-preview');
    if (prev) prev.src = src;
  };
  reader.readAsDataURL(file);
}

function changeRoomMics(num) {
  if (!activeR) return;
  activeR.mics = num;
  var oldUsers = slots.map(function (s) { return s.user; }).filter(Boolean);
  slots = Array.from({ length: num }, function (_, i) { return { idx: i + 1, user: oldUsers[i] || null }; });
  var sub = document.getElementById('r-sub');
  if (sub) sub.innerText = `ID: ${activeR.id} • ${activeR.mics} مايك`;
  renderMics();
  renderRoomsGrid();
  openRoomSet();
}

function changeRoomTheme(themeId) {
  if (!activeR) return;
  activeR.theme = themeId;
  applyRoomTheme(activeR);
  openRoomSet();
}

function openGifts() {
  var modal = document.getElementById('gift-modal');
  renderTargetBar();
  renderGiftsBox();
  updateGiftCoinsUI();
  if (modal) modal.classList.remove('hidden');
}

function closeGifts() {
  var modal = document.getElementById('gift-modal');
  if (modal) modal.classList.add('hidden');
}

function updateGiftCoinsUI() {
  var u = getRoomUser();
  var el = document.getElementById('g-coins');
  if (el) el.innerText = Number(u.coins || 0).toLocaleString();
}

function renderTargetBar() {
  var bar = document.getElementById('target-bar');
  if (!bar) return;
  var targets = [{ type: 'host', idx: 0, label: '👑 المالك' }];
  slots.forEach(function (s, idx) {
    targets.push({ type: 'mic', idx: idx, label: s.user ? s.user.name : `مايك ${s.idx}` });
  });
  bar.innerHTML = targets.map(function (t) {
    var active = target.type === t.type && target.idx === t.idx;
    var safeLabel = escapeRoomHtml(t.label).replace(/'/g, '');
    return `<button type="button" onclick="setGiftTarget('${t.type}', ${t.idx}, '${safeLabel}')" class="px-2.5 py-1 rounded-full text-[10px] font-black shrink-0 ${active ? 'gold-gradient text-[#1A0833]' : 'bg-[#280B4B] text-purple-200'}">${escapeRoomHtml(t.label)}</button>`;
  }).join('');
}

function setGiftTarget(type, idx, label) {
  target = { type: type, idx: idx, label: label };
  renderTargetBar();
}

function renderGiftsBox() {
  var box = document.getElementById('gifts-box');
  if (!box) return;
  box.innerHTML = GIFTS.map(function (g, i) {
    return `
      <button type="button" onclick="pickGift(${i})" class="p-1.5 rounded-xl border text-center ${selGift === i ? 'border-[#FFD700] bg-[#33105E]' : 'border-purple-500/25 bg-[#210840]'}">
        <div class="text-xl">${escapeRoomHtml(g.icon)}</div>
        <div class="text-[10px] font-bold truncate">${escapeRoomHtml(g.name)}</div>
        <div class="text-[9px] text-[#FFD700]">🪙 ${Number(g.price)}</div>
      </button>
    `;
  }).join('');
}

function pickGift(i) {
  selGift = i;
  renderGiftsBox();
}

function getGiftSenderElement() {
  try {
    var u = getRoomUser();
    if (Array.isArray(slots)) {
      var myIdx = slots.findIndex(function (s) { return s && s.user && String(s.user.id) === String(u.id); });
      if (myIdx !== -1) {
        var mySlot = document.getElementById(`slot-${myIdx}`);
        if (mySlot) return mySlot;
      }
    }
  } catch (e) {}
  return document.getElementById('gift-btn') || document.getElementById('slot-host');
}

function getGiftTargetElement() {
  if (target && target.type === 'host') {
    return document.getElementById('slot-host');
  }
  return document.getElementById(`slot-${target.idx}`) || document.getElementById('slot-host');
}

function launchGiftFlightAnimation(gift) {
  var flyLayer = document.getElementById('fly-layer');
  if (!flyLayer || !gift) return;

  var layerRect = flyLayer.getBoundingClientRect();
  var senderEl = getGiftSenderElement();
  var targetEl = getGiftTargetElement();

  var senderRect = senderEl ? senderEl.getBoundingClientRect() : null;
  var targetRect = targetEl ? targetEl.getBoundingClientRect() : null;

  var startX = senderRect ? (senderRect.left + senderRect.width / 2) - layerRect.left : layerRect.width * 0.78;
  var startY = senderRect ? (senderRect.top + senderRect.height / 2) - layerRect.top : layerRect.height * 0.85;
  var endX = targetRect ? (targetRect.left + targetRect.width / 2) - layerRect.left : layerRect.width * 0.5;
  var endY = targetRect ? (targetRect.top + targetRect.height / 2) - layerRect.top : layerRect.height * 0.22;

  var flyer = document.createElement('div');
  flyer.innerText = gift.icon;
  flyer.style.position = 'absolute';
  flyer.style.left = '0px';
  flyer.style.top = '0px';
  flyer.style.fontSize = '44px';
  flyer.style.lineHeight = '1';
  flyer.style.opacity = '1';
  flyer.style.filter = 'drop-shadow(0 6px 14px rgba(255, 215, 0, 0.85))';
  flyer.style.transform = `translate3d(${startX - 22}px, ${startY - 22}px, 0) scale(0.95)`;
  flyer.style.transition = 'transform 2000ms cubic-bezier(0.22, 1, 0.36, 1), opacity 350ms ease 1750ms';
  flyer.style.willChange = 'transform, opacity';

  flyLayer.appendChild(flyer);

  requestAnimationFrame(function () {
    requestAnimationFrame(function () {
      flyer.style.transform = `translate3d(${endX - 22}px, ${endY - 22}px, 0) scale(1.35)`;
    });
  });

  setTimeout(function () { flyer.style.opacity = '0'; }, 1800);
  setTimeout(function () { flyer.remove(); }, 2200);
}

function sendGiftNow() {
  var g = GIFTS[selGift] || GIFTS[0];
  var u = getRoomUser();
  if (Number(u.coins || 0) < g.price) {
    return alert('رصيد الكوينز غير كافٍ، اضغط على + في الأعلى لشحن الكوينز');
  }

  u.coins = Number(u.coins) - g.price;
  if (typeof window.saveUserState === 'function') window.saveUserState();
  if (typeof window.syncUserUI === 'function') window.syncUserUI();
  updateGiftCoinsUI();

  var slotEl = document.getElementById(target.type === 'host' ? 'slot-host' : `slot-${target.idx}`);
  if (slotEl) {
    slotEl.classList.remove('mic-hit');
    void slotEl.offsetWidth;
    slotEl.classList.add('mic-hit');
  }

  var banner = document.getElementById('gift-banner');
  var bannerTxt = document.getElementById('banner-txt');
  if (banner && bannerTxt) {
    bannerTxt.innerText = `${u.name} أرسل ${g.icon} ${g.name} إلى ${target.label}`;
    banner.classList.remove('hidden');
    setTimeout(function () { banner.classList.add('hidden'); }, 2600);
  }

  launchGiftFlightAnimation(g);
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initRooms);
} else {
  initRooms();
}
setTimeout(initRooms, 150);
