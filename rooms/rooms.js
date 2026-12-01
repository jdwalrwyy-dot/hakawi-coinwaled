(function () {
  var ROOMS_STORAGE_KEY = 'hikawi_queen_rooms_v1';

  var DEFAULT_ROOMS = [
    { id: 1001, title: 'ديوانية حكاوي كوين', mics: 10, host: 'الملكة حكاوي', av: '👸', img: 'welcome.png' },
    { id: 1002, title: 'سهرة الصعيد والجدعان', mics: 15, host: 'أبو الفوارس', av: '🦁', img: '' },
    { id: 1003, title: 'مجلس الملوك VIP', mics: 5, host: 'كابتن مصر', av: '🦅', img: '' },
    { id: 1004, title: 'سهرة النجوم 25 مايك', mics: 25, host: 'نور الهدى', av: '🦋', img: '' },
    { id: 1005, title: 'قعدة القرين والشرقية', mics: 10, host: 'وليد الصعيدي', av: '👑', img: '' },
    { id: 1006, title: 'ليلة الطرب والمواويل', mics: 10, host: 'صوت الليل', av: '🎙️', img: '' }
  ];

  var ROOM_GIFTS = [
    { name: 'وردة', price: 20, icon: '🌹' },
    { name: 'قلب', price: 50, icon: '❤️' },
    { name: 'تاج', price: 250, icon: '👑' },
    { name: 'سيارة', price: 1000, icon: '🏎️' }
  ];

  var roomsArr = [];
  var activeRoom = null;
  var roomMics = [];
  var selectedGiftIdx = 0;
  var roomObserverAttached = false;

  function esc(s) {
    return String(s || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function getUser() {
    if (window.currentUser && window.currentUser.name) return window.currentUser;
    window.currentUser = { id: '809764', name: 'وليد', av: '👑', coins: 5000 };
    return window.currentUser;
  }

  function loadRooms() {
    try {
      var raw = localStorage.getItem(ROOMS_STORAGE_KEY);
      if (raw) {
        var parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length) {
          roomsArr = parsed;
          return;
        }
      }
    } catch (e) {}
    roomsArr = JSON.parse(JSON.stringify(DEFAULT_ROOMS));
  }

  function saveRooms() {
    try {
      localStorage.setItem(ROOMS_STORAGE_KEY, JSON.stringify(roomsArr));
    } catch (e) {}
  }

  function ensureRoomsStructure() {
    var sec = document.getElementById('tab-rooms');
    if (!sec) return null;

    if (!document.getElementById('rooms-grid')) {
      sec.innerHTML = `
        <div class="flex justify-between items-center mb-2.5">
          <span class="text-xs font-black text-[#FFD700]">🎙️ الغرف الصوتية</span>
          <button type="button" onclick="openCreateRoom()" class="px-3.5 py-1.5 rounded-xl gold-gradient text-[#1A0833] text-xs font-black gold-glow">+ إنشاء غرفة</button>
        </div>
        <div id="rooms-grid" class="grid grid-cols-2 gap-2.5"></div>
      `;
    }
    return document.getElementById('rooms-grid');
  }

  function ensureRoomModals() {
    var box = document.getElementById('modals-container');
    if (!box) {
      box = document.createElement('div');
      box.id = 'modals-container';
      document.body.appendChild(box);
    }

    if (!document.getElementById('create-modal')) {
      var createEl = document.createElement('div');
      createEl.id = 'create-modal';
      createEl.className = 'hidden fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-4';
      createEl.innerHTML = `
        <div class="royal-card w-full max-w-sm rounded-3xl p-5 relative space-y-3">
          <button type="button" onclick="closeCreateRoom()" class="absolute top-3 left-4 text-purple-300 font-bold">✕</button>
          <h3 class="text-base font-black gold-text text-center">إنشاء غرفة صوتية</h3>
          <input id="r-title" type="text" placeholder="اسم الغرفة..." class="w-full bg-[#16062C] border border-[#F5B82E]/40 rounded-xl px-3 py-2 text-white text-sm outline-none" />
          <select id="r-mics" class="w-full bg-[#16062C] border border-[#F5B82E]/40 rounded-xl px-3 py-2 text-white text-xs">
            <option value="5">5 مايكات</option>
            <option value="10" selected>10 مايكات</option>
            <option value="15">15 مايك</option>
            <option value="20">20 مايك</option>
            <option value="25">25 مايك</option>
          </select>
          <button type="button" onclick="createNewRoom()" class="w-full py-2.5 rounded-xl gold-gradient text-[#1A0833] font-black text-sm">🚀 افتح الغرفة</button>
        </div>
      `;
      box.appendChild(createEl);
    }

    if (!document.getElementById('room-screen')) {
      var roomEl = document.createElement('div');
      roomEl.id = 'room-screen';
      roomEl.className = 'hidden fixed inset-0 z-50 w-full max-w-md mx-auto h-[100dvh] flex flex-col justify-between bg-gradient-to-b from-[#230945] via-[#130426] to-[#090212] overflow-hidden';
      roomEl.innerHTML = `
        <div id="fly-layer" class="absolute inset-0 z-50 pointer-events-none overflow-hidden"></div>
        <div class="relative z-10 px-3 py-2 flex justify-between items-center border-b border-[#F5B82E]/20 bg-[#140526]/90 shrink-0">
          <div>
            <h2 id="r-head" class="text-xs font-black text-white"></h2>
            <p id="r-sub" class="text-[10px] text-purple-300"></p>
          </div>
          <button type="button" onclick="leaveRoom()" class="px-2.5 py-1 rounded-full bg-red-500/20 text-red-300 font-bold text-xs">خروج ✕</button>
        </div>

        <div class="relative z-10 flex-1 px-2 pt-3 pb-2 overflow-y-auto space-y-3">
          <div class="flex flex-col items-center">
            <div id="slot-host" class="w-12 h-12 rounded-full bg-[#2A0D4E] border-2 border-[#FFD700] flex items-center justify-center text-2xl shadow-lg">👑</div>
            <span id="host-name-lbl" class="text-[10px] font-black text-[#FFD700] mt-1"></span>
          </div>
          <div id="mics-grid" class="w-full grid grid-cols-5 gap-y-2 gap-x-1"></div>
        </div>

        <div class="relative z-20 p-2.5 bg-[#120424]/95 border-t border-[#F5B82E]/25 space-y-2 shrink-0">
          <div class="grid grid-cols-4 gap-1.5">
            ${ROOM_GIFTS.map(function (g, i) {
              return `<button type="button" onclick="sendRoomGift(${i})" class="py-1.5 px-1 rounded-xl bg-[#240B44] border border-[#FFD700]/30 text-center active:scale-95 transition"><div class="text-base leading-none">${g.icon}</div><div class="text-[9px] font-bold text-white mt-0.5">${g.name}</div><div class="text-[9px] text-[#FFD700]">🪙 ${g.price}</div></button>`;
            }).join('')}
          </div>
        </div>
      `;
      box.appendChild(roomEl);
    }
  }

  function attachObserver() {
    if (roomObserverAttached) return;
    var sec = document.getElementById('tab-rooms');
    if (!sec || typeof MutationObserver === 'undefined') return;
    var obs = new MutationObserver(function () {
      if (!sec.classList.contains('hidden')) {
        window.renderRoomsGrid();
      }
    });
    obs.observe(sec, { attributes: true, attributeFilter: ['class'] });
    roomObserverAttached = true;
  }

  window.renderRoomsGrid = function () {
    try {
      if (!roomsArr.length) loadRooms();
      var grid = ensureRoomsStructure();
      if (!grid) return;

      grid.innerHTML = roomsArr.map(function (r) {
        return `
          <div onclick="enterRoom(${r.id})" class="royal-card rounded-2xl overflow-hidden cursor-pointer active:scale-95 transition">
            <div class="h-24 relative bg-[#2A0D4E] flex items-center justify-center">
              ${r.img ? `<img src="${esc(r.img)}" class="w-full h-full object-cover object-top" onerror="this.style.display='none'" />` : `<span class="text-4xl">${esc(r.av || '🎙️')}</span>`}
              <span class="absolute bottom-1.5 left-1.5 bg-[#B026FF] text-[9px] font-bold px-2 py-0.5 rounded-full">🎙️ ${Number(r.mics || 10)}</span>
            </div>
            <div class="p-2 space-y-0.5">
              <h4 class="text-xs font-black truncate">${esc(r.title)}</h4>
              <p class="text-[10px] text-purple-300/80 truncate">${esc(r.host || 'مضيف')}</p>
            </div>
          </div>
        `;
      }).join('');
    } catch (e) {
      console.error('renderRoomsGrid:', e);
    }
  };

  window.openCreateRoom = function () {
    ensureRoomModals();
    var m = document.getElementById('create-modal');
    if (m) m.classList.remove('hidden');
  };

  window.closeCreateRoom = function () {
    var m = document.getElementById('create-modal');
    if (m) m.classList.add('hidden');
  };

  window.createNewRoom = function () {
    var inp = document.getElementById('r-title');
    var sel = document.getElementById('r-mics');
    var title = inp ? inp.value.trim() : '';
    var mics = sel ? parseInt(sel.value, 10) : 10;
    if (!title) return alert('اكتب اسم الغرفة');
    var u = getUser();
    var nr = { id: Date.now(), title: title, mics: mics, host: u.name, av: u.av, img: '' };
    roomsArr.unshift(nr);
    saveRooms();
    if (inp) inp.value = '';
    window.closeCreateRoom();
    window.renderRoomsGrid();
    window.enterRoom(nr.id);
  };

  window.enterRoom = function (roomId) {
    ensureRoomModals();
    var r = roomsArr.find(function (x) { return x.id === roomId; });
    if (!r) return;
    activeRoom = r;
    roomMics = Array.from({ length: r.mics || 10 }, function (_, i) { return { idx: i + 1, user: null }; });
    var head = document.getElementById('r-head');
    var sub = document.getElementById('r-sub');
    var hostIcon = document.getElementById('slot-host');
    var hostName = document.getElementById('host-name-lbl');
    if (head) head.innerText = r.title;
    if (sub) sub.innerText = 'ID: ' + r.id + ' • ' + r.mics + ' مايك';
    if (hostIcon) hostIcon.innerText = r.av || '👑';
    if (hostName) hostName.innerText = r.host || 'المضيف';
    renderRoomMics();
    var screen = document.getElementById('room-screen');
    if (screen) screen.classList.remove('hidden');
  };

  window.leaveRoom = function () {
    activeRoom = null;
    var screen = document.getElementById('room-screen');
    if (screen) screen.classList.add('hidden');
  };

  function renderRoomMics() {
    var grid = document.getElementById('mics-grid');
    if (!grid) return;
    grid.innerHTML = roomMics.map(function (s, idx) {
      var occ = !!s.user;
      return `
        <div class="flex flex-col items-center">
          <div id="rm-slot-${idx}" onclick="toggleRoomMic(${idx})" class="w-10 h-10 rounded-full ${occ ? 'bg-[#361163] border border-[#FFD700]' : 'bg-[#1D0838]/90 border border-purple-400/30'} flex items-center justify-center text-base cursor-pointer">
            ${occ ? esc(s.user.av) : '🎙️'}
          </div>
          <span class="text-[9px] text-purple-200 truncate max-w-[54px] mt-0.5">${occ ? esc(s.user.name) : 'مايك ' + s.idx}</span>
        </div>
      `;
    }).join('');
  }

  window.toggleRoomMic = function (idx) {
    var u = getUser();
    var s = roomMics[idx];
    if (!s) return;
    if (!s.user) {
      roomMics.forEach(function (item) { if (item.user && item.user.id === u.id) item.user = null; });
      s.user = { id: u.id, name: u.name, av: u.av };
    } else if (s.user.id === u.id) {
      s.user = null;
    }
    renderRoomMics();
  };

  window.sendRoomGift = function (idx) {
    selectedGiftIdx = idx;
    var g = ROOM_GIFTS[idx] || ROOM_GIFTS[0];
    var u = getUser();
    if (Number(u.coins || 0) < g.price) {
      return alert('رصيد الكوينز غير كافٍ، اضغط على + في الأعلى لشحن الكوينز');
    }
    u.coins = Number(u.coins) - g.price;
    if (typeof window.saveUserState === 'function') window.saveUserState();
    if (typeof window.syncUserUI === 'function') window.syncUserUI();

    var flyLayer = document.getElementById('fly-layer');
    var targetEl = document.getElementById('slot-host');
    if (flyLayer && targetEl) {
      var lRect = flyLayer.getBoundingClientRect();
      var tRect = targetEl.getBoundingClientRect();
      var endX = (tRect.left + tRect.width / 2) - lRect.left;
      var endY = (tRect.top + tRect.height / 2) - lRect.top;
      var startX = lRect.width * 0.75;
      var startY = lRect.height * 0.85;

      var flyer = document.createElement('div');
      flyer.innerText = g.icon;
      flyer.style.position = 'absolute';
      flyer.style.left = '0px';
      flyer.style.top = '0px';
      flyer.style.fontSize = '42px';
      flyer.style.opacity = '1';
      flyer.style.transform = 'translate3d(' + (startX - 21) + 'px, ' + (startY - 21) + 'px, 0) scale(0.95)';
      flyer.style.transition = 'transform 1800ms cubic-bezier(0.22, 1, 0.36, 1), opacity 300ms ease 1550ms';
      flyLayer.appendChild(flyer);

      requestAnimationFrame(function () {
        requestAnimationFrame(function () {
          flyer.style.transform = 'translate3d(' + (endX - 21) + 'px, ' + (endY - 21) + 'px, 0) scale(1.3)';
        });
      });
      setTimeout(function () { flyer.style.opacity = '0'; }, 1600);
      setTimeout(function () { flyer.remove(); }, 1950);
    }
  };

  window.initRooms = function () {
    loadRooms();
    ensureRoomModals();
    attachObserver();
    window.renderRoomsGrid();
  };

  window.initRooms();
  document.addEventListener('DOMContentLoaded', window.initRooms);
  setTimeout(window.initRooms, 250);
  setTimeout(window.initRooms, 800);
})();
