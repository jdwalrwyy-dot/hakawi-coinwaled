const MOMENTS_STORAGE_KEY = 'hikawi_queen_moments_v3';

const REACTIONS_LIST = [
  { key: 'like', label: 'أعجبني', emoji: '👍' },
  { key: 'love', label: 'أحببته', emoji: '🥰' },
  { key: 'heart', label: 'قلب', emoji: '❤️' },
  { key: 'sad', label: 'أحزنني', emoji: '😢' },
  { key: 'angry', label: 'أغضبني', emoji: '😡' }
];

const MOMENT_SUPPORT_GIFTS = [
  { id: 'rose', name: 'وردة', price: 20, icon: '🌹' },
  { id: 'heart', name: 'قلب', price: 50, icon: '❤️' },
  { id: 'apple', name: 'تفاحة', price: 75, icon: '🍎' },
  { id: 'crown', name: 'تاج', price: 250, icon: '👑' },
  { id: 'falcon', name: 'صقر', price: 500, icon: '🦅' },
  { id: 'car', name: 'سيارة', price: 1000, icon: '🏎️' }
];

const DEFAULT_MOMENTS = [
  {
    id: 'm_101',
    authorId: '111',
    author: 'الملكة حكاوي',
    avatar: 'welcome.png',
    time: 'منذ 15 دقيقة',
    text: 'أهلاً بكل الملوك والهوانم في ديوانية حكاوي كوين! شاركونا أخباركم وأجمل لحظاتكم اليوم 👑✨',
    image: 'welcome.png',
    likes: 18,
    liked: false,
    reaction: null,
    supportTotal: 0,
    giftsLog: [],
    ownerAlerts: [],
    shares: 4,
    comments: [
      { id: 'c_1', author: 'أبو الفوارس', text: 'منورة الديوانية يا ملكة 🌟', time: 'منذ 10 دقائق' },
      { id: 'c_2', author: 'سارة', text: 'أحلى مكان وأحلى لمة ❤️', time: 'منذ 5 دقائق' }
    ]
  },
  {
    id: 'm_102',
    authorId: '1002',
    author: 'أبو الفوارس',
    avatar: '',
    emoji: '🦁',
    time: 'منذ ساعة',
    text: 'سهرتنا الليلة غير مع الكل، مين جاهز يطلع على المايك؟ 🎙️🔥',
    image: '',
    likes: 11,
    liked: false,
    reaction: null,
    supportTotal: 0,
    giftsLog: [],
    ownerAlerts: [],
    shares: 2,
    comments: [
      { id: 'c_3', author: 'كابتن مصر', text: 'احجز لي مايك من بدري يا بطل', time: 'منذ 40 دقيقة' }
    ]
  }
];

let momentsList = [];
let pendingMomentImg = '';
let openCommentsMap = {};
let openMenuMap = {};
let openReactionsPickerId = null;
let openSupportBoxId = null;
let editingMomentId = null;
let lastGiftAlertBanner = '';
let longPressTimer = null;
let longPressTriggered = false;
let momentsObserverAttached = false;

function getActiveMomentUser() {
  if (typeof currentUser !== 'undefined' && currentUser && currentUser.name) {
    return currentUser;
  }
  return { id: '809764', name: 'وليد', av: '👑', coins: 0 };
}

function normalizeMomentAuthorId(rawId, authorName) {
  const clean = String(rawId || '').trim();
  const name = String(authorName || '').trim();
  if (clean === 'queen_main' || name === 'الملكة حكاوي') return '111';
  if (clean === 'abo_alfawares' || name === 'أبو الفوارس') return '1002';
  if (clean) return clean;
  return name ? ('u_' + name) : '111';
}

