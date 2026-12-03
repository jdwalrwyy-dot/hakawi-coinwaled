(function () {
  var ROOMS_STORAGE_KEY = 'hikawi_queen_rooms_v3';
  var REPORTS_STORAGE_KEY = 'hikawi_queen_reports_v1';
  var BIG_GIFT_THRESHOLD = 250;
  var DAILY_SUBDOMAIN = 'hikawi-queen';
  var DAILY_SDK_URL = 'https://unpkg.com/@daily-co/daily-js';
  var HIKAWI_ADMIN_EMAILS = ['jdwalrwyy@gmail.com', 'waledwwwz41@gmail.com'];

  var FIREBASE_CONFIG = {
    apiKey: "AIzaSyD-gSaq6GTuHeVUO-ZVLT3q8O-zPMouRtU",
    authDomain: "waled-8d03c.firebaseapp.com",
    projectId: "waled-8d03c",
    storageBucket: "waled-8d03c.firebasestorage.app",
    messagingSenderId: "687999441241",
    appId: "1:687999441241:web:9d3f1ff22720a91a63d448",
    measurementId: "G-W1F3F7T39J"
  };

  var db = null;
  var roomsUnsubscribe = null;
  var activeRoomUnsubscribe = null;
  var messagesUnsubscribe = null;
  var renderedMessageIds = {};
  var adminAutoEnterHandled = false;

  // حالة اتصال الصوت الحقيقي عبر Daily
  var roomDailyCall = null;
  var roomDailyConnected = false;
  var roomDailyJoining = false;
  var roomDailyStatus = '';
  var roomRemoteAudioEls = {};

  function initFirestore() {
    if (db) return db;
    try {
      if (typeof firebase !== 'undefined') {
        if (!firebase.apps || !firebase.apps.length) {
          firebase.initializeApp(FIREBASE_CONFIG);
        }
        db = firebase.firestore();
      }
    } catch (e) {
      console.error('Firestore init error:', e);
    }
    return db;
  }

  var DEFAULT_ROOMS = [
    { id: 1001, title: 'غرفة الإدارة', pinned: true, isLocked: false, mics: 10, theme: 'queen', img: 'welcome.png', host: { id: 'host_1001', name: 'الملكة حكاوي', av: '👸' }, mutedUsers: [], bannedUsers: [] },
    { id: 1002, title: 'سهرة الصعيد والجدعان', isLocked: false, mics: 15, theme: 'gold', img: '', host: { id: 'host_1002', name: 'أبو الفوارس', av: '🦁' }, mutedUsers: [], bannedUsers: [] },
    { id: 1003, title: 'مجلس الملوك VIP', isLocked: false, mics: 5, theme: 'crimson', img: '', host: { id: 'host_1003', name: 'كابتن مصر', av: '🦅' }, mutedUsers: [], bannedUsers: [] },
    { id: 1004, title: 'سهرة النجوم 25 مايك', isLocked: false, mics: 25, theme: 'neon', img: '', host: { id: 'host_1004', name: 'نور الهدى', av: '🦋' }, mutedUsers: [], bannedUsers: [] },
    { id: 1005, title: 'قعدة القرين والشرقية', isLocked: false, mics: 10, theme: 'emerald', img: '', host: { id: 'host_1005', name: 'وليد الصعيدي', av: '👑' }, mutedUsers: [], bannedUsers: [] },
    { id: 1006, title: 'ليلة الطرب والمواويل', isLocked: false, mics: 10, theme: 'blue', img: '', host: { id: 'host_1006', name: 'صوت الليل', av: '🎙️' }, mutedUsers: [], bannedUsers: [] }
  ];

  var ROOM_BANNERS = [
    {
      badge: 'إعلان ملكي',
      title: 'سهرات حكاوي كوين الصوتية',
      subtitle: 'افتح غرفتك واجمع أصحابك على المايك من 5 لـ 25 مايك',
      cta: 'غرفتي',
      action: 'my_room',
      icon: '👑'
    },
    {
      badge: 'هدايا ومنافسات',
      title: 'أرسل هداياك وتصدّر الشريط الذهبي',
      subtitle: 'الهدايا الكبرى بتظهر في الشريط المتحرك وتولّع أجواء الغرفة',
      cta: 'تصفح الغرف',
      action: 'rooms',
      icon: '🎁'
    },
    {
      badge: 'رصيد الكوينز',
      title: 'اشحن كوينزك وادعم حبايبك',
      subtitle: 'اضغط على عداد الكوينز في الأعلى لشحن رصيدك فوراً',
      cta: 'شحن الكوينز',
      action: 'coins',
      icon: '🪙'
    }
  ];

  var ROOM_THEMES = [
    { id: 'queen', name: 'الملكة حكاوي', bg: 'from-[#230945] via-[#130426] to-[#090212]', prev: 'bg-gradient-to-br from-[#4A148C] to-[#1A0536]' },
    { id: 'gold', name: 'القصر الذهبي', bg: 'from-[#3D2606] via-[#1F1104] to-[#0D0502]', prev: 'bg-gradient-to-br from-[#B8860B] to-[#2B1803]' },
    { id: 'neon', name: 'ليلة النيون', bg: 'from-[#18084A] via-[#2B0945] to-[#090214]', prev: 'bg-gradient-to-br from-[#B026FF] to-[#140533]' },
    { id: 'emerald', name: 'زمرد الشرق', bg: 'from-[#06362D] via-[#071F24] to-[#040D12]', prev: 'bg-gradient-to-br from-[#0D9488] to-[#042F2E]' },
    { id: 'crimson', name: 'مخمل ملكي', bg: 'from-[#4A0822] via-[#240516] to-[#0F0209]', prev: 'bg-gradient-to-br from-[#BE123C] to-[#2E0412]' },
    { id: 'blue', name: 'سماء الليل', bg: 'from-[#0B1D4D] via-[#0B0D2E] to-[#050514]', prev: 'bg-gradient-to-br from-[#1D4ED8] to-[#0A0F2C]' }
  ];

  var ROOM_GIFTS = [
    { name: 'وردة الذهب', price: 20, icon: '🌹' },
    { name: 'قلب الياقوت', price: 50, icon: '❤️' },
    { name: 'مايك الألماس', price: 150, icon: '🎙️' },
    { name: 'تاج الملكة', price: 300, icon: '👑' },
    { name: 'صقر الذهب', price: 500, icon: '🦅' },
    { name: 'سيارة ملكية', price: 1000, icon: '🏎️' },
    { name: 'يخت الملوك', price: 2500, icon: '🛥️' },
    { name: 'قصر حكاوي', price:
