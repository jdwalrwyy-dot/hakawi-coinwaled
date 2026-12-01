let activeR = null, slots = [], muted = false, selGift = 0;
let target = { type: 'host', idx: 0, label: '👑 المالك' };

const ROOM_THEMES = [
  { id: 'queen', name: 'الملكة حكاوي', bg: 'from-[#230945] via-[#130426] to-[#090212]', prev: 'bg-gradient-to-br from-[#4A148C] to-[#1A0536]' },
  { id: 'gold', name: 'القصر الذهبي', bg: 'from-[#3D2606] via-[#1F1104] to-[#0D0502]', prev: 'bg-gradient-to-br from-[#B8860B] to-[#2B1803]' },
  { id: 'neon', name: 'ليلة النيون', bg: 'from-[#18084A] via-[#2B0945] to-[#090214]', prev: 'bg-gradient-to-br from-[#B026FF] to-[#140533]' },
  { id: 'emerald', name: 'زمرد الشرق', bg: 'from-[#06362D] via-[#071F24] to-[#040D12]', prev: 'bg-gradient-to-br from-[#0D9488] to-[#042F2E]' },
  { id: 'crimson', name: 'مخمل ملكي', bg: 'from-[#4A0822] via-[#240516] to-[#0F0209]', prev: 'bg-gradient-to-br from-[#BE123C] to-[#2E0412]' },
  { id: 'blue', name: 'سماء الليل', bg: 'from-[#0B1D4D] via-[#0B0D2E] to-[#050514]', prev: 'bg-gradient-to-br from-[#1D4ED8] to-[#0A0F2C]' }
];

const GIFTS = [
  { name: 'قلب الياقوت', price: 10, icon: '❤️' },
  { name: 'وردة الذهب', price: 50, icon: '🌹' },
  { name: 'مايك الألماس', price: 150, icon: '🎙️' },
  { name: 'تاج الملكة', price: 300, icon: '👑' },
  { name: 'صقر الذهب', price: 500, icon: '🦅' },
  { name: 'سيارة ملكية', price: 1000, icon: '🏎️' },
  { name: 'يخت الملوك', price: 2500, icon: '🛥️' },
  { name: 'قصر حكاوي', price: 5000, icon: '🏰' }
];

let roomsList = [
  { id: 1001, title: 'ديوانية حكاوي كوين', mics: 10, theme: 'queen', img: 'welcome.png', host: { name: 'الملكة حكاوي', av: '👸' } },
  { id: 1002, title: 'سهرة الصعيد والجدعان', mics: 15, theme: 'gold', img: '', host: { name: 'أبو الفوارس', av: '🦁' } },
  { id: 1003, title: 'مجلس الملوك VIP', mics: 5, theme: 'crimson', img: '', host: { name: 'كابتن مصر', av: '🦅' } },
  { id: 1004, title: 'سهرة النجوم 25 مايك', mics: 25, theme: 'neon', img: '', host: { name: 'نور الهدى', av: '🦋' } }
];

