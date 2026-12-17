let currentFileId = null;
let currentFileContent = '';

const FILES = [
  { id: 'book',     icon: '📖', title: 'كتاب رفيق في التخاطب',       desc: 'دليل عملي شامل: من أول تشخيص لحد تسليم التقرير. أمثلة حوارية واقعية.',   pages: '~25 صفحة', render: renderBook },
  { id: 'words',    icon: '🗣️', title: 'بنك الكلمات',                  desc: '28 صوتاً + كلمات أساسية ويومية (أول/وسط/آخر). جاهزة للطباعة.',   pages: '~18 صفحة', render: renderWords },
  { id: 'pairs',    icon: '🔊', title: 'مجموعات التمييز السمعي',        desc: 'أزواج دنيا للتمييز السمعي. كل زوج بصورة وكلمة بديلة.',            pages: '~12 صفحة', render: renderPairs },
  { id: 'scenarios',icon: '🌅', title: 'سيناريوهات جلسة',              desc: 'روتين يومي بمفرداته.',                                          pages: '~15 صفحة', render: renderScenarios },
  { id: 'stories',  icon: '📚', title: 'قصص تفاعلية',                  desc: 'قصص قصيرة بصور وأصوات كل قصة، وسؤال فهم مكتوب على كل جملة.',                       pages: '~10 صفحات', render: renderStories },
  { id: 'soap',     icon: '📝', title: 'تقرير SOAP — نماذج حقيقية',    desc: 'ليس قوالب فاضية. مثالين كاملين (نطق، لغة) جاهزين للاقتباس.',         pages: '~8 صفحات',  render: renderSOAP },
  { id: 'assessment',icon:'📋', title: '50 سؤال ملاحظة أولية',         desc: 'قائمة فحص غير معيارية في 5 مجالات — ليست اختباراً تشخيصياً.',          pages: '~10 صفحات', render: renderAssessment },
  { id: 'icf',      icon: '🎯', title: 'إطار ICF (منظمة الصحة العالمية)', desc: 'شرح مبسط بالعربي مع 3 حالات تطبيقية. (ICF-CY اتدمج في ICF.)',      pages: '~8 صفحات',  render: renderICF },
  { id: 'parent_guide', icon: '🏠', title: 'دليل تدريب الأهل',          desc: 'خطة أسبوعية، أخطاء شائعة، وأسئلة الأمهات الأكثر شيوعاً.',          pages: '~6 صفحات',  render: renderParentGuide }
];

function renderGrid(){
  const grid = document.getElementById('library-grid');
  grid.innerHTML = FILES.map(f => `
    <div class="card" data-onclick="openFile('${f.id}')">
      <div class="card-icon">${f.icon}</div>
      <h3>${f.title}</h3>
      <p>${f.desc}</p>
      <div class="card-meta">
        <span>${f.pages}</span>
        <span class="btn-download">تحميل ←</span>
      </div>
    </div>
  `).join('');
}

function openFile(id){
  const file = FILES.find(f => f.id === id);
  if(!file) return;
  currentFileId = id;
  document.getElementById('modal-title').textContent = file.title;
  const body = document.getElementById('modal-body');
  body.innerHTML = '<div class="loading"><div class="spinner"></div><p>جاري تجهيز الملف...</p></div>';
  document.getElementById('file-modal').classList.add('active');
  try {
    currentFileContent = file.render();
    body.innerHTML = `<div class="content-page" id="pdf-content">${currentFileContent}</div>`;
  } catch(err){
    console.error(err);
    body.innerHTML = `<div class="loading" style="color:var(--danger)">⚠️ حصل خطأ: ${err.message}</div>`;
  }
}
function closeFile(){
  document.getElementById('file-modal').classList.remove('active');
  currentFileId = null;
  currentFileContent = '';
}

