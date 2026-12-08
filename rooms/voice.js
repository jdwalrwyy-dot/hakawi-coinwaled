(function () {
  'use strict';

  var ICE_CONFIG = window.HIKAWI_RTC_CONFIG || {
    iceServers: [
      { urls: 'stun:stun.l.google.com:19302' },
      { urls: 'stun:stun1.l.google.com:19302' },
      {
        urls: 'turn:openrelay.metered.ca:80',
        username: 'openrelayproject',
        credential: 'openrelayproject'
      },
      {
        urls: 'turn:openrelay.metered.ca:443',
        username: 'openrelayproject',
        credential: 'openrelayproject'
      },
      {
        urls: 'turn:openrelay.metered.ca:443?transport=tcp',
        username: 'openrelayproject',
        credential: 'openrelayproject'
      }
    ]
  };
  var HEARTBEAT_MS = 20000;
  var STALE_MS = 60000;
  var micAlertShown = false;

  var S = null;

  function getDb() {
    try {
      if (window.HikawiRoomsHelpers && window.HikawiRoomsHelpers.initFirestore) {
        var d = window.HikawiRoomsHelpers.initFirestore();
        if (d) return d;
      }
      if (typeof firebase !== 'undefined' && firebase.firestore) return firebase.firestore();
    } catch (e) {}
    return null;
  }

  function myUid() {
    return String((window.currentUser && window.currentUser.id) || '').trim();
  }

  function isMuted() {
    var btn = document.getElementById('mute-btn');
    return !!(btn && String(btn.innerText || '').indexOf('🔇') !== -1);
  }

  function log() {
    try { console.warn.apply(console, ['[voice]'].concat([].slice.call(arguments))); } catch (e) {}
  }

  function baseRef(s) {
    return s.db.collection('voice_rooms').doc(String(s.roomId));
  }

  function join(roomId) {
    if (!roomId) return;
    if (S && String(S.roomId) === String(roomId)) return;
    leave();

    var database = getDb();
    var uid = myUid();
    if (!database || !uid || !window.RTCPeerConnection) {
      log('missing deps', { hasDb: !!database, uid: uid, hasRtc: !!window.RTCPeerConnection });
      return;
    }

    var s = {
      db: database,
      roomId: String(roomId),
      uid: uid,
      peerId: uid + '_' + Math.random().toString(36).slice(2, 8),
      joinedAt: Date.now(),
      members: {},
      speakers: {},
      pcs: {},
      audioEls: {},
      localTrack: null,
      isSpeaker: false,
      micPending: false,
      unsubs: [],
      hb: null
    };
    S = s;

    var base = baseRef(s);
    base.collection('members').doc(s.peerId).set({
      uid: s.uid,
      peerId: s.peerId,
      joinedAt: s.joinedAt,
      lastSeen: Date.now()
    }).catch(function (e) { log('member set', e && e.message); });

    s.hb = setInterval(function () {
      if (S !== s) return;
      base.collection('members').doc(s.peerId).set({ lastSeen: Date.now() }, { merge: true }).catch(function () {});
      reconcile(s);
    }, HEARTBEAT_MS);

    s.unsubs.push(base.collection('members').onSnapshot(function (snap) {
      if (S !== s) return;
      var members = {};
      snap.forEach(function (d) {
        var m = d.data() || {};
        if (!m.peerId || m.peerId === s.peerId || m.uid === s.uid) return;
        members[m.peerId] = m;
      });
      s.members = members;
      reconcile(s);
    }, function (e) { log('members listener', e && e.message); }));

    s.unsubs.push(base.collection('signals').where('to', '==', s.peerId).onSnapshot(function (snap) {
      if (S !== s) return;
      snap.docChanges().forEach(function (ch) {
        if (ch.type !== 'added') return;
        var d = ch.doc.data() || {};
        if (Number(d.ts || 0) < s.joinedAt - 5000) {
          ch.doc.ref.delete().catch(function () {});
          return;
        }
        handleSignal(s, d, function () {
          ch.doc.ref.delete().catch(function () {});
        });
      });
    }, function (e) { log('signals listener', e && e.message); }));

    s.unsubs.push(database.collection('rooms').doc(String(roomId)).onSnapshot(function (doc) {
      if (S !== s || !doc || !doc.exists) return;
      var data = doc.data() || {};
      var slots = Array.isArray(data.micSlots) ? data.micSlots : [];
      var speakers = {};
      slots.forEach(function (slot) {
        if (slot && slot.user && slot.user.id) speakers[String(slot.user.id)] = true;
      });
      s.speakers = speakers;

      var nowSpeaker = !!speakers[s.uid];
      if (nowSpeaker !== s.isSpeaker) {
        s.isSpeaker = nowSpeaker;
        if (nowSpeaker) startMic(s); else stopMic(s);
      }
      reconcile(s);
    }, function (e) { log('room listener', e && e.message); }));
  }

  function leave() {
    if (!S) return;
    var s = S;
    S = null;

    if (s.hb) clearInterval(s.hb);
    s.unsubs.forEach(function (fn) { try { fn(); } catch (e) {} });
    Object.keys(s.pcs).forEach(function (pid) { closePc(s, pid); });
    if (s.localTrack) {
      try { s.localTrack.stop(); } catch (e) {}
      s.localTrack = null;
    }
    try {
      baseRef(s).collection('members').doc(s.peerId).delete().catch(function () {});
    } catch (e) {}
  }

  function startMic(s) {
    if (s.micPending || s.localTrack) return;
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      log('getUserMedia غير مدعوم (يلزم HTTPS)');
      return;
    }
    s.micPending = true;
    navigator.mediaDevices.getUserMedia({
      audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true }
    }).then(function (stream) {
      s.micPending = false;
      var track = stream.getAudioTracks()[0];
      if (S !== s || !s.isSpeaker || !track) {
        stream.getTracks().forEach(function (t) { t.stop(); });
        return;
      }
      s.localTrack = track;
      applyMute();
      Object.keys(s.pcs).forEach(function (pid) { attachTrack(s, pid); });
    }).catch(function (err) {
      s.micPending = false;
      log('mic error', err && err.name);
      if (!micAlertShown) {
        micAlertShown = true;
        alert('تعذّر تشغيل المايك. اسمح للتطبيق باستخدام الميكروفون من إعدادات المتصفح ثم اجلس على المايك مرة أخرى.');
      }
    });
  }

  function stopMic(s) {
    if (s.localTrack) {
      try { s.localTrack.stop(); } catch (e) {}
      s.localTrack = null;
    }
    Object.keys(s.pcs).forEach(function (pid) {
      var e = s.pcs[pid];
      if (e && e.sender) e.sender.replaceTrack(null).catch(function () {});
    });
  }

  function attachTrack(s, pid) {
    var e = s.pcs[pid];
    if (e && e.sender && s.localTrack) {
      e.sender.replaceTrack(s.localTrack).catch(function (err) { log('replaceTrack', err && err.message); });
    }
  }

  function applyMute() {
    if (S && S.localTrack) S.localTrack.enabled = !isMuted();
  }

  function reconcile(s) {
    if (S !== s) return;
    var now = Date.now();
    var needed = {};

    Object.keys(s.members).forEach(function (pid) {
      var m = s.members[pid];
      if (now - Number(m.lastSeen || m.joinedAt || 0) > STALE_MS) return;
      if (s.isSpeaker || s.speakers[m.uid]) needed[pid] = true;
    });

    Object.keys(needed).forEach(function (pid) {
      if (s.pcs[pid]) return;
      ensurePc(s, pid);
      if (s.peerId < pid) makeOffer(s, pid);
    });

    Object.keys(s.pcs).forEach(function (pid) {
      var e = s.pcs[pid];
      if (!needed[pid] && now - e.createdAt > 15000) closePc(s, pid);
    });
  }

  function ensurePc(s, pid) {
    if (s.pcs[pid]) return s.pcs[pid];

    var pc = new RTCPeerConnection(ICE_CONFIG);
    var tr = pc.addTransceiver('audio', { direction: 'sendrecv' });
    var e = { pc: pc, sender: tr.sender, createdAt: Date.now(), pendingIce: [], remoteSet: false };
    s.pcs[pid] = e;

    if (s.localTrack) attachTrack(s, pid);

    pc.onicecandidate = function (ev) {
      if (ev.candidate) sendSignal(s, pid, 'ice', JSON.stringify(ev.candidate));
    };

    pc.ontrack = function (ev) {
      var stream = (ev.streams && ev.streams[0]) || new MediaStream([ev.track]);
      playStream(s, pid, stream);
    };

    pc.onconnectionstatechange = function () {
      var st = pc.connectionState;
      if (st === 'failed' || st === 'closed') {
        closePc(s, pid);
        setTimeout(function () { if (S === s) reconcile(s); }, 3000);
      }
    };

    return e;
  }

  function closePc(s, pid) {
    var e = s.pcs[pid];
    if (e) {
      try { e.pc.close(); } catch (err) {}
      delete s.pcs[pid];
    }
    var el = s.audioEls[pid];
    if (el) {
      try { el.srcObject = null; el.remove(); } catch (err) {}
      delete s.audioEls[pid];
    }
  }

  function playStream(s, pid, stream) {
    var el = s.audioEls[pid];
    if (!el) {
      el = document.createElement('audio');
      el.autoplay = true;
      el.setAttribute('playsinline', '');
      el.style.display = 'none';
      document.body.appendChild(el);
      s.audioEls[pid] = el;
    }
    el.srcObject = stream;
    var p = el.play();
    if (p && p.catch) {
      p.catch(function () {
        var unlock = function () {
          document.removeEventListener('click', unlock, true);
          Object.keys(s.audioEls).forEach(function (k) {
            try { s.audioEls[k].play(); } catch (err) {}
          });
        };
        document.addEventListener('click', unlock, true);
      });
    }
  }

  function sendSignal(s, to, type, data) {
    baseRef(s).collection('signals').add({
      from: s.peerId,
      to: to,
      type: type,
      data: data,
      ts: Date.now()
    }).catch(function (err) { log('signal send', err && err.message); });
  }

  function makeOffer(s, pid) {
    var e = s.pcs[pid];
    if (!e) return;
    e.pc.createOffer()
      .then(function (offer) { return e.pc.setLocalDescription(offer); })
      .then(function () { sendSignal(s, pid, 'offer', JSON.stringify(e.pc.localDescription)); })
      .catch(function (err) { log('offer', err && err.message); });
  }

  function flushIce(e) {
    var list = e.pendingIce.splice(0);
    list.forEach(function (c) {
      e.pc.addIceCandidate(c).catch(function () {});
    });
  }

  function handleSignal(s, d, done) {
    var ack = typeof done === 'function' ? done : function () {};
    var from = d.from;
    if (!from || !d.type) { ack(); return; }
    var payload;
    try { payload = JSON.parse(d.data); } catch (err) { ack(); return; }

    if (d.type === 'offer') {
      var e = ensurePc(s, from);
      e.pc.setRemoteDescription(payload)
        .then(function () {
          e.remoteSet = true;
          flushIce(e);
          return e.pc.createAnswer();
        })
        .then(function (answer) { return e.pc.setLocalDescription(answer); })
        .then(function () {
          sendSignal(s, from, 'answer', JSON.stringify(e.pc.localDescription));
          ack();
        })
        .catch(function (err) { log('answer', err && err.message); });
      return;
    }

    var entry = s.pcs[from];
    if (!entry) return;

    if (d.type === 'answer') {
      entry.pc.setRemoteDescription(payload)
        .then(function () {
          entry.remoteSet = true;
          flushIce(entry);
          ack();
        })
        .catch(function (err) { log('set answer', err && err.message); });
    } else if (d.type === 'ice') {
      if (entry.remoteSet) {
        entry.pc.addIceCandidate(payload).then(ack).catch(function () {});
      } else {
        entry.pendingIce.push(payload);
        ack();
      }
    } else {
      ack();
    }
  }

  function installHooks() {
    if (typeof window.enterRoom !== 'function' || typeof window.leaveRoom !== 'function') return false;
    if (window.enterRoom.__hikawiVoice) return true;

    var origEnter = window.enterRoom;
    window.enterRoom = function (roomId) {
      var result = origEnter.apply(this, arguments);
      try {
        var screen = document.getElementById('room-screen');
        if (!screen || !screen.classList.contains('hidden')) join(roomId);
      } catch (e) { log('join hook', e && e.message); }
      return result;
    };
    window.enterRoom.__hikawiVoice = true;

    var origLeave = window.leaveRoom;
    window.leaveRoom = function () {
      var result = origLeave.apply(this, arguments);
      try { leave(); } catch (e) {}
      return result;
    };

    if (typeof window.toggleMute === 'function') {
      var origMute = window.toggleMute;
      window.toggleMute = function () {
        var result = origMute.apply(this, arguments);
        try { applyMute(); } catch (e) {}
        return result;
      };
    }
    return true;
  }

  if (!installHooks()) {
    var tries = 0;
    var timer = setInterval(function () {
      tries += 1;
      if (installHooks() || tries > 40) clearInterval(timer);
    }, 300);
  }

  window.addEventListener('beforeunload', leave);
  window.addEventListener('pagehide', leave);

  window.HikawiVoice = {
    join: join,
    leave: leave,
    status: function () {
      if (!S) return { active: false };
      return {
        active: true,
        room: S.roomId,
        speaker: S.isSpeaker,
        mic: !!S.localTrack,
        peers: Object.keys(S.pcs).map(function (pid) {
          return { peer: pid, state: S.pcs[pid].pc.connectionState };
        })
      };
    }
  };
})();