function loadMomentsState() {
  try {
    const raw = localStorage.getItem(MOMENTS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length) {
        const validKeys = REACTIONS_LIST.map(r => r.key);
        momentsList = parsed.map(item => {
          let rx = item.reaction || (item.liked ? 'like' : null);
          if (rx === 'support') rx = 'heart';
          if (rx === 'happy' || rx === 'laugh') rx = 'love';
          if (rx && !validKeys.includes(rx)) rx = 'like';
          return {
            ...item,
            authorId: normalizeMomentAuthorId(item.authorId, item.author),
            reaction: rx,
            liked: !!rx,
            supportTotal: Number(item.supportTotal || 0),
            giftsLog: Array.isArray(item.giftsLog) ? item.giftsLog : [],
            ownerAlerts: Array.isArray(item.ownerAlerts) ? item.ownerAlerts : []
          };
        });
        return;
      }
    }
  } catch (e) {}
  momentsList = JSON.parse(JSON.stringify(DEFAULT_MOMENTS));
  saveMomentsState();
}

function saveMomentsState() {
  try {
    localStorage.setItem(MOMENTS_STORAGE_KEY, JSON.stringify(momentsList));
  } catch (e) {}
}

function escapeMomentHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function openMomentAuthorCard(momentId) {
  const m = momentsList.find(x => String(x.id) === String(momentId));
  if (!m) return;
  openReactionsPickerId = null;
  openMenuMap = {};
  openSupportBoxId = null;

  const resolvedId = normalizeMomentAuthorId(m.authorId, m.author);
  const userObj = {
    id: resolvedId,
    name: String(m.author || ('عضو ' + resolvedId)),
    av: String(m.emoji || '👑'),
    photo: m.avatar && !m.avatar.endsWith('welcome.png') ? String(m.avatar) : '',
    bio: m.text ? String(m.text).slice(0, 90) : 'عضو في حكاوي كوين ✨'
  };

  if (typeof window.openInspectedUserCard === 'function') {
    window.openInspectedUserCard(userObj);
  } else {
    alert('البطاقة غير متاحة حالياً، تأكد من تحميل social-user-modal.js');
  }
}

function getReactionMeta(key) {
  return REACTIONS_LIST.find(r => r.key === key) || REACTIONS_LIST[0];
}

function attachMomentsTabObserver() {
  if (momentsObserverAttached) return;
  const sec = document.getElementById('tab-moments');
  if (!sec || typeof MutationObserver === 'undefined') return;

  const observer = new MutationObserver(() => {
    if (!sec.classList.contains('hidden')) {
      if (!momentsList.length) loadMomentsState();
      if (!document.getElementById('moments-feed')) {
        renderMomentsTab();
      }
    }
  });

  observer.observe(sec, { attributes: true, attributeFilter: ['class'] });
  momentsObserverAttached = true;
}

function initMoments() {
  try {
    loadMomentsState();
    attachMomentsTabObserver();
    renderMomentsTab();
  } catch (err) {
    if (typeof showModuleFallback === 'function') {
      showModuleFallback('moments', err);
    }
  }
}

