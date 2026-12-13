// ═══════════════════════════════════════════════════════════════════
// clinical-features.js — الإضافات السريرية لرفيق (النسخة النهائية)
// ═══════════════════════════════════════════════════════════════════

// ============ 1. LANGUAGE ASSESSMENT ============
const LANG_DOMAINS = {
  receptive: {
    name: 'المفردات والاستيعاب', icon: '👂',
    qs: [
      { q: 'يستجيب لاسمه ويلتفت للمتحدث', ageMin: 12 },
      { q: 'يشاور على 3+ صور مألوفة عند تسميتها', ageMin: 15 },
      { q: 'يفهم تعليمات من خطوتين (هات الكورة وحطها فوق الترابيزة)', ageMin: 24 },
      { q: 'يفهم المفاهيم المكانية (فوق/تحت/جوه)', ageMin: 36 },
      { q: 'يفهم الألوان الأساسية (أحمر/أزرق/أصفر)', ageMin: 36 },
      { q: 'يفهم القصص القصيرة ويجاوب أسئلة عنها', ageMin: 48 },
      { q: 'يفهم التعليمات المركبة (3+ خطوات)', ageMin: 60 }
    ]
  },
  expressive: {
    name: 'التعبير اللفظي', icon: '🗣️',
    qs: [
      { q: 'يستخدم 50+ كلمة', ageMin: 24 },
      { q: 'يستخدم جمل من كلمتين (عايز مية)', ageMin: 24 },
      { q: 'يستخدم جمل من 3+ كلمات', ageMin: 36 },
      { q: 'يسأل أسئلة (إيه ده؟ فين؟)', ageMin: 36 },
      { q: 'يستخدم الضمائر صح (أنا/إنت/هو)', ageMin: 48 },
      { q: 'يروي أحداث بسيطة بترتيب', ageMin: 48 },
      { q: 'يحكي قصة قصيرة بترتيب منطقي', ageMin: 60 }
    ]
  },
  pragmatics: {
    name: 'الاستخدام الاجتماعي للغة', icon: '🤝',
    qs: [
      // ✅ v42: بدل بند «التواصل البصري» لوحده — بند مشاركة أوسع (نظر/إشارة/صوت)،
      // لأن التواصل البصري لوحده مش معيار تشخيصي وبيختلف بين الثقافات.
      { q: 'يشارك في التفاعل مع البالغ (نظر أو إشارة أو صوت) لما حد بيكلمه', ageMin: 24 },
      { q: 'يبدأ التفاعل مع الأطفال التانيين', ageMin: 36 },
      { q: 'ياخد دوره في الحوار (يسمع ويتكلم)', ageMin: 48 },
      { q: 'يعدل كلامه حسب المستمع (بابا/ماما/صاحبه)', ageMin: 60 },
      { q: 'يشارك في لعب مشترك قصير (يبني أو يرتب معاك)', ageMin: 24 },
      { q: 'يقلد حركة أو صوت بعد ما يشوفه أو يسمعه', ageMin: 18 }
    ]
  }
};

let langAssessmentAnswers = {};