function initRooms() {
  document.getElementById('modals-container').innerHTML = `
    <!-- نافذة إنشاء غرفة -->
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

    <!-- شاشة الغرفة الصوتية -->
    <div id="room-screen" class="hidden fixed inset-0 z-50 w-full max-w-md mx-auto h-[100dvh] flex flex-col justify-between bg-gradient-to-b from-[#230945] via-[#130426] to-[#090212] overflow-hidden">
      <img id="room-bg-cover" src="" class="hidden absolute inset-0 w-full h-full object-cover opacity-20 pointer-events-none" />
      <div id="fly-layer" class="absolute inset-0 z-50 pointer-events-none overflow-hidden"></div>
      <div id="gift-banner" class="hidden absolute top-14 inset-x-3 z-40 pointer-events-none flex justify-center">
        <div class="bg-[#2D0E54]/95 border border-[#FFD700] rounded-full px-4 py-1 text-[11px] font-black text-[#FFD700] shadow-lg" id="banner-txt"></div>
      </div>

      <!-- الهيدر العلوي -->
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

      <!-- منطقة المايكات: المالك فوق وتحته صفوف من 5 مايكات -->
      <div class="relative z-10 flex-1 px-2 pt-2 pb-1 flex flex-col items-center justify-start overflow-y-auto">
        <div id="host-slot" class="mb-2 flex flex-col items-center"></div>
        <div id="mics-grid" class="w-full grid grid-cols-5 gap-y-1.5 gap-x-1"></div>
      </div>

      <!-- منطقة التكست والدردشة: محكومة بارتفاع 84px لعرض سطرين أو 3 أسطر فقط -->
      <div class="relative z-10 px-3 pb-1 shrink-0">
        <div id="chat-list" class="h-[84px] overflow-y-auto space-y-1 pr-0.5 flex flex-col"></div>
      </div>

      <!-- الشريط السفلي -->
      <div class="relative z-20 px-3 py-2 bg-[#120424]/95 border-t border-[#F5B82E]/25 flex items-center gap-2 shrink-0">
        <form onsubmit="sendRoomChat(event)" class="flex-1 flex bg-[#230945] rounded-full px-3 py-1.5">
          <input id="chat-inp" type="text" placeholder="اكتب رسالة..." class="flex-1 bg-transparent text-white text-xs outline-none" />
          <button type="submit" class="text-[#FFD700] font-black text-xs">إرسال</button>
        </form>
        <button type="button" id="mute-btn" onclick="toggleMute()" class="w-9 h-9 rounded-full bg-[#230945]">🎙️</button>
        <button type="button" id="gift-btn" onclick="openGifts()" class="w-10 h-10 rounded-full gold-gradient text-[#1A0833] font-black">🎁</button>
      </div>
      <!-- لوحة إعدادات ضبط الغرفة (الاسم، عدد المايكات 5-25، لون وخلفية الغرفة، صورة الغلاف) -->
      <div id="set-modal" class="hidden absolute inset-0 z-40 bg-black/85 backdrop-blur-sm flex items-end">
        <div class="w-full bg-gradient-to-b from-[#210940] to-[#110324] border-t-2 border-[#FFD700] rounded-t-3xl p-4 max-h-[85dvh] overflow-y-auto space-y-3.5">
          <div class="flex justify-between items-center border-b border-purple-500/20 pb-2">
            <h3 class="text-sm font-black gold-text">⚙️ إعدادات ضبط الغرفة</h3>
            <button type="button" onclick="closeRoomSet()" class="w-7 h-7 rounded-full bg-white/10 text-xs font-bold">✕</button>
          </div>

          <!-- 1. تعديل اسم الغرفة -->
          <div>
            <label class="block text-[11px] font-bold text-[#FFD700] mb-1">اسم الغرفة:</label>
            <div class="flex gap-2">
              <input id="set-title" type="text" class="flex-1 bg-[#140426] border border-[#FFD700]/40 rounded-xl px-3 py-1.5 text-xs text-white outline-none" />
              <button type="button" onclick="saveRoomTitle()" class="px-3.5 py-1.5 rounded-xl gold-gradient text-[#1A0833] text-xs font-black">حفظ</button>
            </div>
          </div>

          <!-- 2. تعديل صورة غلاف الغرفة (تظهر للجميع) -->
          <div>
            <label class="block text-[11px] font-bold text-[#FFD700] mb-1">صورة غلاف الغرفة (تظهر لباقي المستخدمين):</label>
            <div class="flex items-center gap-2.5 bg-[#140426] border border-purple-500/30 rounded-xl p-2">
              <img id="set-cover-preview" src="welcome.png" class="w-12 h-12 rounded-xl object-cover border border-[#FFD700]/50 shrink-0" />
              <label class="flex-1 py-2 px-3 rounded-xl bg-[#2A0D4E] border border-[#FFD700]/40 text-center text-xs font-bold text-[#FFD700] cursor-pointer active:scale-95 transition">
                🖼️ اختر صورة غلاف من الموبايل
                <input type="file" accept="image/*" onchange="uploadRoomCover(event)" class="hidden" />
              </label>
            </div>
          </div>

          <!-- 3. تعديل عدد المايكات (5 / 10 / 15 / 20 / 25) -->
          <div>
            <label class="block text-[11px] font-bold text-[#FFD700] mb-1">عدد المايكات (صفوف من 5):</label>
            <div class="grid grid-cols-5 gap-1.5" id="set-mics-bar"></div>
          </div>

          <!-- 4. تعديل لون وخلفية الغرفة -->
          <div>
            <label class="block text-[11px] font-bold text-[#FFD700] mb-1">لون وخلفية الغرفة:</label>
            <div class="grid grid-cols-3 gap-2" id="set-themes-grid"></div>
          </div>
        </div>
      </div>

      <!-- صندوق الهدايا المدمج -->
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
  renderRoomsGrid();
}

function renderRoomsGrid() {
  const grid = document.getElementById('rooms-grid');
  if (!grid) return;
  grid.innerHTML = roomsList.map(r => `
    <div onclick="enterRoom(${r.id})" class="royal-card rounded-2xl overflow-hidden cursor-pointer active:scale-95 transition">
      <div class="h-24 relative bg-[#2A0D4E] flex items-center justify-center">
        ${r.img ? `<img src="${r.img}" class="w-full h-full object-cover object-top" />` : `<span class="text-4xl">${r.host.av}</span>`}
        <span class="absolute bottom-1.5 left-1.5 bg-[#B026FF] text-[9px] font-bold px-2 py-0.5 rounded-full">🎙️ ${r.mics}</span>
      </div>
      <div class="p-2"><h4 class="text-xs font-black truncate">${r.title}</h4></div>
    </div>
  `).join('');
}

function openCreateRoom() { document.getElementById('create-modal').classList.remove('hidden'); }
function closeCreateRoom() { document.getElementById('create-modal').classList.add('hidden'); }

function createNewRoom() {
  const t = document.getElementById('r-title').value.trim();
  const m = parseInt(document.getElementById('r-mics').value);
  if (!t) return alert('اكتب اسم الغرفة');
  const nr = { id: Math.floor(2000 + Math.random() * 7000), title: t, mics: m, theme: 'queen', img: 'welcome.png', host: { name: currentUser.name, av: currentUser.av } };
  roomsList.unshift(nr);
  renderRoomsGrid();