function renderMomentsTab() {
  const sec = document.getElementById('tab-moments');
  if (!sec) return;
  const u = getActiveMomentUser();

  sec.innerHTML = `
    ${lastGiftAlertBanner ? `
      <div class="rounded-2xl px-3 py-2 bg-[#2B0C52] border border-[#FFD700] flex items-center justify-between gap-2 shadow-lg">
        <p class="text-[11px] font-black text-[#FFD700]">🔔 ${escapeMomentHtml(lastGiftAlertBanner)}</p>
        <button type="button" onclick="dismissGiftAlertBanner()" class="text-xs text-purple-200 font-bold">✕</button>
      </div>
    ` : ''}

    <div class="royal-card rounded-2xl p-3 space-y-2.5">
      <div class="flex items-center gap-2">
        <div class="w-9 h-9 rounded-full bg-[#2A0D4E] border border-[#FFD700]/60 flex items-center justify-center text-lg shrink-0 overflow-hidden">
          ${u.av && u.av.length <= 4 ? escapeMomentHtml(u.av) : `<img src="welcome.png" class="w-full h-full object-cover object-top" />`}
        </div>
        <textarea id="moment-inp" rows="2" placeholder="بماذا تفكر يا ${escapeMomentHtml(u.name)}؟" class="flex-1 bg-[#16062C] border border-[#F5B82E]/30 rounded-xl px-3 py-2 text-xs text-white placeholder-purple-300/60 outline-none resize-none"></textarea>
      </div>

      <div id="moment-img-preview-box" class="${pendingMomentImg ? '' : 'hidden'} relative rounded-xl overflow-hidden border border-[#FFD700]/40 bg-black/40">
        <img id="moment-img-preview" src="${escapeMomentHtml(pendingMomentImg)}" class="w-full max-h-52 object-cover" />
        <button type="button" onclick="clearPendingMomentImg()" class="absolute top-2 left-2 w-7 h-7 rounded-full bg-black/75 text-white text-xs font-bold flex items-center justify-center">✕</button>
      </div>

      <div class="flex items-center justify-between pt-1 border-t border-purple-500/20">
        <div class="flex items-center gap-2">
          <label class="px-2.5 py-1.5 rounded-xl bg-[#240B44] border border-[#FFD700]/30 text-[11px] font-bold text-[#FFD700] cursor-pointer active:scale-95 transition">
            🖼️ صورة
            <input type="file" accept="image/*" onchange="handleMomentImageUpload(event)" class="hidden" />
          </label>
          <button type="button" onclick="promptMomentImageUrl()" class="px-2.5 py-1.5 rounded-xl bg-[#240B44] border border-purple-400/25 text-[11px] font-bold text-purple-200 active:scale-95 transition">
            🔗 رابط صورة
          </button>
        </div>
        <button type="button" onclick="publishMoment()" class="px-4 py-1.5 rounded-xl gold-gradient text-[#1A0833] text-xs font-black gold-glow active:scale-95 transition">
          نشر
        </button>
      </div>
    </div>

    <div id="moments-feed" class="space-y-3">
      ${momentsList.map(renderSingleMomentCard).join('')}
    </div>
  `;
}

function dismissGiftAlertBanner() {
  lastGiftAlertBanner = '';
  renderMomentsTab();
}

function renderPublicGiftsFeedHtml(giftsLog) {
  if (!Array.isArray(giftsLog) || !giftsLog.length) return '';
  const recent = giftsLog.slice(-5).reverse();
  return `
    <div class="mx-3 p-2 rounded-xl bg-[#180630]/90 border border-[#FFD700]/25 space-y-1">
      <div class="text-[10px] font-black text-[#FFD700]">🏆 هدايا الدعم على المنشور (تشجيع للمنشور):</div>
      <div class="space-y-1">
        ${recent.map(entry => `
          <div class="text-[10px] text-purple-100 flex items-center justify-between gap-2 bg-black/25 rounded-lg px-2 py-1">
            <span class="truncate"><strong class="text-[#FFD700]">${escapeMomentHtml(entry.sender)}</strong> رمى ${escapeMomentHtml(entry.icon)} <strong>${escapeMomentHtml(entry.giftName)}</strong> (قيمتها 🪙 ${Number(entry.price)})</span>
            <span class="text-[9px] text-purple-300/70 shrink-0">${escapeMomentHtml(entry.time || 'الآن')}</span>
          </div>
        `).join('')}
      </div>
    </div>
  `;
}

function renderOwnerAlertsHtml(isOwner, alertsArr) {
  if (!isOwner || !Array.isArray(alertsArr) || !alertsArr.length) return '';
  const latest = alertsArr.slice(-3).reverse();
  return `
    <div class="mx-3 p-2 rounded-xl bg-[#2A0B4E]/95 border border-[#FFD700]/50 space-y-1">
      <div class="text-[10px] font-black text-[#FFD700]">🔔 إشعارات الهدايا لصاحب المنشور:</div>
      ${latest.map(al => `
        <div class="text-[10px] text-white leading-4">${escapeMomentHtml(al.message)}</div>
      `).join('')}
    </div>
  `;
}

