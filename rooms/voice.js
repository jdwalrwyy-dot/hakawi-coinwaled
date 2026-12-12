// live.js - قسم البث المباشر
(function () {
  const streams = [
    { id: "l1", title: "بث مباشر من القلب 📺", host: "حكاوي لايف", viewers: 142 },
    { id: "l2", title: "دردشة وهدايا مباشرة ✨", host: "ملكة المساء", viewers: 89 }
  ];

  window.initLiveTab = function (container) {
    const target = container || document.getElementById("tab-live");
    if (!target) return;

    target.innerHTML = `
      <div class="flex items-center justify-between bg-[#1B0738] border border-[#FFD700]/30 rounded-2xl p-3">
        <div>
          <h2 class="text-sm font-black text-[#FFD700]">📺 البث المباشر</h2>
          <p class="text-[11px] text-purple-200/75">شاهد البثوث الجارية أو ابدأ بثك الآن</p>
        </div>
        <button type="button" onclick="startUserLive()" class="px-3 py-1.5 rounded-xl bg-gradient-to-r from-[#FFD700] to-[#D99B16] text-[#1A0833] text-xs font-black">
          بدء بث
        </button>
      </div>

      <div class="grid grid-cols-1 gap-2.5">
        ${streams.map(s => `
          <div class="bg-[#1B0738]/90 border border-[#FFD700]/25 rounded-2xl p-3 flex items-center justify-between">
            <div>
              <p class="text-sm font-black text-white">${s.title}</p>
              <p class="text-[11px] text-purple-200/80">المذيع: ${s.host} • 👁️ ${s.viewers} مشاهد</p>
            </div>
            <button type="button" onclick="watchLiveStream('${s.title.replace(/'/g, "\\'")}')" class="px-3 py-1.5 rounded-xl bg-[#2E0E54] border border-[#FFD700]/40 text-[#FFD700] text-xs font-bold">
              مشاهدة
            </button>
          </div>
        `).join("")}
      </div>
    `;
  };

  window.startUserLive = function () {
    const title = prompt("اكتب عنوان البث المباشر:");
    if (!title || !title.trim()) return;
    streams.unshift({
      id: "l_" + Date.now(),
      title: title.trim(),
      host: (window.currentUser && window.currentUser.name) || "أنت",
      viewers: 1
    });
    window.initLiveTab();
  };

  window.watchLiveStream = function (title) {
    alert("جاري فتح البث المباشر: " + title);
  };
})();
