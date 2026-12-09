(function () {
  var LIVE_STORAGE_KEY = 'hikawi_queen_live_v4';
  var LIVE_REPORTS_KEY = 'hikawi_queen_live_reports_v1';
  var BIG_GIFT_THRESHOLD = 250;
  var DAILY_SUBDOMAIN = 'hikawi-queen';
  var DAILY_SDK_URL = 'https://unpkg.com/@daily-co/daily-js';

  var LIVE_GIFTS = [
    { id: 'rose', name: 'وردة', price: 20, icon: '🌹' },
    { id: 'heart', name: 'قلب', price: 50, icon: '❤️' },
    { id: 'mic', name: 'مايك', price: 150, icon: '🎙️' },
    { id: 'crown', name: 'تاج', price: 300, icon: '👑' },
    { id: 'falcon', name: 'صقر', price: 500, icon: '🦅' },
    { id: 'car', name: 'سيارة', price: 1000, icon: '🏎️' },
    { id: 'yacht', name: 'يخت', price: 2500, icon: '🛥️' },
    { id: 'palace', name: 'قصر', price: 5000, icon: '🏰' }
  ];

  var LIVE_BACKGROUNDS = [
    { id: 'royal', name: 'ستوديو ملكي', cls: 'from-[#2D0B59] via-[#170533] to-[#080212]' },
    { id: 'gold', name: 'قصر الذهب', cls: 'from-[#4A2E07] via-[#211303] to-[#0A0501]' },
    { id: 'neon', name: 'سهرة نيون', cls: 'from-[#1B0854] via-[#3A0A5E] to-[#080214]' },
    { id: 'crimson', name: 'سجادة حمراء', cls: 'from-[#520825] via-[#260414] to-[#0C0207]' }
  ];

  var DEFAULT_STREAMS = [
    {
      id: 'lv_101',
      mode: 'live',
      hostId: '111',
      host: 'الملكة حكاوي',
      av: '👸',
      title: 'سهرة حكاوي كوين المباشرة على الهواء 👑',
      viewers: 342,
      likes: 1280,
      theme: 'royal',
      cover: 'welcome.png',
      videoUrl: '',
      messages: [
        { sender: 'أبو الفوارس', text: 'منورين البث يا ملكة 🔥' },
        { sender: 'نور الهدى', text: 'أجمل سهرة في حكاوي كوين ✨' }
      ]
    },
    {
      id: 'lv_102',
      mode: 'live',
      hostId: '1005',
      host: 'وليد الصعيدي',
      av: '👑',
      title: 'مجلس القرين والصعيد لايف 🎙️',
      viewers: 219,
      likes: 860,
      theme: 'gold',
      cover: '',
      videoUrl: '',
      messages: [
        { sender: 'كابتن مصر', text: 'أحلى مسا على الجدعان 👑' }
      ]
    }
  ];

  var streams = [];
  var activeId = null;
  var camStream = null;
  var camActive = false;
  var micOn = true;
  var selectedGiftIdx = 0;
  var showGiftDrawer = false;
  var showCreatePanel = false;
  var createTab = 'live';
  var uploadedVideoDataUrl = '';
  var uploadedVideoName = '';
  var marqueeTimer = null;
  var observerReady = false;
  var chosenCreateTheme = 'royal';

  // حالة اتصال Daily الحقيقي
  var dailyCall = null;
  var dailyConnected = false;
  var dailyJoining = false;
  var dailyStatusText = '';
  var remoteMediaTracks = {};

  function esc(s) {
    return String(s || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function getUser() {
    if (window.currentUser && window.currentUser.name) return window.currentUser;
    window.currentUser = { id: '809764', name: 'وليد', av: '👑', coins: 0 };
    return window.currentUser;
  }

  function normalizeHostId(rawId, hostName) {
    var clean = String(rawId || '').trim();
    var name = String(hostName || '').trim();
    if (clean === 'host_queen' || name === 'الملكة حكاوي') return '111';
    if (clean === 'host_saidi' || name === 'وليد الصعيدي') return '1005';
    if (clean) return clean;
    return name ? ('host_' + name) : '111';
  }

  window.openLiveHostCard = function (streamId) {
    var st = streams.find(function (x) { return String(x.id) === String(streamId); });
    if (!st) return;
    showGiftDrawer = false;
    var resolvedId = normalizeHostId(st.hostId, st.host);
    var userObj = {
      id: resolvedId,
      name: String(st.host || ('مضيف ' + resolvedId)),
      av: String(st.av || '👑'),
      photo: st.cover && !st.cover.endsWith('welcome.png') ? String(st.cover) : '',
      bio: st.title ? String(st.title).slice(0, 90) : 'مضيف بث مباشر في حكاوي كوين ✨'
    };
    if (typeof window.openInspectedUserCard === 'function') {
      window.openInspectedUserCard(userObj);
    } else {
      alert('البطاقة غير متاحة حالياً، تأكد من تحميل social-user-modal.js');
    }
  };

  function loadStreams() {
    try {
      var raw = localStorage.getItem(LIVE_STORAGE_KEY);
      if (raw) {
        var parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length) {
          streams = parsed.map(function (item) {
            return Object.assign({}, item, {
              hostId: normalizeHostId(item.hostId, item.host)
            });
          });
          return;
        }
      }
    } catch (e) {}
    streams = JSON.parse(JSON.stringify(DEFAULT_STREAMS));
  }

  function saveStreams() {
    try {
      var serializable = streams.map(function (s) {
        var copy = Object.assign({}, s, {
          hostId: normalizeHostId(s.hostId, s.host)
        });
        if (copy.videoUrl && copy.videoUrl.indexOf('blob:') === 0) {
          copy.isSessionBlob = true;
        }
        return copy;
      });
      localStorage.setItem(LIVE_STORAGE_KEY, JSON.stringify(serializable));
    } catch (e) {}
  }

  function ensureLiveStyles() {
    if (document.getElementById('hikawi-live-tiktok-style')) return;
    var st = document.createElement('style');
    st.id = 'hikawi-live-tiktok-style';
    st.innerHTML = `
      @keyframes tiktokHeartFloat {
        0% { transform: translateY(0) scale(0.7) rotate(0deg); opacity: 1; }
        50% { transform: translateY(-95px) scale(1.15) rotate(-10deg); opacity: 0.9; }
        100% { transform: translateY(-195px) scale(0.95) rotate(12deg); opacity: 0; }
      }
      .tiktok-heart-anim {
        position: absolute;
        bottom: 12px;
        right: 14px;
        font-size: 26px;
        pointer-events: none;
        animation: tiktokHeartFloat 1.9s ease-out forwards;
      }
      @keyframes liveTickerRun {
        0% { transform: translateX(-110%); }
        100% { transform: translateX(110%); }
      }
      .live-ticker-anim {
        display: inline-flex;
        align-items: center;
        white-space: nowrap;
        animation: liveTickerRun 6.5s linear 1;
      }
      @keyframes livePulseDot {
        0%, 100% { opacity: 1; transform: scale(1); }
        50% { opacity: 0.45; transform: scale(1.25); }
      }
      .live-dot-pulse {
        animation: livePulseDot 1.3s infinite;
      }
    `;
    document.head.appendChild(st);
  }

  function loadDailySdk() {
    return new Promise(function (resolve, reject) {
      if (window.DailyIframe) {
        resolve(window.DailyIframe);
        return;
      }
      var existing = document.getElementById('daily-js-sdk');
      if (existing) {
        existing.addEventListener('load', function () {
          window.DailyIframe ? resolve(window.DailyIframe) : reject(new Error('DailyIframe unavailable'));
        });
        existing.addEventListener('error', function () {
          reject(new Error('Failed to load Daily SDK'));
        });
        return;
      }
      var sc = document.createElement('script');
      sc.id = 'daily-js-sdk';
      sc.src = DAILY_SDK_URL;
      sc.async = true;
      sc.onload = function () {
        window.DailyIframe ? resolve(window.DailyIframe) : reject(new Error('DailyIframe unavailable'));
      };
      sc.onerror = function () {
        reject(new Error('Failed to load Daily SDK'));
      };
      document.head.appendChild(sc);
    });
  }

  function clearRemoteTracks() {
    Object.keys(remoteMediaTracks).forEach(function (k) {
      var entry = remoteMediaTracks[k];
      if (entry && entry.audioEl && entry.audioEl.parentNode) {
        entry.audioEl.parentNode.removeChild(entry.audioEl);
      }
      if (entry && entry.videoEl && entry.videoEl.parentNode) {
        entry.videoEl.parentNode.removeChild(entry.videoEl);
      }
    });
    remoteMediaTracks = {};
  }

  function attachTrackToStage(participant, trackEvent) {
    if (!participant || participant.local || !trackEvent || !trackEvent.track) return;
    var id = participant.session_id || 'peer';
    if (!remoteMediaTracks[id]) {
      remoteMediaTracks[id] = { audioEl: null, videoEl: null, name: participant.user_name || 'ضيف' };
    }
    var entry = remoteMediaTracks[id];
    var track = trackEvent.track;

    if (track.kind === 'audio') {
      if (!entry.audioEl) {
        entry.audioEl = document.createElement('audio');
        entry.audioEl.autoplay = true;
        entry.audioEl.playsInline = true;
        document.body.appendChild(entry.audioEl);
      }
      entry.audioEl.srcObject = new MediaStream([track]);
      entry.audioEl.play().catch(function () {});
    } else if (track.kind === 'video') {
      var remoteBox = document.getElementById('lv-remote-videos');
      if (!remoteBox) return;
      if (!entry.videoEl) {
        entry.videoEl = document.createElement('video');
        entry.videoEl.autoplay = true;
        entry.videoEl.playsInline = true;
        entry.videoEl.className = 'w-28 h-36 rounded-2xl object-cover border-2 border-[#FFD700] shadow-lg bg-black';
        remoteBox.appendChild(entry.videoEl);
      }
      entry.videoEl.srcObject = new MediaStream([track]);
      entry.videoEl.play().catch(function () {});
    }
  }

  function detachTrackFromStage(participant, trackEvent) {
    if (!participant || !trackEvent || !trackEvent.track) return;
    var id = participant.session_id || 'peer';
    var entry = remoteMediaTracks[id];
    if (!entry) return;

    if (trackEvent.track.kind === 'audio' && entry.audioEl) {
      entry.audioEl.srcObject = null;
      if (entry.audioEl.parentNode) entry.audioEl.parentNode.removeChild(entry.audioEl);
      entry.audioEl = null;
    } else if (trackEvent.track.kind === 'video' && entry.videoEl) {
      entry.videoEl.srcObject = null;
      if (entry.videoEl.parentNode) entry.videoEl.parentNode.removeChild(entry.videoEl);
      entry.videoEl = null;
    }
  }

  function renderLocalCameraTrack(localTrack) {
    var v = document.getElementById('lv-cam-video');
    var scene = document.getElementById('lv-studio-scene');
    if (localTrack) {
      if (v) {
        v.srcObject = new MediaStream([localTrack]);
        v.classList.remove('hidden');
        v.play().catch(function () {});
      }
      if (scene) scene.classList.add('hidden');
      camActive = true;
    } else {
      if (v) {
        v.srcObject = null;
        v.classList.add('hidden');
      }
      if (scene && !camStream) scene.classList.remove('hidden');
      if (!camStream) camActive = false;
    }
  }

  async function joinDailyRoomForStream(streamItem) {
    if (!streamItem || streamItem.mode === 'video') return;
    if (dailyJoining) return;
    dailyJoining = true;
    dailyStatusText = 'جاري الاتصال بغرفة الصوت والصورة...';
    updateDailyHintDom();

    try {
      var DailyIframe = await loadDailySdk();
      if (dailyCall) {
        try { await dailyCall.leave(); } catch (e) {}
        try { await dailyCall.destroy(); } catch (e) {}
        dailyCall = null;
      }

      var u = getUser();
      var safeRoom = 'hikawi-' + String(streamItem.id || 'main').replace(/[^a-zA-Z0-9_-]/g, '');
      var roomUrl = 'https://' + DAILY_SUBDOMAIN + '.daily.co/' + safeRoom;

      dailyCall = DailyIframe.createCallObject({
        audioSource: micOn,
        videoSource: false
      });

      dailyCall.on('joined-meeting', function (ev) {
        dailyConnected = true;
        dailyJoining = false;
        dailyStatusText = 'متصل صوتياً ومرئياً عبر Daily (' + DAILY_SUBDOMAIN + '.daily.co)';
        if (ev && ev.participants && ev.participants.local) {
          var loc = ev.participants.local;
          if (loc.tracks && loc.tracks.video && loc.tracks.video.persistentTrack) {
            renderLocalCameraTrack(loc.tracks.video.persistentTrack);
          }
        }
        updateDailyHintDom();
      });

      dailyCall.on('track-started', function (ev) {
        if (!ev) return;
        if (ev.participant && ev.participant.local && ev.track && ev.track.kind === 'video') {
          renderLocalCameraTrack(ev.track);
        } else {
          attachTrackToStage(ev.participant, ev);
        }
      });

      dailyCall.on('track-stopped', function (ev) {
        if (!ev) return;
        if (ev.participant && ev.participant.local && ev.track && ev.track.kind === 'video') {
          renderLocalCameraTrack(null);
        } else {
          detachTrackFromStage(ev.participant, ev);
        }
      });

      dailyCall.on('participant-left', function (ev) {
        if (!ev || !ev.participant) return;
        var pid = ev.participant.session_id;
        var entry = remoteMediaTracks[pid];
        if (entry) {
          if (entry.audioEl && entry.audioEl.parentNode) entry.audioEl.parentNode.removeChild(entry.audioEl);
          if (entry.videoEl && entry.videoEl.parentNode) entry.videoEl.parentNode.removeChild(entry.videoEl);
          delete remoteMediaTracks[pid];
        }
      });

      dailyCall.on('left-meeting', function () {
        dailyConnected = false;
        dailyJoining = false;
        clearRemoteTracks();
        renderLocalCameraTrack(null);
        dailyStatusText = 'تم إنهاء الاتصال الصوتي والمرئي';
        updateDailyHintDom();
      });

      dailyCall.on('error', function (err) {
        dailyJoining = false;
        dailyConnected = false;
        dailyStatusText = 'وضع الستوديو جاهز (تأكد من صلاحيات المايك/الكاميرا أو إعداد الغرفة في Daily)';
        updateDailyHintDom();
        console.warn('Daily call event error:', err);
      });

      await dailyCall.join({
        url: roomUrl,
        userName: (u.av ? u.av + ' ' : '') + (u.name || 'مستخدم')
      });
    } catch (err) {
      dailyJoining = false;
      dailyConnected = false;
      dailyStatusText = 'وضع الستوديو المباشر نشط (تعذر فتح غرفة Daily حالياً)';
      updateDailyHintDom();
      console.warn('joinDailyRoomForStream error:', err);
    }
  }

  function leaveDailyRoom() {
    clearRemoteTracks();
    dailyConnected = false;
    dailyJoining = false;
    dailyStatusText = '';
    var instance = dailyCall;
    dailyCall = null;
    if (instance) {
      instance.leave().catch(function () {}).finally(function () {
        instance.destroy().catch(function () {});
      });
    }
  }

  function updateDailyHintDom() {
    var hintEl = document.getElementById('lv-cam-hint');
    if (hintEl && dailyStatusText) {
      hintEl.innerText = dailyStatusText;
    }
  }

  function stopCam() {
    try {
      if (camStream && camStream.getTracks) {
        camStream.getTracks().forEach(function (t) { t.stop(); });
      }
    } catch (e) {}
    camStream = null;
    camActive = false;
    leaveDailyRoom();
  }

  function attachObserver() {
    if (observerReady) return;
    var sec = document.getElementById('tab-live');
    if (!sec || typeof MutationObserver === 'undefined') return;
    var obs = new MutationObserver(function () {
      if (!sec.classList.contains('hidden')) {
        window.initLive();
      } else {
        stopCam();
      }
    });
    obs.observe(sec, { attributes: true, attributeFilter: ['class'] });
    observerReady = true;
  }

  function getThemeClass(themeId) {
    var found = LIVE_BACKGROUNDS.find(function (b) { return b.id === themeId; });
    return found ? found.cls : LIVE_BACKGROUNDS[0].cls;
  }

  window.initLive = function () {
    try {
      ensureLiveStyles();
      var sec = document.getElementById('tab-live');
      if (!sec) return;
      if (!streams.length) loadStreams();
      attachObserver();

      if (activeId) {
        var current = streams.find(function (x) { return x.id === activeId; });
        if (current) {
          renderTikTokStage(sec, current);
          if (current.mode !== 'video' && !dailyCall && !dailyJoining) {
            joinDailyRoomForStream(current);
          }
          return;
        }
        activeId = null;
      }

      stopCam();
      renderLiveLobby(sec);
    } catch (e) {
      console.error('initLive error:', e);
    }
  };

  function renderLiveLobby(sec) {
    sec.innerHTML = `
      <div class="space-y-3">
        <div class="royal-card rounded-2xl p-3 space-y-2.5">
          <div class="flex items-center justify-between">
            <div class="flex items-center gap-1.5">
              <span class="w-2 h-2 rounded-full bg-red-500 live-dot-pulse"></span>
              <span class="text-xs font-black text-[#FFD700]">بث مباشر & فيديو لايف</span>
            </div>
            <button type="button" onclick="toggleCreateLivePanel()" class="px-3.5 py-1.5 rounded-xl gold-gradient text-[#1A0833] text-xs font-black gold-glow">
              ${showCreatePanel ? 'إغلاق ✕' : '+ ابدأ بث / أرسل فيديو'}
            </button>
          </div>

          ${showCreatePanel ? `
            <div class="pt-2 border-t border-purple-500/25 space-y-2.5">
              <div class="grid grid-cols-2 gap-1.5 bg-[#120424] p-1 rounded-xl">
                <button type="button" onclick="setLiveCreateTab('live')" class="py-1.5 rounded-lg text-xs font-black ${createTab === 'live' ? 'gold-gradient text-[#1A0833]' : 'text-purple-300'}">📹 فتح بث مباشر</button>
                <button type="button" onclick="setLiveCreateTab('video')" class="py-1.5 rounded-lg text-xs font-black ${createTab === 'video' ? 'gold-gradient text-[#1A0833]' : 'text-purple-300'}">🎬 إرسال فيديو</button>
              </div>

              <input id="lv-new-title" type="text" placeholder="${createTab === 'live' ? 'اكتب عنوان البث المباشر...' : 'اكتب عنوان الفيديو...'}" class="w-full bg-[#140426] border border-[#FFD700]/40 rounded-xl px-3 py-2 text-xs text-white outline-none" />

              ${createTab === 'live' ? `
                <div class="space-y-1">
                  <label class="block text-[10px] text-purple-300">خلفية ستوديو البث:</label>
                  <div class="grid grid-cols-4 gap-1.5" id="lv-theme-picker">
                    ${LIVE_BACKGROUNDS.map(function (bg, idx) {
                      return `<button type="button" data-theme="${bg.id}" onclick="selectLiveCreateTheme('${bg.id}', this)" class="lv-th-btn py-1.5 px-1 rounded-xl border ${idx === 0 ? 'border-[#FFD700]' : 'border-white/15'} bg-gradient-to-br ${bg.cls} text-[9px] font-bold text-white">${esc(bg.name)}</button>`;
                    }).join('')}
                  </div>
                </div>
                <button type="button" onclick="launchNewLive('live')" class="w-full py-2.5 rounded-xl bg-gradient-to-r from-red-600 to-pink-600 text-white text-xs font-black shadow-lg">🔴 انطلق في البث المباشر الآن</button>
              ` : `
                <div class="space-y-2">
                  <label class="flex items-center justify-center gap-2 w-full py-2 px-3 rounded-xl bg-[#1D0838] border border-dashed border-[#FFD700]/50 text-xs font-bold text-[#FFD700] cursor-pointer">
                    <span>📁 ${uploadedVideoName ? esc(uploadedVideoName) : 'اختر فيديو من جهازك (MP4 / WebM)'}</span>
                    <input type="file" accept="video/*" onchange="handleLiveVideoFile(this)" class="hidden" />
                  </label>
                  <input id="lv-video-url-inp" type="url" placeholder="أو الصق رابط فيديو مباشر (https://...mp4)" class="w-full bg-[#140426] border border-purple-500/35 rounded-xl px-3 py-2 text-xs text-white outline-none" />
                  <button type="button" onclick="launchNewLive('video')" class="w-full py-2.5 rounded-xl gold-gradient text-[#1A0833] text-xs font-black shadow-lg">🚀 نشر الفيديو للبث والمشاهدة</button>
                </div>
              `}
            </div>
          ` : ''}
        </div>

        <div class="grid grid-cols-2 gap-2.5">
          ${streams.map(function (s) {
            var isVideo = s.mode === 'video';
            return `
              <div onclick="enterLiveStream('${esc(s.id)}')" class="royal-card rounded-2xl overflow-hidden cursor-pointer relative group active:scale-[0.98] transition">
                <div class="h-44 relative bg-gradient-to-b ${getThemeClass(s.theme)} flex flex-col items-center justify-center p-3 text-center">
                  ${s.cover ? `<img src="${esc(s.cover)}" class="absolute inset-0 w-full h-full object-cover object-top opacity-75" onerror="this.style.display='none'" />` : ''}
                  <div class="absolute inset-0 bg-gradient-to-t from-black/90 via-black/25 to-black/40"></div>

                  <div class="absolute top-2 inset-x-2 flex items-center justify-between z-10">
                    <span class="px-2 py-0.5 rounded-md ${isVideo ? 'bg-[#B026FF]' : 'bg-red-600'} text-white text-[9px] font-black flex items-center gap-1">
                      ${isVideo ? '🎬 فيديو' : '<span class="w-1.5 h-1.5 rounded-full bg-white live-dot-pulse"></span> LIVE'}
                    </span>
                    <span class="px-2 py-0.5 rounded-md bg-black/60 text-white text-[9px] font-bold">👁️ ${Number(s.viewers || 1)}</span>
                  </div>

                  ${!s.cover ? `<div class="relative z-10 text-4xl mb-1">${esc(s.av || (isVideo ? '🎬' : '👑'))}</div>` : ''}

                  <div class="absolute bottom-2 inset-x-2 z-10 text-right space-y-0.5">
                    <p class="text-[11px] font-black text-white leading-4 line-clamp-2">${esc(s.title)}</p>
                    <div class="flex items-center gap-1 text-[10px] text-[#FFD700] font-bold">
                      <span>${esc(s.av || '👑')}</span>
                      <span class="truncate">${esc(s.host)}</span>
                    </div>
                  </div>
                </div>
              </div>
            `;
          }).join('')}
        </div>
      </div>
    `;
  }

  window.toggleCreateLivePanel = function () {
    showCreatePanel = !showCreatePanel;
    window.initLive();
  };

  window.setLiveCreateTab = function (tab) {
    createTab = tab;
    window.initLive();
  };

  window.selectLiveCreateTheme = function (themeId, btnEl) {
    chosenCreateTheme = themeId;
    document.querySelectorAll('.lv-th-btn').forEach(function (b) {
      b.classList.remove('border-[#FFD700]');
      b.classList.add('border-white/15');
    });
    if (btnEl) {
      btnEl.classList.remove('border-white/15');
      btnEl.classList.add('border-[#FFD700]');
    }
  };

  window.handleLiveVideoFile = function (input) {
    if (!input || !input.files || !input.files[0]) return;
    var file = input.files[0];
    uploadedVideoName = file.name;
    try {
      uploadedVideoDataUrl = URL.createObjectURL(file);
    } catch (e) {
      uploadedVideoDataUrl = '';
    }
    window.initLive();
  };

  window.launchNewLive = function (mode) {
    var u = getUser();
    var titleInp = document.getElementById('lv-new-title');
    var title = titleInp && titleInp.value.trim()
      ? titleInp.value.trim()
      : (mode === 'video' ? 'فيديو جديد من ' + u.name : 'بث مباشر لـ ' + u.name);

    var videoUrl = '';
    if (mode === 'video') {
      var urlInp = document.getElementById('lv-video-url-inp');
      var typedUrl = urlInp ? urlInp.value.trim() : '';
      videoUrl = uploadedVideoDataUrl || typedUrl;
      if (!videoUrl) {
        return alert('اختر ملف فيديو من جهازك أو الصق رابط فيديو أولاً');
      }
    }

    var item = {
      id: 'lv_' + Date.now(),
      mode: mode,
      hostId: String(u.id || ''),
      host: u.name,
      av: u.av || '👑',
      title: title,
      viewers: 1,
      likes: 1,
      theme: chosenCreateTheme || 'royal',
      cover: '',
      videoUrl: videoUrl,
      messages: [
        { sender: 'النظام', text: mode === 'video' ? 'نشر ' + u.name + ' فيديو للمشاهدة المباشرة 🎬' : 'بدأ ' + u.name + ' بثاً مباشراً الآن 🔴' }
      ]
    };

    streams.unshift(item);
    activeId = item.id;
    showCreatePanel = false;
    showGiftDrawer = false;
    uploadedVideoDataUrl = '';
    uploadedVideoName = '';
    saveStreams();
    window.initLive();
  };

  window.enterLiveStream = function (id) {
    var st = streams.find(function (x) { return x.id === id; });
    if (!st) return;
    st.viewers = Number(st.viewers || 1) + 1;
    var u = getUser();
    st.messages = Array.isArray(st.messages) ? st.messages : [];
    st.messages.push({ sender: u.name, text: 'انضم إلى البث 👋' });
    activeId = st.id;
    showGiftDrawer = false;
    saveStreams();
    window.initLive();
  };

  window.exitLiveStream = function () {
    stopCam();
    activeId = null;
    showGiftDrawer = false;
    window.initLive();
  };

  function renderTikTokStage(sec, st) {
    var u = getUser();
    var isVideo = st.mode === 'video';
    var msgs = Array.isArray(st.messages) ? st.messages.slice(-25) : [];

    sec.innerHTML = `
      <div class="relative w-full h-[80dvh] rounded-3xl overflow-hidden border border-[#FFD700]/35 bg-gradient-to-b ${getThemeClass(st.theme)} shadow-2xl flex flex-col justify-between select-none">

        <div class="absolute inset-0 z-0 flex items-center justify-center overflow-hidden">
          ${isVideo && st.videoUrl ? `
            <video id="lv-uploaded-video" src="${esc(st.videoUrl)}" playsinline autoplay loop controls class="w-full h-full object-contain bg-black"></video>
          ` : `
            <video id="lv-cam-video" autoplay playsinline muted class="${camActive ? '' : 'hidden'} w-full h-full object-cover"></video>
            <div id="lv-studio-scene" class="${camActive ? 'hidden' : ''} w-full h-full flex flex-col items-center justify-center p-6 text-center relative">
              ${st.cover ? `<img src="${esc(st.cover)}" class="absolute inset-0 w-full h-full object-cover object-top opacity-45" onerror="this.style.display='none'" />` : ''}
              <div class="relative z-10 flex flex-col items-center">
                <button type="button" onclick="openLiveHostCard('${esc(st.id)}')" class="w-24 h-24 rounded-full bg-[#2A0D4E]/90 border-2 border-[#FFD700] flex items-center justify-center text-5xl shadow-2xl mb-3 active:scale-95 transition" title="عرض بطاقة المضيف">
                  ${esc(st.av || '👑')}
                </button>
                <span class="px-3 py-1 rounded-full bg-red-600/90 text-white text-[10px] font-black mb-2">
                  ${isVideo ? '🎬 عرض فيديو' : (dailyConnected ? '🟢 متصل صوت وصورة (Daily)' : '🔴 بث صوتي ومرئي مباشر')}
                </span>
                <h3 class="text-base font-black text-white max-w-xs leading-6">${esc(st.title)}</h3>
                <p id="lv-cam-hint" class="text-[11px] text-purple-200/85 mt-1.5">${esc(dailyStatusText)}</p>
              </div>
            </div>
          `}
        </div>

        <div id="lv-remote-videos" class="absolute top-16 left-3 z-20 flex flex-col gap-2 pointer-events-none"></div>

        <div id="lv-fx-layer" class="absolute inset-0 z-30 pointer-events-none overflow-hidden"></div>

        <div id="lv-big-marquee" class="hidden absolute top-16 inset-x-0 z-30 pointer-events-none overflow-hidden bg-gradient-to-r from-[#4A148C]/95 via-[#8E24AA]/95 to-[#4A148C]/95 border-y border-[#FFD700] py-1.5 shadow-xl">
          <div id="lv-marquee-txt" class="live-ticker-anim text-xs font-black text-[#FFD700] px-4"></div>
        </div>

        <div class="relative z-20 p-3 bg-gradient-to-b from-black/80 via-black/35 to-transparent flex items-center justify-between gap-2">
          <button type="button" onclick="openLiveHostCard('${esc(st.id)}')" class="flex items-center gap-2 bg-black/55 hover:bg-black/75 backdrop-blur-md border border-white/15 hover:border-[#FFD700]/60 rounded-full pl-3 pr-1.5 py-1 max-w-[65%] text-right transition active:scale-95" title="عرض بطاقة صاحب البث">
            <div class="w-8 h-8 rounded-full bg-[#2A0D4E] border border-[#FFD700] flex items-center justify-center text-base shrink-0">
              ${esc(st.av || '👑')}
            </div>
            <div class="min-w-0">
              <div class="text-[11px] font-black text-white truncate">${esc(st.host)}</div>
              <div class="text-[9px] text-[#FFD700] flex items-center gap-1.5">
                <span>❤️ ${Number(st.likes || 0).toLocaleString()}</span>
                <span>•</span>
                <span>${isVideo ? 'فيديو' : 'Daily'}</span>
              </div>
            </div>
          </button>

          <div class="flex items-center gap-1.5 shrink-0">
            <span class="px-2.5 py-1 rounded-full bg-black/60 border border-white/15 text-[10px] font-black text-white">
              👁️ ${Number(st.viewers || 1)}
            </span>
            <button type="button" onclick="reportLiveStream('${esc(st.id)}')" title="إبلاغ" class="w-8 h-8 rounded-full bg-black/60 border border-amber-400/40 text-amber-300 text-xs font-black">🚩</button>
            <button type="button" onclick="exitLiveStream()" class="w-8 h-8 rounded-full bg-red-600/90 text-white text-xs font-black">✕</button>
          </div>
        </div>

        <div class="relative z-20 p-3 bg-gradient-to-t from-black/90 via-black/45 to-transparent space-y-2.5">
          <div class="flex items-end justify-between gap-2">
            <div id="lv-comments-box" class="flex-1 max-h-36 overflow-y-auto space-y-1.5 pr-1">
              ${msgs.map(function (m) {
                return `
                  <div class="inline-block max-w-full bg-black/50 backdrop-blur-sm border border-white/10 rounded-2xl px-2.5 py-1 text-[11px] leading-4">
                    <span class="font-black text-[#FFD700]">${esc(m.sender)}:</span>
                    <span class="text-white break-words">${esc(m.text)}</span>
                  </div>
                `;
              }).join('')}
            </div>

            <div class="flex flex-col items-center gap-2.5 shrink-0 pb-1">
              <button type="button" onclick="sendTikTokLike('${esc(st.id)}')" class="w-10 h-10 rounded-full bg-black/60 border border-pink-400/45 flex flex-col items-center justify-center active:scale-125 transition">
                <span class="text-base leading-none">❤️</span>
                <span class="text-[8px] font-bold text-pink-200 mt-0.5">${Number(st.likes || 0)}</span>
              </button>

              <button type="button" onclick="toggleLiveGiftDrawer()" class="w-10 h-10 rounded-full gold-gradient text-[#1A0833] flex flex-col items-center justify-center shadow-lg active:scale-95 transition">
                <span class="text-base leading-none">🎁</span>
                <span class="text-[8px] font-black mt-0.5">هدية</span>
              </button>

              ${!isVideo ? `
                <button type="button" onclick="toggleTikTokCam()" class="w-10 h-10 rounded-full bg-black/60 border border-[#FFD700]/40 flex flex-col items-center justify-center text-white">
                  <span class="text-sm leading-none">${camActive ? '📷' : '🎥'}</span>
                  <span class="text-[8px] text-purple-200 mt-0.5">كاميرا</span>
                </button>
                <button type="button" onclick="toggleTikTokMic()" class="w-10 h-10 rounded-full bg-black/60 border border-white/20 flex flex-col items-center justify-center text-white">
                  <span class="text-sm leading-none">${micOn ? '🎙️' : '🔇'}</span>
                  <span class="text-[8px] text-purple-200 mt-0.5">صوت</span>
                </button>
              ` : ''}
            </div>
          </div>

          <form onsubmit="postTikTokComment(event, '${esc(st.id)}')" class="flex items-center gap-2">
            <input id="lv-comment-inp" type="text" placeholder="أضف تعليقاً..." class="flex-1 bg-black/65 border border-white/20 rounded-full px-3.5 py-2 text-xs text-white placeholder-purple-200/70 outline-none" />
            <button type="submit" class="px-4 py-2 rounded-full gold-gradient text-[#1A0833] text-xs font-black">إرسال</button>
          </form>
        </div>

        ${showGiftDrawer ? `
          <div class="absolute inset-x-0 bottom-0 z-40 bg-[#180530]/98 border-t-2 border-[#FFD700] rounded-t-3xl p-3 space-y-2.5 shadow-2xl">
            <div class="flex items-center justify-between border-b border-purple-500/25 pb-1.5">
              <span class="text-xs font-black text-[#FFD700]">🎁 إرسال هدية إلى ${esc(st.host)}</span>
              <button type="button" onclick="toggleLiveGiftDrawer()" class="w-6 h-6 rounded-full bg-white/10 text-xs font-bold">✕</button>
            </div>
            <div class="grid grid-cols-4 gap-1.5">
              ${LIVE_GIFTS.map(function (g, idx) {
                return `
                  <button type="button" onclick="pickLiveGift(${idx})" class="p-1.5 rounded-xl border text-center ${selectedGiftIdx === idx ? 'border-[#FFD700] bg-[#33105E]' : 'border-purple-500/25 bg-[#210840]'}">
                    <div class="text-xl">${g.icon}</div>
                    <div class="text-[10px] font-bold text-white truncate">${g.name}</div>
                    <div class="text-[9px] text-[#FFD700]">🪙 ${g.price}</div>
                  </button>
                `;
              }).join('')}
            </div>
            <div class="flex items-center justify-between gap-2 pt-1">
              <span class="text-[11px] font-black text-[#FFD700]">رصيدك: 🪙 ${Number(u.coins || 0).toLocaleString()}</span>
              <button type="button" onclick="sendTikTokGift('${esc(st.id)}')" class="px-5 py-2 rounded-full gold-gradient text-[#1A0833] text-xs font-black">رمي الهدية 🚀</button>
            </div>
          </div>
        ` : ''}
      </div>
    `;

    var box = document.getElementById('lv-comments-box');
    if (box) box.scrollTop = box.scrollHeight;

    if (camActive && camStream) {
      var v = document.getElementById('lv-cam-video');
      if (v) v.srcObject = camStream;
    }

    Object.keys(remoteMediaTracks).forEach(function (pid) {
      var entry = remoteMediaTracks[pid];
      if (entry && entry.videoEl && entry.videoEl.srcObject) {
        var remoteBox = document.getElementById('lv-remote-videos');
        if (remoteBox && !entry.videoEl.parentNode) {
          remoteBox.appendChild(entry.videoEl);
        }
      }
    });
  }

  window.toggleTikTokCam = async function () {
    var hintEl = document.getElementById('lv-cam-hint');
    var nextCamState = !camActive;

    if (dailyCall && dailyConnected) {
      try {
        await dailyCall.setLocalVideo(nextCamState);
        camActive = nextCamState;
        if (!nextCamState) renderLocalCameraTrack(null);
        window.initLive();
        return;
      } catch (e) {}
    }

    if (!nextCamState) {
      try {
        if (camStream && camStream.getTracks) {
          camStream.getTracks().forEach(function (t) { t.stop(); });
        }
      } catch (e) {}
      camStream = null;
      camActive = false;
      window.initLive();
      return;
    }

    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        if (hintEl) hintEl.innerText = 'المتصفح الحالي يعمل في وضع الستوديو (الكاميرا غير متاحة هنا)';
        return;
      }
      var stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user' }, audio: false });
      camStream = stream;
      camActive = true;
      window.initLive();
    } catch (err) {
      camActive = false;
      if (hintEl) {
        hintEl.innerText = 'تم تشغيل وضع الستوديو المباشر (الكاميرا محجوبة في هذا المتصفح)';
      }
    }
  };

  window.toggleTikTokMic = async function () {
    micOn = !micOn;
    if (dailyCall) {
      try {
        await dailyCall.setLocalAudio(micOn);
      } catch (e) {}
    }
    window.initLive();
  };

  window.sendTikTokLike = function (id) {
    var st = streams.find(function (x) { return x.id === id; });
    if (!st) return;
    st.likes = Number(st.likes || 0) + 1;
    saveStreams();

    var fx = document.getElementById('lv-fx-layer');
    if (fx) {
      var hearts = ['❤️', '💖', '💛', '👑'];
      var h = document.createElement('div');
      h.className = 'tiktok-heart-anim';
      h.innerText = hearts[Math.floor(Math.random() * hearts.length)];
      h.style.right = (14 + Math.floor(Math.random() * 28)) + 'px';
      fx.appendChild(h);
      setTimeout(function () { h.remove(); }, 1950);
    }

    var likeBtns = document.querySelectorAll('#tab-live button span');
    likeBtns.forEach(function (sp) {
      if (sp.previousElementSibling && sp.previousElementSibling.innerText === '❤️') {
        sp.innerText = st.likes;
      }
    });
  };

  window.postTikTokComment = function (e, id) {
    e.preventDefault();
    var inp = document.getElementById('lv-comment-inp');
    var st = streams.find(function (x) { return x.id === id; });
    if (!inp || !st) return;
    var txt = inp.value.trim();
    if (!txt) return;
    var u = getUser();
    st.messages.push({ sender: u.name, text: txt });
    saveStreams();
    if (typeof window.recordUserComment === 'function') {
      window.recordUserComment(1);
    }
    window.initLive();
  };

  window.toggleLiveGiftDrawer = function () {
    showGiftDrawer = !showGiftDrawer;
    window.initLive();
  };

  window.pickLiveGift = function (idx) {
    selectedGiftIdx = idx;
    window.initLive();
  };

  function launchTikTokGiftFly(icon) {
    var fx = document.getElementById('lv-fx-layer');
    if (!fx) return;
    var rect = fx.getBoundingClientRect();
    var startX = rect.width * 0.78;
    var startY = rect.height * 0.84;
    var endX = rect.width * 0.5;
    var endY = rect.height * 0.34;

    var el = document.createElement('div');
    el.innerText = icon;
    el.style.position = 'absolute';
    el.style.left = '0px';
    el.style.top = '0px';
    el.style.fontSize = '52px';
    el.style.filter = 'drop-shadow(0 6px 16px rgba(255, 215, 0, 0.9))';
    el.style.transform = 'translate3d(' + (startX - 26) + 'px, ' + (startY - 26) + 'px, 0) scale(0.9)';
    el.style.transition = 'transform 1900ms cubic-bezier(0.22, 1, 0.36, 1), opacity 350ms ease 1650ms';
    fx.appendChild(el);

    requestAnimationFrame(function () {
      requestAnimationFrame(function () {
        el.style.transform = 'translate3d(' + (endX - 26) + 'px, ' + (endY - 26) + 'px, 0) scale(1.45)';
      });
    });

    setTimeout(function () { el.style.opacity = '0'; }, 1700);
    setTimeout(function () { el.remove(); }, 2100);
  }

  function triggerLiveBigTicker(text) {
    var box = document.getElementById('lv-big-marquee');
    var track = document.getElementById('lv-marquee-txt');
    if (!box || !track) return;
    if (marqueeTimer) clearTimeout(marqueeTimer);
    track.classList.remove('live-ticker-anim');
    void track.offsetWidth;
    track.innerText = text;
    box.classList.remove('hidden');
    track.classList.add('live-ticker-anim');
    marqueeTimer = setTimeout(function () {
      box.classList.add('hidden');
      track.classList.remove('live-ticker-anim');
    }, 6600);
  }

  window.sendTikTokGift = function (id) {
    var st = streams.find(function (x) { return x.id === id; });
    var g = LIVE_GIFTS[selectedGiftIdx] || LIVE_GIFTS[0];
    if (!st || !g) return;
    var u = getUser();

    if (Number(u.coins || 0) < g.price) {
      if (typeof window.openGooglePlayTopup === 'function') {
        window.openGooglePlayTopup();
        return;
      }
      return alert('رصيد الكوينز غير كافٍ، الشحن متاح من Google Play فقط 🔒');
    }

    u.coins = Number(u.coins) - g.price;
    if (typeof window.saveUserState === 'function') window.saveUserState();
    if (typeof window.syncUserUI === 'function') window.syncUserUI();

    if (typeof window.recordUserGift === 'function') {
      window.recordUserGift(1);
    }

    var summary = u.name + ' أرسل ' + g.icon + ' ' + g.name + ' إلى ' + st.host + ' (🪙 ' + g.price + ')';
    st.messages.push({ sender: u.name, text: 'أرسل ' + g.icon + ' ' + g.name + ' (🪙 ' + g.price + ')' });
    showGiftDrawer = false;
    saveStreams();
    window.initLive();

    launchTikTokGiftFly(g.icon);
    if (Number(g.price) >= BIG_GIFT_THRESHOLD) {
      triggerLiveBigTicker('👑 دعم ملكي مباشر: ' + summary + ' ✨');
    }
  };

  window.reportLiveStream = function (id) {
    var st = streams.find(function (x) { return x.id === id; });
    if (!st) return;
    var reason = prompt('سبب البلاغ عن البث (' + st.title + '):\n1- محتوى غير لائق\n2- إزعاج أو سبام\n3- احتيال\nاكتب السبب:');
    if (!reason || !reason.trim()) return;
    try {
      var raw = localStorage.getItem(LIVE_REPORTS_KEY);
      var arr = raw ? JSON.parse(raw) : [];
      arr.unshift({ streamId: st.id, title: st.title, host: st.host, reason: reason.trim(), time: new Date().toISOString() });
      localStorage.setItem(LIVE_REPORTS_KEY, JSON.stringify(arr.slice(0, 50)));
    } catch (e) {}
    alert('تم استلام بلاغك بنجاح ✅');
  };

  window.initLive();
  document.addEventListener('DOMContentLoaded', window.initLive);
  setTimeout(window.initLive, 250);
  setTimeout(window.initLive, 800);
})();