async function downloadPDF(){
  if(!currentFileId) return;
  const file = FILES.find(f => f.id === currentFileId);
  const content = document.getElementById('pdf-content');
  if(!content) return;

  const btn = document.getElementById('btn-pdf');
  const original = btn.innerHTML;
  btn.innerHTML = '⏳ جاري التجهيز...';
  btn.disabled = true;

  const wrap = document.createElement('div');
  wrap.style.cssText = 'padding:24px;font-family:Cairo,Tajawal,sans-serif;direction:rtl;background:#fff;color:#1E293B;width:190mm;';
  wrap.innerHTML = `
    <div class="pdf-header">
      <h1>📖 ${file.title}</h1>
      <p>مكتبة رفيق — rafeeq.app</p>
    </div>
    ${content.innerHTML}
    <div class="file-footer">
      <strong>هذا الملف جزء من مكتبة رفيق المجانية</strong>
      <p>للحصول على النسخة التفاعلية الكاملة — 434 كلمة مصورة، 24 مجموعة تمييز سمعي (69 زوجاً)، 16 سيناريو، 10 قصص، وتقارير SOAP قابلة للمراجعة</p>
      <p style="margin-top:8px"><strong>rafeeq.app</strong> — جرّب 14 يوم مجاناً</p>
    </div>
  `;
  document.body.appendChild(wrap);

  try {
    await html2pdf().set({
      margin: [10, 10, 10, 10],
      filename: `Rafeeq-${file.id}-${Date.now()}.pdf`,
      image: { type: 'jpeg', quality: 0.98 },
      html2canvas: { scale: 2, useCORS: true, backgroundColor: '#ffffff' },
      jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' },
      pagebreak: { mode: ['avoid-all', 'css', 'legacy'] }
    }).from(wrap).save();
    showToast('✅ تم تحميل الملف', 'success');
  } catch(err){
    console.error(err);
    showToast('❌ حدث خطأ في التحميل', 'error');
  } finally {
    document.body.removeChild(wrap);
    btn.innerHTML = original;
    btn.disabled = false;
  }
}

function showToast(msg, type='info'){
  const t = document.getElementById('toast');
  t.textContent = msg;
  t.className = `toast show ${type}`;
  setTimeout(() => t.classList.remove('show'), 3000);
}

// ============ RENDERERS (المحتوى الدسم) ============
function renderBook(){
  return BOOK_CHAPTERS.map(ch => `
    <h2>${ch.icon} ${ch.title}</h2>
    <div style="white-space:pre-line;">${ch.content}</div>
  `).join('');
}

const POS_LABEL = { word_first: 'أول', word_mid: 'وسط', word_last: 'آخر' };
function wordChipHTML(w, withPos){
  const photo = (typeof wordPhotoFor === 'function') ? wordPhotoFor(w.w) : null;
  if(photo) return `<div class="word-chip word-chip-photo"><img src="${photo}" alt="${w.w}" loading="lazy" decoding="async" width="78" height="78"><b>${w.w}</b>${withPos && POS_LABEL[w.p] ? `<i class="wg-pos">${POS_LABEL[w.p]}</i>` : ''}</div>`;
  const em = (typeof getTwemojiUrl === 'function' && w.e) ? getTwemojiUrl(w.e) : '';
  if(em) return `<div class="word-chip word-chip-photo word-chip-icon"><img src="${em}" alt="${w.w}" loading="lazy" decoding="async" width="78" height="78"><b>${w.w}</b>${withPos && POS_LABEL[w.p] ? `<i class="wg-pos">${POS_LABEL[w.p]}</i>` : ''}</div>`;
  return `<div class="word-chip word-chip-photo word-chip-icon"><b>${w.w}</b>${withPos && POS_LABEL[w.p] ? `<i class="wg-pos">${POS_LABEL[w.p]}</i>` : ''}</div>`;
}

function renderWords(){
  let html = `<p>كل الكلمات مقسمة حسب <strong>موضع الحرف</strong>. استخدمها كبطاقات، أو كمرجع سريع في الجلسة.</p>`;
  for(const [sound, words] of Object.entries(DEFAULT_WORDS)){
    const first = words.filter(w => w.p === 'word_first');
    const mid = words.filter(w => w.p === 'word_mid');
    const last = words.filter(w => w.p === 'word_last');
    html += `<h3>حرف /${sound}/ — ${(PHONEME_ATLAS[sound] && PHONEME_ATLAS[sound].n) || ''}</h3>`;
    // صف واحد لكل حرف: الموضع مكتوب على الكارت نفسه، فالصفوف بتتملّى من غير خلايا فاضية
    html += `<div class="word-grid">${[...first, ...mid, ...last].map(w => wordChipHTML(w, true)).join('')}</div>`;
  }
  html += `<h2>💡 كلمات يومية إضافية</h2><p>كلمات من حياة الطفل اليومية — استخدمها في الجلسات الطبيعية.</p>`;
  for(const [sound, words] of Object.entries(DAILY_WORDS)){
    html += `<h3>حرف /${sound}/</h3><div class="word-grid">${words.map(wordChipHTML).join('')}</div>`;
  }
  return html;
}

