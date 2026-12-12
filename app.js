// app.js - الملف الرئيسي لتطبيق حكاوي كوين
(function () {
  const ADMIN_EMAILS = ["YOUR_ADMIN_EMAIL@gmail.com"]; // عدّل هذا إلى بريدك الرسمي في جوجل
  const ADMIN_UIDS = []; // اختياري: أضف UID حسابك هنا إن أردت
  const KEEP_ADMIN_ROOM_ID = "111";
  const BLOCKED_ADMIN_ROOM_ID = "1001";

  function getDb() {
    if (window.db && typeof window.db.collection === "function") return window.db;
    if (window.firebase && firebase.apps && firebase.apps.length && typeof firebase.firestore === "function") {
      window.db = firebase.firestore();
      return window.db;
    }
    return null;
  }

  function getAuthUser() {
    if (window.firebase && firebase.auth && typeof firebase.auth === "function") {
      return firebase.auth().currentUser || window.currentUser || null;
    }
    return window.currentUser || null;
  }

  // 1. صلاحية الأدمن وإظهار/إخفاء زر لوحة التحكم
  window.isHikawiAdmin = function (user) {
    const u = user || getAuthUser();
    if (!u) return false;
    const email = String(u.email || "").trim().toLowerCase();
    const uid = String(u.uid || "").trim();
    const emailOk = email && ADMIN_EMAILS.map((e) => e.toLowerCase()).includes(email);
    const uidOk = uid && ADMIN_UIDS.includes(uid);
    return Boolean(emailOk || uidOk);
  };

  window.syncAdminAccessUI = function (user) {
    const allowed = window.isHikawiAdmin(user);
    const adminEntry = document.getElementById("admin-profile-entry");
    if (adminEntry) {
      adminEntry.classList.toggle("hidden", !allowed);
    }
    document.querySelectorAll("[data-admin-only='true']").forEach((el) => {
      el.classList.toggle("hidden", !allowed);
    });
  };

  // 2. فلترة الغرف (إبقاء 111 فقط وحذف 1001 والغرف المحذوفة نهائياً)
  function extractRoomId(room) {
    if (!room || typeof room !== "object") return "";
    return String(room.id ?? room.roomId ?? room.ownerId ?? room.hostId ?? "").trim();
  }

  window.getDeletedRoomIds = function () {
    try {
      const list = JSON.parse(localStorage.getItem("hikawi_deleted_rooms") || "[]");
      return Array.isArray(list) ? list.map(String) : [];
    } catch (_) {
      return [];
    }
  };

  window.filterDeletedRooms = function (roomsList) {
    if (!Array.isArray(roomsList)) return roomsList;
    const deletedSet = new Set(window.getDeletedRoomIds());
    return roomsList.filter((room) => {
      const id = extractRoomId(room);
      if (!id) return true;
      return !deletedSet.has(id);
    });
  };

  window.filterAdminRooms = function (roomsList) {
    if (!Array.isArray(roomsList)) return roomsList;
    const afterDeleted = window.filterDeletedRooms(roomsList);
    let keptAdmin = false;
    return afterDeleted.filter((room) => {
      const id = extractRoomId(room);
      const title = String(room?.title ?? room?.name ?? room?.roomName ?? "").trim();
      if (id === BLOCKED_ADMIN_ROOM_ID) return false;
      if (title.includes("غرفة الإدارة") || id === KEEP_ADMIN_ROOM_ID) {
        if (id === KEEP_ADMIN_ROOM_ID && !keptAdmin) {
          keptAdmin = true;
          return true;
        }
        return false;
      }
      return true;
    });
  };

  function cleanRoomsGridDOM() {
    const grid = document.getElementById("rooms-grid");
    if (!grid) return;
    const deletedSet = new Set(window.getDeletedRoomIds());
    let adminCount = 0;

    Array.from(grid.children).forEach((card) => {
      const html = card.outerHTML || "";
      const txt = card.textContent || "";
      const cardId = String(card.dataset?.roomId || card.dataset?.id || "").trim();

      if (
        html.includes(BLOCKED_ADMIN_ROOM_ID) ||
        txt.includes(BLOCKED_ADMIN_ROOM_ID) ||
        (cardId && deletedSet.has(cardId))
      ) {
        card.remove();
        return;
      }

      if (txt.includes("غرفة الإدارة")) {
        adminCount += 1;
        if (adminCount > 1) card.remove();
      }
    });
  }

  async function cleanupDuplicateAdminRoomInDB() {
    const db = getDb();
    if (!db) return;
    try {
      const snap = await db.collection("rooms").get();
      snap.forEach(async (doc) => {
        const data = doc.data() || {};
        const id = String(data.roomId || data.id || doc.id || "").trim();
        const title = String(data.title || data.name || "");
        if (id === BLOCKED_ADMIN_ROOM_ID || (title.includes("غرفة الإدارة") && id !== KEEP_ADMIN_ROOM_ID)) {
          await doc.ref.delete();
        }
      });
    } catch (_) {}
  }

  // تغليف دوال رسم الغرف تلقائياً
  const candidateRenderFns = ["renderRooms", "loadRooms", "displayRooms", "drawRooms", "initRoomsTab"];
  candidateRenderFns.forEach((fnName) => {
    const orig = window[fnName];
    if (typeof orig === "function" && !orig._hikawiWrapped) {
      const wrapped = function (arg1, arg2) {
        if (Array.isArray(arg1)) {
          return orig.call(this, window.filterAdminRooms(arg1), arg2);
        }
        if (Array.isArray(arg2)) {
          return orig.call(this, arg1, window.filterAdminRooms(arg2));
        }
        const res = orig.apply(this, arguments);
        cleanRoomsGridDOM();
        return res;
      };
      wrapped._hikawiWrapped = true;
      window[fnName] = wrapped;
    }
  });

  // 3. زر البحث بالـ ID في الشريط العلوي (شخص أو غرفة)
  function injectTopSearchButton() {
    const header = document.querySelector("header");
    if (!header || document.getElementById("top-id-search-btn")) return;

    const btn = document.createElement("button");
    btn.id = "top-id-search-btn";
    btn.type = "button";
    btn.title = "بحث بالـ ID عن شخص أو غرفة";
    btn.onclick = window.openIdSearchModal;
    btn.className =
      "w-8 h-8 rounded-full bg-[#260B47] border border-[#FFD700]/50 flex items-center justify-center text-sm text-[#FFD700] active:scale-95 transition";
    btn.textContent = "🔍";

    const coinsBtn = header.querySelector("button[onclick*='addCoins']");
    if (coinsBtn && coinsBtn.parentElement) {
      coinsBtn.parentElement.insertBefore(btn, coinsBtn);
    } else {
      header.appendChild(btn);
    }
  }

  window.openIdSearchModal = function () {
    let modal = document.getElementById("hikawi-id-search-modal");
    if (!modal) {
      modal = document.createElement("div");
      modal.id = "hikawi-id-search-modal";
      modal.className =
        "hidden fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-start justify-center pt-16 px-4";
      modal.innerHTML = `
        <div class="w-full max-w-sm bg-[#1B0738] border-2 border-[#FFD700]/60 rounded-2xl p-4 space-y-3">
          <div class="flex items-center justify-between">
            <h3 class="text-sm font-black text-[#FFD700]">🔍 بحث بالـ ID (شخص أو غرفة)</h3>
            <button type="button" onclick="closeIdSearchModal()" class="text-xs px-2 py-1 rounded bg-white/10">إغلاق</button>
          </div>
          <div class="flex gap-2">
            <input id="id-search-input" type="text" placeholder="اكتب الـ ID مثل 111..." class="flex-1 rounded-xl bg-[#0D041A] border border-[#FFD700]/30 px-3 py-2 text-xs text-white focus:outline-none" />
            <button type="button" onclick="runIdSearch()" class="px-3.5 py-2 rounded-xl bg-gradient-to-r from-[#FFD700] to-[#D99B16] text-[#1A0833] text-xs font-black">بحث</button>
          </div>
          <div id="id-search-results" class="space-y-2 max-h-60 overflow-y-auto text-xs"></div>
        </div>
      `;
      document.body.appendChild(modal);
    }
    modal.classList.remove("hidden");
    const input = document.getElementById("id-search-input");
    if (input) {
      input.value = "";
      input.focus();
    }
    const resBox = document.getElementById("id-search-results");
    if (resBox) resBox.innerHTML = `<p class="text-purple-300 text-center py-2">أدخل رقم الـ ID للبحث عن غرفة أو مستخدم.</p>`;
  };

  window.closeIdSearchModal = function () {
    const modal = document.getElementById("hikawi-id-search-modal");
    if (modal) modal.classList.add("hidden");
  };

  window.runIdSearch = async function () {
    const input = document.getElementById("id-search-input");
    const resBox = document.getElementById("id-search-results");
    if (!input || !resBox) return;
    const queryId = input.value.trim();
    if (!queryId) {
      resBox.innerHTML = `<p class="text-amber-300 text-center py-2">من فضلك اكتب الـ ID أولاً.</p>`;
      return;
    }

    if (queryId === BLOCKED_ADMIN_ROOM_ID || window.getDeletedRoomIds().includes(queryId)) {
      resBox.innerHTML = `<p class="text-purple-300 text-center py-3">هذه الغرفة غير متاحة أو تم حذفها (ID: ${queryId}).</p>`;
      return;
    }

    resBox.innerHTML = `<p class="text-purple-200 text-center py-2">جاري البحث عن ID: ${queryId}...</p>`;
    const items = [];

    const localRooms = window.filterAdminRooms(window.roomsData || window.sampleRooms || window.rooms || []);
    localRooms.forEach((r) => {
      const rId = extractRoomId(r);
      if (rId === queryId) {
        items.push({
          type: "room",
          id: rId,
          title: r.title || r.name || "غرفة صوتية",
          sub: "غرفة صوتية"
        });
      }
    });

    const db = getDb();
    if (db) {
      try {
        const roomDoc = await db.collection("rooms").doc(queryId).get();
        if (roomDoc.exists) {
          const d = roomDoc.data() || {};
          items.push({
            type: "room",
            id: queryId,
            title: d.title || d.name || "غرفة صوتية",
            sub: "غرفة صوتية"
          });
        }
      } catch (_) {}

      try {
        const userSnap = await db.collection("users").where("id", "==", queryId).limit(3).get();
        userSnap.forEach((uDoc) => {
          const u = uDoc.data() || {};
          items.push({
            type: "user",
            id: queryId,
            title: u.name || u.displayName || "مستخدم",
            sub: "حساب شخصي",
            userData: Object.assign({ id: queryId }, u)
          });
        });
      } catch (_) {}
    }

    if (!items.length) {
      resBox.innerHTML = `<p class="text-purple-300 text-center py-3">لا توجد غرفة أو شخص بهذا الـ ID (${queryId}).</p>`;
      return;
    }

    resBox.innerHTML = items
      .map((item) => {
        if (item.type === "room") {
          return `
            <div class="flex items-center justify-between bg-[#120426] border border-[#FFD700]/30 rounded-xl p-2.5">
              <div>
                <p class="font-black text-white">🎙️ ${item.title}</p>
                <p class="text-[10px] text-purple-300">${item.sub} • ID: ${item.id}</p>
              </div>
              <button type="button" onclick="closeIdSearchModal(); if(typeof enterVoiceRoom==='function') enterVoiceRoom('${item.id}','${String(item.title).replace(/'/g, "\\'")}');" class="px-2.5 py-1 rounded-lg bg-[#FFD700] text-[#1A0833] font-black">دخول</button>
            </div>
          `;
        }
        const safePayload = encodeURIComponent(JSON.stringify(item.userData || { id: item.id, name: item.title }));
        return `
          <div class="flex items-center justify-between bg-[#120426] border border-[#FFD700]/30 rounded-xl p-2.5">
            <div>
              <p class="font-black text-white">👤 ${item.title}</p>
              <p class="text-[10px] text-purple-300">${item.sub} • ID: ${item.id}</p>
            </div>
            <button type="button" onclick="closeIdSearchModal(); if(typeof openUserProfile==='function') openUserProfile(JSON.parse(decodeURIComponent('${safePayload}')));" class="px-2.5 py-1 rounded-lg bg-[#2E0E54] border border-[#FFD700]/40 text-[#FFD700] font-bold">فتح الملف</button>
          </div>
        `;
      })
      .join("");
  };

  // 4. متابعة حالة تشغيل البرنامج من لوحة الأدمن
  function listenToAppControl() {
    const db = getDb();
    if (!db) return;
    db.collection("settings")
      .doc("app_control")
      .onSnapshot(
        (doc) => {
          const isRunning = doc.exists ? doc.data().isRunning !== false : true;
          if (!isRunning && !window.isHikawiAdmin()) {
            document.body.innerHTML = `
              <div style="min-height:100vh;display:flex;align-items:center;justify-content:center;background:#0D041A;color:#FFD700;font-family:Cairo,sans-serif;text-align:center;padding:24px;">
                <div>
                  <div style="font-size:40px;">👑</div>
                  <h2 style="font-weight:900;margin-top:8px;">حكاوي كوين</h2>
                  <p style="color:#e9d5ff;font-size:13px;margin-top:6px;">البرنامج متوقف مؤقتاً للصيانة من قِبل الإدارة.</p>
                </div>
              </div>
            `;
          }
        },
        () => {}
      );
  }

  document.addEventListener("DOMContentLoaded", () => {
    injectTopSearchButton();
    window.syncAdminAccessUI();
    cleanupDuplicateAdminRoomInDB();
    listenToAppControl();

    if (window.firebase && typeof firebase.auth === "function") {
      firebase.auth().onAuthStateChanged((user) => {
        window.syncAdminAccessUI(user);
      });
    }

    const grid = document.getElementById("rooms-grid");
    if (grid) {
      cleanRoomsGridDOM();
      new MutationObserver(cleanRoomsGridDOM).observe(grid, { childList: true, subtree: true });
    }
  });
})();
