(function () {
  var DM_STORAGE_KEY = 'hikawi_queen_dms_v1';
  var dmsState = {};
  var activeChatUser = null;

  var DEFAULT_CHATS = [
    { id: '111', name: 'الملكة حكاوي', av: '👸', lastMsg: 'أهلاً بك في حكاوي كوين 👑' },
    { id: 'host_1002', name: 'أبو الفوارس', av: '🦁', lastMsg: 'منور السهرة يا بطل 🔥' },
    { id: 'host_1004', name: 'نور الهدى', av: '🦋', lastMsg: 'أهلاً وسهلاً بك ✨' }
  ];

  function esc(s) {
    return String(s || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function getMe() {
    if (window.currentUser && window.currentUser.name) return window.currentUser;
    return { id: 'guest_user', name: 'مستخدم حكاوي', av: '👑' };
  }

  function getThreadKey(peerId) {
    var me = getMe();
    return String(me.id || 'me') + '__' + String(peerId || 'peer');
  }

  function loadDms() {
    try {
      var raw = localStorage.getItem(DM_STORAGE_KEY);
      if (raw) {
        var parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') dmsState = parsed;
      }
    } catch (e) {}
  }

  function saveDms() {
    try {
      localStorage.setItem(DM_STORAGE_KEY, JSON.stringify(dmsState));
    } catch (e) {}
  }

  function ensureThread(peerId, initialText) {
    var key = getThreadKey(peerId);
    if (!Array.isArray(dmsState[key])) {
      dmsState[key] = initialText
        ? [{ sender: 'النظام', text: initialText, time: 'الآن' }]
        : [];
      saveDms();
    }
    return dmsState[key];
  }

  window.initMessages = function (container) {
    loadDms();
    var target = container || document.getElementById('tab-messages');
    if (!target) return;

    if (activeChatUser) {
      renderConversationView(target, activeChatUser);
      return;
    }

    target.innerHTML =
      '<div class="space-y-2.5">' +
        '<div class="royal-card rounded-2xl p-3 flex items-center justify-between">' +
          '<div>' +
            '<h2 class="text-sm font-black text-[#FFD700]">💬 الرسائل الخاصة</h2>' +
            '<p class="text-[11px] text-purple-200/75">تواصل مع الأصدقاء والمضيفين</p>' +
          '</div>' +
        '</div>' +
        '<div class="space-y-2">' +
          DEFAULT_CHATS.map(function (c) {
            var thread = ensureThread(c.id, c.lastMsg);
            var lastItem = thread[thread.length - 1];
            var previewText = lastItem ? lastItem.text : c.lastMsg;
            return (
              '<button type="button" onclick="openPrivateChat(\'' + esc(c.id) + '\', \'' + esc(c.name).replace(/'/g, '') + '\', \'' + esc(c.av) + '\')" class="w-full royal-card rounded-2xl p-3 flex items-center justify-between gap-2 text-right active:scale-[0.99] transition">' +
                '<div class="flex items-center gap-2.5 min-w-0">' +
                  '<div class="w-10 h-10 rounded-full bg-[#2A0D4E] border border-[#FFD700]/50 flex items-center justify-center text-xl shrink-0">' + esc(c.av) + '</div>' +
                  '<div class="min-w-0">' +
                    '<div class="text-xs font-black text-white truncate">' + esc(c.name) + '</div>' +
                    '<div class="text-[11px] text-purple-200/75 truncate">' + esc(previewText) + '</div>' +
                  '</div>' +
                '</div>' +
                '<span class="text-[10px] text-[#FFD700] font-bold shrink-0">فتح ←</span>' +
              '</button>'
            );
          }).join('') +
        '</div>' +
      '</div>';
  };

  window.initMessagesTab = window.initMessages;

  function renderConversationView(target, peer) {
    var thread = ensureThread(peer.id, '');
    target.innerHTML =
      '<div class="royal-card rounded-2xl p-3 flex flex-col h-[72dvh] justify-between space-y-2">' +
        '<div class="flex items-center justify-between border-b border-purple-500/25 pb-2">' +
          '<div class="flex items-center gap-2">' +
            '<button type="button" onclick="closePrivateChat()" class="px-2.5 py-1 rounded-xl bg-white/10 text-xs font-bold">← رجوع</button>' +
            '<span class="text-lg">' + esc(peer.av || '👤') + '</span>' +
            '<span class="text-xs font-black text-[#FFD700]">' + esc(peer.name || ('عضو ' + peer.id)) + '</span>' +
          '</div>' +
          '<span class="text-[10px] text-purple-300">ID: ' + esc(peer.id) + '</span>' +
        '</div>' +
        '<div id="dm-messages-list" class="flex-1 overflow-y-auto space-y-2 py-1">' +
          (thread.length
            ? thread.map(function (m) {
                var isMine = m.sender === (getMe().name);
                return (
                  '<div class="flex ' + (isMine ? 'justify-start' : 'justify-end') + '">' +
                    '<div class="max-w-[80%] rounded-2xl px-3 py-1.5 text-xs ' + (isMine ? 'gold-gradient text-[#1A0833] font-bold' : 'bg-[#260B47] text-white border border-purple-500/30') + '">' +
                      '<div>' + esc(m.text) + '</div>' +
                    '</div>' +
                  '</div>'
                );
              }).join('')
            : '<div class="text-center text-xs text-purple-300/70 py-8">ابدأ المحادثة الآن ✨</div>') +
        '</div>' +
        '<form onsubmit="sendPrivateMessage(event)" class="flex items-center gap-2 pt-1 border-t border-purple-500/20">' +
          '<input id="dm-msg-inp" type="text" placeholder="اكتب رسالتك..." class="flex-1 bg-[#140426] border border-[#FFD700]/35 rounded-full px-3.5 py-2 text-xs text-white outline-none" />' +
          '<button type="submit" class="px-4 py-2 rounded-full gold-gradient text-[#1A0833] text-xs font-black">إرسال</button>' +
        '</form>' +
      '</div>';

    var box = document.getElementById('dm-messages-list');
    if (box) box.scrollTop = box.scrollHeight;
  }

  window.openPrivateChat = function (peerId, peerName, peerAv) {
    loadDms();
    activeChatUser = {
      id: String(peerId || ''),
      name: String(peerName || ('عضو ' + peerId)),
      av: String(peerAv || '👤')
    };
    if (typeof window.switchTab === 'function') {
      window.switchTab('messages');
    } else {
      window.initMessages();
    }
  };

  window.closePrivateChat = function () {
    activeChatUser = null;
    window.initMessages();
  };

  window.sendPrivateMessage = function (e) {
    e.preventDefault();
    if (!activeChatUser) return;
    var inp = document.getElementById('dm-msg-inp');
    var txt = inp ? String(inp.value || '').trim() : '';
    if (!txt) return;

    var me = getMe();
    var thread = ensureThread(activeChatUser.id, '');
    thread.push({
      sender: me.name || 'أنا',
      text: txt,
      time: new Date().toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' })
    });
    saveDms();
    if (inp) inp.value = '';
    window.initMessages();
  };

  loadDms();
})();
