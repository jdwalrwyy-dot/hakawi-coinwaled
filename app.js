// حماية زر لوحة التحكم ليكون خاصاً بحساب الأدمن فقط
(function () {
  const ADMIN_EMAILS = ["YOUR_ADMIN_EMAIL@gmail.com"];
  const ADMIN_UIDS = []; // اختياري: ضع UID الخاص بك هنا لو أردت

  window.isHikawiAdmin = function (user) {
    const u = user || (window.firebase && firebase.auth ? firebase.auth().currentUser : null) || window.currentUser;
    if (!u) return false;
    const email = String(u.email || "").trim().toLowerCase();
    const uid = String(u.uid || "").trim();
    return ADMIN_EMAILS.map(e => e.toLowerCase()).includes(email) || (uid && ADMIN_UIDS.includes(uid));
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

  if (window.firebase && typeof firebase.auth === "function") {
    firebase.auth().onAuthStateChanged((user) => {
      window.syncAdminAccessUI(user);
    });
  }

  document.addEventListener("DOMContentLoaded", () => {
    window.syncAdminAccessUI();
  });
})();