function renderPairs(){
  let html = `<p><strong>طريقة الاستخدام:</strong> ضع الصورتين أمام الطفل. سمّ الكلمة المستهدفة. إذا أشار للكلمة البديلة، فهو لم يسمع الفرق بعد. كرر التمرين 3-5 مرات في الجلسة.</p><p style="font-size:.8rem;background:#faf5ff;padding:8px;border-radius:8px">مجموعات اللهجة المصرية (ث→ت، ذ→د، ق→ء) بتظهر في الجلسة بس لما لهجة الطفل «مصرية»؛ في المكتبة بتظهر معلّمة عشان تعرف إنها موجودة.</p>`;
  for(const [key, pair] of Object.entries(MINIMAL_PAIRS)){
    html += `<h3>${pair.icon} ${pair.name} <small>(${pair.pairs.length} زوج${pair.dialect === 'egyptian' ? ' — لهجة مصرية' : ''})</small></h3>`;
    if(pair.note) html += `<p style="font-size:.8rem;background:#fffbeb;padding:8px;border-radius:8px">${pair.note}</p>`;
    html += `<table><thead><tr><th>✅ الصوت المستهدف /${pair.target}/</th><th>❌ الصوت البديل</th></tr></thead><tbody>`;
    pair.pairs.forEach(p => {
      html += `<tr><td>${p.target.e} <strong>${p.target.w}</strong></td><td>${p.distractor.e} ${p.distractor.w}</td></tr>`;
    });
    html += `</tbody></table>`;
  }
  return html;
}

function renderScenarios(){
  let html = `<p>${Object.keys(SCENARIOS).length} سيناريو، ${Object.keys(SCENARIOS).reduce((a,k)=>a+SCENARIOS[k].steps.length,0)} كلمة. كل خطوة ليها تلميحها: السؤال اللي تسأله + أول مقطع من الكلمة كتلميح لفظي.</p>`;
  for(const [key, sc] of Object.entries(SCENARIOS)){
    html += `<h3>${sc.icon} ${sc.name}</h3>`;
    html += `<p style="font-size:.8rem;color:#0F766E">❓ ${sc.ask}</p>`;
    html += `<ol>${sc.steps.map(s => `<li><strong>${s.w}</strong> ${s.e} <br><span style="font-size:0.8rem;color:#64748B">💡 ${s.hint}</span></li>`).join('')}</ol>`;
  }
  return html;
}

function renderStories(){
  let html = `<p>${Object.keys(INTERACTIVE_STORIES).length} قصص تفاعلية قصيرة. اقرأ الجملة، سجّل الطفل وهو يقول الكلمة، واسأله سؤال الفهم المكتوب تحتها.</p>`;
  for(const [key, st] of Object.entries(INTERACTIVE_STORIES)){
    html += `<h2>${st.icon} ${st.title} <small>(${(st.sounds||[st.targetSound]).map(x=>'/'+x+'/').join(' ')})</small></h2>`;
    html += `<p style="font-size:.8rem;color:#64748B">أصوات القصة اللي فيها فعلاً. القصة روتين، مش مادة محمّلة على صوت واحد.</p>`;
    html += `<ol>${st.steps.map(s => `<li>${s.sentence} <strong>${s.emoji}</strong> <br><span style="font-size:0.8rem;color:#0369a1">❓ ${s.q}</span></li>`).join('')}</ol>`;
  }
  return html;
}

