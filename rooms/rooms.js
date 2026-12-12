// nav.js - إدارة شريط التنقل السفلي للستة أقسام
(function () {
  const TABS = [
    { id: "rooms", label: "الغرف", icon: "🎙️", loader: "initRoomsTab" },
    { id: "live", label: "مباشر", icon: "📺", loader: "initLiveTab" },
    { id: "moments", label: "لحظات", icon: "✨", loader: "initMomentsTab" },
    { id: "games", label: "ألعاب", icon: "🎮", loader: "initGamesTab" },
    { id: "messages", label: "رسائل", icon: "💬", loader: "initMessagesTab" },
    { id: "profile", label: "حسابي", icon: "👤", loader: "initProfileTab" }
  ];

  function renderNavBar() {
    let nav = document.getElementById("bottom-nav");
    if (!nav) {
      nav = document.createElement("nav");
      nav.id = "bottom-nav";
      nav.className = "fixed bottom-0 inset-x-0 z-40 bg-[#140526] border-t border-[#FFD700]/30 py-1.5 px-1 grid grid-cols-6 text-center";
      document.body.appendChild(nav);
    }

    nav.innerHTML = TABS.map((tab, idx) => `
      <button
        type="button"
        data-tab="${tab.id}"
        onclick="switchTab('${tab.id}', this)"
        class="nav-item flex flex-col items-center justify-center gap-0.5 py-1 rounded-lg transition ${idx === 0 ? "text-[#FFD700] bg-[#260B47]/60" : "text-purple-200/80"}"
      >
        <span class="text-base leading-none">${tab.icon}</span>
        <span class="text-[10px] font-bold leading-tight">${tab.label}</span>
      </button>
    `).join("");
  }

  window.switchTab = function (tabId, btnEl) {
    const validTab = TABS.find(t => t.id === tabId) || TABS[0];

    document.querySelectorAll(".tab-sec, .tab-panel").forEach(sec => {
      sec.classList.add("hidden");
    });

    let target = document.getElementById("tab-" + validTab.id);
    if (!target) {
      const main = document.querySelector("main") || document.body;
      target = document.createElement("section");
      target.id = "tab-" + validTab.id;
      target.className = "tab-sec space-y-3 pb-20";
      main.appendChild(target);
    }
    target.classList.remove("hidden");

    document.querySelectorAll(".nav-item, .nav-b, .tab-btn").forEach(btn => {
      const isActive = btnEl ? (btn === btnEl) : (btn.getAttribute("data-tab") === validTab.id);
      btn.classList.toggle("text-[#FFD700]", isActive);
      btn.classList.toggle("bg-[#260B47]/60", isActive);
      btn.classList.toggle("text-purple-200/80", !isActive);
      btn.classList.toggle("text-purple-300", !isActive);
    });

    if (typeof window[validTab.loader] === "function") {
      try {
        window[validTab.loader](target);
      } catch (err) {
        console.error("خطأ في تحميل التبويب:", validTab.id, err);
      }
    }
  };

  document.addEventListener("DOMContentLoaded", () => {
    renderNavBar();
    window.switchTab("rooms");
  });
})();