function renderSingleMomentCard(m) {
  const u = getActiveMomentUser();
  const normalizedAuthorId = normalizeMomentAuthorId(m.authorId, m.author);
  const isOwner = normalizedAuthorId === String(u.id || '') || m.author === u.name;
  const isCommentsOpen = !!openCommentsMap[m.id];
  const isMenuOpen = !!openMenuMap[m.id];
  const isPickerOpen = openReactionsPickerId === m.id;
  const isSupportOpen = openSupportBoxId === m.id;
  const isEditing = editingMomentId === m.id;
  const commentsArr = Array.isArray(m.comments) ? m.comments : [];
  const activeReactionKey = m.reaction || (m.liked ? 'like' : null);
  const reactionMeta = activeReactionKey ? getReactionMeta(activeReactionKey) : { key: 'like', label: 'أعجبني', emoji: '🤍' };

  const avatarHtml = m.avatar
    ? `<img src="${escapeMomentHtml(m.avatar)}" class="w-10 h-10 rounded-full object-cover object-top border border-[#FFD700]/60 shrink-0" />`
    : `<div class="w-10 h-10 rounded-full bg-[#2A0D4E] border border-[#FFD700]/60 flex items-center justify-center text-xl shrink-0">${escapeMomentHtml(m.emoji || '👑')}</div>`;

  return `
    <article class="royal-card rounded-2xl overflow-visible space-y-2.5 relative">
      <div class="px-3 pt-3 flex items-center justify-between relative">
        <div class="flex items-center gap-2.5 min-w-0">
          <button type="button" onclick="openMomentAuthorCard('${escapeMomentHtml(m.id)}')" class="shrink-0 rounded-full active:scale-95 transition" title="عرض بطاقة المستخدم">
            ${avatarHtml}
          </button>
          <div class="min-w-0 text-right">
            <button type="button" onclick="openMomentAuthorCard('${escapeMomentHtml(m.id)}')" class="text-xs font-black text-white hover:text-[#FFD700] truncate block text-right">${escapeMomentHtml(m.author)}</button>
            <p class="text-[10px] text-purple-300/80">${escapeMomentHtml(m.time || 'الآن')}${m.edited ? ' • معدّل' : ''}</p>
          </div>
        </div>

        <div class="flex items-center gap-1.5 relative">
          <button
            type="button"
            onclick="toggleMomentSupport('${escapeMomentHtml(m.id)}')"
            title="دعم المنشور بهدية"
            class="px-2.5 h-8 rounded-full bg-[#2B0C52] hover:bg-[#3A116E] border border-[#FFD700]/45 text-[#FFD700] font-black text-[11px] flex items-center gap-1 active:scale-95 transition"
          >
            <span>🎁</span>
            <span>دعم</span>
          </button>

          ${isOwner ? `
            <div class="relative">
              <button type="button" onclick="toggleMomentMenu('${escapeMomentHtml(m.id)}')" class="w-8 h-8 rounded-full bg-[#240B44] hover:bg-[#341161] border border-[#FFD700]/25 text-[#FFD700] font-black text-sm flex items-center justify-center active:scale-95 transition" title="خيارات المنشور">
                •••
              </button>
              <div class="${isMenuOpen ? '' : 'hidden'} absolute left-0 top-9 z-30 w-36 rounded-2xl bg-[#1D0738] border border-[#FFD700]/45 shadow-2xl py-1 overflow-hidden">
                <button type="button" onclick="startEditMoment('${escapeMomentHtml(m.id)}')" class="w-full px-3 py-2 text-right text-xs font-bold text-white hover:bg-[#2E0D57] flex items-center gap-2">
                  <span>✏️</span>
                  <span>تعديل المنشور</span>
                </button>
                <button type="button" onclick="deleteMoment('${escapeMomentHtml(m.id)}')" class="w-full px-3 py-2 text-right text-xs font-bold text-red-300 hover:bg-red-500/15 flex items-center gap-2">
                  <span>🗑️</span>
                  <span>حذف المنشور</span>
                </button>
              </div>
            </div>
          ` : ''}
        </div>
      </div>

      ${isSupportOpen ? `
        <div class="mx-3 p-2 rounded-2xl bg-[#1A0636] border border-[#FFD700]/50 space-y-1.5 shadow-xl">
          <div class="flex items-center justify-between">
            <span class="text-[10px] font-black text-[#FFD700]">🎁 صندوق دعم المنشور (رصيدك: 🪙 ${Number(u.coins || 0).toLocaleString()})</span>
            <button type="button" onclick="toggleMomentSupport('${escapeMomentHtml(m.id)}')" class="text-[11px] text-purple-300 font-bold">✕</button>
          </div>
          <div class="grid grid-cols-3 gap-1">
            ${MOMENT_SUPPORT_GIFTS.map(g => `
              <button type="button" onclick="sendMomentGift('${escapeMomentHtml(m.id)}', '${g.id}')" class="p-1.5 rounded-xl bg-[#280A4D] hover:bg-[#370E69] border border-[#FFD700]/30 text-center active:scale-95 transition">
                <div class="text-base leading-none">${g.icon}</div>
                <div class="text-[10px] font-black text-white mt-0.5">${g.name}</div>
                <div class="text-[9px] font-bold text-[#FFD700]">🪙 ${g.price}</div>
              </button>
            `).join('')}
          </div>
        </div>
      ` : ''}

      ${isEditing ? `
        <div class="px-3 space-y-2">
          <textarea id="edit-moment-inp-${escapeMomentHtml(m.id)}" rows="3" class="w-full bg-[#140426] border border-[#FFD700]/50 rounded-xl px-3 py-2 text-xs text-white outline-none resize-none">${escapeMomentHtml(m.text || '')}</textarea>
          <div class="flex justify-end gap-2">
            <button type="button" onclick="cancelEditMoment()" class="px-3 py-1 rounded-xl bg-white/10 text-[11px] font-bold text-purple-200">إلغاء</button>
            <button type="button" onclick="saveEditMoment('${escapeMomentHtml(m.id)}')" class="px-3.5 py-1 rounded-xl gold-gradient text-[#1A0833] text-[11px] font-black">حفظ التعديل</button>
          </div>
        </div>
      ` : (m.text ? `<p class="px-3 text-xs leading-5 text-purple-50 whitespace-pre-line break-words">${escapeMomentHtml(m.text)}</p>` : '')}

      ${m.image ? `
        <div class="bg-black/40 border-y border-purple-500/20 overflow-hidden">
          <img src="${escapeMomentHtml(m.image)}" class="w-full max-h-80 object-cover" />
        </div>
      ` : ''}

      ${renderOwnerAlertsHtml(isOwner, m.ownerAlerts)}
      ${renderPublicGiftsFeedHtml(m.giftsLog)}

      <div class="px-3 flex items-center justify-between text-[11px] text-purple-300/90 pt-0.5">
        <div class="flex items-center gap-2.5">
          <span>${reactionMeta.emoji === '🤍' ? '👍' : reactionMeta.emoji} ${m.likes || 0} تفاعل</span>
          <span class="text-[#FFD700] font-bold">🎁 ${Number(m.supportTotal || 0)} هدية دعم</span>
        </div>
        <div class="flex gap-3">
          <button type="button" onclick="toggleMomentComments('${escapeMomentHtml(m.id)}')" class="hover:text-[#FFD700]">💬 ${commentsArr.length} تعليق</button>
          <span>↗️ ${m.shares || 0} مشاركة</span>
        </div>
      </div>

      <div class="px-2 py-1.5 border-t border-purple-500/20 bg-[#140526]/60 rounded-b-2xl grid grid-cols-3 gap-1 relative">
        <div class="relative flex">
          <div class="${isPickerOpen ? '' : 'hidden'} absolute bottom-11 right-0 z-40 flex items-center gap-1 bg-[#1F083D] border border-[#FFD700]/60 rounded-full px-2.5 py-1.5 shadow-2xl">
            ${REACTIONS_LIST.map(r => `
              <button type="button" onclick="selectMomentReaction('${escapeMomentHtml(m.id)}', '${r.key}')" title="${r.label}" class="px-1.5 py-1 rounded-full hover:bg-white/15 active:scale-110 transition flex flex-col items-center justify-center shrink-0">
                <span class="text-base leading-none">${r.emoji}</span>
                <span class="text-[9px] font-bold text-purple-100 mt-0.5 leading-none whitespace-nowrap">${r.label}</span>
              </button>
            `).join('')}
          </div>

          <button
            type="button"
            onpointerdown="startReactionLongPress(event, '${escapeMomentHtml(m.id)}')"
            onpointerup="endReactionLongPress(event, '${escapeMomentHtml(m.id)}')"
            onpointercancel="cancelReactionLongPress()"
            oncontextmenu="openReactionsPicker(event, '${escapeMomentHtml(m.id)}')"
            style="-webkit-touch-callout: none; touch-action: manipulation;"
            class="w-full py-1.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1 transition select-none ${activeReactionKey ? 'text-[#FFD700] bg-[#2D0E54]' : 'text-purple-200 hover:bg-white/5'}"
          >
            <span>${activeReactionKey ? reactionMeta.emoji : '🤍'}</span>
            <span>${activeReactionKey ? reactionMeta.label : 'أعجبني'}</span>
          </button>
        </div>

        <button type="button" onclick="toggleMomentComments('${escapeMomentHtml(m.id)}')" class="py-1.5 rounded-xl text-xs font-bold text-purple-200 hover:bg-white/5 flex items-center justify-center gap-1 transition">
          <span>💬</span>
          <span>تعليق</span>
        </button>

        <button type="button" onclick="shareMoment('${escapeMomentHtml(m.id)}')" class="py-1.5 rounded-xl text-xs font-bold text-purple-200 hover:bg-white/5 flex items-center justify-center gap-1 transition">
          <span>↗️</span>
          <span>مشاركة</span>
        </button>
      </div>

      <div class="${isCommentsOpen ? '' : 'hidden'} px-3 pb-3 pt-2 space-y-2 bg-[#110421]/85 rounded-b-2xl border-t border-purple-500/15">
        <div class="space-y-1.5 max-h-40 overflow-y-auto">
          ${commentsArr.length
            ? commentsArr.map(c => `
                <div class="bg-[#230945]/90 rounded-xl px-2.5 py-1.5">
                  <div class="flex items-center justify-between gap-2">
                    <span class="text-[11px] font-black text-[#FFD700]">${escapeMomentHtml(c.author)}</span>
                    <span class="text-[9px] text-purple-300/70">${escapeMomentHtml(c.time || 'الآن')}</span>
                  </div>
                  <p class="text-[11px] text-white mt-0.5 break-words">${escapeMomentHtml(c.text)}</p>
                </div>
              `).join('')
            : `<p class="text-[11px] text-purple-300/70 text-center py-1">لا توجد تعليقات بعد، كن أول من يعلق.</p>`
          }
        </div>
        <form onsubmit="addMomentComment(event, '${escapeMomentHtml(m.id)}')" class="flex gap-1.5">
          <input type="text" id="cmt-inp-${escapeMomentHtml(m.id)}" placeholder="اكتب تعليقاً..." class="flex-1 bg-[#1B0736] border border-[#FFD700]/30 rounded-full px-3 py-1.5 text-[11px] text-white outline-none" />
          <button type="submit" class="px-3 py-1.5 rounded-full gold-gradient text-[#1A0833] text-[11px] font-black">إرسال</button>
        </form>
      </div>
    </article>
  `;
}