function renderSOAP(){
  return `
    <p>ليس مجرد قوالب فاضية. دي <strong>أمثلة حقيقية مكتوبة بالكامل</strong> (نطق ولغة) تقدر تتعلم منها وتقتبس منها الصياغة.</p>
    
    <h2>📌 مثال 1: SOAP Articulation (نطق /س/)</h2>
    <div style="background:#F8FAFC;padding:16px;border-radius:8px;border-right:4px solid #0F766E;font-size:0.9rem">
      <p><strong>S (Subjective):</strong> الطفل "أحمد" (5 سنوات). الأم بتشتكي إنه بيستبدل صوت /س/ بصوت /ش/ في الكلام العادي (مثلاً يقول "شمس" بدل "سمس"). الطفل متعاون ومتحمس، لكنه بيتكسف لما بيلاقي صعوبة.</p>
      <p><strong>O (Objective):</strong> تم تدريب الصوت /س/ في موضع "أول الكلمة" باستخدام Van Riper. عدد المحاولات: 20. مستقل: 16 (80%). بتلميح لفظي: 3 (15%). بتلميح بصري: 1 (5%). نوع الأخطاء السائد: إبدال (4 مرات).</p>
      <p><strong>A (Assessment):</strong> دقة 80% — إتقان مبدئي. الطفل قادر على إنتاج /س/ بشكل صحيح في "أول الكلمة" مع الحد الأدنى من التلميحات. النمط السائد هو الإبدال مع /ش/، مما يشير إلى صعوبة في التمييز السمعي بين الصوتين.</p>
      <p><strong>P (Plan):</strong> الاستمرار في نفس المستوى لمدة جلستين إضافيتين لتثبيت الإتقان. إضافة تمارين Minimal Pairs (س-ش) لتحسين التمييز السمعي. الواجب المنزلي: تدريب 10 دقائق يومياً على كلمات "سيف، سمكة، سكر" مع الأم.</p>
    </div>

    <h2>📌 مثال 2: SOAP Language (لغة - فواكه)</h2>
    <div style="background:#F8FAFC;padding:16px;border-radius:8px;border-right:4px solid #8B5CF6;font-size:0.9rem">
      <p><strong>S:</strong> الطفل "يوسف" (4 سنوات). الأهل لاحظوا إن حصيلته اللغوية أقل من أقرانه، وبيفضل يستخدم الإشارة بدل الكلام.</p>
      <p><strong>O:</strong> الفئة الدلالية: فواكه (8 مفردات). عدد الاستجابات الصحيحة: 6 من 8. استخدم الإشارة في 2 (بدون نطق). استخدم التسمية الصحيحة في 6 (مستقل). لم يستخدم جمل، فقط كلمات مفردة.</p>
      <p><strong>A:</strong> الحصيلة اللغوية أقل من المتوقع للعمر. الطفل يعرف أسماء الفواكه لكنه لا يستخدمها في جملة. يحتاج تدريب على "التوسيع" (Expansion) وتكوين جمل من كلمتين (مثلاً: "عايز موزة").</p>
      <p><strong>P:</strong> البدء في تدريب الجمل الثنائية (اسم + فعل). استخدام التخريب المقصود (Sabotage) لتحفيز الطلب. الواجب: تدريب "عايز + [فاكهة]" 5 مرات يومياً. المتابعة بعد أسبوعين.</p>
    </div>

    <h2>📌 نصائح لكتابة تقرير محترف</h2>
    <ul>
      <li>اكتب <strong>بأرقام</strong> مش بأوصاف عامة: "12 محاولة من 20" أفضل من "أداء جيد"</li>
      <li>اذكر <strong>نوع التلميح</strong> اللي الطفل احتاجه، مش بس "احتاج مساعدة"</li>
      <li>اربط <strong>النتائج بالخطة</strong>: "دقة 80% → الانتقال للمستوى التالي"</li>
      <li>أضف <strong>ملاحظة إنسانية</strong>: "الطفل كان متحمس جداً، ابتسم عند النجاح"</li>
    </ul>
  `;
}