function openLanguageAssessment() {
  if (kids.length === 0) return showToast('أضف طفل أول', 'error');
  const kidId = document.getElementById('session-kid-select')?.value || kids[0].id;
  const kid = kids.find(k => k.id === kidId);
  if (!kid) return showToast('اختر طفل', 'error');
  const ageMonths = (parseInt(kid.age) || 3) * 12;
  let html = `
    <div class="card" style="background:linear-gradient(135deg,#EDE9FE,#F5F3FF);border-right:4px solid #8B5CF6">
      <h3 style="margin:0 0 6px;color:#5B21B6">📋 تقييم اللغة - ${escapeHTML(kid.name)}</h3>
      <p style="margin:0;font-size:0.85rem;color:#6D28D9">العمر: ${kid.age} سنة | أداة فحص أولي</p>
      <div style="margin-top:8px;padding:8px;background:rgba(139,92,246,0.1);border-radius:8px;font-size:0.75rem;color:#5B21B6">
        ⚠️ <strong>تنبيه:</strong> للفحص الأولي فقط وليست تشخيصاً نهائياً.
      </div>
      <div style="margin-top:6px;padding:8px;background:#fffbeb;border-radius:8px;font-size:0.72rem;color:#92400E;line-height:1.8">
        <strong>عن بنود التواصل:</strong> بند «التواصل البصري» اتغيّر لبند مشاركة أوسع (نظر أو إشارة أو صوت) لأنه بيختلف بين الثقافات ومش معيار تشخيصي لوحده، واتضاف بند لعب مشترك وبند تقليد. البنود دي ملاحظة سياقية، مش مهارة لازم تتحقق. أي بند مش ملاحظ في الجلسة، سجّله «مش ملاحظ» بدل «لا».
      </div>
    </div>`;
  let totalQs = 0;
  for (const [key, domain] of Object.entries(LANG_DOMAINS)) {
    const relevantQs = domain.qs.filter(q => ageMonths >= (q.ageMin - 6));
    if (relevantQs.length === 0) continue;
    html += `<div class="card"><h4 style="margin:0 0 10px;color:#5B21B6">${domain.icon} ${domain.name}</h4>`;
    relevantQs.forEach((q, i) => {
      const qid = `${key}_${i}`;
      totalQs++;
      html += `<div style="display:flex;justify-content:space-between;align-items:center;padding:10px 0;border-bottom:1px solid #E2E8F0">
        <span style="font-size:0.85rem;flex:1;margin-left:10px;color:#334155">${q.q}</span>
        <div style="display:flex;gap:4px;flex-shrink:0">
          <button data-onclick="setLangAnswer('${qid}','yes',this)" id="lang-${qid}-yes" style="background:#F0FDF4;border:2px solid #10B981;color:#166534;padding:6px 10px;border-radius:8px;cursor:pointer;font-family:inherit;font-weight:700;font-size:0.75rem;min-width:34px">✓</button>
          <button data-onclick="setLangAnswer('${qid}','no',this)" id="lang-${qid}-no" style="background:#FEF2F2;border:2px solid #EF4444;color:#991B1B;padding:6px 10px;border-radius:8px;cursor:pointer;font-family:inherit;font-weight:700;font-size:0.75rem;min-width:34px">✗</button>
        </div>
      </div>`;
    });
    html += `</div>`;
  }
  if (totalQs === 0) html += `<div class="card text-center" style="color:#64748B">مفيش أسئلة مناسبة للعمر ده</div>`;
  html += `<div id="lang-result"></div>`;
  if (totalQs > 0) html += `<button class="btn btn-primary w-full" data-onclick="saveLanguageAssessment('${kidId}')">💾 حفظ التقييم اللغوي</button>`;
  document.getElementById('language-assessment-content').innerHTML = html;
  langAssessmentAnswers = {};
  openModal('language-assessment-modal');
}

function setLangAnswer(qid, answer, btn) {
  langAssessmentAnswers[qid] = answer;
  const yesBtn = document.getElementById(`lang-${qid}-yes`);
  const noBtn = document.getElementById(`lang-${qid}-no`);
  if (yesBtn) { yesBtn.style.opacity = '0.4'; yesBtn.style.background = '#F0FDF4'; yesBtn.style.color = '#166534'; }
  if (noBtn) { noBtn.style.opacity = '0.4'; noBtn.style.background = '#FEF2F2'; noBtn.style.color = '#991B1B'; }
  btn.style.opacity = '1';
  btn.style.background = answer === 'yes' ? '#10B981' : '#EF4444';
  btn.style.color = '#fff';
}