function toggleMomentSupport(id) {
  openReactionsPickerId = null;
  openMenuMap = {};
  openSupportBoxId = openSupportBoxId === id ? null : id;
  renderMomentsTab();
}

function sendMomentGift(momentId, giftId) {
  const gift = MOMENT_SUPPORT_GIFTS.find(g => g.id === giftId);
  const item = momentsList.find(x => x.id === momentId);
  if (!gift || !item) return;

  const u = getActiveMomentUser();
  if (Number(u.coins || 0) < gift.price) {
    if (typeof window.openGooglePlayTopup === 'function') {
      window.openGooglePlayTopup();
      return;
    }
    alert('رصيد الكوينز غير كافٍ، الشحن متاح من Google Play فقط 🔒');
    return;
  }

  u.coins = Number(u.coins) - gift.price;
  if (typeof saveUserState === 'function') saveUserState();
  if (typeof syncUserUI === 'function') syncUserUI();

  if (typeof window.recordUserGift === 'function') {
    window.recordUserGift(1);
  }

  if (!Array.isArray(item.giftsLog)) item.giftsLog = [];
  if (!Array.isArray(item.ownerAlerts)) item.ownerAlerts = [];

  const alertText = `${u.name} رمى عليك ${gift.icon} ${gift.name} في المنشور وقيمتها 🪙 ${gift.price} كوينز`;
  lastGiftAlertBanner = alertText;

  item.ownerAlerts.push({
    id: 'al_' + Date.now(),
    sender: u.name,
    giftName: gift.name,
    icon: gift.icon,
    price: gift.price,
    message: alertText,
    time: 'الآن'
  });

  item.giftsLog.push({
    id: 'gl_' + Date.now(),
    sender: u.name,
    giftName: gift.name,
    icon: gift.icon,
    price: gift.price,
    time: 'الآن'
  });

  item.supportTotal = Number(item.supportTotal || 0) + 1;
  openSupportBoxId = null;

  saveMomentsState();
  renderMomentsTab();
  alert(`🔔 إشعار لصاحب المنشور: ${alertText}`);
}

