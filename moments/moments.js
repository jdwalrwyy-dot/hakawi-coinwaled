// moments.js - قسم اللحظات والمنشورات السريعة
(function () {
  const posts = [
    { id: "m1", author: "وليد خطاب", text: "أحلى مساء على كل حبايب حكاوي كوين 👑✨", likes: 19 },
    { id: "m2", author: "أبو فارس", text: "منورين الدنيا يا رجالة وأهلاً بكل جديد.", likes: 12 }
  ];

  window.initMomentsTab = function (container) {
    const target = container || document.getElementById("tab-moments");
    if (!target) return;

    target.innerHTML = `
      <div class="bg-[#1B0738] border border-[#FFD700]/30 rounded-2xl p-3 space-y-2">
        <h2 class="text-sm font-black text-[#FFD700]">✨ اللحظات</h2>
        <textarea id="moment-input" rows="2" placeholder="اكتب لحظتك أو خاطرتك الآن..." class="w-full rounded-xl bg-[#0D041A] border border-[#FFD700]/25 p-2.5 text-xs text-white focus:outline-none"></textarea>
        <div class="flex justify-end">
          <button type="button" onclick="publishMoment()" class="px-4 py-1.5 rounded-xl bg-gradient-to-r from-[#FFD700] to-[#D99B16] text-[#1A0833] text-xs font-black">
            نشر لحظة
          </button>
        </div>
      </div>

      <div class="space-y-2.5">
        ${posts.map(p => `
          <div class="bg-[#1B0738]/90 border border-[#FFD700]/25 rounded-2xl p-3 space-y-2">
            <div class="flex items-center justify-between">
              <button type="button" onclick="openUserProfile({ name: '${p.author.replace(/'/g, "\\'")}' })" class="text-xs font-black text-[#FFD700] hover:underline">
                ${p.author}
              </button>
              <span class="text-[10px] text-purple-300">الآن</span>
            </div>
            <p class="text-xs text-purple-100 leading-relaxed">${p.text}</p>
            <button type="button" onclick="likeMoment('${p.id}')" class="text-xs text-pink-300 font-bold">
              ❤️ إعجاب (${p.likes})
            </button>
          </div>
        `).join("")}
      </div>
    `;
  };

  window.publishMoment = function () {
    const input = document.getElementById("moment-input");
    if (!input || !input.value.trim()) return;
    posts.unshift({
      id: "m_" + Date.now(),
      author: (window.currentUser && window.currentUser.name) || "مستخدم حكاوي",
      text: input.value.trim(),
      likes: 0
    });
    window.initMomentsTab();
  };

  window.likeMoment = function (id) {
    const post = posts.find(item => item.id === id);
    if (post) {
      post.likes += 1;
      window.initMomentsTab();
    }
  };
})();
