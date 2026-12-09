(function () {
  'use strict';

  var FALLBACK_ROOMS = [
    { id: 111, title: 'غرفة الإدارة', hostName: 'الملكة حكاوي', av: '👸', mics: 10 },
    { id: 1002, title: 'سهرة الصعيد والجدعان', hostName: 'أبو الفوارس', av: '🦁', mics: 15 },
    { id: 1003, title: 'مجلس الملوك VIP', hostName: 'كابتن مصر', av: '🦅', mics: 5 },
    { id: 1004, title: 'سهرة النجوم 25 مايك', hostName: 'نور الهدى', av: '🦋', mics: 25 },
    { id: 1005, title: 'قعدة القرين والشرقية', hostName: 'وليد الصعيدي', av: '👑', mics: 10 },
    { id: 1006, title: 'ليلة الطرب والمواويل', hostName: 'صوت الليل', av: '🎙️', mics: 10 }
  ];

  function renderFallbackRoomsIfEmpty() {
    var grid = document.getElementById('rooms-grid');
    if (!grid) return;
    if (grid.children && grid.children.length > 0) return;

    window.rooms = Array.isArray(window.rooms) && window.rooms.length ? window.rooms : FALLBACK_ROOMS.map(function (r) {
      return {
        id: r.id,
        title: r.title,
        mics: r.mics,
        theme: 'queen',
        host: { id: String(r.id), name: r.hostName, av: r.av, bio: 'غرفة حكاوي كوين ✨' },
        micSlots: []
      };
    });

    grid.innerHTML = FALLBACK_ROOMS.map(function (r) {
      return (
        '<div class="rounded-2xl royal-card p-2.5 flex flex-col justify-between space-y-2 shadow-lg">' +
          '<div class="flex items-center gap-2 min-w-0">' +
            '<span class="w-8 h-8 rounded-full bg-black/40 border border-[#FFD700]/40 flex items-center justify-center text-base shrink-0">' + r.av + '</span>' +
            '<div class="min-w-0">' +
              '<div class="text-[11px] font-black text-white truncate">' + r.title + '</div>' +
              '<div class="text-[9px] text-purple-200/80 truncate">' + r.hostName + '</div>' +
            '</div>' +
          '</div>' +
          '<div class="text-[10px] text-purple-200/85 bg-black/30 rounded-xl px-2 py-1">🎙️ 0/' + r.mics + '</div>' +
          '<button type="button" onclick="if(typeof enterRoom===\'function\')enterRoom(' + r.id + ')" class="w-full py-1.5 rounded-xl gold-gradient text-[#1A0833] text-xs font-black">دخول الغرفة</button>' +
        '</div>'
      );
    }).join('');
  }

  if (typeof window.switchTab !== 'function') {
    window.switchTab = function (tabName, btnEl) {
      document.querySelectorAll('.tab-sec').forEach(function (sec) {
        sec.classList.add('hidden');
      });
      var sec = document.getElementById('tab-' + tabName);
      if (sec) sec.classList.remove('hidden');

      document.querySelectorAll('.nav-b').forEach(function (b) {
        b.classList.remove('text-[#FFD700]');
        b.classList.add('text-purple-300');
      });
      var active = btnEl || document.querySelector('.nav-b[data-tab="' + tabName + '"]');
      if (active) {
        active.classList.remove('text-purple-300');
        active.classList.add('text-[#FFD700]');
      }
      if (tabName === 'rooms') {
        if (typeof window.initRooms === 'function') window.initRooms();
        renderFallbackRoomsIfEmpty();
      }
    };
  }

  setTimeout(function () {
    if (typeof window.initRooms === 'function') {
      try { window.initRooms(); } catch (e) {}
    }
    renderFallbackRoomsIfEmpty();
  }, 800);

  setTimeout(renderFallbackRoomsIfEmpty, 2200);
})();
