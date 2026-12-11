(function () {
  'use strict';

  window.HikawiVoice = window.HikawiVoice || {
    engine: 'agora',
    join: function () {},
    leave: function () {},
    status: function () {
      return { active: false, engine: 'agora' };
    }
  };
})();