async function saveLanguageAssessment(kidId) {
  const answers = Object.entries(langAssessmentAnswers);
  if (answers.length === 0) return showToast('أجب على سؤال واحد على الأقل', 'error');
  const yes = answers.filter(([k, v]) => v === 'yes').length;
  const no = answers.filter(([k, v]) => v === 'no').length;
  const total = yes + no;
  const score = Math.round(yes / total * 100);
  const kid = kids.find(k => k.id === kidId);
  const sessionData = {
    therapist_id: currentUser.id,
    clinic_id: userProfile?.clinic_id || null,
    child_id: kidId, child_name: kid?.name || '—',
    target_sound: 'تقييم لغوي', target_position: 'language_assessment', position: 'language_assessment',
    total_attempts: total, correct_count: yes, independent_count: yes, prompted_count: no,
    accuracy_percentage: score, weighted_score: score, independent_pct: score,
    protocol: 'language_assessment', source: 'assessment', is_estimate: true,
    notes: `قائمة ملاحظات لغوية تقديرية - ${yes}/${total} (مستبعدة من التحليلات)`,
    counts: { independent: yes, prompted: no },
    created_at: new Date().toISOString()
  };
  if (currentUser.id !== 'demo-user') {
    try{ await submitSessionRecord(sessionData); await loadSessions(); }
    catch(error){ return showToast(humanError(error), 'error'); }
  } else {
    sessions.unshift(sessionData);
  }
  const color = score >= 80 ? '#10B981' : score >= 60 ? '#F59E0B' : '#EF4444';
  const label = 'ملاحظات أولية — ليست تشخيصاً';
  const rec = score >= 80 ? 'أُبلغت عن مهارات ملحوظة في هذه القائمة. راجعها مع الأهل في سياق تطوري شامل.'
    : score >= 60 ? 'بعض المهارات تحتاج متابعة. ناقش النتائج مع الأسرة وقرر خطوات لاحقة.'
    : 'تحتاج هذه الملاحظات إلى مراجعة سريرية أوسع قبل أي استنتاج.';
  document.getElementById('lang-result').innerHTML = `
    <div class="card" style="text-align:center;border:2px solid ${color}">
      <div style="font-size:0.9rem;color:#64748B;margin-bottom:8px">نتيجة التقييم اللغوي</div>
      <div style="font-size:3rem;font-weight:800;color:${color};line-height:1">${score}%</div>
      <div style="background:${color}20;color:${color};padding:6px 16px;border-radius:100px;display:inline-block;margin-top:12px;font-weight:800">${label}</div>
      <p style="font-size:0.8rem;color:#64748B;margin:12px 0 0">${yes} من ${total} مهارة مناسبة للعمر</p>
    </div>
    <div class="card" style="background:#FEF9C3;border-right:4px solid #F59E0B">
      <h4 style="margin:0 0 8px;color:#854D0E">💡 التوصية</h4>
      <p style="margin:0;font-size:0.85rem;color:#78350F">${rec}</p>
    </div>
    <div style="padding:12px;background:#F8FAFC;border-radius:10px;font-size:0.75rem;color:#64748B;text-align:center">
      ⚠️ نتيجة فحص أولي فقط — القرار النهائي للأخصائي
    </div>`;
  showToast('✅ تم حفظ التقييم اللغوي', 'success');
}

// ============ 2. PHONOLOGICAL PROCESSES ============
const PHONOLOGICAL_PROCESSES = {
  fronting: { name: 'التقديم (Fronting)', icon: '⬅️', sounds: ['ق','ك','غ','خ'],
    desc: 'استبدال صوت خلفي (ق/ك/غ/خ) بصوت أمامي (ت/د)',
    example: '"قال" ← "تال"', treatment: 'تدريب مخرج القاف/الكاف بالمرآة — ارفع لسانك لورا',
    age: 'يختفي عادة عند 4-5 سنوات' },
  stopping: { name: 'التوقف (Stopping)', icon: '🛑', sounds: ['س','ش','ص','ف','ث','ذ','ز'],
    desc: 'استبدال الأصوات الاحتكاكية (اللي فيها هوا) بأصوات انفجارية',
    example: '"سمكة" ← "تمكة"', treatment: 'تدريب الاستمرارية — نفخ الهوا مع إصدار الصوت',
    age: 'يختفي عادة عند 4-6 سنوات' },
  final_deletion: { name: 'حذف الحرف الأخير', icon: '🔚', sounds: [],
    desc: 'حذف الحرف الأخير من الكلمة', example: '"قلم" ← "قل"',
    treatment: 'التركيز على نهاية الكلمة — البطاقات والصور',
    age: 'يختفي عادة عند 3-4 سنوات' },
  gliding: { name: 'الانزلاق (Gliding)', icon: '🌊', sounds: ['ر','ل'],
    desc: 'استبدال الراء أو اللام بـ واو أو ياء', example: '"رمان" ← "ومان"',
    treatment: 'تدريب إنتاج الصوت في سياق كلامي (مقاطع ثم كلمات) — دون تمارين عضلية غير كلامية',
    age: 'يختفي عادة عند 5-6 سنوات' },
  cluster_reduction: { name: 'تبسيط العنقود', icon: '✂️', sounds: [],
    desc: 'حذف أحد الحروف في العنقود الساكن (زي /مف/ في مفتاح)', example: '"مفتاح" ← "فتاح"',
    treatment: 'تدريب كل صوت منفصل ثم دمجهما تدريجياً',
    age: 'يختفي عادة عند 4-5 سنوات' },
  denasalization: { name: 'إزالة الأنفية', icon: '👃', sounds: ['م','ن'],
    desc: 'استبدال الميم أو النون بصوت فموي (ب/د)', example: '"ماما" ← "بابا"',
    treatment: 'تدريب تدفق الهوا من الأنف — ضع إصبعك على الأنف',
    age: 'يختفي عادة عند 2-3 سنوات' }
};

