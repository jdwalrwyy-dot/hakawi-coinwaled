let activeR = null, slots = [], muted = false, selGift = 0, target = { type: 'host', idx: 0, label: '👑 المالك' };

const GIFTS = [
  { name: 'قلب الياقوت', price: 10, svg: '<svg viewBox="0 0 64 64" class="w-7 h-7"><path d="M32 56C32 56 8 40 8 22C8 14 14 8 22 8C26.5 8 30.2 10.2 32 13.5C33.8 10.2 37.5 8 42 8C50 8 56 14 56 22C56 40 32 56 32 56Z" fill="#FF1E56" stroke="#FFD700" stroke-width="3"/></svg>' },
  { name: 'وردة الذهب', price: 50, svg: '<svg viewBox="0 0 64 64" class="w-7 h-7"><circle cx="32" cy="24" r="14" fill="#FFD700"/><path d="M32 38V58" stroke="#2EC4B6" stroke-width="4"/></svg>' },
  { name: 'مايك الألماس', price: 150, svg: '<svg viewBox="0 0 64 64" class="w-7 h-7"><rect x="23" y="8" width="18" height="28" rx="9" fill="#B026FF" stroke="#FFD700" stroke-width="3"/><path d="M32 42V56" stroke="#FFD700" stroke-width="4"/></svg>' },
  { name: 'تاج الملكة', price: 300, svg: '<svg viewBox="0 0 64 64" class="w-7 h-7"><path d="M10 46L6 20L21 31L32 12L43 31L58 20L54 46H10Z" fill="#FFD700" stroke="#FFF" stroke-width="2"/></svg>' },
  { name: 'صقر الذهب', price: 500, svg: '<svg viewBox="0 0 64 64" class="w-7 h-7"><path d="M32 12C20 12 8 22 6 34C14 30 20 31 24 35L20 50L32 44L44 50L40 35C44 31 50 30 58 34C56 22 44 12 32 12Z" fill="#F59E0B"/></svg>' },
  { name: 'سيارة ملكية', price: 1000, svg: '<svg viewBox="0 0 64 64" class="w-7 h-7"><path d="M12 36L20 22H44L52 36H58V45H6V36H12Z" fill="#FFD700"/><circle cx="17" cy="46" r="6" fill="#111" stroke="#FFD700" stroke-width="2"/><circle cx="47" cy="46" r="6" fill="#111" stroke="#FFD700" stroke-width="2"/></svg>' },
  { name: 'يخت الملوك', price: 2500, svg: '<svg viewBox="0 0 64 64" class="w-7 h-7"><polygon points="8,30 56,30 48,46 14,46" fill="#FFF" stroke="#FFD700" stroke-width="2"/><polygon points="26,14 42,14 48,28 20,28" fill="#B026FF"/></svg>' },
  { name: 'قصر حكاوي', price: 5000, svg: '<svg viewBox="0 0 64 64" class="w-7 h-7"><rect x="14" y="24" width="36" height="30" fill="#FFD700"/><path d="M32 8C24 14 22 20 22 24H42C42 20 40 14 32 8Z" fill="#B026FF"/></svg>' }
];

let roomsList = [
  { id: 1001, title: 'ديوانية حكاوي كوين', mics: 10, img: 'welcome.png', host: { name: 'الملكة حكاوي', av: '👸' } },
  { id: 1002, title: 'سهرة الصعيد والجدعان', mics: 15, img: '', host: { name: 'أبو الفوارس', av: '🦁' } },
  { id: 1003, title: 'مجلس الملوك VIP', mics: 5, img: '', host: { name: 'كابتن مصر', av: '🦅' } },
  { id: 1004, title: 'سهرة النجوم 25 مايك', mics: 25, img: '', host: { name: 'نور الهدى', av: '🦋' } }
];

