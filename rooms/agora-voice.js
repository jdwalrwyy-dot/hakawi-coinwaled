// rooms/agora-voice.js
// نظام الغرف الصوتية باستخدام Agora RTC SDK

(function () {
  "use strict";

  const AGORA_APP_ID = "3cffcd6d1d8e421f94e329c440bd976b";

  let agoraClient = null;
  let microphoneTrack = null;
  let activeRoomId = null;
  let isJoining = false;

  const remoteUsers = new Map();

  function showMessage(message, isError) {
    const status = document.getElementById("agora-voice-status");
    if (!status) return;

    status.textContent = message;
    status.style.color = isError ? "#ff8b8b" : "#f5d36a";
  }

  function createVoiceInterface() {
    let modal = document.getElementById("agora-voice-modal");

    if (modal) return modal;

    modal = document.createElement("div");
    modal.id = "agora-voice-modal";

    modal.style.cssText = `
      position:fixed;
      inset:0;
      z-index:2147483000;
      background:rgba(0,0,0,.92);
      display:none;
      align-items:center;
      justify-content:center;
      padding:16px;
      direction:rtl;
      font-family:Cairo,sans-serif;
    `;

    modal.innerHTML = `
      <div style="
        width:100%;
        max-width:420px;
        background:#1b0738;
        border:2px solid #FFD700;
        border-radius:22px;
        padding:20px;
        color:white;
        text-align:center;
      ">
        <h2 id="agora-room-title"
          style="color:#FFD700;font-size:20px;font-weight:900;margin-bottom:8px">
          الغرفة الصوتية
        </h2>

        <p id="agora-voice-status"
          style="font-size:13px;color:#f5d36a;margin:12px 0">
          جاهز لدخول الغرفة
        </p>

        <div id="agora-voice-members"
          style="
            min-height:100px;
            max-height:220px;
            overflow:auto;
            margin:15px 0;
            padding:10px;
            background:#100321;
            border-radius:14px;
            text-align:right;
          ">
          <p style="color:#c4b5fd;text-align:center">
            لا يوجد مشاركون بعد
          </p>
        </div>

        <div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap">

          <button id="agora-mic-button" type="button"
            style="
              background:#FFD700;
              color:#1a0833;
              border:0;
              border-radius:12px;
              padding:12px 18px;
              font-weight:900;
              min-height:44px;
            ">
            🎤 كتم الميكروفون
          </button>

          <button id="agora-leave-button" type="button"
            style="
              background:#a91d35;
              color:white;
              border:0;
              border-radius:12px;
              padding:12px 18px;
              font-weight:900;
              min-height:44px;
            ">
            مغادرة الغرفة
          </button>

        </div>
      </div>
    `;

    document.body.appendChild(modal);

    document.getElementById("agora-mic-button").onclick = toggleMicrophone;
    document.getElementById("agora-leave-button").onclick = leaveVoiceRoom;

    return modal;
  }

  function renderMembers() {
    const container = document.getElementById("agora-voice-members");
    if (!container) return;

    container.innerHTML = "";

    const local = document.createElement("div");
    local.textContent = "🎤 أنت";
    local.style.cssText =
      "padding:10px;margin-bottom:7px;background:#32105a;border-radius:10px;color:#FFD700;font-weight:bold";

    container.appendChild(local);

    remoteUsers.forEach(function (user) {
      const item = document.createElement("div");
      item.textContent = "🔊 مشارك: " + String(user.uid);
      item.style.cssText =
        "padding:10px;margin-bottom:7px;background:#32105a;border-radius:10px;color:white";

      container.appendChild(item);
    });

    if (remoteUsers.size === 0) {
      const empty = document.createElement("p");
      empty.textContent = "في انتظار دخول مشاركين آخرين...";
      empty.style.cssText = "text-align:center;color:#c4b5fd;padding:8px";
      container.appendChild(empty);
    }
  }

  async function playRemoteAudio(user) {
    try {
      await agoraClient.subscribe(user, "audio");

      if (user.audioTrack) {
        await user.audioTrack.play();
      }

      remoteUsers.set(String(user.uid), user);
      renderMembers();

    } catch (error) {
      console.error("Agora remote audio error:", error);
      showMessage("تعذر تشغيل صوت أحد المشاركين.", true);
    }
  }

  async function toggleMicrophone() {
    if (!microphoneTrack) return;

    const button = document.getElementById("agora-mic-button");

    try {
      const muted = microphoneTrack.muted;

      await microphoneTrack.setMuted(!muted);

      button.textContent = muted
        ? "🎤 كتم الميكروفون"
        : "🔇 فتح الميكروفون";

      showMessage(
        muted ? "الميكروفون يعمل الآن." : "تم كتم الميكروفون.",
        false
      );

    } catch (error) {
      console.error("Agora microphone toggle error:", error);
      showMessage("تعذر تغيير حالة الميكروفون.", true);
    }
  }

  function getChannelName(roomId) {
    const safeId = String(roomId || "")
      .trim()
      .replace(/[^a-zA-Z0-9_-]/g, "_")
      .slice(0, 60);

    if (!safeId) {
      throw new Error("رقم الغرفة غير صحيح.");
    }

    return "hikawi_" + safeId;
  }

  window.enterVoiceRoom = async function (roomId, roomTitle) {
    if (isJoining) return;

    if (activeRoomId) {
      showMessage("أنت داخل غرفة بالفعل. غادرها أولاً.", true);
      return;
    }

    if (!window.AgoraRTC) {
      alert("مكتبة Agora لم يتم تحميلها. راجع اتصال الإنترنت.");
      return;
    }

    if (!window.isSecureContext) {
      alert("الصوت يحتاج فتح التطبيق من رابط HTTPS آمن.");
      return;
    }

    if (!navigator.mediaDevices ||
        typeof navigator.mediaDevices.getUserMedia !== "function") {
      alert("المتصفح لا يدعم الوصول إلى الميكروفون.");
      return;
    }

    const modal = createVoiceInterface();
    modal.style.display = "flex";

    document.getElementById("agora-room-title").textContent =
      roomTitle || "الغرفة الصوتية";

    showMessage("جاري طلب إذن الميكروفون...", false);

    isJoining = true;

    try {
      // طلب إذن الميكروفون من المستخدم
      microphoneTrack =
        await AgoraRTC.createMicrophoneAudioTrack({
          encoderConfig: "music_standard",
          AEC: true,
          ANS: true,
          AGC: true
        });

      showMessage("تم السماح بالميكروفون. جاري الاتصال بالغرفة...", false);

      agoraClient = AgoraRTC.createClient({
        mode: "rtc",
        codec: "vp8"
      });

      agoraClient.on("user-published", async function (user, mediaType) {
        if (mediaType === "audio") {
          await playRemoteAudio(user);
        }
      });

      agoraClient.on("user-unpublished", function (user) {
        if (user.audioTrack) {
          user.audioTrack.stop();
        }

        remoteUsers.delete(String(user.uid));
        renderMembers();
      });

      agoraClient.on("user-left", function (user) {
        remoteUsers.delete(String(user.uid));
        renderMembers();
      });

      const channelName = getChannelName(roomId);

      // يعمل بدون Token فقط إذا كان App Certificate غير مفعّل.
      await agoraClient.join(
        AGORA_APP_ID,
        channelName,
        null,
        null
      );

      await agoraClient.publish([microphoneTrack]);

      activeRoomId = String(roomId);

      document.getElementById("agora-mic-button").textContent =
        "🎤 كتم الميكروفون";

      showMessage("تم دخول الغرفة الصوتية بنجاح.", false);

      renderMembers();

    } catch (error) {
      console.error("Agora voice connection error:", error);

      let message = "فشل الاتصال بالغرفة الصوتية.";

      if (
        error.name === "NotAllowedError" ||
        error.code === "PERMISSION_DENIED"
      ) {
        message = "لم يتم السماح باستخدام الميكروفون. راجع أذونات التطبيق والمتصفح.";

      } else if (error.name === "NotFoundError") {
        message = "لم يتم العثور على ميكروفون بالجهاز.";

      } else if (error.code === "INVALID_PARAMS") {
        message = "بيانات الاتصال بالغرفة غير صحيحة.";

      } else if (error.code === "CAN_NOT_GET_GATEWAY_SERVER") {
        message = "تعذر الوصول إلى خوادم Agora. تحقق من الاتصال بالإنترنت.";
      }

      showMessage(message, true);

      await cleanupConnection();

    } finally {
      isJoining = false;
    }
  };

  async function cleanupConnection() {
    try {
      if (microphoneTrack) {
        microphoneTrack.stop();
        microphoneTrack.close();
        microphoneTrack = null;
      }

      if (agoraClient) {
        await agoraClient.leave();
        agoraClient = null;
      }

    } catch (error) {
      console.error("Agora cleanup error:", error);
    }

    remoteUsers.clear();
    activeRoomId = null;
    renderMembers();
  }

  window.leaveVoiceRoom = async function () {
    showMessage("جاري مغادرة الغرفة...", false);

    await cleanupConnection();

    const modal = document.getElementById("agora-voice-modal");

    if (modal) {
      modal.style.display = "none";
    }
  };

})();
