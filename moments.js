let momentsData = [
  { name: 'الملكة حكاوي', av: '👸', time: 'منذ 10 دقائق', txt: 'أهلاً بكل ملوك وملكات حكاوي كوين 👑✨ شاركونا أجمل لحظاتكم هنا!', bg: 'bg-gradient-to-br from-[#4A148C] to-[#311B92]', likes: 48, liked: false, comments: ['منورة الدنيا يا ملكة 👑'] },
  { name: 'أبو الفوارس', av: '🦁', time: 'منذ ساعة', txt: 'القهوة الصعيدي والموال الأصيل في غرفة سهرة الصعيد.. مستنيكم على المايكات! ☕🎶', bg: '', likes: 32, liked: false, comments: [] }
];

function initMoments() {
  renderMomentsTab();
}

function renderMomentsTab() {
  document.getElementById('tab-moments').innerHTML = `
    <div class="royal-card rounded-2xl p-3 space-y-2">
      <div class="flex gap-2">
        <input id="moment-inp" type="text" placeholder="بم تفكر يا ${currentUser ? currentUser.name : 'ملك'}؟ شارك لحظتك..." class="flex-1 bg-[#16062C] border border-purple-500/30 rounded-full px-4 py-2 text-xs text-white outline-none" />
        <button type="button" onclick="publishMoment()" class="px-4 py-2 rounded-full gold-gradient text-[#1A0833] text-xs font-black">نشر</button>
      </div>
    </div>
    ${momentsData.map((p, i) => `
      <div class="royal-card rounded-2xl p-3.5 space-y-2">
        <div class="flex items-center gap-2"><span class="text-2xl">${p.av}</span><div><h4 class="text-xs font-black">${p.name}</h4><p class="text-[10px] text-purple-300">${p.time}</p></div></div>
        <p class="text-xs leading-relaxed ${p.bg ? p.bg + ' p-4 rounded-xl font-bold text-center' : ''}">${p.txt}</p>
        <div class="flex justify-between text-[11px] text-purple-300 pt-1.5 border-t border-purple-500/20">
          <button type="button" onclick="toggleLikeMoment(${i})" class="${p.liked ? 'text-[#FFD700] font-bold' : ''}">❤️ ${p.likes} إعجاب</button>
          <button type="button" onclick="commentOnMoment(${i})">💬 ${p.comments.length} تعليق</button>
        </div>
        ${p.comments.length ? `<div class="bg-[#16062C] rounded-xl p-2 space-y-1 text-[11px]">${p.comments.map(c => `<p class="text-purple-200">• ${c}</p>`).join('')}</div>` : ''}
      </div>`).join('')}
  `;
}

function publishMoment() {
  const inp = document.getElementById('moment-inp');
  if (!inp.value.trim()) return;
  momentsData.unshift({ name: currentUser.name, av: currentUser.av, time: 'الآن', txt: inp.value.trim(), bg: '', likes: 1, liked: true, comments: [] });
  renderMomentsTab();
}

function toggleLikeMoment(i) {
  momentsData[i].liked = !momentsData[i].liked;
  momentsData[i].likes += momentsData[i].liked ? 1 : -1;
  renderMomentsTab();
}

function commentOnMoment(i) {
  const c = prompt('اكتب تعليقك:');
  if (c && c.trim()) {
    momentsData[i].comments.push(`${currentUser.name}: ${c.trim()}`);
    renderMomentsTab();
  }
}