function initRooms() {
  document.getElementById('tab-rooms').innerHTML = `
    <div class="flex justify-between items-center">
      <span class="text-xs font-black text-[#FFD700]">🎙️ الغرف الصوتية</span>
      <button type="button" onclick="openCreateRoom()" class="px-3 py-1.5 rounded-xl gold-gradient text-[#1A0833] text-xs font-black gold-glow">+ إنشاء غرفة</button>
    </div>
    <div id="rooms-grid" class="grid grid-cols-2 gap-2.5"></div>`;

  document.getElementById('modals-container').innerHTML = `
    <div id="create-modal" class="hidden fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-4">
      <div class="royal-card w-full max-w-sm rounded-3xl p-5 relative space-y-3">
        <button type="button" onclick="closeCreateRoom()" class="absolute top-3 left-4 text-purple-300 font-bold">✕</button>
        <h3 class="text-base font-black gold-text text-center">إنشاء غرفة صوتية</h3>
        <input id="r-title" type="text" placeholder="اسم الغرفة..." class="w-full bg-[#16062C] border border-[#F5B82E]/40 rounded-xl px-3 py-2 text-white text-sm outline-none" />
        <select id="r-mics" class="w-full bg-[#16062C] border border-[#F5B82E]/40 rounded-xl px-3 py-2 text-white text-xs">
          <option value="5">5 مايكات</option><option value="10" selected>10 مايكات</option><option value="15">15 مايك</option><option value="20">20 مايك</option><option value="25">25 مايك</option>
        </select>
        <button type="button" onclick="createNewRoom()" class="w-full py-2.5 rounded-xl gold-gradient text-[#1A0833] font-black text-sm">🚀 افتح الغرفة</button>
      </div>
    </div>
    <div id="room-screen" class="hidden fixed inset-0 z-50 w-full max-w-md mx-auto h-[100dvh] flex flex-col justify-between bg-gradient-to-b from-[#230945] via-[#130426] to-[#090212] overflow-hidden">
      <div id="fly-layer" class="absolute inset-0 z-50 pointer-events-none overflow-hidden"></div>
      <div id="gift-banner" class="hidden absolute top-14 inset-x-3 z-40 pointer-events-none flex justify-center"><div class="bg-[#2D0E54]/95 border border-[#FFD700] rounded-full px-4 py-1 text-[11px] font-black text-[#FFD700] shadow-lg" id="banner-txt"></div></div>
      <div class="px-3 py-2 flex justify-between items-center border-b border-[#F5B82E]/20 bg-[#140526]/85">
        <div><h2 id="r-head" class="text-xs font-black"></h2><p id="r-sub" class="text-[10px] text-purple-300"></p></div>
        <div class="flex gap-1.5"><button type="button" onclick="openRoomSet()" class="w-8 h-8 rounded-full bg-[#2A0D4E] border border-[#FFD700]/40 text-xs">⚙️</button><button type="button" onclick="leaveRoom()" class="w-8 h-8 rounded-full bg-red-500/20 text-red-300 font-bold text-xs">✕</button></div>
      </div>
      <div class="px-2 py-2 flex flex-col items-center max-h-[46dvh] overflow-y-auto"><div id="host-slot" class="mb-2 flex flex-col items-center"></div><div id="mics-grid" class="w-full grid grid-cols-5 gap-y-2 gap-x-1"></div></div>
      <div class="flex-1 overflow-y-auto px-3 py-1 flex flex-col justify-end"><div id="chat-list" class="space-y-1 max-h-full overflow-y-auto"></div></div>
      <div class="px-3 py-2 bg-[#120424] border-t border-[#F5B82E]/25 flex items-center gap-2">
        <form onsubmit="sendRoomChat(event)" class="flex-1 flex bg-[#230945] rounded-full px-3 py-1.5"><input id="chat-inp" type="text" placeholder="اكتب رسالة..." class="flex-1 bg-transparent text-white text-xs outline-none" /><button type="submit" class="text-[#FFD700] font-black text-xs">إرسال</button></form>
        <button type="button" id="mute-btn" onclick="toggleMute()" class="w-9 h-9 rounded-full bg-[#230945]">🎙️</button>
        <button type="button" id="gift-btn" onclick="openGifts()" class="w-10 h-10 rounded-full gold-gradient text-[#1A0833] font-black">🎁</button>
      </div>
      <div id="set-modal" class="hidden absolute inset-0 z-40 bg-black/80 flex items-end">
        <div class="w-full bg-[#1C0736] border-t-2 border-[#FFD700] rounded-t-3xl p-4 space-y-3">
          <div class="flex justify-between"><h3 class="text-sm font-black gold-text">⚙️ إعدادات الغرفة</h3><button type="button" onclick="closeRoomSet()">✕</button></div>
          <div class="flex gap-2"><input id="set-title" class="flex-1 bg-[#140426] border border-[#FFD700]/40 rounded-xl px-3 py-1.5 text-xs" /><button type="button" onclick="saveRoomTitle()" class="px-3 rounded-xl gold-gradient text-[#1A0833] text-xs font-black">حفظ</button></div>
          <div class="grid grid-cols-5 gap-1.5">${[5,10,15,20,25].map(n=>`<button type="button" onclick="changeMicsCount(${n})" class="py-1.5 rounded-lg bg-[#140426] border border-[#FFD700]/40 text-xs font-bold">${n}</button>`).join('')}</div>
        </div>
      </div>
      <div id="gift-modal" class="hidden absolute inset-x-0 bottom-0 z-30 bg-[#1A0633]/95 border-t-2 border-[#FFD700] rounded-t-2xl p-2.5 space-y-2">
        <div class="flex justify-between items-center gap-1 pb-1 border-b border-purple-500/20"><div id="target-bar" class="flex gap-1 overflow-x-auto"></div><button type="button" onclick="closeGifts()" class="w-6 h-6 rounded-full bg-white/10 text-xs">✕</button></div>
        <div id="gifts-box" class="grid grid-cols-4 gap-1.5"></div>
        <div class="flex gap-2 items-center"><span class="text-[11px] font-black text-[#FFD700]">🪙 <span id="g-coins"></span></span><button type="button" onclick="sendGiftNow()" class="flex-1 py-2 rounded-full gold-gradient text-[#1A0833] font-black text-xs">رمي الهدية الآن 🚀</button></div>
      </div>
    </div>`;
  renderRoomsGrid();
}