function renderAssessment(){
  const domains = [
    { title: '🗣️ النطق (10 أسئلة)', questions: ['هل الطفل بينطق الحروف اللي في سنه صح؟','هل فيه حروف بيستبدلها بحروف تانية؟','هل بيحذف أصوات من أول/وسط/آخر الكلمة؟','هل نطقه مفهوم للغرباء؟','هل فيه تشويه في مخارج الحروف؟','هل النطق بيتحسن مع التكرار؟','هل بينطق الحروف في الكلمة بس مش لوحدها؟','هل عنده صعوبة في الحروف المتشابهة؟','هل الحروف الثقيلة بتتقن؟','هل النطق يختلف مع السرعة؟'] },
    { title: '📚 اللغة (10 أسئلة)', questions: ['هل الحصيلة اللغوية مناسبة للعمر؟','هل بيستخدم جمل من 3 كلمات أو أكتر؟','هل بيسأل أسئلة؟','هل بيروي أحداث بسيطة؟','هل بيفهم الأوامر المركبة؟','هل بيستخدم الضمائر صح؟','هل بيستخدم حروف الجر؟','هل بيعبر عن مشاعره بالكلام؟','هل بيفرق بين المفرد والجمع؟','هل بيعيد حكاية قصة قصيرة؟'] },
    { title: '🌊 الطلاقة (10 أسئلة)', questions: ['هل فيه تكرار في الأصوات أو الكلمات؟','هل فيه إطالة في الأصوات؟','هل فيه توقفات مفاجئة أثناء الكلام؟','هل بيلجأ لحركات جسدية لما بيتلخبط؟','هل الكلام بيزيد سوءاً لما يكون متحمس؟','هل بيتجنب مواقف كلامية معينة؟','هل بيلاحظ إن فيه مشكلة في كلامه؟','هل الطلاقة بتتحسن في الكلام البطيء؟','هل فيه توتر عضلي في الوجه؟','هل بيبدأ الكلام بصعوبة؟'] },
    { title: '🔊 الصوت (10 أسئلة)', questions: ['هل الصوت عالي أو منخفض أكثر من اللازم؟','هل الصوت أجش أو أنفي؟','هل بيتكلم من غير ما ياخد نفس كافي؟','هل بيتعب بسرعة من الكلام؟','هل فيه بحة مستمرة؟','هل الصوت بيتغير حسب الموقف؟','هل بيصرخ بدل ما يتكلم؟','هل بيرفع صوته زيادة عن اللازم؟','هل فيه اختفاء للصوت فجأة؟','هل فيه صعوبة في التنفس أثناء الكلام؟'] },
    { title: '💬 التواصل (10 أسئلة)', questions: ['هل بيبدأ التواصل مع الآخرين؟','هل بيحافظ على التواصل البصري؟','هل بيرد على اسمه؟','هل بيفهم الإشارات والتعبيرات؟','هل بيستخدم الإشارات قبل الكلام؟','هل بيلعب أدوار؟','هل بيشارك اهتماماته؟','هل بيتفاعل مع أقرانه؟','هل بيعبر عن احتياجاته؟','هل بيقلد الأصوات والحركات؟'] }
  ];
  let html = `<p style="background:#FEF9C3;padding:10px;border-radius:8px;color:#78350F;font-size:0.85rem">قائمة ملاحظة أولية غير معيارية — لا تُستخدم لتشخيص أو تصنيف شدة. علّم على كل إجابة بـ: <strong>✅ دايماً</strong>، <strong>⚠️ أحياناً</strong>، <strong>❌ أبداً</strong>.</p>`;
  domains.forEach((d) => {
    html += `<h2>${d.title}</h2><ol>`;
    d.questions.forEach(q => { html += `<li style="margin-bottom:12px">${q}<br><span style="font-size:0.8rem;color:#64748B">✅ دايماً &nbsp;&nbsp; ⚠️ أحياناً &nbsp;&nbsp; ❌ أبداً</span></li>`; });
    html += `</ol>`;
  });
  html += `<h2>📊 كيفاش تفسر النتيجة</h2>
  <p>احسب عدد الـ <strong>✅</strong> في كل مجال (من 10):</p>
  <ul>
    <li><strong>8-10:</strong> نمو طبيعي</li>
    <li><strong>5-7:</strong> يحتاج دعم في هذا المجال</li>
    <li><strong>0-4:</strong> يحتاج تدخل متخصص فوري</li>
  </ul>
  <p>المجموع الكلي (من 50): <strong>40-50</strong> طبيعي، <strong>30-39</strong> يحتاج دعم، <strong>20-29</strong> تدخل مكثف، <strong>أقل من 20</strong> تدخل فوري.</p>`;
  return html;
}

