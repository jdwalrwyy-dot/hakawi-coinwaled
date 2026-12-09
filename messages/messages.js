(function () {
  var MSG_KEY = 'hikawi_queen_msgs_v3';
  var STORIES_KEY = 'hikawi_queen_stories_v1';
  var TWENTY_FOUR_HOURS = 24 * 60 * 60 * 1000;

  var FIREBASE_CONFIG = {
    apiKey: "AIzaSyD-gSaq6GIuHeVUO-ZVLT3qBO-zPMouRtU",
    authDomain: "waled-8d03c.firebaseapp.com",
    projectId: "waled-8d03c",
    storageBucket: "waled-8d03c.firebasestorage.app",
    messagingSenderId: "687999441241",
    appId: "1:687999441241:web:9d3f1ff22720a91a63d448",
    measurementId: "G-W1F3F7T39J"
  };

  var STORY_THEMES = [
    { id: 'gold', name: 'ذهبي ملكي', cls: 'bg-gradient-to-br from-[#6B4408] via-[#2B1803] to-[#120802]' },
    { id: 'purple', name: 'أرجواني', cls: 'bg-gradient-to-br from-[#4A148C] via-[#1D0738] to-[#0D031A]' },
    { id: 'crimson', name: 'أحمر مخملي', cls: 'bg-gradient-to-br from-[#881337] via-[#3B0719] to-[#140208]' },
    { id: 'emerald', name: 'زمردي', cls: 'bg-gradient-to-br from-[#065F46] via-[#052E24] to-[#02120E]' },
    { id: 'blue', name: 'أزرق ليلي', cls: 'bg-gradient-to-br from-[#1E3A8A] via-[#0F172A] to-[#050814]' }
  ];

  var DEFAULT_CHATS = [
    {
      id: 'c1',
      type: 'direct',
      targetId: '111',
      name: 'الملكة حكاوي',
      av: '👸',
      members: ['الملكة حكاوي'],
      updatedAt: Date.now() - 60000,
      messages: [
        { id: 'm1', senderId: '111', senderName: 'الملكة حكاوي', senderAv: '👸', text: 'أهلاً بك في حكاوي كوين 👑', createdAt: Date.now() - 60000 }
      ]
    },
    {
      id: 'c2',
      type: 'direct',
      targetId: '1002',
      name: 'أبو الفوارس',
      av: '🦁',
      members: ['أبو الفوارس'],
      updatedAt: Date.now() - 600000,
      messages: [
        { id: 'm2', senderId: '1002', senderName: 'أبو الفوارس', senderAv: '🦁', text: 'منور الدنيا يا وليد 🔥', createdAt: Date.now() - 600000 }
      ]
    }
  ];

  var db = null;
  var chats = [];
  var stories = [];
  var activeChat = null;
  var observerReady = false;
  var chatsUnsub = null;
  var storiesUnsub = null;
  var activeMsgsUnsub = null;
  var activeStoryView = null;
  var storyProgressTimer = null;
  var activeCall = null;
  var callTickTimer = null;
  var selectedStoryTheme = 0;

  function initFirestore() {
    if (db) return db;
    try {
      if (typeof firebase !== 'undefined') {
        if (!firebase.apps || !firebase.apps.length) {
          firebase.initializeApp(FIREBASE_CONFIG);
        }
        db = firebase.firestore();
      }
    } catch (e) {
      console.error('Messages Firestore init error:', e);
    }
    return db;
  }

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

  window.openMessageUserCard = function (userId, name, av) {
    var cleanId = String(userId || '').trim();
    if (!cleanId) return;
    if (typeof window.openInspectedUserCard === 'function') {
      window.openInspectedUserCard({
        id: cleanId,
        name: name || ('عضو ' + cleanId),
        av: av || '👤',
        bio: 'عضو في حكاوي كوين ✨'
      });
    }
  };

  function formatTime(ts) {
    if (!ts) return 'الآن';
    var diff = Math.max(0, Date.now() - Number(ts));
    var mins = Math.floor(diff / 60000);
    if (mins < 1) return 'الآن';
    if (mins < 60) return 'منذ ' + mins + ' د';
    var hrs = Math.floor(mins / 60);
    if (hrs < 24) return 'منذ ' + hrs + ' س';
    return 'أمس';
  }

  function formatRemainingHours(expiresAt) {
    var rem = Math.max(0, Number(expiresAt || 0) - Date.now());
    var hrs = Math.ceil(rem / (60 * 60 * 1000));
    return hrs > 1 ? 'متبقي ' + hrs + ' س' : 'ينتهي قريباً';
  }

  function filterActiveStories(list) {
    var now = Date.now();
    return (Array.isArray(list) ? list : []).filter(function (st) {
      return st && Number(st.expiresAt || 0) > now;
    }).sort(function (a, b) {
      return Number(b.createdAt || 0) - Number(a.createdAt || 0);
    });
  }

  function loadLocalData() {
    try {
      var rawC = localStorage.getItem(MSG_KEY);
      if (rawC) {
        var pc = JSON.parse(rawC);
        if (Array.isArray(pc) && pc.length) chats = pc;
      }
    } catch (e) {}
    if (!chats.length) chats = JSON.parse(JSON.stringify(DEFAULT_CHATS));

    try {
      var rawS = localStorage.getItem(STORIES_KEY);
      if (rawS) {
        stories = filterActiveStories(JSON.parse(rawS));
      }
    } catch (e) {}
  }

  function saveLocalData() {
    try {
      localStorage.setItem(MSG_KEY, JSON.stringify(chats));
      stories = filterActiveStories(stories);
      localStorage.setItem(STORIES_KEY, JSON.stringify(stories));
    } catch (e) {}
  }

  function syncChatMetaToFirestore(chatObj) {
    var firestore = initFirestore();
    if (!firestore || !chatObj || !chatObj.id) return;
    firestore.collection('direct_chats').doc(String(chatObj.id)).set({
      id: String(chatObj.id),
      type: chatObj.type || 'direct',
      targetId: String(chatObj.targetId || ''),
      name: chatObj.name || 'محادثة',
      av: chatObj.av || (chatObj.type === 'group' ? '👥' : '👤'),
      members: Array.isArray(chatObj.members) ? chatObj.members : [],
      lastMessage: chatObj.lastMessage || '',
      updatedAt: Number(chatObj.updatedAt || Date.now())
    }, { merge: true }).catch(function (err) {
      console.error('Sync chat meta error:', err);
    });
  }

  function subscribeFirestoreStreams() {
    var firestore = initFirestore();
    if (!firestore) return;

    if (!chatsUnsub) {
      chatsUnsub = firestore.collection('direct_chats').onSnapshot(function (snap) {
        if (snap.empty) {
          chats.forEach(function (c) {
            c.lastMessage = c.messages && c.messages.length ? c.messages[c.messages.length - 1].text : '';
            syncChatMetaToFirestore(c);
          });
          return;
        }

        var remoteList = [];
        snap.forEach(function (doc) {
          var d = doc.data();
          if (!d || !d.id) return;
          var existing = chats.find(function (x) { return x.id === d.id; });
          remoteList.push({
            id: d.id,
            type: d.type || 'direct',
            targetId: d.targetId || (existing && existing.targetId) || '',
            name: d.name || 'محادثة',
            av: d.av || (d.type === 'group' ? '👥' : '👤'),
            members: Array.isArray(d.members) ? d.members : [],
            lastMessage: d.lastMessage || '',
            updatedAt: Number(d.updatedAt || Date.now()),
            messages: existing && Array.isArray(existing.messages) ? existing.messages : (d.lastMessage ? [{ id: 'last_' + d.id, senderName: '', text: d.lastMessage, createdAt: d.updatedAt }] : [])
          });
        });

        remoteList.sort(function (a, b) {
          return Number(b.updatedAt || 0) - Number(a.updatedAt || 0);
        });

        chats = remoteList;
        saveLocalData();
        if (!activeChat) window.initMessages();
      }, function (err) {
        console.error('Chats snapshot error:', err);
      });
    }

    if (!storiesUnsub) {
      storiesUnsub = firestore.collection('stories').onSnapshot(function (snap) {
        var now = Date.now();
        var activeList = [];
        snap.forEach(function (doc) {
          var s = doc.data();
          if (!s || !s.id) return;
          if (Number(s.expiresAt || 0) > now) {
            activeList.push(s);
          } else {
            firestore.collection('stories').doc(String(s.id)).delete().catch(function () {});
          }
        });
        stories = filterActiveStories(activeList);
        saveLocalData();
        if (!activeChat) window.initMessages();
      }, function (err) {
        console.error('Stories snapshot error:', err);
      });
    }
  }

  function subscribeActiveChatMessages(chatId) {
    if (activeMsgsUnsub) {
      activeMsgsUnsub();
      activeMsgsUnsub = null;
    }
    var firestore = initFirestore();
    if (!firestore || !chatId) return;

    activeMsgsUnsub = firestore.collection('direct_chats')
      .doc(String(chatId))
      .collection('messages')
      .orderBy('createdAt', 'asc')
      .limitToLast(60)
      .onSnapshot(function (snap) {
        var ch = chats.find(function (x) { return x.id === chatId; });
        if (!ch) return;
        var list = [];
        snap.forEach(function (doc) {
          var m = doc.data();
          if (m) list.push(Object.assign({ id: doc.id }, m));
        });
        if (list.length) {
          ch.messages = list;
          saveLocalData();
          if (activeChat === chatId) renderActiveChatMessagesOnly(ch);
        }
      }, function (err) {
        console.error('Chat messages listener error:', err);
      });
  }

  function ensureOverlays() {
    var box = document.getElementById('modals-container');
    if (!box) {
      box = document.createElement('div');
      box.id = 'modals-container';
      document.body.appendChild(box);
    }

    if (!document.getElementById('story-create-modal')) {
      var stModal = document.createElement('div');
      stModal.id = 'story-create-modal';
      stModal.className = 'hidden fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4';
      stModal.innerHTML = `
        <div class="royal-card w-full max-w-sm rounded-3xl p-4 space-y-3 border border-[#FFD700]/60">
          <div class="flex items-center justify-between border-b border-purple-500/25 pb-2">
            <h3 class="text-sm font-black text-[#FFD700]">✨ نشر حالة جديدة (24 ساعة)</h3>
            <button type="button" onclick="closeStoryCreator()" class="w-7 h-7 rounded-full bg-white/10 text-xs font-bold">✕</button>
          </div>
          <div id="story-preview-box" class="h-36 rounded-2xl p-4 flex items-center justify-center text-center border border-[#FFD700]/40 ${STORY_THEMES[0].cls}">
            <p id="story-preview-txt" class="text-sm font-black text-white leading-6">اكتب حالتك هنا لتظهر لأصدقائك لمدة 24 ساعة ✨</p>
          </div>
          <input id="story-text-inp" oninput="updateStoryPreview()" type="text" maxlength="140" placeholder="بماذا تفكر يا ملك؟..." class="w-full bg-[#140426] border border-[#FFD700]/40 rounded-xl px-3 py-2 text-xs text-white outline-none" />
          <div class="flex items-center justify-center gap-2" id="story-themes-bar">
            ${STORY_THEMES.map(function (t, i) {
              return `<button type="button" onclick="pickStoryTheme(${i})" class="w-7 h-7 rounded-full border-2 ${i === 0 ? 'border-[#FFD700] scale-110' : 'border-white/30'} ${t.cls}"></button>`;
            }).join('')}
          </div>
          <button type="button" onclick="publishNewStory()" class="w-full py-2.5 rounded-xl gold-gradient text-[#1A0833] text-xs font-black">نشر الحالة الآن 🚀</button>
        </div>
      `;
      box.appendChild(stModal);
    }

    if (!document.getElementById('story-viewer-modal')) {
      var viewModal = document.createElement('div');
      viewModal.id = 'story-viewer-modal';
      viewModal.className = 'hidden fixed inset-0 z-50 bg-black/95 flex items-center justify-center p-4';
      viewModal.innerHTML = `
        <div id="story-viewer-card" class="w-full max-w-sm h-[75dvh] rounded-3xl p-4 flex flex-col justify-between border border-[#FFD700]/60 relative overflow-hidden">
          <div class="space-y-2">
            <div class="w-full h-1 bg-white/20 rounded-full overflow-hidden">
              <div id="story-progress-bar" class="h-full bg-[#FFD700] w-0 transition-all duration-100"></div>
            </div>
            <div class="flex items-center justify-between">
              <div id="sv-user-trigger" class="flex items-center gap-2 cursor-pointer">
                <span id="sv-av" class="text-2xl">👑</span>
                <div>
                  <h4 id="sv-name" class="text-xs font-black text-white"></h4>
                  <p id="sv-time" class="text-[10px] text-[#FFD700]"></p>
                </div>
              </div>
              <button type="button" onclick="closeStoryViewer()" class="w-7 h-7 rounded-full bg-black/40 text-white text-xs font-bold">✕</button>
            </div>
          </div>
          <div class="flex-1 flex items-center justify-center px-3 text-center">
            <p id="sv-text" class="text-lg font-black text-white leading-8"></p>
          </div>
          <div class="text-center text-[10px] text-white/75">تختفي الحالة تلقائياً بعد 24 ساعة من النشر ⏳</div>
        </div>
      `;
      box.appendChild(viewModal);
    }

    if (!document.getElementById('group-create-modal')) {
      var grpModal = document.createElement('div');
      grpModal.id = 'group-create-modal';
      grpModal.className = 'hidden fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4';
      grpModal.innerHTML = `
        <div class="royal-card w-full max-w-sm rounded-3xl p-4 space-y-3 border border-[#FFD700]/60">
          <div class="flex items-center justify-between border-b border-purple-500/25 pb-2">
            <h3 class="text-sm font-black text-[#FFD700]">👥 إنشاء مجموعة (جروب)</h3>
            <button type="button" onclick="closeGroupCreator()" class="w-7 h-7 rounded-full bg-white/10 text-xs font-bold">✕</button>
          </div>
          <div>
            <label class="block text-[11px] font-bold text-[#FFD700] mb-1">اسم المجموعة:</label>
            <input id="grp-name-inp" type="text" placeholder="مثال: شلة حكاوي كوين..." class="w-full bg-[#140426] border border-[#FFD700]/40 rounded-xl px-3 py-2 text-xs text-white outline-none" />
          </div>
          <div>
            <label class="block text-[11px] font-bold text-[#FFD700] mb-1">الأعضاء (افصل بينهم بفاصلة):</label>
            <input id="grp-members-inp" type="text" placeholder="مثال: الملكة حكاوي، أبو الفوارس، كابتن مصر" class="w-full bg-[#140426] border border-purple-500/40 rounded-xl px-3 py-2 text-xs text-white outline-none" />
          </div>
          <button type="button" onclick="createNewGroupChat()" class="w-full py-2.5 rounded-xl gold-gradient text-[#1A0833] text-xs font-black">إنشاء الجروب الآن 🚀</button>
        </div>
      `;
      box.appendChild(grpModal);
    }

    if (!document.getElementById('voice-call-modal')) {
      var callModal = document.createElement('div');
      callModal.id = 'voice-call-modal';
      callModal.className = 'hidden fixed inset-0 z-50 bg-gradient-to-b from-[#250949] via-[#130426] to-[#080212] flex flex-col items-center justify-between p-6';
      callModal.innerHTML = `
        <div class="text-center mt-6 space-y-1">
          <span id="call-badge" class="px-3 py-1 rounded-full bg-[#FFD700]/20 border border-[#FFD700]/50 text-[#FFD700] text-[10px] font-black">📞 مكالمة صوتية</span>
          <p id="call-status" class="text-xs text-purple-200 pt-2">جاري الاتصال...</p>
        </div>
        <div class="flex flex-col items-center space-y-3">
          <div id="call-av" class="w-24 h-24 rounded-full bg-[#2E0E57] border-2 border-[#FFD700] flex items-center justify-center text-5xl shadow-2xl animate-pulse">👑</div>
          <h3 id="call-target-name" class="text-lg font-black text-white"></h3>
          <p id="call-timer" class="text-sm font-black text-[#FFD700]">00:00</p>
        </div>
        <div class="flex items-center gap-4 mb-6">
          <button type="button" id="call-mute-btn" onclick="toggleCallMute()" class="w-12 h-12 rounded-full bg-white/15 border border-white/20 text-lg">🎙️</button>
          <button type="button" onclick="endVoiceCall()" class="w-14 h-14 rounded-full bg-red-600 text-white text-xl font-black shadow-lg">📵</button>
          <button type="button" id="call-spk-btn" onclick="toggleCallSpeaker()" class="w-12 h-12 rounded-full bg-white/15 border border-white/20 text-lg">🔊</button>
        </div>
      `;
      box.appendChild(callModal);
    }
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

  function renderActiveChatMessagesOnly(ch) {
    var box = document.getElementById('dm-messages-box');
    if (!box || !ch) return;
    var u = getUser();
    box.innerHTML = (ch.messages || []).map(function (m) {
      var isMe = m.me !== undefined ? !!m.me : String(m.senderId) === String(u.id);
      if (m.type === 'call') {
        return `<div class="text-center"><span class="inline-block px-3 py-1 rounded-full bg-white/10 border border-[#FFD700]/30 text-[10px] text-[#FFD700]">📞 ${esc(m.text)}</span></div>`;
      }
      var senderBtn = (!isMe && m.senderId)
        ? `<button type="button" onclick="openMessageUserCard('${esc(m.senderId)}','${esc(m.senderName || 'عضو')}','${esc(m.senderAv || '👤')}')" class="text-[9px] text-[#FFD700] mb-0.5 px-1 underline">${esc(m.senderName || 'عضو')}</button>`
        : '';
      return `
        <div class="flex flex-col ${isMe ? 'items-start' : 'items-end'}">
          ${senderBtn}
          <div class="max-w-[80%] rounded-2xl px-3 py-1.5 text-xs ${isMe ? 'gold-gradient text-[#1A0833] font-bold' : 'bg-[#280B4B] text-white'}">
            ${esc(m.text)}
          </div>
          <span class="text-[9px] text-purple-300/70 mt-0.5 px-1">${esc(m.time || formatTime(m.createdAt))}</span>
        </div>
      `;
    }).join('');
    box.scrollTop = box.scrollHeight;
  }

  function renderStoriesStripHTML() {
    var u = getUser();
    stories = filterActiveStories(stories);
    return `
      <div class="royal-card rounded-2xl p-2.5 space-y-2">
        <div class="flex items-center justify-between">
          <span class="text-[11px] font-black text-[#FFD700]">⭕ الحالات (24 ساعة)</span>
          <span class="text-[9px] text-purple-300">${stories.length} حالة نشطة</span>
        </div>
        <div class="flex items-center gap-2.5 overflow-x-auto pb-1">
          <button type="button" onclick="openStoryCreator()" class="flex flex-col items-center shrink-0 space-y-1">
            <div class="w-12 h-12 rounded-full bg-[#260B47] border-2 border-dashed border-[#FFD700] flex items-center justify-center text-lg font-black text-[#FFD700]">+</div>
            <span class="text-[9px] font-bold text-white max-w-[56px] truncate">حالتك</span>
          </button>
          ${stories.map(function (st) {
            var isMine = String(st.userId) === String(u.id);
            return `
              <button type="button" onclick="openStoryViewer('${esc(st.id)}')" class="flex flex-col items-center shrink-0 space-y-1">
                <div class="w-12 h-12 rounded-full p-0.5 bg-gradient-to-tr from-[#FFD700] via-[#F5B82E] to-[#B026FF]">
                  <div class="w-full h-full rounded-full bg-[#1C0738] flex items-center justify-center text-xl">${esc(st.av || '👑')}</div>
                </div>
                <span class="text-[9px] font-bold text-purple-100 max-w-[56px] truncate">${isMine ? 'حالتي' : esc(st.userName)}</span>
              </button>
            `;
          }).join('')}
        </div>
      </div>
    `;
  }

  window.initMessages = function () {
    try {
      var sec = document.getElementById('tab-messages');
      if (!sec) return;
      if (!chats.length) loadLocalData();
      stories = filterActiveStories(stories);
      ensureOverlays();
      subscribeFirestoreStreams();
      attachObserver();

      if (activeChat) {
        var ch = chats.find(function (x) { return x.id === activeChat; });
        if (ch) {
          var isGroup = ch.type === 'group';
          var subtitle = isGroup
            ? 'مجموعة • ' + ((ch.members && ch.members.length) || 2) + ' أعضاء'
            : 'متصل الآن • محادثة خاصة';

          sec.innerHTML = `
            <div class="royal-card rounded-2xl overflow-hidden flex flex-col h-[72dvh]">
              <div class="px-3 py-2 bg-[#1B0736] border-b border-[#FFD700]/25 flex items-center justify-between gap-2">
                <div class="flex items-center gap-2 min-w-0">
                  <button type="button" onclick="backToChats()" class="px-2 py-1 rounded-lg bg-white/10 text-xs font-bold shrink-0">→</button>
                  <div onclick="${!isGroup && ch.targetId ? `openMessageUserCard('${esc(ch.targetId)}','${esc(ch.name)}','${esc(ch.av || '👤')}');` : ''}" class="flex items-center gap-2 min-w-0 ${!isGroup && ch.targetId ? 'cursor-pointer' : ''}">
                    <span class="text-xl shrink-0">${esc(ch.av || (isGroup ? '👥' : '👤'))}</span>
                    <div class="min-w-0">
                      <h4 class="text-xs font-black text-white truncate">${esc(ch.name)}</h4>
                      <p class="text-[9px] text-purple-300 truncate">${esc(subtitle)}</p>
                    </div>
                  </div>
                </div>
                <button type="button" onclick="startVoiceCall('${esc(ch.id)}')" class="px-2.5 py-1.5 rounded-full bg-emerald-600/90 border border-emerald-300/40 text-white text-[10px] font-black shrink-0 shadow">
                  📞 اتصال صوتي
                </button>
              </div>
              <div id="dm-messages-box" class="flex-1 overflow-y-auto p-3 space-y-2"></div>
              <form onsubmit="sendDirectMsg(event,'${esc(ch.id)}')" class="p-2 bg-[#140526] flex gap-1.5 border-t border-purple-500/20">
                <input id="dm-inp" type="text" placeholder="اكتب رسالة..." class="flex-1 bg-[#210840] border border-[#FFD700]/35 rounded-full px-3 py-1.5 text-xs text-white outline-none" />
                <button type="submit" class="px-3.5 py-1.5 rounded-full gold-gradient text-[#1A0833] text-xs font-black">إرسال</button>
              </form>
            </div>
          `;
          renderActiveChatMessagesOnly(ch);
          return;
        }
        activeChat = null;
      }

      sec.innerHTML = `
        <div class="space-y-2.5">
          ${renderStoriesStripHTML()}

          <div class="royal-card rounded-2xl p-3 flex items-center justify-between gap-2">
            <span class="text-xs font-black text-[#FFD700]">💬 الرسائل والمجموعات</span>
            <div class="flex items-center gap-1.5">
              <button type="button" onclick="openGroupCreator()" class="px-2.5 py-1 rounded-xl bg-[#2B0E52] border border-[#FFD700]/50 text-[#FFD700] text-[10px] font-black">+ جروب</button>
              <button type="button" onclick="newDirectChat()" class="px-2.5 py-1 rounded-xl gold-gradient text-[#1A0833] text-[10px] font-black">+ محادثة</button>
            </div>
          </div>

          ${chats.map(function (c) {
            var isGroup = c.type === 'group';
            var last = c.messages && c.messages.length
              ? c.messages[c.messages.length - 1].text
              : (c.lastMessage || 'ابدأ الدردشة الآن');
            return `
              <div onclick="openDirectChat('${esc(c.id)}')" class="royal-card rounded-2xl p-3 flex items-center justify-between gap-2 cursor-pointer active:scale-[0.99] transition">
                <div class="flex items-center gap-2.5 min-w-0">
                  <div onclick="${!isGroup && c.targetId ? `event.stopPropagation(); openMessageUserCard('${esc(c.targetId)}','${esc(c.name)}','${esc(c.av || '👤')}');` : ''}" class="w-10 h-10 rounded-full bg-[#280B4B] border border-[#FFD700]/40 flex items-center justify-center text-xl shrink-0 ${!isGroup && c.targetId ? 'hover:border-[#FFD700]' : ''}">
                    ${esc(c.av || (isGroup ? '👥' : '👤'))}
                  </div>
                  <div class="min-w-0">
                    <div class="flex items-center gap-1.5">
                      <h4 class="text-xs font-black text-white truncate">${esc(c.name)}</h4>
                      ${isGroup ? `<span class="px-1.5 py-0.2 rounded bg-purple-600/50 text-[8px] font-bold text-[#FFD700]">جروب</span>` : ''}
                    </div>
                    <p class="text-[10px] text-purple-300 truncate">${esc(last)}</p>
                  </div>
                </div>
                <div class="flex items-center gap-1.5 shrink-0" onclick="event.stopPropagation()">
                  <button type="button" onclick="startVoiceCall('${esc(c.id)}')" title="مكالمة صوتية" class="w-8 h-8 rounded-full bg-emerald-600/25 border border-emerald-400/40 text-emerald-300 text-xs flex items-center justify-center">📞</button>
                  <button type="button" onclick="openDirectChat('${esc(c.id)}')" class="px-2.5 py-1 rounded-lg bg-white/10 text-[10px] text-[#FFD700] font-bold">فتح</button>
                </div>
              </div>
            `;
          }).join('')}
        </div>
      `;
    } catch (e) {
      console.error('initMessages:', e);
    }
  };

  window.openDirectChat = function (id) {
    activeChat = id;
    subscribeActiveChatMessages(id);
    window.initMessages();
  };

  window.backToChats = function () {
    if (activeMsgsUnsub) {
      activeMsgsUnsub();
      activeMsgsUnsub = null;
    }
    activeChat = null;
    window.initMessages();
  };

  window.newDirectChat = function () {
    var name = prompt('اكتب اسم الشخص لبدء محادثة خاصة:');
    if (!name || !name.trim()) return;
    var u = getUser();
    var cleanName = name.trim();
    var nc = {
      id: 'c_' + Date.now(),
      type: 'direct',
      targetId: String(Date.now()).slice(-6),
      name: cleanName,
      av: '👑',
      members: [u.name, cleanName],
      lastMessage: '',
      updatedAt: Date.now(),
      messages: []
    };
    chats.unshift(nc);
    saveLocalData();
    syncChatMetaToFirestore(nc);
    window.openDirectChat(nc.id);
  };

  window.openGroupCreator = function () {
    ensureOverlays();
    var m = document.getElementById('group-create-modal');
    if (m) m.classList.remove('hidden');
  };

  window.closeGroupCreator = function () {
    var m = document.getElementById('group-create-modal');
    if (m) m.classList.add('hidden');
  };

  window.createNewGroupChat = function () {
    var nameInp = document.getElementById('grp-name-inp');
    var memInp = document.getElementById('grp-members-inp');
    var grpName = nameInp ? nameInp.value.trim() : '';
    if (!grpName) return alert('اكتب اسم المجموعة أولاً');

    var u = getUser();
    var extraMembers = memInp && memInp.value.trim()
      ? memInp.value.split(/[,،]/).map(function (x) { return x.trim(); }).filter(Boolean)
      : [];
    var members = [u.name].concat(extraMembers);

    var welcomeMsg = {
      id: 'm_' + Date.now(),
      senderId: String(u.id),
      senderName: u.name,
      senderAv: u.av || '👑',
      text: 'أنشأ ' + u.name + ' المجموعة (' + members.join('، ') + ') 🎉',
      createdAt: Date.now()
    };

    var grp = {
      id: 'grp_' + Date.now(),
      type: 'group',
      name: grpName,
      av: '👥',
      members: members,
      lastMessage: welcomeMsg.text,
      updatedAt: Date.now(),
      messages: [welcomeMsg]
    };

    chats.unshift(grp);
    saveLocalData();
    syncChatMetaToFirestore(grp);

    var firestore = initFirestore();
    if (firestore) {
      firestore.collection('direct_chats').doc(grp.id).collection('messages').add(welcomeMsg).catch(function () {});
    }

    if (nameInp) nameInp.value = '';
    if (memInp) memInp.value = '';
    window.closeGroupCreator();
    window.openDirectChat(grp.id);
  };

  window.sendDirectMsg = function (e, id) {
    e.preventDefault();
    var inp = document.getElementById('dm-inp');
    var ch = chats.find(function (x) { return x.id === id; });
    if (!inp || !ch || !inp.value.trim()) return;

    var u = getUser();
    var txt = inp.value.trim();
    var msgObj = {
      id: 'm_' + Date.now(),
      senderId: String(u.id),
      senderName: u.name,
      senderAv: u.av || '👑',
      me: true,
      text: txt,
      createdAt: Date.now()
    };

    ch.messages = ch.messages || [];
    ch.messages.push(msgObj);
    ch.lastMessage = txt;
    ch.updatedAt = Date.now();
    saveLocalData();
    syncChatMetaToFirestore(ch);

    var firestore = initFirestore();
    if (firestore) {
      firestore.collection('direct_chats').doc(String(ch.id)).collection('messages').add({
        senderId: String(u.id),
        senderName: u.name,
        senderAv: u.av || '👑',
        text: txt,
        createdAt: Date.now()
      }).catch(function (err) {
        console.error('Send direct msg error:', err);
      });
    }

    inp.value = '';
    renderActiveChatMessagesOnly(ch);
  };

  window.openStoryCreator = function () {
    ensureOverlays();
    selectedStoryTheme = 0;
    var inp = document.getElementById('story-text-inp');
    if (inp) inp.value = '';
    window.pickStoryTheme(0);
    window.updateStoryPreview();
    var m = document.getElementById('story-create-modal');
    if (m) m.classList.remove('hidden');
  };

  window.closeStoryCreator = function () {
    var m = document.getElementById('story-create-modal');
    if (m) m.classList.add('hidden');
  };

  window.pickStoryTheme = function (idx) {
    selectedStoryTheme = idx % STORY_THEMES.length;
    var box = document.getElementById('story-preview-box');
    if (box) {
      STORY_THEMES.forEach(function (t) {
        t.cls.split(' ').forEach(function (c) { box.classList.remove(c); });
      });
      STORY_THEMES[selectedStoryTheme].cls.split(' ').forEach(function (c) { box.classList.add(c); });
    }
    var bar = document.getElementById('story-themes-bar');
    if (bar) {
      bar.innerHTML = STORY_THEMES.map(function (t, i) {
        return `<button type="button" onclick="pickStoryTheme(${i})" class="w-7 h-7 rounded-full border-2 ${i === selectedStoryTheme ? 'border-[#FFD700] scale-110' : 'border-white/30'} ${t.cls}"></button>`;
      }).join('');
    }
  };

  window.updateStoryPreview = function () {
    var inp = document.getElementById('story-text-inp');
    var prev = document.getElementById('story-preview-txt');
    if (!prev) return;
    var val = inp ? inp.value.trim() : '';
    prev.innerText = val || 'اكتب حالتك هنا لتظهر لأصدقائك لمدة 24 ساعة ✨';
  };

  window.publishNewStory = function () {
    var inp = document.getElementById('story-text-inp');
    var text = inp ? inp.value.trim() : '';
    if (!text) return alert('اكتب نص الحالة أولاً');

    var u = getUser();
    var now = Date.now();
    var storyObj = {
      id: 'st_' + now,
      userId: String(u.id),
      userName: u.name,
      av: u.av || '👑',
      text: text,
      themeIdx: selectedStoryTheme,
      createdAt: now,
      expiresAt: now + TWENTY_FOUR_HOURS
    };

    stories.unshift(storyObj);
    saveLocalData();

    var firestore = initFirestore();
    if (firestore) {
      firestore.collection('stories').doc(storyObj.id).set(storyObj).catch(function (err) {
        console.error('Publish story error:', err);
      });
    }

    window.closeStoryCreator();
    window.initMessages();
  };

  window.openStoryViewer = function (storyId) {
    stories = filterActiveStories(stories);
    var st = stories.find(function (x) { return x.id === storyId; });
    if (!st) {
      window.initMessages();
      return;
    }

    ensureOverlays();
    activeStoryView = st;
    var modal = document.getElementById('story-viewer-modal');
    var card = document.getElementById('story-viewer-card');
    var triggerEl = document.getElementById('sv-user-trigger');
    var avEl = document.getElementById('sv-av');
    var nameEl = document.getElementById('sv-name');
    var timeEl = document.getElementById('sv-time');
    var textEl = document.getElementById('sv-text');
    var barEl = document.getElementById('story-progress-bar');

    var th = STORY_THEMES[st.themeIdx || 0] || STORY_THEMES[0];
    if (card) {
      STORY_THEMES.forEach(function (t) {
        t.cls.split(' ').forEach(function (c) { card.classList.remove(c); });
      });
      th.cls.split(' ').forEach(function (c) { card.classList.add(c); });
    }

    if (triggerEl) {
      triggerEl.onclick = function () {
        var targetId = st.userId;
        var targetName = st.userName;
        var targetAv = st.av || '👑';
        window.closeStoryViewer();
        openMessageUserCard(targetId, targetName, targetAv);
      };
    }
    if (avEl) avEl.innerText = st.av || '👑';
    if (nameEl) nameEl.innerText = st.userName || 'عضو';
    if (timeEl) timeEl.innerText = formatTime(st.createdAt) + ' • ' + formatRemainingHours(st.expiresAt);
    if (textEl) textEl.innerText = st.text || '';
    if (modal) modal.classList.remove('hidden');

    if (storyProgressTimer) clearInterval(storyProgressTimer);
    var pct = 0;
    if (barEl) barEl.style.width = '0%';
    storyProgressTimer = setInterval(function () {
      pct += 2;
      if (barEl) barEl.style.width = pct + '%';
      if (pct >= 100) {
        window.closeStoryViewer();
      }
    }, 100);
  };

  window.closeStoryViewer = function () {
    if (storyProgressTimer) {
      clearInterval(storyProgressTimer);
      storyProgressTimer = null;
    }
    activeStoryView = null;
    var modal = document.getElementById('story-viewer-modal');
    if (modal) modal.classList.add('hidden');
  };

  window.startVoiceCall = function (chatId) {
    var ch = chats.find(function (x) { return x.id === chatId; });
    if (!ch) return;
    ensureOverlays();

    activeCall = {
      chatId: ch.id,
      name: ch.name,
      av: ch.av || (ch.type === 'group' ? '👥' : '👑'),
      isGroup: ch.type === 'group',
      muted: false,
      speaker: true,
      seconds: 0
    };

    var modal = document.getElementById('voice-call-modal');
    var badge = document.getElementById('call-badge');
    var status = document.getElementById('call-status');
    var av = document.getElementById('call-av');
    var tName = document.getElementById('call-target-name');
    var timerEl = document.getElementById('call-timer');

    if (badge) badge.innerText = activeCall.isGroup ? '📞 مكالمة جماعية (جروب)' : '📞 مكالمة صوتية خاصة';
    if (status) status.innerText = 'جاري الرنين...';
    if (av) av.innerText = activeCall.av;
    if (tName) tName.innerText = activeCall.name;
    if (timerEl) timerEl.innerText = '00:00';
    if (modal) modal.classList.remove('hidden');

    if (callTickTimer) clearInterval(callTickTimer);
    setTimeout(function () {
      if (!activeCall) return;
      if (status) status.innerText = 'متصل الآن 🟢';
      callTickTimer = setInterval(function () {
        if (!activeCall) return;
        activeCall.seconds += 1;
        var m = String(Math.floor(activeCall.seconds / 60)).padStart(2, '0');
        var s = String(activeCall.seconds % 60).padStart(2, '0');
        if (timerEl) timerEl.innerText = m + ':' + s;
      }, 1000);
    }, 1500);
  };

  window.toggleCallMute = function () {
    if (!activeCall) return;
    activeCall.muted = !activeCall.muted;
    var btn = document.getElementById('call-mute-btn');
    if (btn) btn.innerText = activeCall.muted ? '🔇' : '🎙️';
  };

  window.toggleCallSpeaker = function () {
    if (!activeCall) return;
    activeCall.speaker = !activeCall.speaker;
    var btn = document.getElementById('call-spk-btn');
    if (btn) btn.innerText = activeCall.speaker ? '🔊' : '🔈';
  };

  window.endVoiceCall = function () {
    if (callTickTimer) {
      clearInterval(callTickTimer);
      callTickTimer = null;
    }

    if (activeCall) {
      var ch = chats.find(function (x) { return x.id === activeCall.chatId; });
      var u = getUser();
      var mins = String(Math.floor(activeCall.seconds / 60)).padStart(2, '0');
      var secs = String(activeCall.seconds % 60).padStart(2, '0');
      var summary = 'مكالمة صوتية (' + mins + ':' + secs + ')';

      if (ch) {
        var callMsg = {
          id: 'call_' + Date.now(),
          type: 'call',
          senderId: String(u.id),
          senderName: u.name,
          senderAv: u.av || '👑',
          text: summary,
          createdAt: Date.now()
        };
        ch.messages = ch.messages || [];
        ch.messages.push(callMsg);
        ch.lastMessage = '📞 ' + summary;
        ch.updatedAt = Date.now();
        saveLocalData();
        syncChatMetaToFirestore(ch);

        var firestore = initFirestore();
        if (firestore) {
          firestore.collection('direct_chats').doc(String(ch.id)).collection('messages').add(callMsg).catch(function () {});
        }
      }
    }

    activeCall = null;
    var modal = document.getElementById('voice-call-modal');
    if (modal) modal.classList.add('hidden');
    window.initMessages();
  };

  window.initMessages();
  document.addEventListener('DOMContentLoaded', window.initMessages);
  setTimeout(window.initMessages, 250);
  setTimeout(window.initMessages, 800);
})();
