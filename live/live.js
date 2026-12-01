(function () {
  var LIVE_KEY = 'hikawi_queen_live_v3';
  var LIVE_GIFTS = [
    { id: 'rose', name: 'وردة', price: 20, icon: '🌹' },
    { id: 'heart', name: 'قلب', price: 50, icon: '❤️' },
    { id: 'crown', name: 'تاج', price: 250, icon: '👑' },
    { id: 'car', name: 'سيارة', price: 1000, icon: '🏎️' }
  ];

  var DEFAULT_STREAMS = [
    { id: 'lv_1', host: 'الملكة حكاوي', av: '👸', title: 'سهرة حكاوي كوين المباشرة', viewers: 245, cover: 'welcome.png', messages: [{ sender: 'أبو الفوارس', text: 'منورين البث يا ملكة 🔥' }] },
    { id: 'lv_2', host: 'وليد الصعيدي', av: '👑', title: 'مجلس القرين والصعيد لايف', viewers: 180, cover: '', messages: [{ sender: 'كابتن مصر', text: 'أحلى مسا على أحلى حضور 👑' }] }
  ];

  var streams = [];
  var activeId = null;
  var camStream = null;
  var bannerMsg = '';
  var observerReady = false;

  function esc(s) {
    return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function getUser() {
    if (window.currentUser && window.currentUser.name) return window.currentUser;
    window.currentUser = { id: '809764', name: 'وليد', av: '👑', coins: 5000 };
    return window.currentUser;
  }

  function loadStreams() {
    try {
      var raw = localStorage.getItem(LIVE_KEY);
      if (raw) {
        var p = JSON.parse(raw);
        if (Array.isArray(p) && p.length) { streams = p; return; }
      }
    } catch (e) {}
    streams = JSON.parse(JSON.stringify(DEFAULT_STREAMS));
  }

  function saveStreams() {
    try { localStorage.setItem(LIVE_KEY, JSON.stringify(streams)); } catch (e) {}
  }

  function stopCam() {
    try {
      if (camStream && camStream.getTracks) camStream.getTracks().forEach(function (t) { t.stop(); });
    } catch (e) {}
    camStream = null;
  }

  function attachObserver() {
    if (observerReady) return;
    var sec = document.getElementById('tab-live');
    if (!sec || typeof MutationObserver === 'undefined') return;
    var obs = new MutationObserver(function () {
      if (!sec.classList.contains('hidden')) {
        window.initLive();
      } else {
        stopCam();
      }
    });
    obs.observe(sec, { attributes: true, attributeFilter: ['class'] });
    observerReady = true;
  }

  window.initLive = function () {
    try {
      var sec = document.getElementById('tab-live');
      if (!sec) return;
      if (!streams.length) loadStreams();
      attachObserver();

      if (activeId) {
        var st = streams.find(function (x) { return x.id === activeId; });
        if (st) {
          renderRoom(sec, st);
          return;
        }
        activeId = null;
      }

      stopCam();
      sec.innerHTML = `
        <div class="space-y-3">
          <div class="royal-card rounded-2xl p-3 space-y-2.5">
            <div class="flex items-center justify-between">
              <span class="text-xs font-black text-[#FFD700]">🎬 البث المباشر</span>
              <span class="px-2 py-0.5 rounded-full bg-red-600/30 text-[10px] font-black text-red-300">● LIVE</span>
            </div>
            <input id="live-title-inp" type="text" placeholder="اكتب عنوان البث المباشر..." class="w-full bg-[#16062C] border border-[#F5B82E]/35 rounded-xl px-3 py-2 text-xs text-white outline-none" />
            <button type="button" onclick="createLive()" class="w-full py-2 rounded-xl gold-gradient text-[#1A0833] text-xs font-black">🚀 انطلق في بث مباشر</button>
          </div>

          <div class="space-y-2">
            ${streams.map(function (s) {
              return `
                <div onclick="joinLive('${esc(s.id)}')" class="royal-card rounded-2xl p-3 flex items-center justify-between gap-2 cursor-pointer active:scale-[0.99] transition">
                  <div class="flex items-center gap-2.5 min-w-0">
                    <div class="w-11 h-11 rounded-2xl bg-[#2A0D4E] border border-[#FFD700]/45 flex items-center justify-center text-2xl shrink-0 overflow-hidden">
                      ${s.cover ? `<img src="${esc(s.cover)}" class="w-full h-full object-cover object-top" onerror="this.style.display='none'" />` : esc(s.av || '📹')}
                    </div>
                    <div class="min-w-0">
                      <h4 class="text-xs font-black text-white truncate">${esc(s.title)}</h4>
                      <p class="text-[10px] text-purple-300 truncate">${esc(s.host)} • 👁️ ${Number(s.viewers || 1)}</p>
                    </div>
                  </div>
                  <span class="px-2.5 py-1 rounded-xl bg-red-600 text-white text-[10px] font-black shrink-0">مباشر</span>
                </div>
              `;
            }).join('')}
          </div>
        </div>
      `;
    } catch (e) {
      console.error('initLive:', e);
    }
  };

  function renderRoom(sec, st) {
    var msgs = Array.isArray(st.messages) ? st.messages : [];
    sec.innerHTML = `
      <div class="royal-card rounded-2xl overflow-hidden space-y-2 relative">
        <div class="relative h-64 bg-black flex items-center justify-center overflow-hidden">
          <video id="lv-video" autoplay playsinline muted class="${camStream ? '' : 'hidden'} w-full h-full object-cover"></video>
          <div id="lv-ph" class="${camStream ? 'hidden' : ''} w-full h-full flex flex-col items-center justify-center bg-gradient-to-b from-[#2A0D4E] to-[#110324] p-4 text-center">
            <div class="text-4xl mb-2">${esc(st.av || '👑')}</div>
            <h3 class="text-sm font-black text-white">${esc(st.title)}</h3>
            <p class="text-[11px] text-[#FFD700] mt-1">${esc(st.host)} • 👁️ ${Number(st.viewers || 1)}</p>
          </div>
          <button type="button" onclick="toggleLiveCam()" class="absolute bottom-2 right-2 px-2.5 py-1 rounded-full bg-black/75 border border-[#FFD700]/40 text-[10px] font-bold text-[#FFD700]">📷 الكاميرا</button>
          <button type="button" onclick="leaveLive()" class="absolute top-2 left-2 px-2.5 py-1 rounded-full bg-red-600 text-white text-[10px] font-black">خروج ✕</button>
          ${bannerMsg ? `<div class="absolute top-10 inset-x-3 flex justify-center"><div class="px-3 py-1 rounded-full bg-[#2A0B4E] border border-[#FFD700] text-[10px] font-black text-[#FFD700]">✨ ${esc(bannerMsg)}</div></div>` : ''}
        </div>

        <div class="px-3 pb-3 space-y-2">
          <div class="h-24 overflow-y-auto space-y-1 bg-[#140426] rounded-xl p-2 border border-purple-500/20">
            ${msgs.map(function (m) { return `<div class="text-[11px]"><strong class="text-[#FFD700]">${esc(m.sender)}:</strong> <span class="text-white">${esc(m.text)}</span></div>`; }).join('')}
          </div>

          <div class="grid grid-cols-4 gap-1.5">
            ${LIVE_GIFTS.map(function (g) {
              return `<button type="button" onclick="sendLvGift('${esc(st.id)}','${g.id}')" class="py-1.5 px-1 rounded-xl bg-[#240B44] border border-[#FFD700]/30 text-center"><div class="text-base leading-none">${g.icon}</div><div class="text-[9px] font-bold text-white mt-0.5">${g.name}</div><div class="text-[9px] text-[#FFD700]">🪙 ${g.price}</div></button>`;
            }).join('')}
          </div>

          <form onsubmit="sendLvMsg(event,'${esc(st.id)}')" class="flex gap-1.5">
            <input id="lv-inp" type="text" placeholder="اكتب تعليقاً..." class="flex-1 bg-[#1B0736] border border-[#FFD700]/35 rounded-full px-3 py-1.5 text-xs text-white outline-none" />
            <button type="submit" class="px-3.5 py-1.5 rounded-full gold-gradient text-[#1A0833] text-xs font-black">إرسال</button>
          </form>
        </div>
      </div>
    `;
  }

  window.createLive = function () {
    var inp = document.getElementById('live-title-inp');
    var u = getUser();
    var title = inp && inp.value.trim() ? inp.value.trim() : 'بث مباشر لـ ' + u.name;
    var item = { id: 'lv_' + Date.now(), host: u.name, av: u.av, title: title, viewers: 1, cover: '', messages: [{ sender: 'النظام', text: 'بدأ ' + u.name + ' بثاً مباشراً: ' + title }] };
    streams.unshift(item);
    activeId = item.id;
    bannerMsg = '';
    saveStreams();
    window.initLive();
  };

  window.joinLive = function (id) {
    var st = streams.find(function (x) { return x.id === id; });
    if (!st) return;
    st.viewers = Number(st.viewers || 1) + 1;
    activeId = st.id;
    bannerMsg = '';
    saveStreams();
    window.initLive();
  };

  window.leaveLive = function () {
    stopCam();
    activeId = null;
    bannerMsg = '';
    window.initLive();
  };

  window.toggleLiveCam = async function () {
    var vid = document.getElementById('lv-video');
    var ph = document.getElementById('lv-ph');
    if (!vid) return;
    if (camStream) {
      stopCam();
      vid.classList.add('hidden');
      if (ph) ph.classList.remove('hidden');
      return;
    }
    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return alert('الكاميرا غير مدعومة على هذا المتصفح');
      var s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user' }, audio: false });
      camStream = s;
      vid.srcObject = s;
      vid.classList.remove('hidden');
      if (ph) ph.classList.add('hidden');
    } catch (e) {
      alert('تعذر فتح الكاميرا');
    }
  };

  window.sendLvMsg = function (e, id) {
    e.preventDefault();
    var inp = document.getElementById('lv-inp');
    var st = streams.find(function (x) { return x.id === id; });
    if (!inp || !st || !inp.value.trim()) return;
    var u = getUser();
    st.messages.push({ sender: u.name, text: inp.value.trim() });
    saveStreams();
    window.initLive();
  };

  window.sendLvGift = function (id, gid) {
    var g = LIVE_GIFTS.find(function (x) { return x.id === gid; });
    var st = streams.find(function (x) { return x.id === id; });
    if (!g || !st) return;
    var u = getUser();
    if (Number(u.coins || 0) < g.price) return alert('رصيد الكوينز غير كافٍ');
    u.coins = Number(u.coins) - g.price;
    if (typeof window.saveUserState === 'function') window.saveUserState();
    if (typeof window.syncUserUI === 'function') window.syncUserUI();
    bannerMsg = u.name + ' رمى ' + g.icon + ' ' + g.name + ' (🪙 ' + g.price + ')';
    st.messages.push({ sender: u.name, text: 'أرسل ' + g.icon + ' ' + g.name + ' (🪙 ' + g.price + ')' });
    saveStreams();
    window.initLive();
  };

  window.initLive();
  document.addEventListener('DOMContentLoaded', window.initLive);
  setTimeout(window.initLive, 250);
  setTimeout(window.initLive, 800);
})();
