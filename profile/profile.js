(function () {
  var AVATARS = ['👑', '🦁', '🦅', '👸', '💎', '🔥', '🎙️', '🌟'];
  var BLOCKED_PREFIX = 'hikawi_queen_blocked_v2_';
  var REPORTS_KEY = 'hikawi_queen_reports_v1';
  var STATS_PREFIX = 'hikawi_queen_stats_v2_';
  var PURCHASE_LOG_KEY = 'hikawi_queen_gp_purchases_v1';
  var USD_RATE = 50;

  var FIREBASE_CONFIG = {
    apiKey: "AIzaSyD-gSaq6GIuHeVUO-ZVLT3qBO-zPMouRtU",
    authDomain: "waled-8d03c.firebaseapp.com",
    projectId: "waled-8d03c",
    storageBucket: "waled-8d03c.firebasestorage.app",
    messagingSenderId: "687999441241",
    appId: "1:687999441241:web:9d3f1ff22720a91a63d448",
    measurementId: "G-W1F3F7T39J"
  };

  var PLAY_COIN_PACKS = [
    { sku: 'coins_25000', coins: 25000, usd: 1, egp: 50, label: '25,000 كوينز — $1 (50 ج)' },
    { sku: 'coins_50000', coins: 50000, usd: 2, egp: 100, label: '50,000 كوينز — $2 (100 ج)' },
    { sku: 'coins_125000', coins: 125000, usd: 5, egp: 250, label: '125,000 كوينز — $5 (250 ج)' },
    { sku: 'coins_250000', coins: 250000, usd: 10, egp: 500, label: '250,000 كوينز — $10 (500 ج)' }
  ];

  var SAMPLE_USERS = [
    { id: '111', name: 'الملكة حكاوي', av: '👸', photo: '', bio: 'إدارة حكاوي كوين الرسمية 👑', commentsCount: 142, giftsCount: 380 },
    { id: '1002', name: 'أبو الفوارس', av: '🦁', photo: '', bio: 'صاحب سهرة الصعيد والجدعان 🔥', commentsCount: 89, giftsCount: 215 },
    { id: '1003', name: 'كابتن مصر', av: '🦅', photo: '', bio: 'مجلس الملوك VIP 🦅', commentsCount: 64, giftsCount: 150 },
    { id: '1004', name: 'نور الهدى', av: '🦋', photo: '', bio: 'سهرة النجوم والمواهب 🌟', commentsCount: 112, giftsCount: 290 }
  ];

  var REPORT_REASONS = [
    'محتوى غير لائق أو مخالف',
    'إزعاج أو سبام مستمر',
    'إساءة أو مضايقة',
    'احتيال أو انتحال شخصية',
    'سبب آخر'
  ];

  var db = null;
  var observerReady = false;
  var inspectedUser = null;
  var pendingReportUser = null;
  var blockedUsers = [];
  var userStats = { commentsCount: 0, giftsCount: 0 };
  var processedPurchaseTokens = {};
  var lastBoundUserId = '';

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
      console.error('Profile Firestore init error:', e);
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
    if (window.currentUser && window.currentUser.id) {
      window.currentUser.id = String(window.currentUser.id).trim();
      if (!window.currentUser.name) window.currentUser.name = 'عضو ' + window.currentUser.id;
      if (typeof window.currentUser.commentsCount !== 'number') {
        window.currentUser.commentsCount = Number(userStats.commentsCount || 0);
      }
      if (typeof window.currentUser.giftsCount !== 'number') {
        window.currentUser.giftsCount = Number(userStats.giftsCount || 0);
      }
      if (typeof window.currentUser.coins !== 'number') {
        window.currentUser.coins = 0;
      }
      return window.currentUser;
    }

    try {
      var raw = JSON.parse(localStorage.getItem('hikawi_queen_user_v1') || 'null');
      if (raw && raw.id) {
        raw.id = String(raw.id).trim();
        window.currentUser = raw;
        return window.currentUser;
      }
    } catch (e) {}

    return {
      id: '',
      name: 'جاري التحميل...',
      av: '👑',
      photo: '',
      coins: 0,
      bio: 'أهلاً بك في حكاوي كوين ✨',
      commentsCount: 0,
      giftsCount: 0
    };
  }

  function loadProfileLocalForUser(uid) {
    blockedUsers = [];
    userStats = { commentsCount: 0, giftsCount: 0 };
    if (!uid) return;

    try {
      var rawB = localStorage.getItem(BLOCKED_PREFIX + uid);
      if (rawB) {
        var pb = JSON.parse(rawB);
        if (Array.isArray(pb)) blockedUsers = pb;
      }
    } catch (e) {}

    try {
      var rawS = localStorage.getItem(STATS_PREFIX + uid);
      if (rawS) {
        var ps = JSON.parse(rawS);
        if (ps && typeof ps === 'object') {
          userStats = {
            commentsCount: Number(ps.commentsCount || 0),
            giftsCount: Number(ps.giftsCount || 0)
          };
        }
      }
    } catch (e) {}

    try {
      var rawP = localStorage.getItem(PURCHASE_LOG_KEY);
      if (rawP) {
        var pp = JSON.parse(rawP);
        if (pp && typeof pp === 'object') processedPurchaseTokens = pp;
      }
    } catch (e) {}

    var u = getUser();
    if (u.id === uid) {
      u.commentsCount = Math.max(Number(u.commentsCount || 0), userStats.commentsCount);
      u.giftsCount = Math.max(Number(u.giftsCount || 0), userStats.giftsCount);
      userStats.commentsCount = u.commentsCount;
      userStats.giftsCount = u.giftsCount;
    }
  }

  function saveProfileLocal() {
    var u = getUser();
    var uid = u.id;
    try {
      if (uid) {
        localStorage.setItem(BLOCKED_PREFIX + uid, JSON.stringify(blockedUsers));
        localStorage.setItem(STATS_PREFIX + uid, JSON.stringify(userStats));
      }
      localStorage.setItem(PURCHASE_LOG_KEY, JSON.stringify(processedPurchaseTokens));
    } catch (e) {}
    if (typeof window.saveUserState === 'function' && uid) {
      window.saveUserState(true);
    }
  }

  function syncCurrentUserToFirestore() {
    var firestore = initFirestore();
    var u = getUser();
    if (!firestore || !u || !u.id) return;

    firestore.collection('users').doc(String(u.id)).set({
      id: String(u.id),
      name: u.name || 'عضو',
      av: u.av || '👑',
      photo: u.photo || '',
      bio: u.bio || '',
      coins: Number(u.coins || 0),
      commentsCount: Number(u.commentsCount || 0),
      giftsCount: Number(u.giftsCount || 0),
      blockedUsers: blockedUsers,
      updatedAt: Date.now()
    }, { merge: true }).catch(function (err) {
      console.error('Sync user to Firestore error:', err);
    });
  }

  function loadCurrentUserFromFirestore(uid) {
    var firestore = initFirestore();
    if (!firestore || !uid) return;

    firestore.collection('users').doc(String(uid)).get().then(function (doc) {
      if (!doc.exists) return;
      var u = getUser();
      if (!u || String(u.id) !== String(uid)) return;

      var d = doc.data() || {};
      if (d.name) u.name = d.name;
      if (d.av) u.av = d.av;
      if (d.photo !== undefined) u.photo = d.photo;
      if (d.bio !== undefined) u.bio = d.bio;

      var remoteTs = Number(d.updatedAt || 0);
      var localTs = Number(u._coinUpdatedAt || 0);
      if (typeof d.coins === 'number' && remoteTs >= localTs) {
        u.coins = Number(d.coins);
        u._coinUpdatedAt = remoteTs;
      }

      u.commentsCount = Math.max(Number(u.commentsCount || 0), Number(d.commentsCount || 0));
      u.giftsCount = Math.max(Number(u.giftsCount || 0), Number(d.giftsCount || 0));
      userStats.commentsCount = u.commentsCount;
      userStats.giftsCount = u.giftsCount;
      if (Array.isArray(d.blockedUsers)) {
        blockedUsers = d.blockedUsers;
      }

      saveProfileLocal();
      if (typeof window.syncUserUI === 'function') window.syncUserUI();
      var sec = document.getElementById('tab-profile');
      if (sec && !sec.classList.contains('hidden')) window.initProfile();
    }).catch(function (err) {
      console.error('Load user from Firestore error:', err);
    });
  }

  async function verifyAndApplyGooglePlayPurchase(pack) {
    var token = '';
    var verifiedByPlay = false;

    if (typeof window.getDigitalGoodsService === 'function') {
      try {
        var service = await window.getDigitalGoodsService('https://play.google.com/billing');
        if (service && typeof service.getDetails === 'function' && typeof service.listPurchases === 'function') {
          await service.getDetails([pack.sku]);
          var purchases = await service.listPurchases();
          var matched = (purchases || []).find(function (p) {
            return p && p.itemId === pack.sku && p.purchaseToken;
          });
          if (matched && matched.purchaseToken) {
            token = String(matched.purchaseToken);
            verifiedByPlay = true;
          }
        }
      } catch (e) {
        verifiedByPlay = false;
      }
    }

    if (!verifiedByPlay && window.AndroidBilling && typeof window.AndroidBilling.purchaseSku === 'function') {
      try {
        var res = await window.AndroidBilling.purchaseSku(pack.sku);
        if (res && res.verified === true && res.purchaseToken) {
          token = String(res.purchaseToken);
          verifiedByPlay = true;
        }
      } catch (e) {
        verifiedByPlay = false;
      }
    }

    if (!verifiedByPlay || !token) {
      return { ok: false, reason: 'الشحن متاح من Google Play فقط ولا يتم تفعيل أي رصيد بدون إتمام الشراء وتأكيده من Google Play.' };
    }

    if (processedPurchaseTokens[token]) {
      return { ok: false, reason: 'تمت إضافة رصيد هذا الشراء مسبقاً ولا يمكن تكراره.' };
    }

    var u = getUser();
    if (!u || !u.id) return { ok: false, reason: 'يرجى تسجيل الدخول أولاً.' };

    var firestore = initFirestore();
    var userRef = firestore ? firestore.collection('users').doc(String(u.id)) : null;
    var receiptRef = firestore ? firestore.collection('play_purchases').doc(token) : null;

    if (firestore && userRef && receiptRef) {
      await firestore.runTransaction(function (tx) {
        return tx.get(receiptRef).then(function (rDoc) {
          if (rDoc.exists) throw new Error('DUPLICATE_PURCHASE');
          return tx.get(userRef).then(function (uDoc) {
            var currentCoins = uDoc.exists ? Number((uDoc.data() || {}).coins || 0) : Number(u.coins || 0);
            var nextCoins = currentCoins + Number(pack.coins || 0);
            var nowTs = Date.now() + 2000;
            tx.set(receiptRef, {
              purchaseToken: token,
              sku: pack.sku,
              coinsAdded: Number(pack.coins || 0),
              usd: Number(pack.usd || 0),
              egp: Number(pack.egp || 0),
              usdRate: USD_RATE,
              userId: String(u.id),
              verifiedAt: nowTs
            });
            tx.set(userRef, {
              id: String(u.id),
              coins: nextCoins,
              updatedAt: nowTs
            }, { merge: true });
            u.coins = nextCoins;
            u._coinUpdatedAt = nowTs;
          });
        });
      });
    } else {
      u.coins = Number(u.coins || 0) + Number(pack.coins || 0);
      u._coinUpdatedAt = Date.now() + 2000;
    }

    processedPurchaseTokens[token] = {
      sku: pack.sku,
      coins: Number(pack.coins || 0),
      appliedAt: Date.now()
    };
    saveProfileLocal();
    if (typeof window.syncUserUI === 'function') window.syncUserUI();

    return { ok: true, coinsAdded: pack.coins };
  }

  window.addCoins = function () {
    window.openGooglePlayTopup();
  };

  window.openGooglePlayTopup = function () {
    ensureProfileModals();
    var m = document.getElementById('gp-topup-modal');
    if (m) m.classList.remove('hidden');
  };

  window.closeGooglePlayTopup = function () {
    var m = document.getElementById('gp-topup-modal');
    if (m) m.classList.add('hidden');
  };

  window.buyCoinPackFromPlay = async function (sku) {
    var pack = PLAY_COIN_PACKS.find(function (p) { return p.sku === sku; });
    if (!pack) return;

    var result = await verifyAndApplyGooglePlayPurchase(pack);
    if (!result.ok) {
      alert('🔒 ' + result.reason);
      return;
    }

    window.closeGooglePlayTopup();
    window.initProfile();
    alert('تم تفعيل ' + Number(result.coinsAdded).toLocaleString() + ' كوينز من Google Play بنجاح ✅');
  };

  function renderAvatarCircleHTML(userObj, sizeClass, textSizeClass) {
    var sz = sizeClass || 'w-16 h-16';
    var tx = textSizeClass || 'text-3xl';
    if (userObj && userObj.photo) {
      return `<img src="${esc(userObj.photo)}" alt="${esc(userObj.name || '')}" class="${sz} rounded-full object-cover border-2 border-[#FFD700] shadow" />`;
    }
    return `<div class="${sz} rounded-full bg-[#2A0D4E] border-2 border-[#FFD700] flex items-center justify-center ${tx} shadow">${esc((userObj && userObj.av) || '👑')}</div>`;
  }

  function ensureProfileModals() {
    var box = document.getElementById('modals-container');
    if (!box) {
      box = document.createElement('div');
      box.id = 'modals-container';
      document.body.appendChild(box);
    }

    if (!document.getElementById('gp-topup-modal')) {
      var tm = document.createElement('div');
      tm.id = 'gp-topup-modal';
      tm.className = 'hidden fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4';
      tm.innerHTML = `
        <div class="royal-card w-full max-w-sm rounded-3xl p-4 space-y-3 border border-[#FFD700]/60">
          <div class="flex items-center justify-between border-b border-purple-500/25 pb-2">
            <h3 class="text-sm font-black text-[#FFD700]">🛒 شحن الكوينز عبر Google Play</h3>
            <button type="button" onclick="closeGooglePlayTopup()" class="w-7 h-7 rounded-full bg-white/10 text-xs font-bold">✕</button>
          </div>
          <p class="text-[10px] text-purple-200 leading-5">
            🔒 الشحن مقيّد على <strong class="text-[#FFD700]">Google Play</strong> فقط (سعر الدولار = <strong class="text-[#FFD700]">50 جنيه</strong>، و<strong class="text-[#FFD700]">50,000 كوينز = $2 / 100 جنيه</strong>).
          </p>
          <div class="space-y-2">
            ${PLAY_COIN_PACKS.map(function (p) {
              return `
                <button type="button" onclick="buyCoinPackFromPlay('${esc(p.sku)}')" class="w-full p-2.5 rounded-2xl bg-[#190633] border border-[#FFD700]/35 flex items-center justify-between active:scale-[0.99]">
                  <span class="text-xs font-black text-[#FFD700]">🪙 ${esc(p.label)}</span>
                  <span class="px-2.5 py-1 rounded-xl gold-gradient text-[#1A0833] text-[10px] font-black">Google Play</span>
                </button>
              `;
            }).join('')}
          </div>
        </div>
      `;
      box.appendChild(tm);
    }

    if (!document.getElementById('other-user-modal')) {
      var m = document.createElement('div');
      m.id = 'other-user-modal';
      m.className = 'hidden fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4';
      m.innerHTML = `
        <div class="royal-card w-full max-w-sm rounded-3xl p-4 space-y-3 border border-[#FFD700]/60 relative">
          <button type="button" onclick="closeOtherUserModal()" class="absolute top-3 left-3 w-7 h-7 rounded-full bg-white/10 text-xs font-bold">✕</button>
          <div class="flex flex-col items-center text-center pt-1 space-y-1.5">
            <div id="ou-avatar-wrap"></div>
            <h3 id="ou-name" class="text-sm font-black text-white"></h3>
            <p id="ou-id" class="text-[10px] text-[#FFD700] font-bold"></p>
            <p id="ou-bio" class="text-[11px] text-purple-200/85"></p>
          </div>
          <div class="grid grid-cols-2 gap-2 text-center bg-black/25 rounded-2xl p-2.5 border border-purple-500/20">
            <div>
              <div id="ou-comments" class="text-xs font-black text-[#FFD700]">0</div>
              <div class="text-[9px] text-purple-300">💬 كومنتات</div>
            </div>
            <div>
              <div id="ou-gifts" class="text-xs font-black text-[#FFD700]">0</div>
              <div class="text-[9px] text-purple-300">🎁 هدايا</div>
            </div>
          </div>
          <div class="grid grid-cols-2 gap-2 pt-1">
            <button type="button" id="ou-block-btn" onclick="toggleBlockInspectedUser()" class="py-2 rounded-xl bg-red-600/90 border border-red-300/40 text-white text-xs font-black">🚫 حظر</button>
            <button type="button" onclick="openReportInspectedUser()" class="py-2 rounded-xl bg-amber-500/25 border border-amber-400/50 text-amber-200 text-xs font-black">🚩 إبلاغ</button>
          </div>
        </div>
      `;
      box.appendChild(m);
    }

    if (!document.getElementById('prof-report-modal')) {
      var rm = document.createElement('div');
      rm.id = 'prof-report-modal';
      rm.className = 'hidden fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4';
      rm.innerHTML = `
        <div class="royal-card w-full max-w-sm rounded-3xl p-4 space-y-3 border border-[#FFD700]/60">
          <div class="flex items-center justify-between border-b border-purple-500/25 pb-2">
            <h3 class="text-sm font-black text-[#FFD700]">🚩 إبلاغ عن مستخدم</h3>
            <button type="button" onclick="closeProfReportModal()" class="w-7 h-7 rounded-full bg-white/10 text-xs font-bold">✕</button>
          </div>
          <p id="prof-rep-target" class="text-[11px] text-purple-200"></p>
          <div>
            <label class="block text-[11px] font-bold text-[#FFD700] mb-1">سبب البلاغ:</label>
            <select id="prof-rep-reason" class="w-full bg-[#140426] border border-[#FFD700]/40 rounded-xl px-3 py-2 text-xs text-white outline-none">
              ${REPORT_REASONS.map(function (r) {
                return `<option value="${esc(r)}">${esc(r)}</option>`;
              }).join('')}
            </select>
          </div>
          <div>
            <label class="block text-[11px] font-bold text-[#FFD700] mb-1">تفاصيل إضافية (اختياري):</label>
            <input id="prof-rep-notes" type="text" placeholder="اكتب ملاحظتك..." class="w-full bg-[#140426] border border-purple-500/35 rounded-xl px-3 py-2 text-xs text-white outline-none" />
          </div>
          <div class="flex gap-2 pt-1">
            <button type="button" onclick="submitProfUserReport()" class="flex-1 py-2 rounded-xl bg-red-600 text-white text-xs font-black">إرسال البلاغ</button>
            <button type="button" onclick="closeProfReportModal()" class="px-3.5 py-2 rounded-xl bg-white/10 text-purple-200 text-xs font-bold">إلغاء</button>
          </div>
        </div>
      `;
      box.appendChild(rm);
    }
  }

  function attachObserver() {
    if (observerReady) return;
    var sec = document.getElementById('tab-profile');
    if (!sec || typeof MutationObserver === 'undefined') return;
    var obs = new MutationObserver(function () {
      if (!sec.classList.contains('hidden')) window.initProfile();
    });
    obs.observe(sec, { attributes: true, attributeFilter: ['class'] });
    observerReady = true;
  }

  window.recordUserComment = function (delta) {
    var inc = Number(delta || 1);
    var u = getUser();
    if (!u || !u.id) return;
    userStats.commentsCount = Math.max(0, Number(userStats.commentsCount || 0) + inc);
    u.commentsCount = userStats.commentsCount;
    saveProfileLocal();
    syncCurrentUserToFirestore();
    var sec = document.getElementById('tab-profile');
    if (sec && !sec.classList.contains('hidden')) window.initProfile();
  };

  window.recordUserGift = function (delta) {
    var inc = Number(delta || 1);
    var u = getUser();
    if (!u || !u.id) return;
    userStats.giftsCount = Math.max(0, Number(userStats.giftsCount || 0) + inc);
    u.giftsCount = userStats.giftsCount;
    saveProfileLocal();
    syncCurrentUserToFirestore();
    var sec = document.getElementById('tab-profile');
    if (sec && !sec.classList.contains('hidden')) window.initProfile();
  };

  window.isUserBlocked = function (userId) {
    return blockedUsers.some(function (b) { return String(b.id) === String(userId); });
  };

  window.openOtherUserProfile = function (userObj) {
    if (!userObj || !userObj.name) return;
    var payload = {
      id: String(userObj.id || ('u_' + userObj.name)),
      name: userObj.name,
      av: userObj.av || '👤',
      photo: userObj.photo || '',
      bio: userObj.bio || 'عضو في حكاوي كوين ✨',
      commentsCount: Number(userObj.commentsCount || 0),
      giftsCount: Number(userObj.giftsCount || 0)
    };
    if (typeof window.openInspectedUserCard === 'function') {
      window.openInspectedUserCard(payload);
      return;
    }

    ensureProfileModals();
    inspectedUser = payload;

    var avWrap = document.getElementById('ou-avatar-wrap');
    var nameEl = document.getElementById('ou-name');
    var idEl = document.getElementById('ou-id');
    var bioEl = document.getElementById('ou-bio');
    var comEl = document
