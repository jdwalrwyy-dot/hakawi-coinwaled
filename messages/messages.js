(function () {
  var MESSAGES_STORAGE_KEY = 'hikawi_queen_messages_v1';

  var DEFAULT_CHATS = [
    {
      id: 'chat_queen',
      name: 'الملكة حكاوي',
      av: '👸',
      online: true,
      unread: 1,
      messages: [
        { fromMe: false, text: 'أهلاً بك في حكاوي كوين! نورت التطبيق 👑', time: 'منذ 5 د' }
      ]
    },
    {
      id: 'chat_fawares',
      name: 'أبو الفوارس',
      av: '🦁',
      online: true,
      unread: 0,
      messages: [
        { fromMe: false, text: 'مستنيك في الغرفة الصوتية بالليل يا ملك 🎙️', time: 'منذ ساعة' }
      ]
    },
    {
      id: 'chat_support',
      name: 'إدارة حكاوي كوين',
      av: '🛡️',
      online: true,
      unread: 0,
      messages: [
        { fromMe: false, text: 'مرحباً بك، لأي استفسار أو دعم فني راسلنا هنا مباشرة ✨', time: 'أمس' }
      ]
    }
  ];

  var chatsList = [];
  var activeChatId = null;

  function getMsgUser() {
    if (window.currentUser && window.currentUser.name) return window.currentUser;
    return { id: '809764', name: 'وليد', av: '👑' };
  }

  function loadMessagesState() {
    try {
      var raw = localStorage.getItem(MESSAGES_STORAGE_KEY);
      if (raw) {
        var parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length) {
          chatsList = parsed;
          return;
        }
      }
    } catch (e) {}
    chatsList = JSON.parse(JSON.stringify(DEFAULT_CHATS));
    saveMessagesState();
  }

  function saveMessagesState() {
    try {
      localStorage.setItem(MESSAGES_STORAGE_KEY, JSON.stringify(chatsList));
    } catch (e) {}
  }

  function esc(s) {
    return String(s || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  window.initMessages = function () {
    try {
      var sec = document.getElementById('tab-messages');
      if (!sec) return;
      if (!chatsList.length) loadMessagesState();

      if (activeChatId) {
        var chat = chatsList.find(function (c) { return c.id === activeChatId; });
        if (chat) {
          renderChatThread(sec, chat);
          return;
        }
        activeChatId = null;
      }

      sec.innerHTML = `
        <div class="space-y-2.5">
          <div class="royal-card rounded-2xl p-3 flex items-center justify-between">
            <span class="text-xs font-black text-[#FFD700]">💬 الرسائل والمحادثات الخاصة</span>
            <button type="button" onclick="startNewPrivateChat()" class="px-2.5 py-1 rounded-xl gold-gradient text-[#1A0833] text-[10px] font-black">+ محادثة</button>
          </div>

          <div class="space-y-2">
            ${chatsList.map(function (c) {
              var lastMsg = c.messages && c.messages.length ? c.messages[c.messages.length - 1].text : 'ابدأ المحادثة الآن';
              return `
                <div onclick="openPrivateChat('${esc(c.id)}')" class="royal-card rounded-2xl p-3 flex items-center justify-between gap-2.5 cursor-pointer active:scale-[0.99] transition">
                  <div class="flex items-center gap-2.5 min-w-0">
                    <div class="relative w-11 h-11 rounded-full bg-[#2A0D4E] border border-[#FFD700]/50 flex items-center justify-center text-xl shrink-0">
                      ${esc(c.av || '👤')}
                      ${c.online ? '<span class="absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full bg-green-400 border border-[#140526]"></span>' : ''}
                    </div>
                    <div class="min-w-0">
                      <h4 class="text-xs font-black text-white truncate">${esc(c.name)}</h4>
                      <p class="text-[11px] text-purple-300/80 truncate mt-0.5">${esc(lastMsg)}</p>
                    </div>
                  </div>
                  ${c.unread ? `<span class="px-2 py-0.5 rounded-full gold-gradient text-[#1A0833] text-[10px] font-black shrink-0">${c.unread}</span>` : '<span class="text-[10px] text-purple-300/60 shrink-0">فتح</span>'}
                </div>
              `;
            }).join('')}
          </div>
        </div>
      `;
    } catch (err) {
      console.error('initMessages error:', err);
    }
  };

  function renderChatThread(sec, chat) {
    var msgs = Array.isArray(chat.messages) ? chat.messages : [];
    sec.innerHTML = `
      <div class="royal-card rounded-2xl overflow-hidden flex flex-col h-[74dvh]">
        <div class="px-3 py-2.5 bg-[#1B0736] border-b border-[#FFD700]/25 flex items-center justify-between shrink-0">
          <div class="flex items-center gap-2">
            <button type="button" onclick="closePrivateChat()" class="w-7 h-7 rounded-full bg-white/10 text-xs font-bold text-white">→</button>
            <span class="text-xl">${esc(chat.av || '👤')}</span>
            <div>
              <h4 class="text-xs font-black text-white">${esc(chat.name)}</h4>
              <p class="text-[9px] text-green-400">● متصل الآن</p>
            </div>
          </div>
        </div>

        <div id="private-chat-scroll" class="flex-1 overflow-y-auto p-3 space-y-2">
          ${msgs.map(function (m) {
            return `
              <div class="flex ${m.fromMe ? 'justify-start' : 'justify-end'}">
                <div class="max-w-[80%] rounded-2xl px-3 py-2 text-xs ${m.fromMe ? 'gold-gradient text-[#1A0833] font-bold' : 'bg-[#280B4B] text-white border border-purple-400/20'}">
                  <p class="break-words">${esc(m.text)}</p>
                  <span class="block text-[9px] opacity-70 mt-0.5 text-left">${esc(m.time || 'الآن')}</span>
                </div>
              </div>
            `;
          }).join('')}
        </div>

        <form onsubmit="sendPrivateMessage(event, '${esc(chat.id)}')" class="p-2.5 bg-[#140526] border-t border-purple-500/20 flex gap-1.5 shrink-0">
          <input id="private-msg-inp" type="text" placeholder="اكتب رسالتك..." class="flex-1 bg-[#210840] border border-[#FFD700]/35 rounded-full px-3 py-1.5 text-xs text-white outline-none" />
          <button type="submit" class="px-3.5 py-1.5 rounded-full gold-gradient text-[#1A0833] text-xs font-black">إرسال</button>
        </form>
      </div>
    `;
    var box = document.getElementById('private-chat-scroll');
    if (box) box.scrollTop = box.scrollHeight;
  }

  window.openPrivateChat = function (id) {
    var chat = chatsList.find(function (c) { return c.id === id; });
    if (!chat) return;
    chat.unread = 0;
    activeChatId = id;
    saveMessagesState();
    window.initMessages();
  };

  window.closePrivateChat = function () {
    activeChatId = null;
    window.initMessages();
  };

  window.startNewPrivateChat = function () {
    var name = prompt('اكتب اسم الشخص الذي تريد مراسلته:');
    if (!name || !name.trim()) return;
    var newChat = {
      id: 'chat_' + Date.now(),
      name: name.trim(),
      av: '👑',
      online: true,
      unread: 0,
      messages: []
    };
    chatsList.unshift(newChat);
    activeChatId = newChat.id;
    saveMessagesState();
    window.initMessages();
  };

  window.sendPrivateMessage = function (e, id) {
    e.preventDefault();
    var inp = document.getElementById('private-msg-inp');
    var chat = chatsList.find(function (c) { return c.id === id; });
    if (!inp || !chat) return;
    var txt = inp.value.trim();
    if (!txt) return;

    chat.messages.push({ fromMe: true, text: txt, time: 'الآن' });
    saveMessagesState();
    window.initMessages();
  };

  window.initMessages();
  document.addEventListener('DOMContentLoaded', window.initMessages);
})();
