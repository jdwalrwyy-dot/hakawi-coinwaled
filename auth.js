
(function () {
  'use strict';

  var USER_STORAGE_KEY = 'hikawi_queen_user_v1';
  var MIN_AGE = 18;
  var selectedBirthDate = '';
  var confirmationResult = null;
  var recaptchaVerifier = null;
  var auth = null;
  var db = null;

  var FIREBASE_CONFIG = {
    apiKey: "AIzaSyD-gSaq6GIuHeVUO-ZVLT3qBO-zPMouRtU",
    authDomain: "waled-8d03b.firebaseapp.com",
    projectId: "waled-8d03b",
    storageBucket: "waled-8d03b.firebasestorage.app",
    messagingSenderId: "687999441241",
    appId: "1:687999441241:web:9d3f1ff22720a91a63d448",
    measurementId: "G-W1F3F7T39J"
  };

  function initializeFirebase() {
    if (!window.firebase) {
      throw new Error('Firebase لم يتم تحميله.');
    }

    if (!firebase.apps.length) {
      firebase.initializeApp(FIREBASE_CONFIG);
    }

    auth = firebase.auth();
    db = firebase.firestore();
  }

  function ageFromDate(dateString) {
    if (!dateString) return -1;

    var birth = new Date(dateString + 'T00:00:00');
    var today = new Date();

    if (isNaN(birth.getTime()) || birth > today) return -1;

    var age = today.getFullYear() - birth.getFullYear();

    if (
      today.getMonth() < birth.getMonth() ||
      (today.getMonth() === birth.getMonth() &&
       today.getDate() < birth.getDate())
    ) {
      age--;
    }

    return age;
  }

  function showStatus(message, error) {
    var el = document.getElementById('auth-status');
    if (!el) return;

    el.textContent = message;
    el.className = error
      ? 'text-xs text-red-300 text-center font-bold'
      : 'text-xs text-purple-200 text-center';
  }

  function renderAuthScreens() {
    var container = document.getElementById('auth-container');
    if (!container) return;

    container.className =
      'fixed inset-0 z-50 bg-[#0D041A]';

    container.innerHTML = `
      <div class="relative w-full h-[100dvh] max-w-md mx-auto overflow-y-auto bg-[#0D041A]">

        <img
          src="welcome.png"
          alt="حكاوي كوين"
          class="absolute inset-0 w-full h-full object-cover object-top"
          onerror="this.style.display='none'"
        />

        <div class="absolute inset-0 bg-gradient-to-t from-[#0D041A] via-[#0D041A]/20 to-[#0D041A]/10"></div>

        <div class="relative z-10 min-h-full flex flex-col justify-end px-5 pt-8 pb-8">

          <div class="text-center mb-5">
            <h1 class="text-3xl font-black gold-text">
              حكاوي كوين 👑
            </h1>
            <p class="text-sm text-purple-100 mt-2">
              عالم الملوك والأصدقاء
            </p>
          </div>

          <div class="royal-card rounded-3xl p-5 border-2 border-[#FFD700]/60 shadow-2xl space-y-4">

            <div id="birth-section">
              <h2 class="text-lg text-center font-black gold-text">
                أهلاً بيك في حكاوي كوين
              </h2>

              <p class="text-xs text-purple-200 text-center mt-2">
                يجب أن يكون عمرك 18 سنة أو أكثر للمتابعة
              </p>

              <label class="block text-sm font-bold text-[#FFD700] mt-5 mb-2">
                تاريخ الميلاد
              </label>

              <input
                id="birth-date"
                type="date"
                max="${new Date().toISOString().slice(0,10)}"
                class="w-full rounded-xl bg-[#16062C] border border-[#FFD700]/50 p-3 text-white text-sm outline-none"
              />

              <p id="age-error" class="hidden text-xs text-red-400 text-center font-bold mt-3">
                عذراً، التسجيل متاح لمن يبلغ 18 عاماً أو أكثر فقط.
              </p>

              <button
                type="button"
                onclick="window.verifyHikawiAge()"
                class="w-full py-3.5 mt-4 rounded-xl gold-gradient text-[#1A0833] font-black text-sm shadow-lg active:scale-95"
              >
                متابعة
              </button>
            </div>

            <div id="methods-section" class="hidden space-y-3">

              <h2 class="text-lg font-black gold-text text-center">
                اختر طريقة التسجيل
              </h2>

              <button
                type="button"
                onclick="window.signInWithGoogleHikawi()"
                id="google-auth-btn"
                class="w-full py-3.5 rounded-xl bg-white text-[#1A0833] font-black text-sm flex items-center justify-center gap-3 shadow-lg active:scale-95"
              >
                <span class="text-xl">🌐</span>
                تسجيل الدخول بحساب Google
              </button>

              <button
                type="button"
                onclick="window.showPhoneLogin()"
                class="w-full py-3.5 rounded-xl bg-gradient-to-r from-[#FFD700] to-[#D99B16] text-[#1A0833] font-black text-sm flex items-center justify-center gap-3 shadow-lg active:scale-95"
              >
                <span class="text-xl">📱</span>
                التسجيل برقم الهاتف
              </button>

              <div id="phone-section" class="hidden space-y-3 pt-3">

                <label class="block text-xs text-[#FFD700] font-bold">
                  رقم الهاتف مع مفتاح الدولة
                </label>

                <input
                  id="phone-number"
                  type="tel"
                  dir="ltr"
                  placeholder="+201xxxxxxxxx"
                  class="w-full rounded-xl bg-[#16062C] border border-[#FFD700]/40 p-3 text-white text-center outline-none"
                />

                <div id="recaptcha-container"></div>

                <button
                  type="button"
                  onclick="window.sendHikawiOTP()"
                  class="w-full py-3 rounded-xl gold-gradient text-[#1A0833] font-black text-sm"
                >
                  إرسال رمز التحقق
                </button>

                <div id="otp-section" class="hidden space-y-3">

                  <input
                    id="otp-code"
                    type="text"
                    inputmode="numeric"
                    maxlength="6"
                    placeholder="أدخل رمز التحقق"
                    class="w-full rounded-xl bg-[#16062C] border border-[#FFD700]/40 p-3 text-white text-center tracking-widest"
                  />

                  <button
                    type="button"
                    onclick="window.verifyHikawiOTP()"
                    class="w-full py-3 rounded-xl gold-gradient text-[#1A0833] font-black text-sm"
                  >
                    تأكيد الرمز والدخول
                  </button>

                </div>
              </div>

              <button
                type="button"
                onclick="window.backToAgeScreen()"
                class="w-full text-xs text-purple-300 py-2"
              >
                رجوع
              </button>
            </div>

            <p id="auth-status" class="text-xs text-purple-200 text-center">
              التسجيل متاح لمن يبلغ 18 عاماً أو أكثر.
            </p>

          </div>

          <p class="text-[10px] text-purple-200/80 text-center mt-4">
            © حكاوي كوين - جميع الحقوق محفوظة
          </p>

        </div>
      </div>
    `;
  }

  window.verifyHikawiAge = function () {
    var input = document.getElementById('birth-date');
    var error = document.getElementById('age-error');

    var date = input ? input.value : '';
    var age = ageFromDate(date);

    if (age < MIN_AGE) {
      error.classList.remove('hidden');

      showStatus(
        age === -1
          ? 'يرجى إدخال تاريخ ميلاد صحيح.'
          : 'التسجيل مرفوض: يجب أن يكون عمرك 18 عاماً أو أكثر.',
        true
      );

      return;
    }

    error.classList.add('hidden');
    selectedBirthDate = date;

    document.getElementById('birth-section').classList.add('hidden');
    document.getElementById('methods-section').classList.remove('hidden');

    showStatus('تم اجتياز التحقق من العمر. اختر طريقة الدخول.');
  };

  window.backToAgeScreen = function () {
    document.getElementById('methods-section').classList.add('hidden');
    document.getElementById('birth-section').classList.remove('hidden');
    document.getElementById('phone-section').classList.add('hidden');
    showStatus('أدخل تاريخ ميلادك للمتابعة.');
  };

  window.showPhoneLogin = function () {
    document.getElementById('phone-section').classList.remove('hidden');

    try {
      if (!recaptchaVerifier) {
        recaptchaVerifier = new firebase.auth.RecaptchaVerifier(
          'recaptcha-container',
          { size: 'normal' }
        );

        recaptchaVerifier.render();
      }
    } catch (e) {
      showStatus('تعذر تحميل التحقق الأمني. أعد المحاولة.', true);
    }
  };

  async function completeLogin(user) {
    if (!user) throw new Error('لم يتم العثور على الحساب.');

    var ref = db.collection('users').doc(user.uid);
    var snap = await ref.get();

    var data = snap.exists ? snap.data() : {};

    var birthDate = data.birthDate || selectedBirthDate;

    if (!birthDate) {
      await auth.signOut();
      showStatus('يجب إدخال تاريخ الميلاد قبل الدخول.', true);
      window.backToAgeScreen();
      return;
    }

    var age = ageFromDate(birthDate);

    if (age < MIN_AGE) {
      await auth.signOut();
      showStatus('تم رفض الدخول لأن العمر أقل من 18 سنة.', true);
      window.backToAgeScreen();
      return;
    }

    var userId = data.id || String(
      Math.floor(100000 + Math.random() * 899999)
    );

    var userObj = {
      id: userId,
      uid: user.uid,
      name: data.name || user.displayName || 'مستخدم حكاوي',
      av: data.av || '👑',
      coins: Number(data.coins || 0),
      email: user.email || '',
      phone: user.phoneNumber || '',
      birthDate: birthDate,
      ageVerified: true
    };

    await ref.set({
      id: userId,
      birthDate: birthDate,
      ageVerified: true,
      name: userObj.name,
      email: userObj.email,
      phone: userObj.phone,
      updatedAt: firebase.firestore.FieldValue.serverTimestamp()
    }, { merge: true });

    window.currentUser = userObj;

    localStorage.setItem(
      USER_STORAGE_KEY,
      JSON.stringify(userObj)
    );

    if (typeof window.syncUserUI === 'function') {
      window.syncUserUI();
    }

    var authBox = document.getElementById('auth-container');
    if (authBox) authBox.classList.add('hidden');

    var main = document.getElementById('main-app');
    if (main) main.classList.remove('hidden');

    showStatus('تم تسجيل الدخول بنجاح.');
  }

  window.signInWithGoogleHikawi = async function () {
    try {
      if (!selectedBirthDate || ageFromDate(selectedBirthDate) < MIN_AGE) {
        showStatus('تحقق من العمر أولاً.', true);
        return;
      }

      var provider = new firebase.auth.GoogleAuthProvider();

      showStatus('جاري فتح حساب Google...');

      var result = await auth.signInWithPopup(provider);

      await completeLogin(result.user);

    } catch (e) {
      console.error(e);
      showStatus('تعذر تسجيل الدخول بجوجل: ' + e.message, true);
    }
  };

  window.sendHikawiOTP = async function () {
    try {
      if (!selectedBirthDate || ageFromDate(selectedBirthDate) < MIN_AGE) {
        showStatus('تحقق من العمر أولاً.', true);
        return;
      }

      var phone = document.getElementById('phone-number').value.trim();

      if (!/^\+[1-9]\d{7,14}$/.test(phone)) {
        showStatus('اكتب رقم الهاتف بمفتاح الدولة بشكل صحيح.', true);
        return;
      }

      showStatus('جاري إرسال رمز التحقق...');

      confirmationResult = await auth.signInWithPhoneNumber(
        phone,
        recaptchaVerifier
      );

      document.getElementById('otp-section').classList.remove('hidden');

      showStatus('تم إرسال رمز التحقق إلى هاتفك.');

    } catch (e) {
      console.error(e);
      showStatus('فشل إرسال الرمز: ' + e.message, true);

      if (recaptchaVerifier) {
        recaptchaVerifier.clear();
        recaptchaVerifier = null;
      }
    }
  };

  window.verifyHikawiOTP = async function () {
    try {
      var code = document.getElementById('otp-code').value.trim();

      if (!confirmationResult || !/^\d{6}$/.test(code)) {
        showStatus('أدخل رمز التحقق المكون من 6 أرقام.', true);
        return;
      }

      showStatus('جاري التحقق من الرمز...');

      var result = await confirmationResult.confirm(code);

      await completeLogin(result.user);

    } catch (e) {
      console.error(e);
      showStatus('رمز التحقق غير صحيح أو انتهت صلاحيته.', true);
    }
  };

  function toggleMain(show) {
    var main = document.getElementById('main-app');
    var authBox = document.getElementById('auth-container');

    if (main) main.classList.toggle('hidden', !show);
    if (authBox) authBox.classList.toggle('hidden', show);
  }

  document.addEventListener('DOMContentLoaded', function () {
    try {
      initializeFirebase();
      renderAuthScreens();

      toggleMain(false);

      auth.onAuthStateChanged(async function (user) {
        if (!user) {
          toggleMain(false);
          return;
        }

        try {
          await completeLogin(user);
        } catch (e) {
          console.error(e);
          await auth.signOut();
          toggleMain(false);
          showStatus('تعذر التحقق من بيانات الحساب.', true);
        }
      });

    } catch (e) {
      console.error(e);
      renderAuthScreens();
      toggleMain(false);
      showStatus('خطأ في إعداد تسجيل الدخول: ' + e.message, true);
    }
  });

})();
