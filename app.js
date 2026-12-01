(function () {
  window.currentUser = window.currentUser || {
    id: '809764',
    name: 'وليد الصعيدي',
    avatar: '👑',
    av: '👑',
    gender: 'ذكر',
    coins: 5000
  };

  if (typeof window.renderMics !== 'function') {
    window.renderMics = function () {};
  }
})();