function renderICF(){
  return `
    <p><strong>ICF</strong> هو إطار منظمة الصحة العالمية للأداء والصحة (الإصدار المدمج؛ ICF-CY اتدمج فيه) لتقييم الطفل. الفكرة الأساسية: <em>متقيسش الطفل لوحده — قيس الطفل في بيئته</em>.</p>
    
    <h2>🎯 الفكرة في 3 سطور</h2>
    <blockquote>الطفل مش "مشكلة" في حد ذاته. الطفل بيتفاعل مع بيئته. لو البيئة اتظبطت، الطفل بيتحسن.</blockquote>

    <h2>📊 5 محاور التقييم (مع أمثلة)</h2>
    <h3>1️⃣ وظائف الجسم (Body Functions)</h3><p>النطق، اللغة، الصوت، الطلاقة، الذكاء، الانتباه.</p>
    <h3>2️⃣ هياكل الجسم (Body Structures)</h3><p>الفم، اللسان، الحنجرة، الجهاز السمعي، الجهاز العصبي.</p>
    <h3>3️⃣ الأنشطة والمشاركة (Activities & Participation)</h3><p>التواصل، التعلم، الحياة اليومية، اللعب، التفاعل الاجتماعي.</p>
    <h3>4️⃣ العوامل البيئية (Environmental Factors)</h3><p>الدعم الأسري، المدرسة، الخدمات الصحية، المواقف المجتمعية.</p>
    <h3>5️⃣ العوامل الشخصية (Personal Factors)</h3><p>العمر، الدافعية، أسلوب التعلم، الخبرات.</p>

    <h2>✅ 3 حالات تطبيقية</h2>
    <div style="background:#F0FDFA;padding:16px;border-radius:8px;border-right:4px solid #0F766E;margin-bottom:12px">
      <p><strong>الحالة 1: أحمد (5 سنوات) — لدغة سين</strong></p>
      <p><strong>Body:</strong> وظائف النطق متأثرة. <strong>Activity:</strong> صعب عليه ينطق /س/، بيستبدلها بـ /ش/. <strong>Participation:</strong> بيتكسف يتكلم في الفصل. <strong>Environment:</strong> الأم متعاونة، المدرسة مش متعاونة. <strong>الخطة:</strong> ركّز على النطق + اشتغل مع المدرسة + هدف: "أحمد يتكلم في الفصل بثقة".</p>
    </div>
    <div style="background:#F0FDFA;padding:16px;border-radius:8px;border-right:4px solid #0F766E;margin-bottom:12px">
      <p><strong>الحالة 2: يوسف (4 سنوات) — تأخر لغوي</strong></p>
      <p><strong>Body:</strong> وظائف اللغة متأخرة. <strong>Activity:</strong> بيستخدم إشارات بدل كلام، مفردات قليلة. <strong>Participation:</strong> بيلعب لوحده، مش بيتفاعل مع أقرانه. <strong>Environment:</strong> الأهل مشغولين، مفيش تفاعل لغوي كافي في البيت. <strong>الخطة:</strong> تدريب الأهل على "التسمية المتكررة"، خطة جلسات مكثفة، هدف: "يوسف يطلب حاجاته بكلمة واحدة على الأقل".</p>
    </div>
    <div style="background:#F0FDFA;padding:16px;border-radius:8px;border-right:4px solid #0F766E">
      <p><strong>الحالة 3: سارة (7 سنوات) — طلاقة</strong></p>
      <p><strong>Body:</strong> وظائف الطلاقة متأثرة (تكرار، إطالة). <strong>Activity:</strong> صعب عليها تبدأ جملة، بتتجنب مواقف الكلام. <strong>Participation:</strong> بترفض تشارك في الفصل. <strong>Environment:</strong> الأهل قلقانين، بيصححوا كلامها كتير. <strong>الخطة:</strong> تدريب الأهل على "متقطعش كلامها"، جلسات طلاقة مكثفة، هدف: "سارة تشارك في الفصل مرة واحدة في الأسبوع".</p>
    </div>
  `;
}

