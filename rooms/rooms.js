(function () {
  const KEEP_ADMIN_ID = "111";
  const BLOCKED_ADMIN_ID = "1001";

  function extractRoomId(room) {
    if (!room || typeof room !== "object") return "";
    return String(room.id ?? room.roomId ?? room.ownerId ?? room.hostId ?? "").trim();
  }

  function sanitizeRoomsArray(arr) {
    if (!Array.isArray(arr)) return arr;
    let keptAdmin = false;
    return arr.filter((item) => {
      const id = extractRoomId(item);
      const title = String(item?.title ?? item?.name ?? item?.roomName ?? "").trim();
      if (id === BLOCKED_ADMIN_ID) return false;
      if (title.includes("غرفة الإدارة") || id === KEEP_ADMIN_ID) {
        if (id === KEEP_ADMIN_ID && !keptAdmin) {
          keptAdmin = true;
          return true;
        }
        if (!keptAdmin && !id) {
          keptAdmin = true;
          return true;
        }
        return false;
      }
      return true;
    });
  }

  // تنظيف أي مصفوفة غرف عامة
  ["roomsData", "sampleRooms", "rooms", "allRooms"].forEach((key) => {
    if (Array.isArray(window[key])) {
      window[key] = sanitizeRoomsArray(window[key]);
    }
  });

  // إزالة أي بطاقة في DOM تشير إلى 1001 أو تكرار غرفة الإدارة
  function cleanGrid1001() {
    const grid = document.getElementById("rooms-grid");
    if (!grid) return;
    let adminCount = 0;
    Array.from(grid.children).forEach((card) => {
      const html = card.outerHTML || "";
      const txt = card.textContent || "";
      if (html.includes(BLOCKED_ADMIN_ID) || txt.includes(BLOCKED_ADMIN_ID)) {
        card.remove();
        return;
      }
      if (txt.includes("غرفة الإدارة")) {
        adminCount += 1;
        if (adminCount > 1) card.remove();
      }
    });
  }

  document.addEventListener("DOMContentLoaded", () => {
    cleanGrid1001();
    const grid = document.getElementById("rooms-grid");
    if (grid) {
      new MutationObserver(cleanGrid1001).observe(grid, { childList: true, subtree: true });
    }
  });
})();