function toggleMomentMenu(id) {
  openReactionsPickerId = null;
  openSupportBoxId = null;
  const nextState = !openMenuMap[id];
  openMenuMap = {};
  if (nextState) openMenuMap[id] = true;
  renderMomentsTab();
}

function startEditMoment(id) {
  openMenuMap = {};
  editingMomentId = id;
  renderMomentsTab();
  setTimeout(() => {
    const inp = document.getElementById('edit-moment-inp-' + id);
    if (inp) inp.focus();
  }, 40);
}

function cancelEditMoment() {
  editingMomentId = null;
  renderMomentsTab();
}

function saveEditMoment(id) {
  const inp = document.getElementById('edit-moment-inp-' + id);
  if (!inp) return;
  const nextText = inp.value.trim();
  const item = momentsList.find(x => x.id === id);
  if (!item) return;
  if (!nextText && !item.image) {
    alert('لا يمكن ترك المنشور فارغاً بدون نص أو صورة');
    return;
  }
  item.text = nextText;
  item.edited = true;
  editingMomentId = null;
  saveMomentsState();
  renderMomentsTab();
}

function startReactionLongPress(event, id) {
  if (event && event.button === 2) return;
  longPressTriggered = false;
  cancelReactionLongPress();
  longPressTimer = setTimeout(() => {
    longPressTriggered = true;
    openMenuMap = {};
    openSupportBoxId = null;
    openReactionsPickerId = id;
    renderMomentsTab();
  }, 350);
}