function analyzePhonologicalProcesses(kidId) {
  const kidSessions = sessions.filter(s => s.child_id === kidId &&
    s.protocol !== 'baseline' && s.protocol !== 'assessment' && s.protocol !== 'language_assessment');
  if (kidSessions.length === 0) return null;
  const errorCounts = { substitution: 0, omission: 0, distortion: 0 };
  const targetSounds = {};
  let totalErrors = 0;
  kidSessions.forEach(s => {
    if (s.error_breakdown) {
      try {
        const eb = typeof s.error_breakdown === 'string' ? JSON.parse(s.error_breakdown) : s.error_breakdown;
        const errSum = Object.values(eb).reduce((a, b) => a + (Number(b) || 0), 0);
        Object.entries(eb).forEach(([k, v]) => { if (errorCounts[k] !== undefined) errorCounts[k] += (Number(v) || 0); });
        totalErrors += errSum;
        if (errSum > 0 && s.target_sound && s.target_sound.length <= 2) {
          targetSounds[s.target_sound] = (targetSounds[s.target_sound] || 0) + errSum;
        }
      } catch (e) {}
    }
  });
  if (totalErrors === 0) return { errorCounts, targetSounds, likelyProcesses: [], totalErrors: 0 };
  const likelyProcesses = [];
  for (const [key, proc] of Object.entries(PHONOLOGICAL_PROCESSES)) {
    let relevantErrors = 0;
    if (proc.sounds && proc.sounds.length > 0) {
      relevantErrors = proc.sounds.reduce((sum, snd) => sum + (targetSounds[snd] || 0), 0);
    } else if (key === 'final_deletion') {
      relevantErrors = errorCounts.omission;
    } else if (key === 'cluster_reduction') {
      // لا يمكن استنتاج تبسيط العنقود من عدد الحذف وحده — يحتاج تحليل كلام متصل.
      relevantErrors = 0;
    }
    if (relevantErrors > 0) {
      likelyProcesses.push({ key, name: proc.name, icon: proc.icon, desc: proc.desc,
        example: proc.example, treatment: proc.treatment, age: proc.age,
        errorCount: relevantErrors, percentage: Math.round(relevantErrors / totalErrors * 100) });
    }
  }
  likelyProcesses.sort((a, b) => b.errorCount - a.errorCount);
  return { errorCounts, targetSounds, likelyProcesses, totalErrors };
}

