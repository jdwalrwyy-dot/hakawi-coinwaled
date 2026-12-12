// profile.js - عرض الملف الشخصي للمستخدم الحالي أو لأي شخص يتم فتح حسابه
(function () {
  const defaultMe = {
    id: "10001",
    name: "مستخدم حكاوي",
    bio: "أهلاً بك في ملف حكاوي كوين 👑",
    coins: 250,
    followers: 48,
    following: 19
  };

  function ensureProfileModal() {
    let modal = document.getElementById("visited-user-modal");
    if (!modal) {
      modal = document.createElement("div");
      modal.id = "visited-user-modal";
      modal.className = "hidden fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4";
      modal.innerHTML = `<div id="visited-user-card" class="w-full max-w-sm bg-[#1B0738] border-2 border-[#FFD700]/60 rounded-3xl p-4 space-y-3"></div>`;
      document.body.appendChild(modal);
    }
    return modal;
  }

  function profileCardHTML(user, isVisitorView = false) {
    return `
      <div class="flex items-start justify-between">
        <div class="flex items-center gap-3">
          <div class="w-14 h-14 rounded-2xl bg-[#260B47] border-2 border-[#FFD700] flex items-center justify-center text-2xl">
            👑
          </div>
          <div>
            <h3 class="text-base font-black text-[#FFD700]">${user.name || "مستخدم"}</h3>
            <p class="text-[11px] text-purple-300">ID: ${user.id || "---"}</p>
            <p class="text-xs text-purple-100/90 mt-1">${user.bio || "عضو في حكاوي كوين"}</p>
          </div>
        </div>
        ${isVisitorView ? `<button type="button" onclick="closeVisitedProfile()" class="px-2.5 py-1 rounded-lg bg-white/10 text-xs font-bold">إغلاق</button>` : ""}
      </div>

      <div class="grid grid-cols-3 gap-2 text-center pt-1">
        <div class="bg-[#120426] border border-[#FFD700]/20 rounded-xl p-2">
          <div class="text-sm font-black text-[#FFD700]">🪙 ${user.coins ?? 0}</div>
          <div class="text-[10px] text-purple-300">الكوينز</div>
        </div>
        <div class="bg-[#120426] border border-[#FFD700]/20 rounded-xl p-2">
          <div class="text-sm font-black text-white">${user.followers ?? 0}</div>
          <div class="text-[10px] text-purple-300">المتابِعون</div>
        </div>
        <div class="bg-[#120426] border border-[#FFD700]/20 rounded-xl p-2">
          <div class="text-sm font-black text-white">${user.following ?? 0}</div>
          <div class="text-[10px] text-purple-300">يتابع</div>
        </div>
      </div>

      ${isVisitorView ? `
        <div class="flex gap-2 pt-1">
          <button type="button" onclick="alert('تمت متابعة ${String(user.name || "").replace(/'/g, "\\'")}')" class="flex-1 py-2 rounded-xl bg-gradient-to-r from-[#FFD700] to-[#D99B16] text-[#1A0833] text-xs font-black">
            + متابعة
          </button>
          <button type="button" onclick="alert('فتح رسالة خاصة مع ${String(user.name || "").replace(/'/g, "\\'")}')" class="flex-1 py-2 rounded-xl bg-[#2E0E54] border border-[#FFD700]/40 text-[#FFD700] text-xs font-bold">
            💬 رسالة
          </button>
        </div>
      ` : `
        <button type="button" onclick="editMyProfile()" class="w-full py-2 rounded-xl bg-[#2E0E54] border border-[#FFD700]/40 text-[#FFD700] text-xs font-black">
          تعديل الاسم والنبذة
        </button>
      `}
    `;
  }

  window.initProfileTab = function (container) {
    const target = container || document.getElementById("tab-profile");
    if (!target) return;
    const me = window.currentUser || defaultMe;
    target.innerHTML = `
      <div class="bg-[#1B0738] border border-[#FFD700]/30 rounded-2xl p-4 space-y-3">
        ${profileCardHTML(me, false)}
      </div>
    `;
  };

  // دالة لفتح ملف أي شخص آخر يدخل أو يظهر في غرفة أو لحظات أو رسائل
  window.openUserProfile = function (userObj) {
    const modal = ensureProfileModal();
    const card = document.getElementById("visited-user-card");
    const targetUser = Object.assign({
      id: "20045",
      name: "مستخدم",
      bio: "عضو نشط في حكاوي كوين",
      coins: 120,
      followers: 25,
      following: 14
    }, userObj || {});

    if (card) {
      card.innerHTML = profileCardHTML(targetUser, true);
    }
    modal.classList.remove("hidden");
  };

  window.closeVisitedProfile = function () {
    const modal = document.getElementById("visited-user-modal");
    if (modal) modal.classList.add("hidden");
  };

  window.editMyProfile = function () {
    const me = window.currentUser || defaultMe;
    const nextName = prompt("اكتب اسمك الجديد:", me.name);
    if (nextName && nextName.trim()) me.name = nextName.trim();
    const nextBio = prompt("اكتب نبذة مختصرة عنك:", me.bio);
    if (nextBio && nextBio.trim()) me.bio = nextBio.trim();
    window.currentUser = me;
    window.initProfileTab();
  };
})();