function cancelReactionLongPress() {
  if (longPressTimer) {
    clearTimeout(longPressTimer);
    longPressTimer = null;
  }
}

function openReactionsPicker(event, id) {
  if (event) event.preventDefault();
  cancelReactionLongPress();
  longPressTriggered = true;
  openMenuMap = {};
  openSupportBoxId = null;
  openReactionsPickerId = openReactionsPickerId === id ? null : id;
  renderMomentsTab();
}

function endReactionLongPress(event, id) {
  cancelReactionLongPress();
  if (longPressTriggered) {
    longPressTriggered = false;
    if (event) event.preventDefault();
    return;
  }
  if (openReactionsPickerId === id) {
    return;
  }
  toggleMomentLike(id);
}

function selectMomentReaction(id, reactionKey) {
  const item = momentsList.find(x => x.id === id);
  if (!item) return;
  const hadReaction = !!(item.reaction || item.liked);
  item.reaction = reactionKey;
  item.liked = true;
  if (!hadReaction) {
    item.likes = (item.likes || 0) + 1;
  }
  openReactionsPickerId = null;
  saveMomentsState();
  renderMomentsTab();
}

function handleMomentImageUpload(event) {
  const file = event && event.target && event.target.files && event.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = function(e) {
    pendingMomentImg = e.target.result || '';
    renderMomentsTab();
  };
  reader.readAsDataURL(file);
}