function renderPhonologicalProcessesAnalysis(kidId) {
  const container = document.getElementById('phonological-processes-content');
  if (!container) return;
  const kid = kids.find(k => k.id === kidId);
  const analysis = analyzePhonologicalProcesses(kidId);
  if (!analysis) { container.innerHTML = '<div class="card text-center" style="color:#64748B">لا توجد جلسات مسجلة لهذا الطفل</div>'; return; }
  if (analysis.totalErrors === 0) {
    container.innerHTML = `<div class="card text-center" style="padding:2rem"><div style="font-size:3rem;margin-bottom:8px">✅</div><p style="color:#10B981;font-weight:700">مفيش أخطاء مسجلة</p><p style="font-size:0.85rem;color:#64748B">سجل أخطاء أثناء الجلسات عشان التحليل يشتغل</p></div>`;
    return;
  }
  let html = `<div class="card" style="background:linear-gradient(135deg,#FEF2F2,#FEE2E2);border-right:4px solid #DC2626">
    <h3 style="margin:0 0 4px;color:#991B1B">🔬 تحليل العمليات الصوتية</h3>
    <p style="margin:0;font-size:0.85rem;color:#7F1D1D">${escapeHTML(kid.name)} • ${analysis.totalErrors} خطأ إجمالي</p>
    <div style="margin-top:8px;padding:8px;background:rgba(220,38,38,0.1);border-radius:8px;font-size:0.75rem;color:#991B1B">⚠️ تحليل تقديري من عدد الأخطاء في الجلسات فقط، وليس تحليلاً لعيّنة كلام متصل. لا يُستخدم لتحديد هدف علاجي. القرار النهائي للأخصائي.</div>
  </div>`;
  html += `<div class="card"><h4 style="margin:0 0 10px">📊 توزيع الأخطاء</h4>`;
  const errLabels = { substitution: 'إبدال', omission: 'حذف', distortion: 'تشويه' };
  const errColors = { substitution: '#EF4444', omission: '#F59E0B', distortion: '#8B5CF6' };
  for (const [key, count] of Object.entries(analysis.errorCounts)) {
    if (count === 0) continue;
    const pct = Math.round(count / analysis.totalErrors * 100);
    html += `<div style="margin-bottom:10px"><div style="display:flex;justify-content:space-between;margin-bottom:4px"><strong style="font-size:0.85rem">${errLabels[key]}</strong><span style="color:${errColors[key]};font-weight:800;font-size:0.85rem">${pct}% (${count})</span></div><div style="height:8px;background:#E2E8F0;border-radius:4px;overflow:hidden"><div style="height:100%;width:${pct}%;background:${errColors[key]};border-radius:4px"></div></div></div>`;
  }
  html += `</div>`;
  if (analysis.likelyProcesses.length > 0) {
    html += `<div class="card"><h4 style="margin:0 0 10px">🎯 العمليات المحتملة</h4>`;
    analysis.likelyProcesses.forEach((proc, i) => {
      const isPrimary = i === 0;
      html += `<div style="padding:12px;background:${isPrimary ? '#FEF2F2' : '#F8FAFC'};border-radius:10px;margin-bottom:8px;border-right:${isPrimary ? '4px solid #DC2626' : '3px solid #CBD5E1'}">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px">
          <strong style="font-size:0.9rem">${proc.icon} ${proc.name}</strong>
          <span style="background:#EF4444;color:#fff;padding:2px 8px;border-radius:100px;font-size:0.7rem;font-weight:800">${proc.percentage}%</span>
        </div>
        <p style="margin:0 0 6px;font-size:0.8rem;color:#475569">${proc.desc}</p>
        <p style="margin:0 0 6px;font-size:0.75rem;color:#64748B">📝 ${proc.example}</p>
        <p style="margin:0 0 6px;font-size:0.75rem;color:#10B981">💭 أفكار تدريبية عامة (تحتاج قرار الأخصائي): ${proc.treatment}</p>
        <p style="margin:0;font-size:0.7rem;color:#94A3B8">📅 ${proc.age}</p>
      </div>`;
    });
    html += `</div>`;
    html += `<div class="card" style="background:#F0FDFA;border-right:4px solid #0F766E">
      <h4 style="margin:0 0 8px;color:#115E59">💡 كيف تستخدم هذه القائمة؟</h4>
      <p style="margin:0;font-size:0.85rem;color:#334155">لا يحدد التطبيق هدفاً علاجياً آلياً. راجع هذه الاحتمالات مقابل عيّنة كلام متصل وبيانات الطفل، ثم قرر أنت الأهداف والخطة.</p>
    </div>`;
  }
  container.innerHTML = html;
}

function openPhonologicalProcesses() {
  if (kids.length === 0) return showToast('أضف طفل أول', 'error');
  const sel = document.getElementById('phonological-kid-select');
  sel.innerHTML = kids.map(k => `<option value="${k.id}">${escapeHTML(k.name)}</option>`).join('');
  openModal('phonological-processes-modal');
  setTimeout(() => renderPhonologicalProcessesAnalysis(sel.value), 100);
}

// ============ 3. INFORMED CONSENT (مع الإقرار السمعي) ============
let pendingNewKid = null;

