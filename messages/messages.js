(function () {
  var MSG_KEY = 'hikawi_queen_msgs_v2';
  var DEFAULT_CHATS = [
    { id: 'c1', name: 'الملكة حكاوي', av: '👸', messages: [{ me: false, text: 'أهلاً بك في حكاوي كوين 👑', time: 'الآن' }] },
    { id: 'c2', name: 'أبو الفوارس', av: '🦁', messages: [{ me: false, text: 'منور الدنيا يا وليد 🔥', time: 'منذ 10 د' }] }
  ];
  var chats = [];
  var activeChat = null;
  var observerReady = false;

  function esc(s) {
    return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function loadChats() {
    try {
      var raw = localStorage.getItem(MSG_KEY);
      if (raw) {
        var p = JSON.parse(raw);
        if (Array.isArray(p) && p.length) { chats = p; return; }
      }
    } catch (e) {}
    chats = JSON.parse(JSON.stringify(DEFAULT_CHATS));
  }

  function saveChats() {
    try { localStorage.setItem(MSG_KEY, JSON.stringify(chats)); } catch (e) {}
  }

  function attachObserver() {
    if (observerReady) return;
    var sec = document.getElementById('tab-messages');
    if (!sec || typeof MutationObserver === 'undefined') return;
    var obs = new MutationObserver(function () {
      if (!sec.classList.contains('hidden')) window.initMessages();
    });
    obs.observe(sec, { attributes: true, attributeFilter: ['class'] });
    observerReady = true;
  }

  window.initMessages = function () {
    try {
      var sec = document.getElementById('tab-messages');
      if (!sec) return;
      if (!chats.length) loadChats();
      attachObserver();

      if (activeChat) {
        var ch = chats.find(function (x) { return x.id === activeChat; });
        if (ch) {
          sec.innerHTML = `
            <div class="royal-card rounded-2xl overflow-hidden flex flex-col h-[70dvh]">
              <div class="px-3 py-2 bg-[#1B0736] border-b border-[#FFD700]/25 flex items-center gap-2">
                <button type="button" onclick="backToChats()" class="px-2 py-0.5 rounded bg-white/10 text-xs font-bold">→</button>
                <span class="text-lg">${esc(ch.av)}</span>
                <span class="text-xs font-black text-white">${esc(ch.name)}</span>
              </div>
              <div class="flex-1 overflow-y-auto p-3 space-y-2">
                ${ch.messages.map(function (m) {
                  return `<div class="flex ${m.me ? 'justify-start' : 'justify-end'}"><div class="max-w-[80%] rounded-2xl px-3 py-1.5 text-xs ${m.me ? 'gold-gradient text-[#1A0833] font-bold' : 'bg-[#280B4B] text-white'}">${esc(m.text)}</div></div>`;
                }).join('')}
              </div>
              <form onsubmit="sendDirectMsg(event,'${esc(ch.id)}')" class="p-2 bg-[#140526] flex gap-1.5">
                <input id="dm-inp" type="text" placeholder="اكتب رسالة..." class="flex-1 bg-[#210840] border border-[#FFD700]/35 rounded-full px-3 py-1.5 text-xs text-white outline-none" />
                <button type="submit" class="px-3 py-1.5 rounded-full gold-gradient text-[#1A0833] text-xs font-black">إرسال</button>
              </form>
            </div>
          `;
          return;
        }
        activeChat = null;
      }

      sec.innerHTML = `
        <div class="space-y-2.5">
          <div class="royal-card rounded-2xl p-3 flex items-center justify-between">
            <span class="text-xs font-black text-[#FFD700]">💬 الرسائل الخاصة</span>
            <button type="button" onclick="newDirectChat()" class="px-2.5 py-1 rounded-xl gold-gradient text-[#1A0833] text-[10px] font-black">+ محادثة</button>
          </div>
          ${chats.map(function (c) {
            var last = c.messages && c.messages.length ? c.messages[c.messages.length - 1].text : 'ابدأ الدردشة';
            return `
              <div onclick="openDirectChat('${esc(c.id)}')" class="royal-card rounded-2xl p-3 flex items-center justify-between cursor-pointer">
                <div class="flex items-center gap-2.5 min-w-0">
                  <span class="text-2xl">${esc(c.av || '👤')}</span>
                  <div class="min-w-0">
                    <h4 class="text-xs font-black text-white truncate">${esc(c.name)}</h4>
                    <p class="text-[10px] text-purple-300 truncate">${esc(last)}</p>
                  </div>
                </div>
                <span class="text-[10px] text-[#FFD700] font-bold">فتح</span>
              </div>
            `;
          }).join('')}
        </div>
      `;
    } catch (e) {
      console.error('initMessages:', e);
    }
  };

  window.openDirectChat = function (id) { activeChat = id; window.initMessages(); };
  window.backToChats = function () { activeChat = null; window.initMessages(); };
  window.newDirectChat = function () {
    var name = prompt('اسم الشخص:');
    if (!name || !name.trim()) return;
    var nc = { id: 'c_' + Date.now(), name: name.trim(), av: '👑', messages: [] };
    chats.unshift(nc);
    activeChat = nc.id;
    saveChats();
    window.initMessages();
  };
  window.sendDirectMsg = function (e, id) {
    e.preventDefault();
    var inp = document.getElementById('dm-inp');
    var ch = chats.find(function (x) { return x.id === id; });
    if (!inp || !ch || !inp.value.trim()) return;
    ch.messages.push({ me: true, text: inp.value.trim(), time: 'الآن' });
    saveChats();
    window.initMessages();
  };

  window.initMessages();
  document.addEventListener('DOMContentLoaded', window.initMessages);
  setTimeout(window.initMessages, 250);
  setTimeout(window.initMessages, 800);
})();