function promptMomentImageUrl() {
  const url = prompt('ضع رابط الصورة هنا:');
  if (!url || !url.trim()) return;
  pendingMomentImg = url.trim();
  renderMomentsTab();
}

function clearPendingMomentImg() {
  pendingMomentImg = '';
  renderMomentsTab();
}

function publishMoment() {
  const inp = document.getElementById('moment-inp');
  const text = inp ? inp.value.trim() : '';
  if (!text && !pendingMomentImg) {
    alert('اكتب منشوراً أو اختر صورة أولاً');
    return;
  }
  const u = getActiveMomentUser();
  const newPost = {
    id: 'm_' + Date.now(),
    authorId: String(u.id || ''),
    author: u.name,
    avatar: u.av && u.av.length > 4 ? u.av : '',
    emoji: u.av && u.av.length <= 4 ? u.av : '👑',
    time: 'الآن',
    text: text,
    image: pendingMomentImg,
    likes: 0,
    liked: false,
    reaction: null,
    supportTotal: 0,
    giftsLog: [],
    ownerAlerts: [],
    shares: 0,
    comments: []
  };
  momentsList.unshift(newPost);
  pendingMomentImg = '';
  saveMomentsState();
  renderMomentsTab();
}

function toggleMomentLike(id) {
  const item = momentsList.find(x => x.id === id);
  if (!item) return;
  const currentlyActive = !!(item.liked || item.reaction);
  if (currentlyActive) {
    item.liked = false;
    item.reaction = null;
    item.likes = Math.max(0, (item.likes || 0) - 1);
  } else {
    item.liked = true;
    item.reaction = 'like';
    item.likes = (item.likes || 0) + 1;
  }
  openReactionsPickerId = null;
  saveMomentsState();
  renderMomentsTab();
}

function toggleMomentComments(id) {
  openReactionsPickerId = null;
  openMenuMap = {};
  openSupportBoxId = null;
  openCommentsMap[id] = !openCommentsMap[id];
  renderMomentsTab();
  if (openCommentsMap[id]) {
    setTimeout(() => {
      const el = document.getElementById('cmt-inp-' + id);
      if (el) el.focus();
    }, 50);
  }
}

function addMomentComment(event, id) {
  event.preventDefault();
  const inp = document.getElementById('cmt-inp-' + id);
  if (!inp) return;
  const txt = inp.value.trim();
  if (!txt) return;
  const item = momentsList.find(x => x.id === id);
  if (!item) return;
  const u = getActiveMomentUser();
  if (!Array.isArray(item.comments)) item.comments = [];
  item.comments.push({
    id: 'c_' + Date.now(),
    author: u.name,
    text: txt,
    time: 'الآن'
  });
  if (typeof window.recordUserComment === 'function') {
    window.recordUserComment(1);
  }
  openCommentsMap[id] = true;
  saveMomentsState();
  renderMomentsTab();
}

function shareMoment(id) {
  const item = momentsList.find(x => x.id === id);
  if (!item) return;
  item.shares = (item.shares || 0) + 1;
  saveMomentsState();
  renderMomentsTab();
  alert('تمت مشاركة اللحظة بنجاح ✨');
}

function deleteMoment(id) {
  openMenuMap = {};
  if (!confirm('هل تريد حذف هذا المنشور؟')) return;
  momentsList = momentsList.filter(x => x.id !== id);
  delete openCommentsMap[id];
  if (editingMomentId === id) editingMomentId = null;
  saveMomentsState();
  renderMomentsTab();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initMoments);
} else {
  initMoments();
}
(function(){var s=document.createElement('script');s.src='moments/stories-24h.js';document.body.appendChild(s);})();