function renderRoomsGrid() {
  document.getElementById('rooms-grid').innerHTML = roomsList.map(r => `<div onclick="enterRoom(${r.id})" class="royal-card rounded-2xl overflow-hidden cursor-pointer active:scale-95 transition"><div class="h-24 relative bg-[#2A0D4E] flex items-center justify-center">${r.img ? `<img src="${r.img}" class="w-full h-full object-cover object-top" />` : `<span class="text-4xl">${r.host.av}</span>`}<span class="absolute bottom-1.5 left-1.5 bg-[#B026FF] text-[9px] font-bold px-2 py-0.5 rounded-full">🎙️ ${r.mics}</span></div><div class="p-2"><h4 class="text-xs font-black truncate">${r.title}</h4></div></div>`).join('');
}
function openCreateRoom() { document.getElementById('create-modal').classList.remove('hidden'); }
function closeCreateRoom() { document.getElementById('create-modal').classList.add('hidden'); }
function createNewRoom() { const t = document.getElementById('r-title').value.trim(), m = parseInt(document.getElementById('r-mics').value); if (!t) return alert('اكتب اسم الغرفة'); const nr = { id: Math.floor(2000 + Math.random() * 7000), title: t, mics: m, img: 'welcome.png', host: { name: currentUser.name, av: currentUser.av } }; roomsList.unshift(nr); renderRoomsGrid(); closeCreateRoom(); enterRoom(nr.id); }
function enterRoom(id) { activeR = roomsList.find(x => x.id === id); document.getElementById('r-head').innerText = activeR.title; document.getElementById('r-sub').innerText = 'ID: ' + activeR.id + ' • 🎙️ ' + activeR.mics; slots = Array.from({ length: activeR.mics }, (_, i) => i === 1 ? { u: { name: 'سارة', av: '🦋' } } : i === 2 ? { u: { name: 'أحمد', av: '🦁' } } : { u: null }); renderMics(); document.getElementById('chat-list').innerHTML = `<div class="bg-[#2A0D4E] rounded-xl px-3 py-1 text-[11px] text-[#FFD700]">👑 اضغط على مايك رقم 1 للصعود، واضغط على أي شخص لرمي هدية له!</div>`; document.getElementById('room-screen').classList.remove('hidden'); }
function leaveRoom() { document.getElementById('room-screen').classList.add('hidden'); }
function renderMics() { const sm = slots.length >= 15; document.getElementById('host-slot').innerHTML = `<div onclick="openGiftsFor({type:'host',idx:0,label:'👑 المالك'})" id="m-host" class="cursor-pointer relative ${sm ? 'w-11 h-11 text-xl' : 'w-14 h-14 text-3xl'} rounded-full p-1 gold-gradient flex items-center justify-center bg-[#1A0733]">${activeR.host.av}<span class="absolute -bottom-1 bg-[#FFD700] text-[#1A0833] text-[8px] font-black px-1 rounded-full">المالك</span></div><span class="text-[10px] font-bold mt-1">${activeR.host.name}</span>`; document.getElementById('mics-grid').innerHTML = slots.map((s, i) => s.u ? `<div onclick="clickMic(${i})" class="flex flex-col items-center cursor-pointer"><div id="m-${i}" class="relative ${sm ? 'w-9 h-9 text-base' : 'w-11 h-11 text-xl'} rounded-full p-[1.5px] gold-gradient flex items-center justify-center bg-[#1C0736]">${s.u.av}<span class="absolute -top-1 -left-1 bg-[#140526] text-[#FFD700] text-[8px] font-black w-3.5 h-3.5 rounded-full flex items-center justify-center">${i + 1}</span></div><span class="text-[9px] truncate max-w-[50px]">${s.u.name}</span></div>` : `<div onclick="clickMic(${i})" class="flex flex-col items-center cursor-pointer"><div id="m-${i}" class="${sm ? 'w-9 h-9' : 'w-11 h-11'} rounded-full bg-[#240B44] border border-dashed border-[#FFD700]/40 flex items-center justify-center text-xs">🎙️</div><span class="text-[9px] text-purple-300">مايك ${i + 1}</span></div>`).join(''); }
function clickMic(i) { if (slots[i].u && slots[i].u.id === currentUser.id) { if (confirm('النزول من المايك؟')) { slots[i].u = null; renderMics(); } return; } if (!slots[i].u) { slots.forEach(x => { if (x.u && x.u.id === currentUser.id) x.u = null; }); slots[i].u = currentUser; renderMics(); addRoomSys(`🎙️ صعد <b>${currentUser.name}</b> على مايك ${i + 1}`); } else { openGiftsFor({ type: 'mic', idx: i, label: `مايك ${i + 1} (${slots[i].u.name})` }); } }
function toggleMute() { muted = !muted; document.getElementById('mute-btn').innerText = muted ? '🔇' : '🎙️'; }
function sendRoomChat(e) { e.preventDefault(); const inp = document.getElementById('chat-inp'); if (!inp.value.trim()) return; const l = document.getElementById('chat-list'); l.innerHTML += `<div class="bg-[#240B44] rounded-xl px-3 py-1 text-xs"><b class="text-[#FFD700]">${currentUser.name}:</b> ${inp.value}</div>`; l.scrollTop = l.scrollHeight; inp.value = ''; }
function addRoomSys(h) { const l = document.getElementById('chat-list'); l.innerHTML += `<div class="bg-black/50 rounded-xl px-3 py-1 text-[11px] text-[#FFD700]">${h}</div>`; l.scrollTop = l.scrollHeight; }
function openRoomSet() { document.getElementById('set-title').value = activeR.title; document.getElementById('set-modal').classList.remove('hidden'); }
function closeRoomSet() { document.getElementById('set-modal').classList.add('hidden'); }
function saveRoomTitle() { const v = document.getElementById('set-title').value.trim(); if (v) { activeR.title = v; document.getElementById('r-head').innerText = v; closeRoomSet(); } }
function changeMicsCount(n) { activeR.mics = n; const u = slots.filter(x => x.u).map(x => x.u); slots = Array.from({ length: n }, (_, i) => ({ u: u[i] || null })); renderMics(); document.getElementById('r-sub').innerText = 'ID: ' + activeR.id + ' • 🎙️ ' + n; closeRoomSet(); }
function openGifts() { openGiftsFor({ type: 'host', idx: 0, label: '👑 المالك' }); }
function openGiftsFor(t) { target = t; document.getElementById('g-coins').innerText = currentUser.coins.toLocaleString(); const list = [{ type: 'host', idx: 0, label: '👑 المالك' }]; slots.forEach((s, i) => { if (!(s.u && s.u.id === currentUser.id)) list.push({ type: 'mic', idx: i, label: `🎙️ ${i + 1}${s.u ? ' ' + s.u.name : ''}` }); }); document.getElementById('target-bar').innerHTML = list.map(x => `<button type="button" onclick='openGiftsFor(${JSON.stringify(x)})' class="shrink-0 px-2 py-0.5 rounded-full text-[10px] font-bold ${x.type === target.type && x.idx === target.idx ? 'gold-gradient text-[#1A0833]' : 'bg-[#2A0D4E] text-purple-200'}">${x.label}</button>`).join(''); document.getElementById('gifts-box').innerHTML = GIFTS.map((g, i) => `<button type="button" onclick="selGift=${i};openGiftsFor(target)" class="rounded-xl p-1.5 flex flex-col items-center ${i === selGift ? 'border-2 border-[#FFD700] bg-[#3E1375]' : 'royal-card'}">${g.svg}<span class="text-[9px] font-bold mt-0.5">${g.name}</span><span class="text-[9px] text-[#FFD700]">${g.price} 🪙</span></button>`).join(''); document.getElementById('gift-modal').classList.remove('hidden'); }
function closeGifts() { document.getElementById('gift-modal').classList.add('hidden'); }
function sendGiftNow() { const g = GIFTS[selGift]; if (currentUser.coins < g.price) return alert('رصيدك لا يكفي!'); currentUser.coins -= g.price; syncUserUI(); closeGifts(); const myIdx = slots.findIndex(x => x.u && x.u.id === currentUser.id); const fromEl = myIdx !== -1 ? document.getElementById('m-' + myIdx) : document.getElementById('gift-btn'); const fromTxt = myIdx !== -1 ? `مايك ${myIdx + 1}` : 'المستمعين'; const toEl = target.type === 'host' ? document.getElementById('m-host') : document.getElementById('m-' + target.idx); if (fromEl && toEl) { const c = document.getElementById('room-screen').getBoundingClientRect(), f = fromEl.getBoundingClientRect(), t = toEl.getBoundingClientRect(); const flyer = document.createElement('div'); flyer.style.cssText = `position:absolute;left:${f.left - c.left + f.width / 2 - 20}px;top:${f.top - c.top + f.height / 2 - 20}px;z-index:50;pointer-events:none;`; flyer.innerHTML = g.svg.replace('w-7 h-7', 'w-12 h-12'); document.getElementById('fly-layer').appendChild(flyer); flyer.animate([{ transform: 'translate(0,0) scale(.7)' }, { transform: `translate(${t.left - f.left}px,${t.top - f.top}px) scale(1.3)` }], { duration: 1100, easing: 'ease-out' }).onfinish = () => { flyer.remove(); toEl.classList.add('mic-hit'); setTimeout(() => toEl.classList.remove('mic-hit'), 1200); }; } const b = document.getElementById('gift-banner'); document.getElementById('banner-txt').innerText = `🎁 من ${fromTxt} (${currentUser.name}) ➔ إلى ${target.label} (${g.name})`; b.classList.remove('hidden'); setTimeout(() => b.classList.add('hidden'), 3000); addRoomSys(`🎁 رمى <b>${currentUser.name}</b> (${fromTxt}) هدية <b>${g.name}</b> إلى <b>${target.label}</b>!`); }