function renderParentGuide(){
  return `
    <h1>🏠 دليل تدريب الأهل في المنزل</h1>
    <p>أهلاً بيكي يا أم/أب [اسم الطفل]. إحنا في رفيق بنؤمن إن التدريب في البيت هو 70% من النجاح. الجلسات عند الأخصائي مهمة، لكن الـ 10 دقائق اللي هتعملوها في البيت كل يوم هما اللي بيعملوا الفرق الحقيقي.</p>
    
    <h2>⏰ قاعدة الـ 10 دقائق (الجودة قبل الكمية)</h2>
    <p>مش محتاجين ساعة. محتاجين <strong>10 دقائق يومياً</strong> بتركيز كامل. اختاروا وقت يكون الطفل فيه مبسوط ومش تعبان (مثلاً بعد الفطار أو قبل النوم).</p>

    <h2>📅 خطة أسبوعية مقترحة</h2>
    <table>
      <tr><th>اليوم</th><th>النشاط</th><th>المدة</th></tr>
      <tr><td>السبت</td><td>لعب حر + تسمية الأشياء (عربية، كورة)</td><td>10 دقائق</td></tr>
      <tr><td>الأحد</td><td>تدريب الكلمة المستهدفة من الأخصائي</td><td>10 دقائق</td></tr>
      <tr><td>الاثنين</td><td>قراءة قصة قصيرة + أسئلة بسيطة</td><td>10 دقائق</td></tr>
      <tr><td>الثلاثاء</td><td>تكرار الكلمة المستهدفة في مواقف جديدة</td><td>10 دقائق</td></tr>
      <tr><td>الأربعاء</td><td>لعب أدوار (تمثيل موقف: بيع، شراء، دكتور)</td><td>10 دقائق</td></tr>
      <tr><td>الخميس</td><td>مراجعة كل الكلمات اللي اتعلمها الأسبوع</td><td>10 دقائق</td></tr>
      <tr><td>الجمعة</td><td>راحة (أو لعب خفيف جداً)</td><td>—</td></tr>
    </table>

    <h2>🚫 5 أخطاء شائعة (ابعدوا عنها)</h2>
    <ul>
      <li><strong>متقولوش "غلط":</strong> بدل ما تقولوا "لأ مش كده"، قولوا الكلمة الصح بلطف: "آه، <strong>س</strong>مكة! برافو".</li>
      <li><strong>متضغطوش عليه:</strong> لو الطفل رفض، متجبروهوش. سيبه يلعب شوية وجربوا تاني بعد 5 دقايق.</li>
      <li><strong>متعملوش امتحان:</strong> خليها لعبة مش "قولي الكلمة دي".</li>
      <li><strong>متصلحوش كل كلامه:</strong> ركزوا على الهدف الحالي بس (مثلاً /س/)، وسيبوا باقي الكلام يمشي طبيعي.</li>
      <li><strong>متقارنوش طفلكم بغيره:</strong> كل طفل ليه سرعته. قارنوه بنفسه من شهر فات.</li>
    </ul>

    <h2>❓ أسئلة الأمهات الأكثر شيوعاً</h2>
    <p><strong>ابني مش عايز يقعد يتدرب، أعمل إيه؟</strong><br>خليها لعبة. مثلاً لو الهدف /س/، حطوا الكلمات في "صندوق كنز" وكل مرة يقول كلمة صح، يفتح صندوق (ممكن يكون فيه ملصقات أو ألعاب صغيرة).</p>
    <p><strong>ابني بيتكسف يتكلم قدام الناس، أعمل إيه؟</strong><br>متضغطوش عليه. ابدأوا في البيت، لوحده معاكي. وبعدين مع فرد واحد من العيلة. وبعدين في مواقف صغيرة. النجاح الصغير بيبني ثقة.</p>
    <p><strong>كل شوية ينسى الكلمات اللي اتعلمها، ده طبيعي؟</strong><br>أيوه، ده طبيعي جداً في الأول. التكرار اليومي (حتى لو 5 دقايق) بيثبت المعلومة. استخدم التسمية المتكررة في المواقف اليومية (وهو بياكل، بيلعب، بيستحمى).</p>
    <p><strong>إمتى أعرف إن التدريب في البيت مش كفاية؟</strong><br>لو بعد 3-4 أسابيع من التدريب المنتظم، مفيش أي تحسن ملحوظ، كلمي الأخصائي. ممكن يحتاج تعديل الخطة أو جلسات مكثفة.</p>

    <h2>💡 كلمة أخيرة</h2>
    <blockquote>الطفل بيحس بمشاعركم. لو إنتوا متوترين، هو هيتوتر. استمتعوا بالوقت ده، وافتكروا إن كل محاولة صغيرة هي خطوة كبيرة.</blockquote>
    <p style="margin-top:20px">— فريق رفيق ❤️</p>
  `;
}

window.addEventListener('DOMContentLoaded', () => {
  try {
    renderGrid();
  } catch(e){
    console.error('Grid failed:', e);
    document.getElementById('library-grid').innerHTML = `<div style="grid-column:1/-1;text-align:center;padding:40px;color:var(--danger)">⚠️ حصل خطأ في تحميل البيانات. تأكد إن <code>config.js</code> موجود في نفس الفولدر.</div>`;
  }
});

document.addEventListener('keydown', e => { if(e.key === 'Escape') closeFile(); });
document.getElementById('file-modal').addEventListener('click', e => { if(e.target.id === 'file-modal') closeFile(); });