(function () {
  const ADMIN_ROOM_ID = "111";

  // 1) فلترة الغرف بحيث تبقى غرفة الإدارة ذات ID = 111 فقط وتُستبعد أي غرفة إدارة أخرى
  window.filterAdminRooms = function (roomsList) {
    if (!Array.isArray(roomsList)) return [];
    return roomsList.filter((room) => {
      const rId = String(room.id ?? room.roomId ?? room.ownerId ?? room.hostId ?? "").trim();
      const title = String(room.title ?? room.name ?? "").trim();
      const isAdminRoom = title.includes("غرفة الإدارة") || rId === ADMIN_ROOM_ID;
      if (!isAdminRoom) return true;
      return rId === ADMIN_ROOM_ID;
    });
  };

  // مسح غرفة الإدارة المكررة من Firestore لو كانت محفوظة هناك
  window.cleanupDuplicateAdminRoomInDB = async function () {
    if (!window.db || typeof window.db.collection !== "function") return;
    try {
      const snap = await window.db.collection("rooms").get();
      snap.forEach(async (doc) => {
        const data = doc.data() || {};
        const title = String(data.title || data.name || "");
        const rId = String(data.roomId || data.id || doc.id || "");
        if (title.includes("غرفة الإدارة") && rId !== ADMIN_ROOM_ID) {
          await doc.ref.delete();
        }
      });
    } catch (e) {
      console.warn("تعذر فحص غرف الإدارة في قاعدة البيانات:", e);
    }
  };

  // 2) إضافة أيقونة البحث 🔍 في الشريط العلوي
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

  // 3) نافذة البحث بالـ ID (شخص أو غرفة)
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

    resBox.innerHTML = `<p class="text-purple-200 text-center py-2">جاري البحث عن ID: ${queryId}...</p>`;
    const items = [];

    // البحث في الغرف المتاحة محلياً أو في النافذة
    const localRooms = window.filterAdminRooms(window.roomsData || window.sampleRooms || []);
    localRooms.forEach((r) => {
      const rId = String(r.id ?? r.roomId ?? "");
      if (rId === queryId) {
        items.push({
          type: "room",
          id: rId,
          title: r.title || r.name || "غرفة صوتية",
          sub: "غرفة صوتية"
        });
      }
    });

    // البحث في Firestore (الغرف والمستخدمين) إن كانت متاحة
    if (window.db && typeof window.db.collection === "function") {
      try {
        const roomDoc = await window.db.collection("rooms").doc(queryId).get();
        if (roomDoc.exists) {
          const d = roomDoc.data() || {};
          const title = d.title || d.name || "غرفة صوتية";
          if (!title.includes("غرفة الإدارة") || queryId === ADMIN_ROOM_ID) {
            items.push({ type: "room", id: queryId, title, sub: "غرفة صوتية" });
          }
        }
      } catch (_) {}

      try {
        const userSnap = await window.db.collection("users").where("id", "==", queryId).limit(3).get();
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

  document.addEventListener("DOMContentLoaded", () => {
    injectTopSearchButton();
    window.cleanupDuplicateAdminRoomInDB();
  });
})();