function startNewKidFlow() {
  const name = stripTags(document.getElementById('kid-name').value).slice(0, 60);
  if (!name) return showToast('أدخل الاسم', 'error');
  if (!isProUser() && kids.length >= 1) { showToast('الباقة التجريبية تسمح بطفل واحد فقط', 'error'); openModal('paywall-modal'); return }
  const ageRaw = parseInt(document.getElementById('kid-age').value);
  if (isNaN(ageRaw) || ageRaw < 1 || ageRaw > 18) return showToast('العمر لازم يكون بين 1 و 18 سنة', 'error');
  const diag = stripTags(document.getElementById('kid-diagnosis').value).slice(0, 120);
  const goal = stripTags(document.getElementById('kid-goal').value).slice(0, 120) || 'صوت /س/';
  const dialect = stripTags(document.getElementById('kid-dialect')?.value || '').slice(0, 30) || 'egyptian';
  
  // ✅ إقرار السلامة السمعية (شرط سريري)
  const hearingCheck = document.getElementById('hearing-check');
  if (hearingCheck && !hearingCheck.checked) {
    return showToast('يجب تأكيد سلامة السمع أولاً (إقرار سريري)', 'error');
  }
  
  const parentToken = generateToken();
  const parentPin = generatePin();
  pendingNewKid = { name, age: ageRaw, diag, goal, dialect, parentToken, parentPin };
  document.getElementById('consent-kid-name').innerText = name;
  document.getElementById('consent-date').innerText = new Date().toLocaleDateString('ar-EG-u-nu-latn');
  document.getElementById('consent-checkbox').checked = false;
  document.getElementById('consent-btn').disabled = true;
  openModal('consent-modal');
}

async function confirmConsentAndSaveKid() {
  if (!document.getElementById('consent-checkbox').checked) return showToast('يجب الموافقة على الإقرار أولاً', 'error');
  if (!pendingNewKid) return showToast('خطأ في البيانات', 'error');
  const { name, age, diag, goal, dialect, parentToken, parentPin } = pendingNewKid;
  const consentDate = new Date().toISOString();
  const clinic_id = userProfile?.clinic_id || null;
  if (currentUser.id !== 'demo-user') {
    const data = { therapist_id: currentUser.id, clinic_id, name, age, diagnosis: diag,
      current_goal: goal, dialect, parent_token: parentToken, parent_pin: parentPin,
      consent_signed: true, consent_date: consentDate, consent_version: 'v1.0' };
    // Fail closed: لا يُنشأ ملف طفل بدون أعمدة موافقة أو بدون سجل موافقة في الخادم.
    let insertData = { ...data };
    let { data: inserted, error } = await sb.from('children').insert(insertData).select('id').single();
    // اللهجة تصنيف فقط؛ إن لم يُشغّل supabase-clinical-fixes.sql بعد نحذف هذا العمود وحده.
    if (error && /dialect/i.test(error.message || '')) {
      delete insertData.dialect;
      const retry = await sb.from('children').insert(insertData).select('id').single();
      inserted = retry.data; error = retry.error;
    }
    if (error) return showToast(humanError(error) + ' — لم يُنشأ الملف', 'error');
    try {
      const { error: consentError } = await sb.rpc('record_consent', {
        p_child_id: inserted.id, p_version: 'v1.0', p_method: 'in_app_checkbox'
      });
      if (consentError) throw consentError;
    } catch (e) {
      try { await sb.from('children').delete().eq('id', inserted.id); } catch (_) {}
      return showToast('تعذر تسجيل الموافقة رسمياً — لم يُنشأ الملف. حاول مرة أخرى', 'error');
    }
    await loadKids();
  } else {
    kids.push({ id: 'k' + Date.now(), name, age, diagnosis: diag, current_goal: goal, dialect,
      parent_token: parentToken, parent_pin: parentPin, avgAccuracy: 0,
      consent_signed: true, consent_date: consentDate });
    localStorage.setItem('rafeeq_demo_kids', JSON.stringify(kids));
  }
  pendingNewKid = null;
  closeModal('consent-modal');
  closeModal('add-kid-modal');
  updateUI();
  showParentPin(parentPin);
  ['kid-name','kid-age','kid-diagnosis','kid-goal'].forEach(id => document.getElementById(id).value = '');
  const hc = document.getElementById('hearing-check'); if (hc) hc.checked = false;
}

// ============ بوابة السمع (قبل أي استنتاج نطقي) ============
// الإقرار في مودال الطفل وحده مش كفاية؛ لازم مصدر تأكيد عند أول تقييم نطقي.
function hearingStatusOk(status) {
  return status === 'audiogram' || status === 'medical' || status === 'referred';
}
function hearingReferralFromAssessment() {
  if (typeof openReferralLetter === 'function') {
    openReferralLetter();
    showToast('خطاب الإحالة جاهز — اختر «سمع» كسبب للإحالة', 'info');
  } else {
    showToast('افتح بوابة الإضافات → خطاب إحالة متخصص', 'info');
  }
}

console.log('✅ Clinical features loaded (v1.0 - Final)');