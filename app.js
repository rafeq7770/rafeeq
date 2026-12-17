// ============ تشخيص الإقلاع (يظهر على الشاشة لو حصل خطأ) ============
function showBootError(e){
    try{
        const msg='BOOT ERROR: '+((e&&(e.stack||e.message))||e);
        console.error(msg);
        let box=document.getElementById('boot-error-box');
        if(!box){box=document.createElement('div');box.id='boot-error-box';box.style.cssText='position:fixed;bottom:10px;left:10px;right:10px;z-index:99999;background:#7f1d1d;color:#fff;padding:12px 14px;border-radius:10px;font:12px/1.5 monospace;direction:ltr;white-space:pre-wrap;max-height:35vh;overflow:auto;box-shadow:0 8px 30px rgba(0,0,0,.4)';document.body.appendChild(box)}
        box.textContent=msg;
    }catch(_){}
}
window.addEventListener('error',function(ev){showBootError(ev.error||ev.message)});
window.addEventListener('unhandledrejection',function(ev){showBootError(ev.reason)});
async function resetClientState(){
    try{
        if('serviceWorker' in navigator){const regs=await navigator.serviceWorker.getRegistrations();await Promise.all(regs.map(function(r){return r.unregister()}))}
        if(window.caches){const keys=await caches.keys();await Promise.all(keys.map(function(k){return caches.delete(k)}))}
        ['rafeeq_dark_mode','rafeeq_demo_kids','rafeeq_demo_sessions','rafeeq_demo_plan','raf_no_local_images'].forEach(function(k){try{localStorage.removeItem(k)}catch(_){}});
    }catch(e){showBootError(e)}
    location.replace(location.pathname);
}

// ============ IndexedDB ============
const VOICE_DB='rafeeq_voices_v1',VOICE_STORE='therapist',VOICE_DATE_KEY='rafeeq_voice_dates_v1',VOICE_TTL_DAYS=30;
function openVoiceDB(){return new Promise((res,rej)=>{const req=indexedDB.open(VOICE_DB,1);req.onupgradeneeded=()=>{if(!req.result.objectStoreNames.contains(VOICE_STORE))req.result.createObjectStore(VOICE_STORE)};req.onsuccess=()=>res(req.result);req.onerror=()=>rej(req.error)})}
function getVoiceDates(){try{return JSON.parse(localStorage.getItem(VOICE_DATE_KEY)||'{}')}catch(e){return{}}}
async function saveVoice(w,b){
    if(!w) return false;
    const db=await openVoiceDB();
    const ok=await new Promise((res,rej)=>{const tx=db.transaction(VOICE_STORE,'readwrite');tx.objectStore(VOICE_STORE).put(b,w);tx.oncomplete=()=>res(true);tx.onerror=()=>rej(tx.error)});
    if(ok){const d=getVoiceDates();d[w]=Date.now();localStorage.setItem(VOICE_DATE_KEY,JSON.stringify(d))}
    return ok;
}
// ✅ تنفيذ فعلي لوعد الـ30 يوماً في سياسة الخصوصية (صوت محلي فقط).
async function pruneOldVoices(){
    const d=getVoiceDates(),cut=Date.now()-VOICE_TTL_DAYS*24*60*60*1000;
    let changed=false;
    for(const [w,ts] of Object.entries(d)){
        if(!Number.isFinite(Number(ts))||Number(ts)<cut){await deleteVoice(w);delete d[w];changed=true}
    }
    if(changed)localStorage.setItem(VOICE_DATE_KEY,JSON.stringify(d));
}
pruneOldVoices().catch(()=>{});
async function getVoice(w){
    if(!w) return null;
    try{const db=await openVoiceDB();return new Promise(res=>{const tx=db.transaction(VOICE_STORE,'readonly');const req=tx.objectStore(VOICE_STORE).get(w);req.onsuccess=()=>res(req.result||null);req.onerror=()=>res(null)})}catch(e){return null}
}
async function hasVoice(w){
    if(!w) return false;
    return(await getVoice(w))!==null
}
async function deleteVoice(w){if(!w) return false; const db=await openVoiceDB();const ok=await new Promise((res,rej)=>{const tx=db.transaction(VOICE_STORE,'readwrite');tx.objectStore(VOICE_STORE).delete(w);tx.oncomplete=()=>res(true);tx.onerror=()=>rej(tx.error)});const d=getVoiceDates();if(d[w]){delete d[w];localStorage.setItem(VOICE_DATE_KEY,JSON.stringify(d))}return ok}
async function playVoice(w){if(!w) return false; const b=await getVoice(w);if(!b)return false;const url=URL.createObjectURL(b);const a=new Audio(url);a.onended=()=>URL.revokeObjectURL(url);try{await a.play();return true}catch(e){URL.revokeObjectURL(url);return false}}
async function getVoiceKeys(){try{const db=await openVoiceDB();return new Promise(res=>{const tx=db.transaction(VOICE_STORE,'readonly');const req=tx.objectStore(VOICE_STORE).getAllKeys();req.onsuccess=()=>res(req.result||[]);req.onerror=()=>res([])})}catch(e){return[]}}

const PENDING_DB='rafeeq_pending_v1',PENDING_STORE='sessions';
function openPendingDB(){return new Promise((res,rej)=>{const req=indexedDB.open(PENDING_DB,1);req.onupgradeneeded=()=>{const db=req.result;if(!db.objectStoreNames.contains(PENDING_STORE)){db.createObjectStore(PENDING_STORE,{keyPath:'id',autoIncrement:true})}};req.onsuccess=()=>res(req.result);req.onerror=()=>rej(req.error)})}
async function registerSessionSync(){try{if(!('serviceWorker'in navigator))return false;const reg=await navigator.serviceWorker.ready;if(!reg.sync||typeof reg.sync.register!=='function')return false;await reg.sync.register('rafeeq-sync-sessions');return true}catch(e){return false}}
async function saveSessionLocally(data){try{const db=await openPendingDB();const ok=await new Promise((res,rej)=>{const tx=db.transaction(PENDING_STORE,'readwrite');tx.objectStore(PENDING_STORE).add({...data,queuedAt:Date.now(),retries:0});tx.oncomplete=()=>res(true);tx.onerror=()=>rej(tx.error)});if(ok)registerSessionSync();return ok}catch(e){console.error('saveSessionLocally',e);return false}}
async function getPendingSessions(){try{const db=await openPendingDB();return new Promise(res=>{const tx=db.transaction(PENDING_STORE,'readonly');const req=tx.objectStore(PENDING_STORE).getAll();req.onsuccess=()=>res(req.result||[]);req.onerror=()=>res([])})}catch(e){return[]}}
async function clearPendingSession(id){try{const db=await openPendingDB();return new Promise((res,rej)=>{const tx=db.transaction(PENDING_STORE,'readwrite');tx.objectStore(PENDING_STORE).delete(id);tx.oncomplete=()=>res(true);tx.onerror=()=>rej(tx.error)})}catch(e){return false}}
async function updatePendingRetry(id){try{const db=await openPendingDB();return new Promise((res)=>{const tx=db.transaction(PENDING_STORE,'readwrite');const store=tx.objectStore(PENDING_STORE);const req=store.get(id);req.onsuccess=()=>{const rec=req.result;if(rec){rec.retries=(rec.retries||0)+1;store.put(rec)}};tx.oncomplete=()=>res(true);tx.onerror=()=>res(false)})}catch(e){return false}}

// ✅ متغيرات عامة
let soundMeterCtx = null;
let voiceListLimit = 50;
let currentDailyPlan = null;
let activePlanItem = null;
let adminAllClinics = [];
let lastReportSessionId = null;

// ✅ قفل بين التبويبات: مفيش مزامنتين متوازيتين على نفس البيانات
async function syncPendingSessions(){
    const guard=window.RAFEEQ_STORAGE;
    if(!guard||!guard.withLock)return performSyncPendingSessions();
    return guard.withLock(guard.LOCKS.SYNC,performSyncPendingSessions);
}
// ✅ معدل: مانمسحش الجلسة عند الفشل (عشان البيانات متضيعش)
async function performSyncPendingSessions(){
    if(!currentUser || currentUser.id === 'demo-user' || !navigator.onLine) return;
    const pending = await getPendingSessions();
    if(pending.length === 0) return;
    let synced = 0;
    for(const p of pending){
        const {id, queuedAt, retries, ...data} = p;
        // الجلسة عمرها ما بتتمسح: تفضل محفوظة محلياً وهنعيد المحاولة أول ما السيرفر يرجع
        if((retries||0) >= 5) console.warn('⚠️ جلسة فشلت '+(retries||0)+' مرة — لسه محفوظة');
        if (!data.child_id || typeof data.child_id !== 'string' || data.child_id.length < 30) {await clearPendingSession(id);continue;}
        if (!data.therapist_id || typeof data.therapist_id !== 'string' || data.therapist_id.length < 30) {data.therapist_id = currentUser.id;}
        if(!data.clinic_id && userProfile?.clinic_id) data.clinic_id = userProfile.clinic_id;
        if (typeof data.error_breakdown === 'string') {try { data.error_breakdown = JSON.parse(data.error_breakdown); } catch(e) { data.error_breakdown = {substitution:0,omission:0,distortion:0}; }} else if (!data.error_breakdown) {data.error_breakdown = {substitution:0,omission:0,distortion:0};}
        if(!Array.isArray(data.trials)||data.trials.length===0){
            const total=Math.max(0,Number(data.total_attempts)||0);
            const ind=Math.min(total,Math.max(0,Number(data.independent_count)||0));
            data.counts={independent:ind,prompted:total-ind,error_breakdown:data.error_breakdown};
        }
        try{
            await submitSessionRecord(data);
            await clearPendingSession(id); synced++;
        }catch(e){console.error("🔴 فشل رفع جلسة (هيتم إعادة المحاولة):", e.message||e); await updatePendingRetry(id);}
    }
    if(synced > 0){showToast(`✅ تم رفع ${synced} جلسة`,'success');await loadSessions(); await loadKids(); updateUI();if(window.RAFEEQ_STORAGE)RAFEEQ_STORAGE.broadcast('sync',{count:synced});}
    const left = (await getPendingSessions()).length;
    if(left > 0){
        try{ if(window.rafeeqAdditions&&window.rafeeqAdditions.updatePendingBadge) await window.rafeeqAdditions.updatePendingBadge(); }catch(e){}
        if(!sessionStorage.getItem('raf_pending_notice')){
            sessionStorage.setItem('raf_pending_notice','1');
            showToast(`⚠️ ${left} جلسة محفوظة على الجهاز ولم تُرفع بعد — هيتعاد المحاولة تلقائياً`,'error');
        }
    }
}
window.addEventListener('online',()=>{syncPendingSessions();registerSessionSync()});
if('serviceWorker'in navigator){navigator.serviceWorker.addEventListener('message',function(e){if(e.data&&e.data.type==='RAFEEQ_SYNC_PENDING')syncPendingSessions()})}
// تحديث آمن: ما نعيد تحميل الصفحة إلا بعد ما المستخدم يوافق ويتفعّل الـworker الجديد.
if('serviceWorker'in navigator){navigator.serviceWorker.addEventListener('controllerchange',function(){
    if(!window.__swUpdateRequested||window.__swReloaded)return;
    window.__swReloaded=true;location.reload();
})}
// إشارة بين التبويبات: أي استعادة محلية في تبويب حدّثت الباقي
if(window.RAFEEQ_STORAGE&&RAFEEQ_STORAGE.subscribe){
    RAFEEQ_STORAGE.subscribe(function(msg){
        if(!msg||msg.type!=='restore')return;
        if(!currentUser||currentUser.id==='demo-user')return;
        loadSessions();loadKids();updateUI();
    });
}

// ============ MASTERY & UI ============
function getMasteryStatus(cid,snd,lvl){
    const rel=sessions.filter(s=>s.child_id===cid&&(s.target_sound===snd||s.target_sound==='/'+snd+'/')&&(s.target_position===lvl||s.position===lvl));
    if(rel.length===0)return{mastered:false,count:0,days:0,needed:MASTERY_RULE.sessions,status:'بداية جديدة',pct:0};
    return evaluateMastery(rel);
}
function updateHierarchyStatus(){const k=document.getElementById('session-kid-select')?.value,s=document.getElementById('session-sound-select')?.value,l=document.getElementById('session-level-select')?.value;if(!k||!s||!l)return;const m=getMasteryStatus(k,s,l),el=document.getElementById('mastery-info');if(!el)return;let r=m.mastered?'✅ إتقان تدريبي — تحقق من التعميم خارج العيادة والثبات بعد التوقف قبل الانتقال':m.count>=1?'📈 استمر حتى جلستين مستقلتين في يومين مختلفين':'💡 جرب تلميحات أكثر';el.style.cssText=`background:${m.mastered?'#f0fdf4':'#f0f9ff'};border-right:4px solid ${m.mastered?'var(--secondary)':'var(--primary)'};color:${m.mastered?'#166534':'#0369a1'};padding:0.75rem;border-radius:12px;margin-bottom:1rem;font-size:0.85rem;display:block`;el.innerHTML=`<div style="display:flex;justify-content:space-between;margin-bottom:0.5rem"><strong>الإتقان:</strong> <span>${m.status}</span></div><div style="font-size:0.8rem;background:rgba(255,255,255,0.5);padding:0.5rem;border-radius:8px">${r}</div>`}

function updateUI(){
    const greetingEl = document.getElementById('user-greeting');
    if(greetingEl) greetingEl.innerText=`مرحباً، ${currentUser?.user_metadata?.name||userProfile?.name||'دكتور'} 👋`;
    const st=document.getElementById('subscription-status-text');
    if(userProfile?.subscription_status==='trial'){
        document.getElementById('trial-banner')?.classList.remove('hidden');
        const endDate=userProfile.trial_end?new Date(userProfile.trial_end):new Date(new Date(userProfile.trial_start).getTime()+14*24*60*60*1000);
        const daysLeft=Math.max(0,Math.ceil((endDate-new Date())/(1000*60*60*24)));
        const td = document.getElementById('trial-days'); if(td) td.innerText=daysLeft;
        if(st) st.innerText='فترة تجريبية';
        if(daysLeft<=0){setTimeout(()=>{showToast('انتهت فترة التجربة','error');openModal('paywall-modal')},1000)}
    }else{
        document.getElementById('trial-banner')?.classList.add('hidden');
        if(st) st.innerText=userProfile?.subscription_status==='active'?'✅ نشط':'غير مفعل';
    }
    const ss = document.getElementById('stat-sessions'); if(ss) ss.innerText=sessions.length;
    const avg=sessions.length?Math.round(sessions.reduce((a,b)=>a+((b.independent_count||b.correct_count||0)/Math.max(1,b.total_attempts)*100),0)/sessions.length):0;
    const sa = document.getElementById('stat-accuracy'); if(sa) sa.innerText=avg+'%';
    const adminBtn = document.getElementById('admin-btn');
    if (adminBtn) {
        adminBtn.classList.add('hidden');
        checkAdminAccess().then(ok => adminBtn.classList.toggle('hidden', !ok)).catch(() => {});
    }
    renderKidsList();
    try{renderChart()}catch(e){}
    populateSelects();
    renderScenarios();
    try{renderStories()}catch(e){}
    try{updateHierarchyStatus()}catch(e){}
    try{checkDisclaimerAndOnboard()}catch(e){}
    try{renderCustomWords()}catch(e){}
    const planCta = document.getElementById('daily-plan-cta');
    if(planCta) planCta.style.display = (userProfile?.role === 'super_admin') ? 'none' : 'block';
    const clinicBtn = document.getElementById('clinic-reports-btn');
    if(clinicBtn) clinicBtn.style.display = (userProfile?.role === 'clinic_admin') ? 'flex' : 'none';
    if(document.getElementById('session-protocol-select')?.value === 'minimal_pairs'){document.getElementById('minimal-pairs-section')?.classList.remove('hidden');}
}

function renderChart(){if(typeof Chart==='undefined')return;const canvas=document.getElementById('progressChart');if(!canvas)return;if(chartInstance)chartInstance.destroy();const last5=sessions.slice(0,5).reverse();chartInstance=new Chart(canvas.getContext('2d'),{type:'line',data:{labels:last5.length?last5.map((_,i)=>`ج${i+1}`):['—'],datasets:[{data:last5.length?last5.map(s=>Math.round(((s.independent_count||s.correct_count||0)/Math.max(1,s.total_attempts))*100)):[0],borderColor:'#10b981',backgroundColor:'rgba(16,185,129,0.15)',fill:true,tension:0.4}]},options:{responsive:true,maintainAspectRatio:false,plugins:{legend:{display:false}},scales:{y:{beginAtZero:true,max:100,ticks:{font:{size:10}}},x:{ticks:{font:{size:10}}}}}})}

function navigateTo(v){
    // تنضيف مخلفات الشاشة اللي فاتت: رسايل، برومبت التكيّف، وكونفيتي
    try{[...document.querySelectorAll('#toast-container .toast')].forEach(function(x){x.remove()})}catch(e){}
    try{if(typeof clearAdaptivePrompt==='function')clearAdaptivePrompt()}catch(e){}
    try{if(window.confetti&&typeof confetti.reset==='function')confetti.reset();document.querySelectorAll('canvas').forEach(function(c){if(c&&c.style&&c.style.position==='fixed'&&c.style.pointerEvents==='none'){try{var g=c.getContext('2d');if(g)g.clearRect(0,0,c.width,c.height)}catch(e){}}})}catch(e){}
    restoreTherapistSessions(); // بوابة الأهل لا تترك جلسات الأخصائي مستبدلة
    triggerHaptic();
    if(speechTimerInterval){clearInterval(speechTimerInterval);speechTimerInterval=null;}
    isSpeechTimerRunning=false;speechTimerSeconds=0;
    if(recognition){try{recognition.stop()}catch(e){}recognition=null;}
    if(voiceCmdRecognition){try{voiceCmdRecognition.stop()}catch(e){}voiceCmdRecognition=null;isVoiceCmdActive=false;}
    document.querySelectorAll('.view-section').forEach(e=>e.classList.add('hidden'));
    const target = document.getElementById('view-'+v);
    if(target) target.classList.remove('hidden');
    try{window.scrollTo({top:0,behavior:'auto'})}catch(e){window.scrollTo(0,0)}
    document.getElementById('main-content')?.scrollTo({ top: 0, behavior: 'smooth' });
    document.querySelectorAll('.nav-item').forEach(e=>e.classList.remove('active'));
    let activeTarget = v;
    if (['assessment', 'patterns', 'phoneme'].includes(v)) activeTarget = 'tools';
    if (['history', 'progress', 'wordbank', 'ais'].includes(v)) activeTarget = 'more';
    if (['daily-plan', 'clinic-reports'].includes(v)) activeTarget = 'home';
    document.querySelector(`.nav-item[data-target="${activeTarget}"]`)?.classList.add('active');
    if(v==='session'){document.getElementById('session-setup')?.classList.remove('hidden');document.getElementById('session-game')?.classList.add('hidden');updateHierarchyStatus()}
    try{document.querySelectorAll('canvas').forEach(function(c){if(c&&c.style&&c.style.position==='fixed'&&c.style.pointerEvents==='none'){c.style.display=(v==='report')?'none':''}})}catch(e){}
    try{var _dn=document.getElementById('report-demo-note');if(_dn){var _demo=!(currentUser&&currentUser.id&&currentUser.id!=='demo-user');_dn.classList.toggle('hidden',!_demo)}}catch(e){}
    if(v==='report'){var _cc=function(){try{if(window.confetti&&typeof confetti.reset==='function')confetti.reset();document.querySelectorAll('canvas').forEach(function(c){if(c&&c.style&&c.style.position==='fixed'&&c.style.pointerEvents==='none'){try{var g=c.getContext('2d');if(g)g.clearRect(0,0,c.width,c.height)}catch(e){}}})}catch(e){}};_cc();setTimeout(_cc,600);setTimeout(_cc,1400);setTimeout(_cc,2600);}
    if(v==='library')renderLibContent();
    if(v==='voice'){ voiceListLimit = 50; renderVoiceList(); } // ✅ reset limit
    if(v==='wordbank')renderCustomWords();
    if(v==='fluency'){try{renderFluencyHistory()}catch(e){}}
    if(v==='patterns')renderErrorPatterns();
    if(v==='assessment')renderAssessment();
    if(v==='book')renderBook();
    if(v==='daily-plan') loadDailyPlan();
    if(v==='clinic-reports') loadClinicReports();
    if(v==='ais') renderAISForm();
    ensureViewFallback(v);
}

/* كل شاشة لازم تتعرض حتى لو المستخدم دخلها من غير ما يختار طفل/حرف */
function ensureViewFallback(v){
    if(v==='history'){
        const c=document.getElementById('history-list');
        const t=document.getElementById('history-title');
        if(c && !c.innerHTML.trim()){
            if(t) t.innerHTML='<i class="fa-solid fa-clock-rotate-left"></i> سجل الجلسات';
            if(typeof renderHistory==='function') renderHistory(null);
        }
    }
    if(v==='progress'){
        const c=document.getElementById('progress-report-content');
        if(c && !c.innerHTML.trim()){
            c.innerHTML = kids.length
                ? '<div class="card"><h4 style="margin:0 0 .5rem">اختر طفلاً لعرض تقدمه</h4><div class="list-group">'+kids.map(k=>'<button class="list-row" data-onclick="openProgressReport(\''+escapeHTML(k.id)+'\')"><span class="lr-icon"><i class="fa-solid fa-chart-line"></i></span><span class="lr-label">'+escapeHTML(k.name)+'</span><i class="fa-solid fa-chevron-left lr-chevron"></i></button>').join('')+'</div></div>'
                : emptyCardHTML('fa-solid fa-child-reaching','لسه مفيش أطفال','أضف أول طفل عشان تقدر تتابع تقدمه.','إضافة طفل','openModal(\'add-kid-modal\')');
        }
    }
    if(v==='phoneme'){
        const c=document.getElementById('phoneme-detail-content');
        if(c && !c.innerHTML.trim()){
            const letters=Object.keys(typeof PHONEME_ATLAS!=='undefined'?PHONEME_ATLAS:{});
            c.innerHTML = '<div class="card"><h4 style="margin:0 0 .25rem">اختر حرفاً</h4><p style="font-size:.82rem;color:var(--text-muted);margin:0 0 .6rem">هتشوف عمر الاكتساب والكلمات في أول ووسط وآخر الكلمة.</p><div class="atlas-grid">'+
                letters.map(l=>'<div class="atlas-letter" data-onclick="openPhonemeDetail(\''+l+'\')"><div class="big-letter">'+l+'</div><div class="letter-name">'+escapeHTML(PHONEME_ATLAS[l].n)+'</div><div class="letter-age">'+PHONEME_ATLAS[l].aMin+'-'+PHONEME_ATLAS[l].aMax+'</div></div>').join('')+'</div></div>';
        }
    }
    if(v==='report'){ ensureReportState(); try{ if(typeof trialReportCTA==='function') trialReportCTA(); }catch(e){} }
}

function ensureReportState(){
    const doc=document.getElementById('report-content-to-pdf');
    if(!doc) return;
    const kid=document.getElementById('rep-kid-name');
    const raw=(kid&&kid.textContent||'').trim();
    const empty=!raw||raw==='—';
    let box=document.getElementById('report-empty');
    if(empty){
        if(!box){box=document.createElement('div');box.id='report-empty';doc.parentNode.insertBefore(box,doc);}
        box.innerHTML=emptyCardHTML('fa-solid fa-file-lines','مفيش جلسة جاهزة للتقرير','خلص جلسة الأول وبعدها التقرير بيتولد تلقائياً بالبيانات والملاحظات.','ابدأ جلسة','navigateTo(\'session\')');
        doc.classList.add('hidden');
        document.querySelectorAll('#view-report .rp-actions, #view-report .rp-note').forEach(function(x){x.classList.add('hidden')});
    }else{
        if(box) box.remove();
        doc.classList.remove('hidden');
        document.querySelectorAll('#view-report .rp-actions, #view-report .rp-note').forEach(function(x){x.classList.remove('hidden')});
    }
}

function renderScenarios(){const g=document.getElementById('scenarios-grid');if(!g)return;g.innerHTML=Object.entries(SCENARIOS).map(([id,sc])=>`<button class="scenario-btn" data-onclick="startScenario('${id}')"><span style="font-size:1.6rem">${sc.icon}</span><span style="font-size:0.72rem">${sc.name}</span></button>`).join('')}
function renderStories(){const g=document.getElementById('stories-grid');if(!g)return;g.innerHTML=Object.entries(INTERACTIVE_STORIES).map(([id,story])=>`<button class="scenario-btn" data-onclick="startStory('${id}')" style="border-color:${story.color}40;background:${story.color}10" title="${(story.questions||[]).length} سؤال فهم"><span style="font-size:1.6rem">${story.icon}</span><span style="font-size:0.72rem;color:${story.color}">${story.title}</span><span style="font-size:0.6rem;color:var(--text-muted)">❓ ${(story.questions||[]).length}</span></button>`).join('')}
function switchLibTab(t){currentLibTab=t;document.querySelectorAll('.lib-tab').forEach(x=>x.classList.toggle('active',x.dataset.libtap===t));renderLibContent()}
function renderLibContent(){const c=document.getElementById('lib-content');if(!c)return;
    if(currentLibTab==='atlas'){
        const letters=Object.keys(PHONEME_ATLAS);
        const note=(typeof PHONEME_AGE_NOTE!=='undefined')?PHONEME_AGE_NOTE:'';
        const src=(typeof PHONEME_AGE_SOURCE!=='undefined')?PHONEME_AGE_SOURCE:'';
        const cav=(typeof PHONEME_AGE_CAVEAT_NOTE!=='undefined')?PHONEME_AGE_CAVEAT_NOTE:'';
        c.innerHTML=`<div class="card" style="background:#f0f9ff;border-right:4px solid var(--primary)"><p style="font-size:0.85rem;color:#0369a1;margin:0 0 6px"><i class="fa-solid fa-lightbulb"></i> اضغط على أي حرف: الكلمات حسب الموضع، والعمر، والأزواج الدنيا، والقصص اللي فيها الصوت.</p>${src?`<p style="font-size:0.75rem;color:#0369a1;margin:0 0 4px"><strong>المصدر:</strong> ${escapeHTML(src)}</p>`:''}<p style="font-size:0.75rem;color:#0369a1;margin:0">${escapeHTML(note)}</p>${cav?`<p style="font-size:0.72rem;color:#92400E;margin:6px 0 0">${escapeHTML(cav)}</p>`:''}</div><div class="atlas-grid">${letters.map(l=>{const p=PHONEME_ATLAS[l];const cls=(typeof PHONEME_CLASS!=='undefined'&&PHONEME_CLASS[l])||'';return`<div class="atlas-letter" data-onclick="openPhonemeDetail('${l}')"><div class="big-letter">${l}</div><div class="letter-name">${p.n}</div><div class="letter-age">${p.aMin}-${p.aMax}</div>${cls?`<div style="font-size:.6rem;color:var(--text-muted)">${cls}</div>`:''}</div>`}).join('')}</div>`;
    }
    else if(currentLibTab==='milestones'){
        const note=(typeof MILESTONES_NOTE!=='undefined')?MILESTONES_NOTE:'';
        c.innerHTML=`<div class="card" style="background:#fffbeb;border-right:4px solid var(--accent)"><p style="font-size:0.8rem;color:#92400e;margin:0">${note}</p></div><table class="milestone-table"><thead><tr><th>العمر</th><th>الحروف</th></tr></thead><tbody>${MILESTONES.map(m=>`<tr><td class="age-col">${m.age}</td><td>${m.letters.map(l=>`<span class="milestone-letter">${l}</span>`).join('')}<br><small>${m.note}</small></td></tr>`).join('')}</tbody></table>`;
    }
    else if(currentLibTab==='plans'){
        const note=(typeof PLAN_NOTE!=='undefined')?PLAN_NOTE:'';
        c.innerHTML=`<div class="card" style="background:#fffbeb;border-right:4px solid var(--accent)"><p style="font-size:0.8rem;color:#92400e;margin:0">${note}</p></div>`+TREATMENT_PLANS.map(p=>`<div class="lib-card"><div class="flex justify-between mb-2"><span style="background:#ede9fe;color:#6d28d9;padding:2px 10px;border-radius:10px;font-size:0.7rem;font-weight:700">/${p.sound}/</span><span style="font-size:0.75rem;color:var(--text-muted)">${p.age} • ${p.duration}</span></div><div style="font-weight:700">${escapeHTML(p.name)}</div><div style="font-size:0.78rem;color:#92400e;background:#fffbeb;padding:6px 8px;border-radius:8px;margin-top:6px"><strong>تلميح المخرج:</strong> ${escapeHTML(p.cue)}</div><div style="font-size:0.78rem;color:var(--text-muted);margin-top:6px"><strong>أهداف:</strong> ${p.goals.map(escapeHTML).join(' • ')}</div><div style="font-size:0.78rem;color:var(--text-muted)"><strong>أنشطة:</strong> ${p.exercises.map(escapeHTML).join(' • ')}</div><div style="font-size:0.75rem;color:var(--primary);font-weight:700;margin-top:4px">${escapeHTML(p.mastery)}</div><button class="btn btn-outline btn-sm" style="margin-top:6px" data-onclick="r40StartSession('${p.sound}','word_first')"><i class="fa-solid fa-play"></i> ابدأ جلسة على /${p.sound}/</button></div>`).join('');
    }
    else if(currentLibTab==='mastery'){renderMasteryTab(c)}
    else if(currentLibTab==='patterns'){c.innerHTML=`<div class="card text-center"><button class="btn btn-primary w-full" data-onclick="navigateTo('patterns')"><i class="fa-solid fa-magnifying-glass-chart"></i> تحليل أنماط الأخطاء</button></div>`}
    else if(currentLibTab==='references'){renderReferences(c)}
    else if(currentLibTab==='fluency'){c.innerHTML=`<div class="card text-center"><button class="btn btn-primary w-full" data-onclick="navigateTo('fluency')"><i class="fa-solid fa-water"></i> افتح وحدة الطلاقة</button></div>`}
    else if(currentLibTab==='exercises'){
        const omNote=(typeof ORAL_MOTOR_NOTE!=='undefined')?ORAL_MOTOR_NOTE:'';
        c.innerHTML=`<div class="card" style="background:#fffbeb;border-right:4px solid var(--accent)"><p style="font-size:0.78rem;color:#92400e;margin:0">${omNote}</p></div><div class="card"><h4>🏋️ تمارين فم غير كلامية</h4>${ORAL_MOTOR_EXERCISES.map(e=>`<div class="lib-card" data-onclick="openOralMotor()" style="border-right:4px solid var(--accent)"><div style="display:flex;align-items:center;gap:8px"><span style="font-size:1.5rem">${e.icon}</span><div><div style="font-weight:700">${e.name}</div><div style="font-size:0.75rem;color:var(--text-muted)">${e.duration}</div></div></div></div>`).join('')}</div>`;
    }
}
function renderReferences(c){c.innerHTML=`<div class="card" style="background:linear-gradient(135deg,#ede9fe,#f5f3ff);border-right:4px solid #8b5cf6"><p style="font-size:0.85rem;color:#5b21b6;margin:0"><i class="fa-solid fa-graduation-cap"></i> المراجع</p></div>`+SCIENTIFIC_REFERENCES.map(r=>`<div class="lib-card" style="border-right:4px solid #8b5cf6"><div class="flex justify-between mb-2"><div style="font-weight:700;font-size:0.9rem;color:#5b21b6">${r.title}</div><span style="background:#ede9fe;color:#6d28d9;padding:2px 8px;border-radius:8px;font-size:0.7rem;font-weight:700">${r.tag}</span></div><div style="font-size:0.8rem;color:var(--text-muted)">${r.desc}</div></div>`).join('')}
function renderMasteryLegend(){
    const notes=(typeof RAFEEQ_INDEX!=='undefined'&&RAFEEQ_INDEX.LEVEL_NOTES)?RAFEEQ_INDEX.LEVEL_NOTES:[];
    if(!notes.length) return '';
    return '<div class="card"><h4 style="margin:0 0 8px">سلّم المستويات (من الحرف للمحادثة)</h4>'+
        notes.map(n=>{const h=HIERARCHY.find(x=>x.key===n.key)||{};return '<div style="padding:6px 0;border-bottom:1px solid var(--border);font-size:.8rem"><strong>'+(h.icon||'')+' '+(h.label||n.key)+'</strong><div style="color:var(--text-muted)">'+n.what+'</div><div style="color:var(--text-muted)">خروج المستوى: '+n.exit+'</div><div style="color:var(--text-muted)">المادة: '+n.material+'</div></div>'}).join('')+
        '<p style="font-size:.72rem;color:var(--text-muted);margin:8px 0 0">الانتقال للمستوى اللي بعده مش تلقائي: الإتقان التدريبي + قياس تعميم بره العيادة + ثبات بعد التوقف.</p>'+
        '<p style="font-size:.72rem;color:#92400E;margin:4px 0 0">'+(typeof MASTERY_TRIALS_NOTE!=='undefined'?MASTERY_TRIALS_NOTE:'')+'</p></div>';
}
function renderMasteryTab(c){if(kids.length===0){c.innerHTML=emptyCardHTML('fa-solid fa-child-reaching','مفيش أطفال لمتابعة الإتقان','أضف طفلاً عشان تشوف تقدمه في كل صوت ومستوى.','إضافة طفل','openModal(\'add-kid-modal\')');return}let html=renderMasteryLegend();kids.forEach(kid=>{html+=`<div class="card"><h4>👦 ${escapeHTML(kid.name)}</h4>`;['س','ر','ل','ك','ب','ت'].forEach(snd=>{html+=`<div style="margin-bottom:0.75rem"><strong style="color:var(--primary)">/${snd}/</strong><div style="display:grid;grid-template-columns:repeat(4,1fr);gap:4px">`;HIERARCHY.forEach(lvl=>{const m=getMasteryStatus(kid.id,snd,lvl.key);const color=m.mastered?'var(--secondary)':m.count>0?'var(--accent)':'#e2e8f0';const bg=m.mastered?'#dcfce7':m.count>0?'#fef3c7':'#f1f5f9';html+=`<div style="text-align:center;padding:4px;border-radius:6px;background:${bg};border:2px solid ${color};font-size:0.65rem;font-weight:700">${lvl.icon}<br>${m.mastered?'✅':m.count+'/'+MASTERY_RULE.sessions}</div>`});html+=`</div></div>`});html+=`</div>`});c.innerHTML=html}
function openPhonemeDetail(l){const p=PHONEME_ATLAS[l];if(!p)return;document.getElementById('phoneme-detail-content').innerHTML=`<div class="phoneme-header"><div class="phoneme-big">${l}</div><div class="phoneme-name">${p.n}</div></div><div class="card"><div class="info-row"><span class="label">العمر</span><span class="value">${p.aMin}-${p.aMax}</span></div><p style="font-size:.7rem;color:var(--text-muted);margin:6px 0 0">${escapeHTML((typeof PHONEME_AGE_SOURCE!=='undefined')?PHONEME_AGE_SOURCE:'')}</p></div><div class="card"><h4>أول</h4><div class="word-chips">${p.w1.map(w=>`<span class="word-chip" data-onclick="playOrRecord('${w}')">${w}</span>`).join('')}</div></div><div class="card"><h4>وسط</h4><div class="word-chips">${p.w2.map(w=>`<span class="word-chip" data-onclick="playOrRecord('${w}')">${w}</span>`).join('')}</div></div><div class="card"><h4>آخر</h4><div class="word-chips">${p.w3.map(w=>`<span class="word-chip" data-onclick="playOrRecord('${w}')">${w}</span>`).join('')}</div></div>`;navigateTo('phoneme')}
async function playOrRecord(w){if(!w) return; const p=await playVoice(w);if(!p)openRecordModal(w)}

function renderKidsList(){
  if(kidsLoadError && (!kids||!kids.length)){
    const box=document.getElementById('kids-list-container');
    if(box) box.innerHTML='<div class="card" style="border-right:4px solid var(--danger);background:#fef2f2;padding:1rem"><div style="font-weight:800;color:#991b1b;margin-bottom:6px"><i class="fa-solid fa-triangle-exclamation"></i> تعذر تحميل قائمة الأطفال</div><p style="font-size:.82rem;color:#7f1d1d;margin:0 0 10px;line-height:1.8">النت قطع أو السيرفر ما ردّش. الملفات المحفوظة على السيرفر ما اتمسحتش — متعملش ملفات جديدة، جرّب تاني الأول.</p><button class="btn btn-primary btn-sm" data-onclick="retryLoadKids()"><i class="fa-solid fa-rotate-right"></i> حاول تاني</button></div>';
    return;
  }
  const h=kids.map(k=>`<div class="kid-item"><div class="kid-avatar" data-onclick="selectKidForSession('${k.id}')"><img src="${getKidAvatar(k.name)}" loading="lazy"></div><div style="flex:1" data-onclick="selectKidForSession('${k.id}')"><div style="font-size:1.05rem;font-weight:700">${escapeHTML(k.name)}</div><div style="font-size:0.8rem;color:var(--text-muted)">${k.age||0} سنوات • ${escapeHTML(k.diagnosis)||'بدون تشخيص'}</div><div style="font-size:0.75rem;color:var(--primary);font-weight:700;background:#e0f2fe;display:inline-block;padding:2px 8px;border-radius:10px">دقة: ${k.avgAccuracy||0}%</div></div><div style="display:flex;flex-direction:column;gap:4px"><button data-onclick="event.stopPropagation();openKidHistory('${k.id}')" title="السجل" style="background:#f0fdf4;border:none;border-radius:8px;padding:6px;cursor:pointer;color:var(--secondary)"><i class="fa-solid fa-clock-rotate-left"></i></button><button data-onclick="event.stopPropagation();openProgressReport('${k.id}')" title="التقدم" style="background:#fef3c7;border:none;border-radius:8px;padding:6px;cursor:pointer;color:var(--accent)"><i class="fa-solid fa-chart-line"></i></button><button data-onclick="event.stopPropagation();shareParentLink('${k.id}')" title="مشاركة" style="background:#f0f9ff;border:none;border-radius:8px;padding:6px;cursor:pointer;color:var(--primary)"><i class="fa-solid fa-share-nodes"></i></button></div></div>`).join('');document.getElementById('kids-list-container').innerHTML=h||'<div class="text-center p-4">لا يوجد أطفال</div>'}

async function saveNewKid(){
    // ✅ note: تم استبدال هذه الدالة بـ startNewKidFlow في clinical-features.js
    if (typeof startNewKidFlow === 'function') {
        return startNewKidFlow();
    }
    const name=stripTags(document.getElementById('kid-name').value).slice(0,60);
    if(!name)return showToast('أدخل الاسم','error');
    if(!isProUser()&&kids.length>=1){showToast('الباقة التجريبية تسمح بطفل واحد فقط','error');openModal('paywall-modal');return}
    const ageRaw=parseInt(document.getElementById('kid-age').value);
    if(isNaN(ageRaw)||ageRaw<1||ageRaw>18)return showToast('العمر لازم يكون بين 1 و 18 سنة','error');
    const age=ageRaw;
    const diag=stripTags(document.getElementById('kid-diagnosis').value).slice(0,120);
    const goal=stripTags(document.getElementById('kid-goal').value).slice(0,120)||'صوت /س/';
    const dialect=stripTags(document.getElementById('kid-dialect')?.value||'').slice(0,30)||'egyptian';
    const parentToken=generateToken();
    const parentPin=generatePin();
    const clinic_id = userProfile?.clinic_id || null;
    if(currentUser.id!=='demo-user'){
        let childData={therapist_id:currentUser.id,clinic_id,name,age,diagnosis:diag,current_goal:goal,dialect,parent_token:parentToken,parent_pin:parentPin};
        let{error}=await sb.from('children').insert(childData);
        if(error&&/dialect/i.test(error.message||'')){delete childData.dialect;({error}=await sb.from('children').insert(childData))}
        if(error)return showToast(humanError(error),'error');
        await loadKids();
    }else{
        kids.push({id:'k'+Date.now(),name,age,diagnosis:diag,current_goal:goal,dialect,parent_token:parentToken,parent_pin:parentPin,avgAccuracy:0});
        localStorage.setItem('rafeeq_demo_kids',JSON.stringify(kids));
    }
    updateUI();closeModal('add-kid-modal');showParentPin(parentPin);
    ['kid-name','kid-age','kid-diagnosis','kid-goal'].forEach(id=>document.getElementById(id).value='');
}
// الصوت الافتراضي = صوت هدف الطفل المختار (مش أول حرف في القائمة).
function applyKidGoalSound(force){
    try{
        var ks=document.getElementById('session-kid-select'),ss=document.getElementById('session-sound-select');
        if(!ks||!ss||!ks.value)return;
        if(!force&&ss.options.length&&ss.value!==ss.options[0].value)return; // الأخصائي أو خطة اليوم اختاروا صوت — منغيّرهوش
        var kid=(kids||[]).find(function(k){return String(k.id)===String(ks.value)});
        var m=kid&&/\/([^\/\s]{1,2})\//.exec(kid.current_goal||'');
        if(!m)return;
        if(![].some.call(ss.options,function(o){return o.value===m[1]}))return;
        ss.value=m[1];
        if(typeof updateHierarchyStatus==='function')updateHierarchyStatus();
    }catch(e){}
}
(function(){var ks=document.getElementById('session-kid-select');if(ks)ks.addEventListener('change',function(ev){if(ev.isTrusted)applyKidGoalSound(true)})})();
function populateSelects(){const el = document.getElementById('session-kid-select'); if(el) el.innerHTML=kids.map(k=>`<option value="${k.id}">${escapeHTML(k.name)}</option>`).join('')||'<option value="">لا يوجد</option>'; applyKidGoalSound()}
function selectKidForSession(id){const el = document.getElementById('session-kid-select'); if(el) el.value=id; applyKidGoalSound(true); navigateTo('session')}
async function shareParentLink(id){
    if(!isProUser()){showToast('بوابة الأهل متاحة فقط في الباقة الاحترافية','info');openModal('paywall-modal');return}
    const kid=kids.find(k=>k.id===id);if(!kid)return;
    if(!(kid.parent_token||''))return showToast('رابط الأهل غير مكتمل — أنشئ الطفل من جديد','error');
    openParentLinkPanel(id);
}
// لوحة رابط الأهل: الرابط، تاريخ الانتهاء، وإجراءين منفصلين — تجديد وإلغاء.
async function openParentLinkPanel(id){
    const kid=(kids||[]).find(k=>String(k.id)===String(id));if(!kid)return;
    let row=null;
    try{
        if(currentUser&&currentUser.id!=='demo-user'&&typeof sb!=='undefined'&&sb){
            const r=await sb.from('children').select('id,parent_token,parent_token_expires_at,parent_token_revoked_at').eq('id',id).maybeSingle();
            row=r&&!r.error?r.data:null;
        }
    }catch(e){}
    const token=(row&&row.parent_token)||kid.parent_token||'';
    const url=`${location.origin}${location.pathname}#parent-${token}`;
    const exp=(row&&row.parent_token_expires_at)?new Date(row.parent_token_expires_at):null;
    const revoked=(row&&row.parent_token_revoked_at)?new Date(row.parent_token_revoked_at):null;
    let expLine='';
    if(currentUser&&currentUser.id==='demo-user'){expLine='<div style="font-size:.8rem;color:#64748B">وضع العرض: تاريخ الانتهاء بيتحدد على السيرفر.</div>'}
    else if(!row){expLine='<div style="font-size:.8rem;color:#B45309">مش قادر أقرا حالة الرابط دلوقتي — جرّب تاني.</div>'}
    else if(revoked){expLine='<div style="font-size:.85rem;color:#991B1B;font-weight:700">الوصول ملغي من '+escTxt(toArabicDigits(revoked.toLocaleString('ar-EG',{day:'numeric',month:'long',year:'numeric'})))+'</div>'}
    else if(exp){expLine='<div style="font-size:.85rem;color:#334155">الرابط صالح لحد <strong>'+escTxt(toArabicDigits(exp.toLocaleString('ar-EG',{day:'numeric',month:'long',year:'numeric',hour:'2-digit',minute:'2-digit'})))+'</strong></div>'}
    const pin=String(kid.parent_pin||'');
    const known=/^\d{6}$/.test(pin);
    const msg=known
        ? `رابط متابعة ${stripTags(kid.name)}:\n${url}\nكود الدخول: ${pin}`
        : `رابط متابعة ${stripTags(kid.name)}:\n${url}\nكود الدخول هو اللي ولي الأمر معاه بالفعل.`;
    const old=document.getElementById('parent-link-panel');if(old)old.remove();
    const d=document.createElement('div');
    d.id='parent-link-panel';
    d.className='modal-overlay active';
    d.style.zIndex='99997';
    d.innerHTML='<div class="modal-content" style="max-width:440px;text-align:right">'+
      '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px"><h3 style="margin:0">رابط بوابة الأهل — '+escTxt(kid.name||'')+'</h3><button class="link-btn" data-onclick="closeParentLinkPanel()">✕</button></div>'+
      '<div class="ltr" dir="ltr" data-latin style="background:#F8FAFC;border:1px solid #E2E8F0;border-radius:10px;padding:10px;font-size:.78rem;word-break:break-all;margin-bottom:10px;text-align:left">'+escTxt(url)+'</div>'+
      expLine+
      '<div style="display:flex;gap:8px;margin:12px 0 8px;flex-wrap:wrap">'+
        '<button class="btn btn-primary btn-sm" data-onclick="copyParentLink()">نسخ الرابط والكود</button>'+
        '<button class="btn btn-outline btn-sm" data-onclick="rotateParentToken(\''+escTxt(kid.id)+'\')">تجديد الرابط</button>'+
        '<button class="btn btn-outline btn-sm" style="color:#991B1B;border-color:#FCA5A5" data-onclick="revokeParentToken(\''+escTxt(kid.id)+'\')">إلغاء الوصول</button>'+
      '</div>'+
      '<p style="font-size:.74rem;color:#64748B;line-height:1.8;margin:0">التجديد بيدي رابط جديد صالح ٣٠ يوم وبيوقف القديم. الإلغاء بيوقف الوصول فوراً. الاتنين منفصلين.</p>'+
      '</div>';
    document.body.appendChild(d);
    window.__parentLinkMsg=msg;
}
window.closeParentLinkPanel=function(){var d=document.getElementById('parent-link-panel');if(d)d.remove()};
window.copyParentLink=function(){
    var msg=window.__parentLinkMsg||'';
    if(navigator.clipboard){navigator.clipboard.writeText(msg).then(()=>showToast('تم نسخ الرابط','success'))}
    else{prompt('انسخ:',msg)}
};
window.rotateParentToken=async function(id){
    const kid=(kids||[]).find(k=>String(k.id)===String(id));if(!kid)return;
    if(!confirm('تجديد رابط بوابة الأهل لـ«'+stripTags(kid.name)+'»؟\n\nهيتولّد رابط جديد صالح ٣٠ يوم، والرابط القديم هيقف فوراً.'))return;
    if(currentUser&&currentUser.id==='demo-user')return showToast('وضع العرض — التجديد بيتنفذ على السيرفر','info');
    try{
        const {data,error}=await sb.rpc('parent_token_rotate',{p_child_id:id});
        if(error)throw error;
        if(data&&data.parent_token)kid.parent_token=data.parent_token;
        try{await loadKids()}catch(e){}
        showToast('✅ اتولّد رابط جديد صالح ٣٠ يوم','success');
        openParentLinkPanel(id);
    }catch(e){showToast('تعذر التجديد: '+(e.message||''),'error')}
};
window.revokeParentToken=async function(id){
    const kid=(kids||[]).find(k=>String(k.id)===String(id));if(!kid)return;
    if(!confirm('إلغاء وصول بوابة الأهل لـ«'+stripTags(kid.name)+'»؟\n\nالرابط اللي مع ولي الأمر هيقف فوراً.'))return;
    if(currentUser&&currentUser.id==='demo-user')return showToast('وضع العرض — الإلغاء بيتنفذ على السيرفر','info');
    try{
        const {data,error}=await sb.rpc('parent_token_revoke',{p_child_id:id});
        if(error)throw error;
        showToast('✅ اتلغى الوصول للرابط','success');
        openParentLinkPanel(id);
    }catch(e){showToast('تعذر الإلغاء: '+(e.message||''),'error')}
};
// حذف ملف الطفل: تأكيد باسم الطفل، وبعدها حذف نهائي من السيرفر.
window.deleteKidFile=function(id){
    const kid=(kids||[]).find(function(k){return String(k.id)===String(id)});
    if(!kid)return;
    if(currentUser&&currentUser.id==='demo-user')return showToast('وضع العرض — الحذف بيتنفذ على السيرفر','info');
    const old=document.getElementById('kid-delete-panel');if(old)old.remove();
    const d=document.createElement('div');
    d.id='kid-delete-panel';d.className='modal-overlay active';d.style.zIndex='99997';
    d.innerHTML='<div class="modal-content" style="max-width:420px;text-align:right">'+
      '<h3 style="margin:0 0 8px">حذف ملف «'+escTxt(kid.name||'')+'»؟</h3>'+
      '<p style="font-size:.86rem;color:#334155;line-height:1.9;margin:0 0 10px">هيتحذف معاه كل اللي على الملف ده:</p>'+
      '<ul style="font-size:.84rem;color:#334155;line-height:1.9;margin:0 0 12px;padding-inline-start:20px">'+
        '<li>كل جلساته وتقاريره</li>'+
        '<li>رابط بوابة الأهل بتاعه (الولي مش هيقدر يدخل تاني)</li>'+
        '<li>ملف الطفل نفسه وإقراره</li>'+
      '</ul>'+
      '<p style="font-size:.8rem;color:#991B1B;font-weight:700;margin:0 0 12px">الحذف نهائي ومش ممكن الرجوع فيه.</p>'+
      '<div style="display:flex;gap:8px">'+
        '<button class="btn btn-outline btn-sm" style="flex:1" data-onclick="closeKidDeletePanel()">إلغاء</button>'+
        '<button class="btn btn-primary btn-sm" style="flex:1;background:#B91C1C;border-color:#B91C1C" data-onclick="confirmDeleteKidFile(\''+escTxt(kid.id)+'\')">احذف نهائياً</button>'+
      '</div>'+
    '</div>';
    document.body.appendChild(d);
};
window.closeKidDeletePanel=function(){var d=document.getElementById('kid-delete-panel');if(d)d.remove()};
window.confirmDeleteKidFile=async function(id){
    const kid=(kids||[]).find(function(k){return String(k.id)===String(id)});
    if(!kid)return;
    try{
        const r=await sb.from('children').delete().eq('id',id);
        if(r&&r.error)throw r.error;
    }catch(e){
        closeKidDeletePanel();
        return showToast('مقدرناش نحذف الملف: '+((e&&e.message)||'')+' — جرّب تاني أو كلّم الدعم','error');
    }
    kids=(kids||[]).filter(function(k){return String(k.id)!==String(id)});
    closeKidDeletePanel();
    try{if(typeof renderKidsList==='function')renderKidsList()}catch(e){}
    try{updateUI()}catch(e){}
    showToast('✅ اتحذف ملف «'+stripTags(kid.name||'')+'» وكل اللي كان عليه','success');
};
// توليد كود جديد قرار متعمّد: تأكيد صريح، وبعدها الكود القديم يبقى لاغي.
async function rotateParentPin(id){
    const kid=kids.find(k=>k.id===id);if(!kid)return;
    if(!confirm('توليد كود دخول جديد لـ«'+stripTags(kid.name)+'»؟\n\nالكود القديم هيبقى لاغي فوراً، وأي ولي أمر داخل بيه مش هيقدر يدخل تاني.')) return;
    try{
        const {data,error}=await sb.rpc('parent_pin_reset',{p_child_id:id});
        if(error) throw error;
        const pin=String(data||'');
        if(!/^\d{6}$/.test(pin)) throw new Error('no pin');
        kid.parent_pin=pin;
        showParentPin(pin);
        showToast('✅ اتولد كود جديد — القديم لاغي','success');
    }catch(e){ showToast('تعذر توليد كود جديد — جرّب تاني','error') }
}

async function openRecordModal(w){if(!w) return; if(!isProUser()){showToast('تسجيل الصوت متاح فقط في الباقة الاحترافية','info');openModal('paywall-modal');return}currentRecWord=w;recordedBlob=null;const rw = document.getElementById('rec-word'); if(rw) rw.innerText=w;const s=document.getElementById('rec-status');if(s){s.className='rec-status empty';s.innerText='اضغط ابدأ';}document.getElementById('rec-start-btn')?.classList.remove('hidden');document.getElementById('rec-stop-btn')?.classList.add('hidden');document.getElementById('rec-save-btn')?.classList.add('hidden');document.getElementById('rec-delete-btn')?.classList.add('hidden');const ex=await getVoice(w);if(ex){recordedBlob=ex;if(s){s.className='rec-status done';s.innerText='✅ يوجد تسجيل';}document.getElementById('rec-delete-btn')?.classList.remove('hidden')}openModal('record-voice-modal')}
async function startRec(){try{const stream=await navigator.mediaDevices.getUserMedia({audio:true});const mt=MediaRecorder.isTypeSupported('audio/webm')?'audio/webm':'audio/mp4';voiceRecorder=new MediaRecorder(stream,{mimeType:mt});voiceChunks=[];voiceRecorder.ondataavailable=e=>{if(e.data.size>0)voiceChunks.push(e.data)};voiceRecorder.onstop=()=>{recordedBlob=new Blob(voiceChunks,{type:mt});stream.getTracks().forEach(t=>t.stop());const s=document.getElementById('rec-status');if(s){s.className='rec-status done';s.innerText='✅ تم';}document.getElementById('rec-save-btn')?.classList.remove('hidden');document.getElementById('rec-stop-btn')?.classList.add('hidden');document.getElementById('rec-start-btn')?.classList.remove('hidden')};voiceRecorder.start();const s=document.getElementById('rec-status');if(s){s.className='rec-status recording';s.innerText='🔴 جاري';}document.getElementById('rec-start-btn')?.classList.add('hidden');document.getElementById('rec-stop-btn')?.classList.remove('hidden')}catch(e){showToast('الميكروفون غير متاح','error')}}
function stopRec(){if(voiceRecorder&&voiceRecorder.state==='recording')voiceRecorder.stop()}
async function saveRec(){if(!recordedBlob||!currentRecWord)return;await saveVoice(currentRecWord,recordedBlob);showToast('تم ✅','success');closeModal('record-voice-modal');renderVoiceList()}
async function deleteRec(){if(!currentRecWord)return;await deleteVoice(currentRecWord);showToast('تم الحذف','info');closeModal('record-voice-modal');renderVoiceList()}

// ✅ معدل: Pagination + Set لتحسين الأداء
async function renderVoiceList(){
    const search = (document.getElementById('voice-search')?.value || '').toLowerCase();
    const uniqSet = new Set();
    Object.values(DEFAULT_WORDS).forEach(a => a.forEach(w => uniqSet.add(w.w)));
    Object.values(DAILY_WORDS).forEach(a => a.forEach(w => uniqSet.add(w.w)));
    Object.values(PHONEME_ATLAS).forEach(p => {p.w1.forEach(w => uniqSet.add(w));p.w2.forEach(w => uniqSet.add(w));p.w3.forEach(w => uniqSet.add(w));});
    const filtered = [];
    for(const w of uniqSet){ if(w.toLowerCase().includes(search)) filtered.push(w); }
    const c = document.getElementById('voice-list');
    if(!c) return;
    if(filtered.length === 0){ c.innerHTML = '<div class="empty-state"><i class="fa-solid fa-magnifying-glass"></i><p style="font-weight:800;margin:0 0 .2rem">مفيش كلمة بالاسم ده</p><p style="font-size:.82rem;margin:0 0 .6rem">جرب كلمة أقصر أو امسح البحث.</p><button class="btn btn-outline btn-sm" data-onclick="clearVoiceSearch()">امسح البحث</button></div>'; return; }
    const recordedSet = new Set(await getVoiceKeys());
    const toShow = filtered.slice(0, voiceListLimit);
    const hasMore = filtered.length > voiceListLimit;
    let html = toShow.map(w => {
        const r = recordedSet.has(w);
        return `<div class="voice-item ${r?'recorded':''}"><div style="flex:1"><div class="word">${w}</div><div class="status">${r?'✅ مسجل':'غير مسجل'}</div></div><div class="flex gap-2">${r?`<button class="btn btn-sm btn-outline" data-onclick="playVoice('${w}')" style="padding:8px"><i class="fa-solid fa-play text-primary"></i></button>`:''}<button class="btn btn-sm btn-primary" data-onclick="openRecordModal('${w}')" style="padding:8px"><i class="fa-solid fa-microphone"></i></button></div></div>`;
    }).join('');
    if(hasMore){ html += `<div style="text-align:center;padding:1rem"><button class="btn btn-outline" data-onclick="loadMoreVoices()">عرض المزيد (${filtered.length - voiceListLimit} متبقي)</button></div>`; }
    c.innerHTML = html;
}
function loadMoreVoices(){ voiceListLimit += 50; renderVoiceList(); }
let voiceSearchTimer = null;
function debounceRenderVoiceList() { clearTimeout(voiceSearchTimer); voiceSearchTimer = setTimeout(()=>{ voiceListLimit = 50; renderVoiceList(); }, 400); }function getCustomWords(){try{return JSON.parse(localStorage.getItem('rafeeq_custom_words')||'[]')}catch(e){return[]}}
function saveCustomWords(w){localStorage.setItem('rafeeq_custom_words',JSON.stringify(w))}
// نطاق كلمة الأخصائي: null = مشتركة بين كل الأطفال، أو id طفل معيّن.
function activeBankKid(){
    const sel=document.getElementById('session-kid-select');
    if(sel&&sel.value)return String(sel.value);
    try{return String(localStorage.getItem('rafeeq_active_child')||'')}catch(e){return ''}
}
function customWordInScope(w,kidId){
    if(!w)return false;
    if(!w.kid)return true; // مشتركة
    return String(w.kid)===String(kidId||'');
}
function addCustomWord(){
    const t=stripTags(document.getElementById('custom-word-text').value).slice(0,40);
    const e=stripTags(document.getElementById('custom-word-emoji').value).slice(0,8)||'❓';
    const p=document.getElementById('custom-word-position').value;
    const scopeEl=document.getElementById('custom-word-scope');
    const kid=(scopeEl&&scopeEl.value)?String(scopeEl.value):null;
    if(!t)return showToast('أدخل الكلمة','error');
    if((t.match(/[\u0621-\u064A]/g)||[]).length<2)return showToast('اكتب كلمة عربية من حرفين على الأقل','error');
    if(!['word_first','word_mid','word_last'].includes(p))return showToast('موضع غير صحيح','error');
    const words=getCustomWords();
    if(words.find(w=>rafeeqNormWord(w.w)===rafeeqNormWord(t)&&String(w.kid||'')===String(kid||'')))return showToast('موجودة بالفعل','error');
    words.push({w:t,e:e,p:p,custom:true,kid:kid});saveCustomWords(words);
    document.getElementById('custom-word-text').value='';document.getElementById('custom-word-emoji').value='';
    renderCustomWords();showToast('تمت الإضافة ✅','success')
}
function deleteCustomWord(t){const words=getCustomWords();const i=words.findIndex(w=>w.w===t);if(i>=0)deleteCustomWordByIndex(i)}
function deleteCustomWordByIndex(i){
    const words=getCustomWords();const w=words[i];if(!w)return;
    if(!confirm('حذف "'+stripTags(w.w).slice(0,40)+'"؟'))return;
    words.splice(i,1);saveCustomWords(words);renderCustomWords();showToast('تم الحذف','info')
}
function renderCustomWords(){
    const c=document.getElementById('custom-words-list');if(!c)return;
    const scopeSel=document.getElementById('custom-word-scope');
    if(scopeSel){
        const cur=scopeSel.value;
        scopeSel.innerHTML='<option value="">مشتركة بين كل الأطفال</option>'+(kids||[]).map(k=>`<option value="${escapeHTML(String(k.id))}">لـ ${escapeHTML(String(k.name||''))} بس</option>`).join('');
        scopeSel.value=cur||'';
    }
    const words=getCustomWords().filter(w=>w&&typeof w.w==='string');
    c.textContent='';
    if(words.length===0){c.innerHTML='<div class="card text-center" style="color:var(--text-muted);padding:1.4rem"><i class="fa-solid fa-pen-to-square" style="font-size:1.6rem;display:block;margin-bottom:.5rem;opacity:.5"></i><p style="margin:0 0 .2rem;font-weight:800;color:var(--text)">لا توجد كلمات مخصصة</p><p style="margin:0;font-size:.82rem">اكتب الكلمة فوق واختار موضع الحرف واضغط إضافة.</p></div>';return}
    words.forEach((w,i)=>{
      const card=document.createElement('div');
      card.className='card flex justify-between items-center';card.style.padding='0.75rem';
      const right=document.createElement('div');right.style.cssText='display:flex;align-items:center;gap:0.5rem';
      const emoji=document.createElement('span');emoji.style.fontSize='1.5rem';emoji.textContent=String(w.e||'❓').slice(0,8);
      const body=document.createElement('div');
      const word=document.createElement('div');word.style.fontWeight='700';word.textContent=w.w.slice(0,40);
      const pos=document.createElement('div');pos.style.cssText='font-size:0.7rem;color:var(--text-muted)';
      pos.textContent=String(HIERARCHY.find(h=>h.key===w.p)?.label||w.p||'').slice(0,60);
      const scope=document.createElement('div');scope.style.cssText='font-size:0.66rem;color:var(--primary)';
      const kidName=w.kid?((kids||[]).filter(k=>String(k.id)===String(w.kid))[0]||{}).name:null;
      scope.textContent=w.kid?('لـ '+(kidName||'طفل محدّد')):'مشتركة بين كل الأطفال';
      body.append(word,pos,scope);right.append(emoji,body);
      const btn=document.createElement('button');btn.type='button';btn.className='btn btn-sm btn-outline';
      btn.style.cssText='color:var(--danger);padding:6px 10px';btn.dataset.idx=String(i);
      btn.innerHTML='<i class="fa-solid fa-trash"></i>';
      btn.addEventListener('click',()=>deleteCustomWordByIndex(Number(btn.dataset.idx)));
      card.append(right,btn);c.appendChild(card);
    });
}
// مطابقة الصوت بنفس تطبيع الحروف (أ/إ/آ = ء، ى = ي، ة = ه) عشان الكلمات المخصّصة تظهر صح.
function rafeeqNormWord(s){return String(s==null?'':s).replace(/[\u064B-\u0652\u0670]/g,'').replace(/[أإآٱ]/g,'ا').replace(/ى/g,'ي').replace(/ة/g,'ه').replace(/ـ/g,'')}
function rafeeqSoundVariants(snd){if(snd==='ء')return ['ء','أ','إ','آ','ؤ','ئ','ا'];if(snd==='هـ')return ['ه'];if(snd==='ي')return ['ي','ى'];return [snd]}
function wordHasSound(word,snd){const w=rafeeqNormWord(word),vs=rafeeqSoundVariants(snd);for(let i=0;i<w.length;i++){if(vs.indexOf(w[i])!==-1)return true}return false}
function getCustomWordsForSound(snd,lvl){const kid=activeBankKid();return getCustomWords().filter(w=>w.p===lvl&&wordHasSound(w.w,snd)&&customWordInScope(w,kid))}

function selectPlan(t,p,el){selectedPlanType=t;selectedPlanPrice=p;document.querySelectorAll('.plan-card').forEach(c=>c.classList.remove('selected'));if(el)el.classList.add('selected');const btn = document.getElementById('btn-pay-now'); if(btn) btn.innerHTML=`<i class="fa-solid fa-cloud-arrow-up"></i> رفع (${p} ج)`}
const RECEIPT_TYPES=Object.freeze(['image/jpeg','image/png','image/webp']);
const RECEIPT_MAX_BYTES=5*1024*1024;
async function handleReceiptUpload(input){
    const file=input?.files?.[0]; if(!file)return;
    if(currentUser?.id==='demo-user'){input.value='';return showToast('غير متاح','info')}
    if(RECEIPT_TYPES.indexOf(file.type)===-1){input.value='';return showToast('الصورة لازم تكون JPG أو PNG أو WebP','error')}
    if(file.size>RECEIPT_MAX_BYTES){input.value='';return showToast('حجم الإيصال لازم أقل من 5 ميجا','error')}
    if(!PLAN_PRICES[selectedPlanType]){input.value='';return showToast('اختر الباقة أولاً','error')}
    const amount=PLAN_PRICES[selectedPlanType]; // never trust a client-supplied price
    const ext=file.type==='image/png'?'png':file.type==='image/webp'?'webp':'jpg';
    const fn=`${currentUser.id}/${Date.now()}.${ext}`; // private folder per therapist, no PII in filename
    const btn=document.getElementById('btn-pay-now');
    if(btn){btn.innerHTML='جاري...';btn.disabled=true}
    try{
        const{error:up}=await sb.storage.from('receipts').upload(fn,file,{contentType:file.type});
        if(up)throw up;
        // Store the private object path only. Admins use createSignedUrl() to view it.
        // الكود والخصم بيتسجلوا مع الطلب؛ السيرفر بيعيد التحقق والحساب في approve_payment_request
        const refFields=(window.rafeeqReferral&&window.rafeeqReferral.paymentFields)?window.rafeeqReferral.paymentFields(amount):{};
        await sb.from('payment_requests').insert({therapist_id:currentUser.id,email:currentUser.email,amount:amount,plan_type:selectedPlanType,receipt_image_url:fn,status:'pending',...refFields});
        showToast('تم!','success');closeModal('paywall-modal');input.value=''
    }catch(e){showToast('خطأ في رفع الإيصال','error')}
    finally{if(btn){btn.innerHTML='رفع الإيصال';btn.disabled=false}}
}
async function logout(){
    _adminAccessPromise=null;
    Object.keys(parentPinCache).forEach(k=>delete parentPinCache[k]);Object.keys(parentPinAttempts).forEach(k=>delete parentPinAttempts[k]);activeParentToken=null;activeParentPin=null;
    sessionStorage.removeItem('raf_safari_seen');
    // ✅ NEW: مسح المستخدم من Sentry
    window.dispatchEvent(new CustomEvent('user-logged-out'));
    await sb.auth.signOut();
    location.reload();
}

// ============ ADMIN ============
let _adminAccessPromise=null;
async function checkAdminAccess(force){
    if(!currentUser?.id || currentUser.id==='demo-user') return false;
    if(_adminAccessPromise && !force) return _adminAccessPromise;
    _adminAccessPromise=(async()=>{
        const dbRole=isAdminRole(userProfile?.role); // role loaded from the therapists table
        try{
            const {data,error}=await sb.rpc('is_current_user_admin');
            if(!error && typeof data==='boolean') return data;
            if(error) console.warn('admin RPC unavailable:', error.message);
        }catch(e){console.warn('admin RPC error:',e)}
        return dbRole; // fallback only to a DB-loaded role, never to a hardcoded email
    })();
    return _adminAccessPromise;
}
async function openAdminDashboard() {
    triggerHaptic();
    if(!(await checkAdminAccess(true))) return showToast('غير مصرح', 'error');
    loadAdminData(); openModal('admin-dashboard-modal');
}
async function verifyAdmin(){
    if(!(await checkAdminAccess(true))) return showToast('غير مصرح', 'error');
    closeModal('admin-login-modal');loadAdminData();openModal('admin-dashboard-modal');
}
async function loadAdminData(){
    if(!(await checkAdminAccess())) return showToast('غير مصرح', 'error');
    document.getElementById('admin-content').innerHTML='<div style="text-align:center;padding:2rem"><i class="fa-solid fa-spinner fa-spin" style="font-size:2rem;color:var(--primary)"></i></div>';try{const{data:t}=await sb.from('therapists').select('*');adminAllTherapists=t||[];const{data:p}=await sb.from('payment_requests').select('*');adminAllPayments=p||[];document.getElementById('adm-stat-total').innerText=adminAllTherapists.length;document.getElementById('adm-stat-active').innerText=adminAllTherapists.filter(x=>x.subscription_status==='active').length;document.getElementById('adm-stat-trial').innerText=adminAllTherapists.filter(x=>x.subscription_status==='trial').length;document.getElementById('adm-stat-pending').innerText=adminAllPayments.filter(x=>x.status==='pending').length;renderAdminTab()}catch(e){document.getElementById('admin-content').innerHTML=`<div style="text-align:center;padding:2rem;color:var(--danger)">${e.message}</div>`}}
function switchAdminTab(t){adminCurrentTab=t;document.querySelectorAll('.adm-tab').forEach(x=>{x.style.color='var(--text-muted)';x.style.borderBottom='3px solid transparent'});const a=document.querySelector(`.adm-tab[data-admtab="${t}"]`);if(a){a.style.color='var(--primary)';a.style.borderBottom='3px solid var(--primary)'}renderAdminTab()}
function renderAdminTab(){const c=document.getElementById('admin-content');if(!c)return;if(adminCurrentTab==='users')renderAdminUsers(c);else if(adminCurrentTab==='payments')renderAdminPayments(c);else if(adminCurrentTab==='clinics')renderAdminClinics(c);else if(adminCurrentTab==='brands')renderAdminBrands(c);else if(adminCurrentTab==='partners'){if(window.renderAdminPartners)window.renderAdminPartners(c);else c.textContent='referrals.js مش محمّل'}else renderAdminData(c)}
function renderAdminUsers(c){if(adminAllTherapists.length===0){c.innerHTML='<div style="text-align:center;padding:2rem;color:var(--text-muted)">لا يوجد</div>';return}const sl={trial:{l:'تجريبي',bg:'#fef3c7',color:'#92400e'},active:{l:'نشط',bg:'#dcfce7',color:'#166534'},expired:{l:'منتهي',bg:'#fee2e2',color:'#991b1b'}};let html=`<input type="text" placeholder="🔍 ابحث..." data-oninput="filterAdminUsers(this.value)" style="padding:10px;margin-bottom:1rem;width:100%;border:1px solid var(--border);border-radius:8px"><div>`;adminAllTherapists.forEach(t=>{const st=sl[t.subscription_status]||sl.trial;const roleBadge=t.role==='super_admin'?'<span style="background:#ede9fe;color:#6d28d9;padding:1px 6px;border-radius:6px;font-size:0.6rem;margin-left:4px">SUPER</span>':t.role==='clinic_admin'?'<span style="background:#fef3c7;color:#92400e;padding:1px 6px;border-radius:6px;font-size:0.6rem;margin-left:4px">ADMIN</span>':'';html+=`<div class="admin-user-card" data-name="${escapeHTML((t.name||'').toLowerCase())}" data-email="${escapeHTML((t.email||'').toLowerCase())}" style="background:#fff;padding:0.75rem;border-radius:10px;margin-bottom:0.5rem;border-right:4px solid ${t.subscription_status==='active'?'var(--secondary)':'var(--accent)'}"><div style="display:flex;justify-content:space-between"><div style="flex:1">${roleBadge}<div style="font-weight:700">${escapeHTML(t.name)||'—'}</div><div style="font-size:0.7rem;color:var(--text-muted);direction:ltr">${escapeHTML(t.email)||''}</div></div><span style="background:${st.bg};color:${st.color};padding:2px 8px;border-radius:8px;font-size:0.65rem;font-weight:700">${st.l}</span></div></div>`});html+='</div>';c.innerHTML=html}
function filterAdminUsers(q){q=q.toLowerCase();document.querySelectorAll('.admin-user-card').forEach(x=>{const n=x.dataset.name||'',e=x.dataset.email||'';x.style.display=(n.includes(q)||e.includes(q))?'block':'none'})}
function renderAdminPayments(c){if(adminAllPayments.length===0){c.innerHTML='<div style="text-align:center;padding:2rem;color:var(--text-muted)">لا يوجد</div>';return}const sl={pending:{l:'معلق',bg:'#fef3c7',color:'#92400e'},approved:{l:'مقبول',bg:'#dcfce7',color:'#166534'},rejected:{l:'مرفوض',bg:'#fee2e2',color:'#991b1b'}};let html='';adminAllPayments.forEach(p=>{const st=sl[p.status]||sl.pending;html+=`<div style="background:#fff;padding:0.75rem;border-radius:10px;margin-bottom:0.5rem"><div style="display:flex;justify-content:space-between;margin-bottom:0.5rem"><div><div style="font-weight:700;font-size:0.82rem;direction:ltr">${escapeHTML(p.email)}</div><div style="font-size:0.72rem;color:var(--text-muted)">${p.plan_type} • ${p.amount} ج${p.net_amount?' • صافي '+p.net_amount+' ج':''}${p.referral_code?' • كود '+escapeHTML(p.referral_code):''}</div></div><span style="background:${st.bg};color:${st.color};padding:2px 8px;border-radius:8px;font-size:0.65rem">${st.l}</span></div>${p.receipt_image_url?`<div style="margin-bottom:0.5rem"><button data-onclick="viewReceipt('${p.receipt_image_url}')" style="background:transparent;color:var(--primary);border:1px solid var(--primary);padding:5px 10px;border-radius:6px;cursor:pointer;font-weight:700;font-size:0.7rem;font-family:inherit">🖼️ عرض الإيصال</button></div>`:''}${p.status==='pending'?`<div style="display:flex;gap:0.4rem"><button data-onclick="approvePayment('${p.id}','${p.therapist_id}','${p.plan_type}')" style="flex:1;background:var(--secondary);color:#fff;border:none;padding:6px;border-radius:6px;cursor:pointer;font-weight:700;font-size:0.7rem;font-family:inherit">✅ تفعيل</button><button data-onclick="rejectPayment('${p.id}')" style="background:transparent;color:var(--danger);border:1px solid var(--danger);padding:6px 10px;border-radius:6px;cursor:pointer;font-weight:700;font-size:0.7rem;font-family:inherit">✕</button></div>`:''}</div>`});c.innerHTML=html}
function renderAdminData(c){const t=adminAllTherapists.length,a=adminAllTherapists.filter(x=>x.subscription_status==='active').length,tr=adminAllTherapists.filter(x=>x.subscription_status==='trial').length,r=adminAllPayments.filter(p=>p.status==='approved').reduce((s,p)=>s+(Number(p.amount)||0),0);c.innerHTML=`<div style="background:#fff;padding:1rem;border-radius:12px"><h4>ملخص</h4><div style="display:grid;grid-template-columns:1fr 1fr;gap:0.4rem;margin-top:0.75rem"><div style="padding:0.6rem;background:#f0fdf4;border-radius:8px"><div style="font-size:1.1rem;font-weight:800;color:var(--secondary)">${a}</div><div style="font-size:0.7rem">نشط</div></div><div style="padding:0.6rem;background:#fef3c7;border-radius:8px"><div style="font-size:1.1rem;font-weight:800;color:var(--accent)">${tr}</div><div style="font-size:0.7rem">تجريبي</div></div><div style="padding:0.6rem;background:#f0f9ff;border-radius:8px"><div style="font-size:1.1rem;font-weight:800;color:var(--primary)">${t}</div><div style="font-size:0.7rem">إجمالي</div></div><div style="padding:0.6rem;background:#fef2f2;border-radius:8px"><div style="font-size:1.1rem;font-weight:800;color:var(--danger)">${r}</div><div style="font-size:0.7rem">الإيرادات</div></div></div></div>`}
// ═══════════════ الفروع (العلامة الأم والفروع) ═══════════════
async function renderAdminBrands(c){
    c.innerHTML='<div style="text-align:center;padding:2rem"><i class="fa-solid fa-spinner fa-spin" style="font-size:2rem;color:var(--primary)"></i></div>';
    const childCount={}, therapistCount={};
    const isDemo=!currentUser || currentUser.id==='demo-user';
    if(!isDemo){
      try{
        const {data:k}=await sb.from('children').select('brand_id');
        (k||[]).forEach(x=>{const b=x.brand_id||'inclusion';childCount[b]=(childCount[b]||0)+1});
        const {data:t}=await sb.from('therapists').select('brand_id');
        (t||[]).forEach(x=>{const b=x.brand_id||'inclusion';therapistCount[b]=(therapistCount[b]||0)+1});
      }catch(e){console.warn('brand counts unavailable',e)}
    }
    const brands=window.rafeeqBrand?window.rafeeqBrand.all():[];
    const currentSlug=window.rafeeqBrand?window.rafeeqBrand.current():'inclusion';
    let html='<div style="background:#fff;padding:0.75rem;border-radius:10px;margin-bottom:0.75rem;font-size:0.75rem;color:var(--text-muted);line-height:1.7">🤝 <strong>رفيق دمج</strong> هو الفرع الأساسي والباقي يورّث منه. الحساب واحد && شغّال على كل الفروع — التصنيف ده للتقارير مش لعزل الصلاحيات.</div>';
    if(!brands.length)return void(c.innerHTML='<div style="padding:2rem;text-align:center;color:var(--danger)">brands.js مش محمّل</div>');
    brands.forEach(b=>{
        const active=b.slug===currentSlug;
        const tag=b.isBase?'<span style="background:#eaf3ff;color:#1d4ed8;padding:2px 7px;border-radius:6px;font-size:0.6rem;font-weight:800">الأساس</span>':b.hub?'<span style="background:#f0fdfa;color:#115e59;padding:2px 7px;border-radius:6px;font-size:0.6rem;font-weight:800">العلامة الأم</span>':'';
        const mods=(b.modules||[]).filter(x=>x!=='hub').length;
        html+=`<div class="card" style="border-right:4px solid ${b.color};margin-bottom:10px;padding:0.85rem">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px">
                <div style="display:flex;align-items:center;gap:10px">
                    <span style="font-size:1.6rem">${b.icon}</span>
                    <div><strong style="font-size:0.98rem">${b.name}</strong> ${tag}
                    <div style="font-size:0.7rem;color:var(--text-muted);margin-top:2px">${therapistCount[b.slug]||0} أخصائي • ${childCount[b.slug]||0} طفل • ${mods} وحدة</div></div>
                </div>
                <button data-onclick="openBrandFromAdmin('${b.slug}')" style="background:${active?b.color:'var(--primary-soft)'};color:${active?'#fff':'var(--primary-dark)'};border:none;padding:8px 12px;border-radius:8px;font-weight:800;font-family:inherit;font-size:0.72rem;cursor:pointer">${active?'مفتوح':'فتح'}</button>
            </div>
        </div>`;
    });
    c.innerHTML=html;
}
async function approvePayment(pid,tid,type){
    if(!(await checkAdminAccess(true))) return showToast('غير مصرح', 'error');
    if(!PLAN_PRICES[type]) return showToast('باقة غير صحيحة', 'error');
    const {error}=await sb.rpc('approve_payment_request',{p_request_id:pid,p_plan:type});
    if(error)return showToast('تعذر التفعيل: '+String(error.message||'').slice(0,120),'error');
    showToast('تم التفعيل!','success');loadAdminData()
}
async function viewReceipt(path){
    if(!(await checkAdminAccess(true))) return showToast('غير مصرح','error');
    if(!path)return showToast('لا يوجد إيصال','error');
    try{
        let url=null;
        // المسار الأساسي: توقيع من العميل — سياسة RLS على bucket receipts هي اللي بتقرر فعلياً
        // (storage.create_signed_url غير متاح في كل مشاريع Supabase).
        const signed=await sb.storage.from('receipts').createSignedUrl(path,60);
        if(!signed.error && signed.data && signed.data.signedUrl) url=signed.data.signedUrl;
        if(!url){
            // بديل للمشاريع اللي فيها create_signed_url على مستوى SQL
            const {data,error}=await sb.rpc('get_receipt_url',{p_path:path});
            if(!error && data) url=data;
        }
        if(!url)return showToast('لا يوجد رابط للإيصال (صلاحية الأدمن مطلوبة)','error');
        const w=window.open(url,'_blank','noopener,noreferrer');
        if(!w)window.location.href=url;
    }catch(e){showToast('تعذر عرض الإيصال: '+String(e.message||'').slice(0,120),'error')}
}
async function rejectPayment(id){
    if(!(await checkAdminAccess(true))) return showToast('غير مصرح', 'error');
    if(!confirm('رفض؟'))return;
    await sb.from('payment_requests').update({status:'rejected',processed_at:new Date().toISOString()}).eq('id',id);
    showToast('تم الرفض','info');loadAdminData()
}

// ═══════════════ الجمعيات (super_admin) ═══════════════
async function loadClinicsForAdmin(){
    if(!(await checkAdminAccess())) return [];
    const {data,error}=await sb.from('clinics').select('*, invitations(code,used,role)').order('created_at',{ascending:false});
    if(error){console.error('loadClinics',error);return [];}
    adminAllClinics=data||[];
    return adminAllClinics;
}
async function renderAdminClinics(c){
    c.innerHTML='<div style="text-align:center;padding:2rem"><i class="fa-solid fa-spinner fa-spin" style="font-size:2rem;color:var(--primary)"></i></div>';
    await loadClinicsForAdmin();
    const counts={};
    for(const cl of adminAllClinics){
        const {count}=await sb.from('therapists').select('id',{count:'exact',head:true}).eq('clinic_id',cl.id);
        counts[cl.id]=count||0;
    }
    let html=`<button class="btn btn-primary w-full" data-onclick="openAddClinicModal()" style="margin-bottom:16px">➕ إضافة جمعية جديدة</button>`;
    if(adminAllClinics.length===0){
        html+='<div class="card text-center" style="padding:2rem;color:var(--text-muted)"><p>مفيش جمعيات لسه</p></div>';
        c.innerHTML=html; return;
    }
    html+=adminAllClinics.map(cl=>{
        const pendingInvite=(cl.invitations||[]).find(i=>!i.used);
        const memberCount=counts[cl.id]||0;
        return `<div class="card" style="border-right:4px solid var(--primary);margin-bottom:10px">
            <div style="display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:10px">
                <div>
                    <strong style="font-size:1.05rem">${escapeHTML(cl.name)}</strong>
                    <div style="font-size:0.75rem;color:var(--text-muted)">${cl.slug} • ${memberCount}/${cl.max_therapists} أخصائي</div>
                </div>
                <span style="background:${cl.subscription_status==='active'?'var(--secondary-soft)':'var(--accent-soft)'};color:${cl.subscription_status==='active'?'#166534':'#92400e'};padding:4px 10px;border-radius:100px;font-size:0.7rem;font-weight:700">${cl.subscription_status==='active'?'نشط':'تجريبي'}</span>
            </div>
            <div style="display:flex;gap:6px;flex-wrap:wrap">
                ${pendingInvite?`<button data-onclick="showInviteLink('${pendingInvite.code}')" style="background:var(--primary-soft);color:var(--primary);border:none;padding:8px 14px;border-radius:8px;font-weight:700;cursor:pointer;font-family:inherit;font-size:0.8rem">🔗 دعوة معلقة</button>`:`<button data-onclick="createInviteForClinic('${cl.id}','clinic_admin')" style="background:var(--primary-soft);color:var(--primary);border:none;padding:8px 14px;border-radius:8px;font-weight:700;cursor:pointer;font-family:inherit;font-size:0.8rem">➕ دعوة مدير</button>`}
                <button data-onclick="createInviteForClinic('${cl.id}','therapist')" style="background:var(--secondary-soft);color:#166534;border:none;padding:8px 14px;border-radius:8px;font-weight:700;cursor:pointer;font-family:inherit;font-size:0.8rem">➕ دعوة أخصائي</button>
                <button data-onclick="deleteClinic('${escapeHTML(cl.id)}','${escapeHTML(String(cl.name).replace(/['\\<>&]/g,''))}')" style="background:var(--danger-soft);color:var(--danger);border:none;padding:8px 14px;border-radius:8px;font-weight:700;cursor:pointer;font-family:inherit;font-size:0.8rem">🗑️ حذف</button>
            </div>
        </div>`;
    }).join('');
    c.innerHTML=html;
}
function openAddClinicModal(){
    document.getElementById('clinic-name').value='';
    document.getElementById('clinic-manager-email').value='';
    document.getElementById('clinic-max-therapists').value='5';
    openModal('add-clinic-modal');
}
async function saveNewClinic(){
    if(!(await checkAdminAccess(true))) return showToast('غير مصرح', 'error');
    const name=document.getElementById('clinic-name').value.trim();
    const managerEmail=document.getElementById('clinic-manager-email').value.trim();
    const maxT=parseInt(document.getElementById('clinic-max-therapists').value)||5;
    if(!name)return showToast('اكتب اسم الجمعية','error');
    const slug=name.replace(/\s+/g,'-').replace(/[^\u0600-\u06FFa-zA-Z0-9-]/g,'').toLowerCase()+'-'+Date.now().toString(36).slice(-4);
    const {data:clinic,error}=await sb.from('clinics').insert({name,slug,max_therapists:maxT,owner_id:currentUser.id,subscription_status:'trial'}).select().single();
    if(error)return showToast(humanError(error),'error');
    const {data:inv,error:invErr}=await sb.from('invitations').insert({clinic_id:clinic.id,role:'clinic_admin',email:managerEmail||null,created_by:currentUser.id}).select().single();
    if(invErr){showToast('اتعملت الجمعية بس الدعوة فشلت: '+invErr.message,'error');closeModal('add-clinic-modal');switchAdminTab('clinics');return;}
    closeModal('add-clinic-modal');
    showInviteLink(inv.code);
    switchAdminTab('clinics');
}
async function createInviteForClinic(clinicId,role){
    if(!(await checkAdminAccess(true))) return showToast('غير مصرح', 'error');
    const {data:inv,error}=await sb.from('invitations').insert({clinic_id:clinicId,role:role,created_by:currentUser.id}).select().single();
    if(error)return showToast(humanError(error),'error');
    showInviteLink(inv.code);
}
function showInviteLink(code){
    const url=`${location.origin}${location.pathname.replace(/\/[^/]*$/,'/')}join.html?code=${code}`;
    document.getElementById('invite-link-text').textContent=url;
    document.getElementById('invite-link-text').dataset.code=code;
    openModal('invite-link-modal');
}
function copyInviteLink(){
    const text=document.getElementById('invite-link-text').textContent;
    if(navigator.clipboard){navigator.clipboard.writeText(text).then(()=>showToast('✅ تم النسخ','success'));}
    else{prompt('انسخ اللينك:',text);}
}
async function deleteClinic(id,name){
    if(!(await checkAdminAccess(true))) return showToast('غير مصرح', 'error');
    if(!confirm(`حذف "${name}"؟ كل الأخصائيين هيتفصلوا.`))return;
    const {error}=await sb.from('clinics').delete().eq('id',id);
    if(error)return showToast(humanError(error),'error');
    showToast('تم الحذف','info');switchAdminTab('clinics');
}

// ═══════════════ خطة اليوم ═══════════════
async function loadDailyPlan(){
    if(!currentUser || currentUser.id === 'demo-user'){
        const stored = localStorage.getItem('rafeeq_demo_plan');
        if(stored) currentDailyPlan = JSON.parse(stored);
        else currentDailyPlan = {id:'demo', plan_date: new Date().toISOString().split('T')[0], daily_plan_items: []};
        renderDailyPlan(); return;
    }
    const today = new Date().toISOString().split('T')[0];
    const container = document.getElementById('plan-items-container');
    if(container) container.innerHTML = '<div class="card" style="text-align:center;padding:1.6rem;color:var(--text-muted)"><i class="fa-solid fa-spinner fa-spin" style="font-size:1.4rem"></i><p style="margin:.5rem 0 0;font-size:.85rem">بنجهّز خطة النهاردة…</p></div>';
    try{
        const {data: plan, error} = await sb.from('daily_plans').select('*, daily_plan_items(*)').eq('therapist_id', currentUser.id).eq('plan_date', today).maybeSingle();
        if(error) throw error;
        if(plan){ currentDailyPlan = plan; }
        else {
            const {data: newPlan, error: insErr} = await sb.from('daily_plans').insert({therapist_id: currentUser.id, plan_date: today, clinic_id: userProfile?.clinic_id || null}).select().single();
            if(insErr) throw insErr;
            currentDailyPlan = newPlan ? {...newPlan, daily_plan_items: []} : {id:null, daily_plan_items: []};
        }
        renderDailyPlan();
    }catch(e){
        console.error(e);
        if(container) container.innerHTML = retryCardHTML('تعذر تحميل خطة اليوم','loadDailyPlan()','الخطة محفوظة على السيرفر — المشكلة في التحميل بس.');
    }
}
function renderDailyPlan(){
    const container = document.getElementById('plan-items-container');
    const dateLabel = document.getElementById('plan-date-label');
    if(!container) return;
    const today = new Date().toLocaleDateString('ar-EG-u-nu-latn', {weekday:'long', day:'numeric', month:'long'});
    if(dateLabel) dateLabel.textContent = today;
    const items = currentDailyPlan?.daily_plan_items || [];
    if(items.length === 0){
        container.innerHTML = '<div class="card text-center" style="padding:2rem;color:var(--text-muted)"><div style="font-size:3rem;margin-bottom:8px">📅</div><p style="margin:0;font-weight:800;color:var(--text)">مفيش جلسات في الخطة النهاردة</p><p style="margin:8px 0 12px;font-size:0.8rem">ضيف جلسة للخطة أو ابدأ جلسة على طول.</p><div style="display:flex;gap:8px;justify-content:center;flex-wrap:wrap"><button class="btn btn-primary btn-sm" data-onclick="openAddPlanItem()"><i class="fa-solid fa-plus"></i> إضافة جلسة</button><button class="btn btn-outline btn-sm" data-onclick="navigateTo(\'session\')"><i class="fa-solid fa-play"></i> جلسة مباشرة</button></div></div>';
    } else {
        items.sort((a,b) => (a.scheduled_time||'').localeCompare(b.scheduled_time||''));
        container.innerHTML = items.map(it => {
            const statusMap = {pending:{label:'مستنية',cls:'pending'},completed:{label:'خلصت',cls:'done'},missed:{label:'فاتت',cls:'missed'}};
            const st = statusMap[it.status] || statusMap.pending;
            const acc = (it.accuracy_pct === 0 || it.accuracy_pct) ? `<span class="num">${Math.round(it.accuracy_pct)}%</span>` : '';
            const lvl = HIERARCHY.find(h=>h.key===it.target_level)?.label || it.target_level || '';
            const meta = [it.target_sound ? '/'+it.target_sound+'/' : '', lvl, `<span class="num">${it.expected_duration_min||0}</span> دقيقة`].filter(Boolean).join(' · ');
            return `<div class="card plan-item-card" style="border-right:3px solid ${st.cls==='done'?'var(--secondary)':st.cls==='missed'?'var(--danger)':'var(--border-strong)'}">
                <div style="display:flex;justify-content:space-between;align-items:center;gap:10px">
                    <div style="flex:1;min-width:0">
                        <div style="display:flex;gap:8px;align-items:center;margin-bottom:2px">
                            <strong style="font-size:0.95rem">${escapeHTML(it.child_name)||'—'}</strong>
                            <span class="today-status ${st.cls==='done'?'done':'pending'}">${st.cls==='done'?'✓ ':''}${st.label}</span>
                        </div>
                        <div style="font-size:0.78rem;color:var(--text-muted);font-weight:700"><span class="num">${it.scheduled_time||'—'}</span> · ${meta}</div>
                        ${acc?`<div style="font-size:0.78rem;color:var(--secondary);font-weight:800;margin-top:3px">صح مستقل ${acc}</div>`:''}
                    </div>
                    <div style="display:flex;align-items:center;gap:6px">
                        ${it.status === 'pending' ? `<button class="today-start" data-onclick="startSessionFromPlan('${it.id}')">ابدأ</button>` : ''}
                        <button data-onclick="deletePlanItem('${it.id}')" aria-label="حذف من الخطة" style="background:transparent;border:none;color:var(--text-muted);padding:8px;cursor:pointer;font-size:0.85rem"><i class="fa-solid fa-trash-can"></i></button>
                    </div>
                </div>
            </div>`;
        }).join('');
    }
    const ctaText = document.getElementById('daily-plan-cta-text');
    if(ctaText){
        const done = items.filter(i => i.status === 'completed').length;
        const total = items.length;
        ctaText.textContent = total === 0 ? 'اضغط لتجهيز جلسات اليوم' : `${done} من ${total} جلسة خلصت`;
    }
}
function openAddPlanItem(){
    const sel = document.getElementById('plan-child-select');
    if(!sel) return;
    sel.innerHTML = kids.map(k => `<option value="${k.id}" data-name="${escapeHTML(k.name)}">${escapeHTML(k.name)}</option>`).join('') || '<option value="">لا يوجد أطفال</option>';
    openModal('add-plan-item-modal');
}
async function savePlanItem(){
    const childId = document.getElementById('plan-child-select').value;
    const childName = document.getElementById('plan-child-select').selectedOptions[0]?.dataset.name || '';
    if(!childId) return showToast('أضف طفل أول', 'error');
    const time = document.getElementById('plan-time').value;
    const duration = parseInt(document.getElementById('plan-duration').value) || 45;
    const sound = document.getElementById('plan-sound').value;
    const level = document.getElementById('plan-level').value;
    if(!currentDailyPlan?.id) await loadDailyPlan();
    if(currentUser.id === 'demo-user'){
        currentDailyPlan.daily_plan_items = currentDailyPlan.daily_plan_items || [];
        currentDailyPlan.daily_plan_items.push({id: 'demo_' + Date.now(), child_id: childId, child_name: childName, scheduled_time: time, expected_duration_min: duration, target_sound: sound, target_level: level, status: 'pending'});
        localStorage.setItem('rafeeq_demo_plan', JSON.stringify(currentDailyPlan));
    } else {
        const {error} = await sb.from('daily_plan_items').insert({plan_id: currentDailyPlan.id, child_id: childId, child_name: childName, scheduled_time: time, expected_duration_min: duration, target_sound: sound, target_level: level, status: 'pending'});
        if(error) return showToast(humanError(error),'error');
        await loadDailyPlan();
    }
    closeModal('add-plan-item-modal');
    renderDailyPlan();
    showToast('✅ تمت الإضافة للخطة', 'success');
}
async function deletePlanItem(id){
    if(!confirm('حذف الجلسة من الخطة؟')) return;
    if(currentUser.id === 'demo-user'){
        currentDailyPlan.daily_plan_items = currentDailyPlan.daily_plan_items.filter(i => i.id !== id);
        localStorage.setItem('rafeeq_demo_plan', JSON.stringify(currentDailyPlan));
    } else {
        await sb.from('daily_plan_items').delete().eq('id', id);
        await loadDailyPlan();
    }
    renderDailyPlan();
    showToast('تم الحذف', 'info');
}
function startSessionFromPlan(planItemId){
    const item = currentDailyPlan?.daily_plan_items?.find(i => i.id === planItemId);
    if(!item) return showToast('الجلسة مش موجودة', 'error');
    activePlanItem = item;
    document.getElementById('session-kid-select').value = item.child_id;
    document.getElementById('session-sound-select').value = item.target_sound;
    document.getElementById('session-level-select').value = item.target_level;
    navigateTo('session');
    setTimeout(() => { startSession(); }, 100);
}
function startDayFromPlan(){
    const pending = (currentDailyPlan?.daily_plan_items || []).filter(i => i.status === 'pending');
    if(pending.length === 0) return showToast('كل الجلسات خلصت أو مفيش جلسات', 'info');
    startSessionFromPlan(pending[0].id);
}
async function updatePlanItemOnFinish(sessionData){
    if(!activePlanItem) return;
    try {
        if(currentUser.id !== 'demo-user'){
            await sb.from('daily_plan_items').update({
                status: 'completed',
                actual_duration_sec: sessionData.session_duration_sec || 0,
                accuracy_pct: sessionData.accuracy_percentage || 0,
                session_log_id: sessionData.id || null
            }).eq('id', activePlanItem.id);
            await loadDailyPlan();
        } else {
            const it = currentDailyPlan?.daily_plan_items?.find(i => i.id === activePlanItem.id);
            if(it){ it.status='completed'; it.accuracy_pct = sessionData.accuracy_percentage || 0; }
            localStorage.setItem('rafeeq_demo_plan', JSON.stringify(currentDailyPlan));
        }
    } catch(e){ console.error('updatePlanItemOnFinish', e); }
    activePlanItem = null;
    renderDailyPlan();
}

// ═══════════════ تقارير الفريق ═══════════════
async function loadClinicReports(){
    if(!currentUser) return;
    const container = document.getElementById('clinic-reports-content');
    if(!container) return;
    
    if(currentUser.id === 'demo-user'){
        const dayLabel = new Date().toLocaleDateString('ar-EG-u-nu-latn', {weekday:'long', day:'numeric', month:'long'});
        const demoTeam = [
            {name:'د. سارة', role:'أنت · أخصائي تخاطب', tone:'var(--secondary)', items:[
                {st:'completed', child:'يوسف', time:'09:00', acc:85},
                {st:'pending', child:'مريم', time:'10:30'},
                {st:'pending', child:'عمر', time:'12:00'}]},
            {name:'أ. أحمد', role:'أخصائي لغة', tone:'var(--accent)', items:[
                {st:'completed', child:'ليلى', time:'11:00', acc:75},
                {st:'completed', child:'زياد', time:'13:00', acc:81},
                {st:'pending', child:'سامي', time:'15:00'}]}
        ];
        let html = `<div class="card" style="background:linear-gradient(135deg,#F0FDFA,#E0F2FE);border-right:4px solid var(--primary)"><h3 style="margin:0 0 4px">📊 تقرير يوم ${dayLabel}</h3><p style="margin:0;font-size:0.85rem;color:var(--text-muted)">${demoTeam.length} أخصائيين في الفريق · بيانات عرض</p></div>`;
        demoTeam.forEach(function(t){
            const total=t.items.length;
            const done=t.items.filter(i=>i.st==='completed').length;
            const pending=t.items.filter(i=>i.st==='pending').length;
            const missed=t.items.filter(i=>i.st==='missed').length;
            const accs=t.items.filter(i=>i.acc).map(i=>i.acc);
            const avgAcc=accs.length?Math.round(accs.reduce((a,b)=>a+b,0)/accs.length):0;
            const mins=t.items.filter(i=>i.acc).length*45;
            html += `<div class="card" style="margin-bottom:12px;border-right:4px solid ${done===total?'var(--secondary)':done>0?'var(--accent)':'var(--text-muted)'}">
                <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px">
                    <div><strong style="font-size:1.05rem">${escapeHTML(t.name)}</strong><div style="font-size:0.75rem;color:var(--text-muted)">${escapeHTML(t.role)}</div></div>
                    <span style="background:${done===total?'var(--secondary-soft)':'var(--accent-soft)'};color:${done===total?'#166534':'#92400e'};padding:4px 12px;border-radius:100px;font-size:0.75rem;font-weight:700">${num2(done)}/${num2(total)}</span>
                </div>
                <div style="display:grid;grid-template-columns:repeat(2,1fr);gap:8px;margin-bottom:12px">
                    <div style="padding:8px;background:var(--secondary-soft);border-radius:8px;text-align:center"><div style="font-size:1.2rem;font-weight:800;color:var(--secondary)">${num2(done)}</div><div style="font-size:0.7rem;color:var(--text-muted)">خلصت</div></div>
                    <div style="padding:8px;background:var(--accent-soft);border-radius:8px;text-align:center"><div style="font-size:1.2rem;font-weight:800;color:var(--accent)">${num2(pending)}</div><div style="font-size:0.7rem;color:var(--text-muted)">مستنية</div></div>
                    <div style="padding:8px;background:var(--danger-soft);border-radius:8px;text-align:center"><div style="font-size:1.2rem;font-weight:800;color:var(--danger)">${num2(missed)}</div><div style="font-size:0.7rem;color:var(--text-muted)">فاتت</div></div>
                    <div style="padding:8px;background:var(--primary-soft);border-radius:8px;text-align:center"><div style="font-size:1.2rem;font-weight:800;color:var(--primary)">${num2(mins)}د</div><div style="font-size:0.7rem;color:var(--text-muted)">وقت فعلي</div></div>
                </div>
                ${accs.length?`<div style="font-size:0.85rem;margin-bottom:8px"><strong>متوسط الصح المستقل:</strong> <span style="color:${avgAcc>=80?'var(--secondary)':avgAcc>=50?'var(--accent)':'var(--danger)'};font-weight:800">${num2(avgAcc)}%</span></div>`:''}
                <div style="font-size:0.8rem;border-top:1px solid var(--border);padding-top:8px">
                    ${t.items.map(it=>`<div style="display:flex;justify-content:space-between;padding:4px 0;${it.st!=='pending'?'color:var(--text-muted)':''}"><span>${it.st==='completed'?'✅':it.st==='missed'?'❌':'⏳'} ${escapeHTML(it.child)} (${num2(it.time)})</span>${it.acc?`<span style="font-weight:700">${num2(it.acc)}%</span>`:''}</div>`).join('')}
                </div>
            </div>`;
        });
        container.innerHTML = html;
        return;
    }
    
    container.innerHTML = '<div style="text-align:center;padding:2rem"><i class="fa-solid fa-spinner fa-spin" style="font-size:2rem;color:var(--primary)"></i></div>';
    const today = new Date().toISOString().split('T')[0];
    const {data: team} = await sb.from('therapists').select('id, name, email').eq('clinic_id', userProfile?.clinic_id||currentUser.id);
    if(!team || team.length === 0){
        container.innerHTML = '<div class="card text-center" style="padding:2rem;color:var(--text-muted)"><p>مفيش أخصائيين مرتبطين بحسابك</p></div>';
        return;
    }
    const reports = [];
    for(const t of team){
        const {data: plan} = await sb.from('daily_plans').select('*, daily_plan_items(*)').eq('therapist_id', t.id).eq('plan_date', today).maybeSingle();
        reports.push({therapist: t, plan});
    }
    let html = '';
    const dateLabel = new Date().toLocaleDateString('ar-EG-u-nu-latn', {weekday:'long', day:'numeric', month:'long'});
    html += `<div class="card" style="background:linear-gradient(135deg,#F0FDFA,#E0F2FE);border-right:4px solid var(--primary)"><h3 style="margin:0 0 4px">📊 تقرير يوم ${dateLabel}</h3><p style="margin:0;font-size:0.85rem;color:var(--text-muted)">${team.length} أخصائي في الفريق</p></div>`;
    reports.forEach(({therapist, plan}) => {
        const items = plan?.daily_plan_items || [];
        const total = items.length;
        const done = items.filter(i => i.status === 'completed').length;
        const missed = items.filter(i => i.status === 'missed').length;
        const pending = items.filter(i => i.status === 'pending').length;
        const avgAcc = done > 0 ? Math.round(items.filter(i=>i.status==='completed').reduce((s,i)=>s+(i.accuracy_pct||0),0)/done) : 0;
        const totalTime = items.filter(i=>i.status==='completed').reduce((s,i)=>s+(i.actual_duration_sec||0),0);
        html += `<div class="card" style="margin-bottom:12px;border-right:4px solid ${total===0?'var(--text-muted)':done===total?'var(--secondary)':done>0?'var(--accent)':'var(--danger)'}">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px">
                <div><strong style="font-size:1.05rem">${escapeHTML(therapist.name)||escapeHTML(therapist.email)}</strong><div style="font-size:0.75rem;color:var(--text-muted);direction:ltr">${escapeHTML(therapist.email)}</div></div>
                <span style="background:${done===total&&total>0?'var(--secondary-soft)':'var(--accent-soft)'};color:${done===total&&total>0?'#166534':'#92400e'};padding:4px 12px;border-radius:100px;font-size:0.75rem;font-weight:700">${done}/${total}</span>
            </div>
            ${total === 0 ? '<p style="font-size:0.85rem;color:var(--text-muted);margin:0">لسه مدخلش خطة النهاردة</p>' : `
                <div style="display:grid;grid-template-columns:repeat(2,1fr);gap:8px;margin-bottom:12px">
                    <div style="padding:8px;background:var(--secondary-soft);border-radius:8px;text-align:center"><div style="font-size:1.2rem;font-weight:800;color:var(--secondary)">${done}</div><div style="font-size:0.7rem;color:var(--text-muted)">خلصت</div></div>
                    <div style="padding:8px;background:var(--accent-soft);border-radius:8px;text-align:center"><div style="font-size:1.2rem;font-weight:800;color:var(--accent)">${pending}</div><div style="font-size:0.7rem;color:var(--text-muted)">مستنية</div></div>
                    <div style="padding:8px;background:var(--danger-soft);border-radius:8px;text-align:center"><div style="font-size:1.2rem;font-weight:800;color:var(--danger)">${missed}</div><div style="font-size:0.7rem;color:var(--text-muted)">فاتت</div></div>
                    <div style="padding:8px;background:var(--primary-soft);border-radius:8px;text-align:center"><div style="font-size:1.2rem;font-weight:800;color:var(--primary)">${Math.round(totalTime/60)}د</div><div style="font-size:0.7rem;color:var(--text-muted)">وقت فعلي</div></div>
                </div>
                ${done > 0 ? `<div style="font-size:0.85rem;margin-bottom:8px"><strong>متوسط الصح المستقل:</strong> <span style="color:${avgAcc>=80?'var(--secondary)':avgAcc>=50?'var(--accent)':'var(--danger)'};font-weight:800">${avgAcc}%</span></div>` : ''}
                <div style="font-size:0.8rem;border-top:1px solid var(--border);padding-top:8px">
                    ${items.map(it => `<div style="display:flex;justify-content:space-between;padding:4px 0;${it.status!=='pending'?'color:var(--text-muted)':''}"><span>${it.status==='completed'?'✅':it.status==='missed'?'❌':'⏳'} ${escapeHTML(it.child_name)} (${it.scheduled_time})</span>${it.accuracy_pct!==null&&it.accuracy_pct!==undefined?`<span style="font-weight:700">${Math.round(it.accuracy_pct)}%</span>`:''}</div>`).join('')}
                </div>
            `}
        </div>`;
    });
    container.innerHTML = html;
}// ============ ASSESSMENT & PATTERNS ============
function startInitialAssessment(){if(kids.length===0){showToast('أضف طفل أول','info');return openModal('add-kid-modal')}navigateTo('assessment')}
function renderAssessment(){const c=document.getElementById('assessment-content');if(!c)return;if(kids.length===0){c.innerHTML='<div class="card text-center"><p>أضف طفل أول</p><button class="btn btn-primary mt-2" data-onclick="openModal(\'add-kid-modal\')">إضافة</button></div>';return}const letters=Object.keys(PHONEME_ATLAS);c.innerHTML=`<div class="card"><label class="input-label">اختر الطفل</label><select id="assessment-kid" class="form-control" data-onchange="resetAssessment()"><option value="">-- اختر --</option>${kids.map(k=>`<option value="${k.id}">${escapeHTML(k.name)}</option>`).join('')}</select></div><div class="card"><h4 style="margin:0 0 0.75rem"><i class="fa-solid fa-check-circle" style="color:var(--secondary)"></i> الحروف اللي بينطقها صح</h4><p style="font-size:0.8rem;margin:0 0 1rem">اضغط على الحرف = بينطقه • اضغط تاني = مش بينطقه</p><div class="phoneme-check" id="phoneme-check-grid">${letters.map(l=>`<button class="phoneme-check-item" data-letter="${l}" data-onclick="togglePhonemeCheck('${l}',this)">${l}</button>`).join('')}</div></div><div class="card" style="background:#FEF2F2;border-right:4px solid #EF4444"><label class="input-label" style="color:#991B1B">🩺 بوابة السمع — لازم قبل أي استنتاج نطقي</label><select id="assessment-hearing" class="form-control"><option value="unknown">— اختر مصدر التأكيد —</option><option value="audiogram">تخطيط سمع (Audiogram) حديث وسمعه سليم</option><option value="medical">تقرير طبيب يؤكد سلامة السمع</option><option value="referred">تمت إحالة سمعية (متابعة)</option></select><button class="btn btn-outline w-full mt-2" data-onclick="hearingReferralFromAssessment()" style="border-color:#EF4444;color:#B91C1C">↗️ جهّز خطاب إحالة سمعية</button></div><button class="btn btn-primary w-full" data-onclick="saveAssessment()"><i class="fa-solid fa-save"></i> حفظ التقييم</button>`;assessmentAnswers={}}
function togglePhonemeCheck(l,el){const cur=assessmentAnswers[l];if(cur===true){assessmentAnswers[l]=false;el.className='phoneme-check-item selected-no'}else if(cur===false){delete assessmentAnswers[l];el.className='phoneme-check-item'}else{assessmentAnswers[l]=true;el.className='phoneme-check-item selected-yes'}}
function resetAssessment(){assessmentAnswers={};document.querySelectorAll('.phoneme-check-item').forEach(x=>x.className='phoneme-check-item')}
async function saveAssessment(){
    const kidId=document.getElementById('assessment-kid').value;
    if(!kidId)return showToast('اختر طفل','error');
    const yes=Object.entries(assessmentAnswers).filter(([k,v])=>v===true).map(([k])=>k);
    const no=Object.entries(assessmentAnswers).filter(([k,v])=>v===false).map(([k])=>k);
    if(yes.length+no.length===0)return showToast('حدد حرف واحد على الأقل','error');
    const hearingStatus=document.getElementById('assessment-hearing')?.value||'unknown';
    if(typeof hearingStatusOk==='function'&&!hearingStatusOk(hearingStatus))return showToast('بوابة السمع: أكّد سلامة السمع أو افتح إحالة سمعية قبل حفظ أي استنتاج نطقي','error');
    const kid=kids.find(k=>k.id===kidId);
    if(kid)kid.hearing_status=hearingStatus;
    const hearingLabel={audiogram:'audiogram حديث',medical:'تقرير طبي',referred:'إحالة سمعية تمت'}[hearingStatus]||hearingStatus;
    const summary=`تقييم يدوي تقديري (مستبعد من التحليلات)\n🩺 مصدر تأكيد السمع: ${hearingLabel}\n✅ ينطق: ${yes.join(', ')||'—'}\n⚠️ لا ينطق: ${no.join(', ')||'—'}`;
    const pct=Math.round(yes.length/Math.max(1,yes.length+no.length)*100);
    const data={therapist_id:currentUser.id,child_id:kidId,child_name:kid?.name||'—',target_sound:'تقييم مبدئي',target_position:'assessment',position:'assessment',total_attempts:yes.length+no.length,independent_count:yes.length,prompted_count:no.length,accuracy_percentage:pct,weighted_score:pct,independent_pct:pct,protocol:'assessment',notes:summary,source:'assessment',is_estimate:true,clinic_id:userProfile?.clinic_id||null,counts:{independent:yes.length,prompted:no.length}};
    if(currentUser.id!=='demo-user'){
        try{await submitSessionRecord(data);await loadSessions()}
        catch(e){console.error(e);return showToast(humanError(e),'error')}
    }else{sessions.unshift({...data,is_estimate:true})}
    showToast('✅ تم حفظ التقييم التقديري (مستبعد من التحليلات)','success');
    navigateTo('home');
}

function renderErrorPatterns(){const c=document.getElementById('patterns-content');if(!c)return;if(kids.length===0){c.innerHTML=emptyCardHTML('fa-solid fa-child-reaching','لسه مفيش أطفال','أضف طفل عشان نقدر نحلل أنماط الأخطاء من جلساته.','إضافة طفل','openModal(\'add-kid-modal\')');return}const kidId=kids[0].id;const kidSessions=sessions.filter(s=>s.child_id===kidId);const errorCounts={substitution:0,omission:0,distortion:0};kidSessions.forEach(s=>{if(s.error_breakdown){try{const eb=typeof s.error_breakdown==='string'?JSON.parse(s.error_breakdown):s.error_breakdown;Object.entries(eb).forEach(([k,v])=>{if(errorCounts[k]!==undefined)errorCounts[k]+=v})}catch(e){}}});const total=Object.values(errorCounts).reduce((a,b)=>a+b,0);if(total===0){c.innerHTML='<div class="card text-center" style="padding:2rem"><div style="font-size:3rem;margin-bottom:0.5rem">📊</div><p>مفيش بيانات كافية بعد — سجل 3 جلسات على الأقل</p><button class="btn btn-primary btn-sm" data-onclick="navigateTo(\'session\')"><i class="fa-solid fa-play"></i> ابدأ جلسة</button></div>';return}const labels={substitution:'إبدال',omission:'حذف',distortion:'تشويه'};const colors={substitution:'#EF4444',omission:'#F59E0B',distortion:'#8B5CF6'};let html=`<div class="card"><h4 style="margin:0 0 0.75rem">📊 ملخص (${kidSessions.length} جلسة)</h4>`;Object.entries(errorCounts).forEach(([k,v])=>{if(v===0)return;const pct=Math.round(v/total*100);html+=`<div class="error-pattern-item"><div style="display:flex;justify-content:space-between;margin-bottom:6px"><strong>${labels[k]}</strong><span style="color:${colors[k]};font-weight:800">${pct}% (${v})</span></div><div class="error-pattern-bar"><div class="error-pattern-fill" style="width:${pct}%;background:${colors[k]}"></div></div></div>`});html+=`</div>`;const dominant=Object.entries(errorCounts).sort((a,b)=>b[1]-a[1])[0];html+=`<div class="card" style="background:#f0f9ff;border-right:4px solid var(--primary)"><h4 style="margin:0 0 0.5rem;color:#0369a1">💡 التوصية</h4><p style="margin:0;font-size:0.85rem">النمط السائد: <strong>${labels[dominant[0]]}</strong>`;if(dominant[0]==='substitution')html+='<br>ركز على تمارين التمييز السمعي.';else if(dominant[0]==='omission')html+='<br>ركز على تمارين الوعي الصوتي.';else html+='<br>ركز على تمارين النطق البطيء.';html+='</p></div>';c.innerHTML=html}

// ═══════════════ مؤشرات وقوائم ملاحظة (ماله علاقة بتقييم معياري) ═══════════════
async function openStandardizedAssessment(){
    if(kids.length === 0) return showToast('أضف طفل أول', 'error');
    openModal('standardized-assessment-modal');
    switchScaleTab('pcc');
}

function switchScaleTab(tab){
    currentScaleTab = tab;
    const pccTab = document.getElementById('tab-pcc');
    const carsTab = document.getElementById('tab-cars');
    if(tab === 'pcc'){
        pccTab.style.background = '#fff'; pccTab.style.color = 'var(--primary)';
        carsTab.style.background = 'transparent'; carsTab.style.color = 'var(--text-muted)';
        renderPCCAssessment();
    } else {
        carsTab.style.background = '#fff'; carsTab.style.color = 'var(--primary)';
        pccTab.style.background = 'transparent'; pccTab.style.color = 'var(--text-muted)';
        renderCARSCalculator();
    }
}

function renderPCCAssessment(){
    const container = document.getElementById('standardized-assessment-content');
    container.innerHTML = `
        <div class="card" style="background:linear-gradient(135deg,#F0FDFA,#E0F2FE);border-right:4px solid var(--primary)">
            <h4 style="margin:0 0 6px">نسبة الصح المستقل في التدريب</h4>
            <p style="margin:0;font-size:0.8rem;color:var(--text-muted)">مؤشر داخلي من بيانات الجلسات — ليس مقياس PCC السريري</p>
        </div>
        <div class="input-group">
            <label class="input-label">اختر الطفل</label>
            <select id="std-kid-select" class="form-control" data-onchange="renderPCCResult()">
                <option value="">-- اختر --</option>
                ${kids.map(k => `<option value="${k.id}">${escapeHTML(k.name)}</option>`).join('')}
            </select>
        </div>
        <div id="pcc-result-container"></div>
    `;
}

function calculateTrainingMetric(childId){
    const kidSessions=sessions.filter(s=>s.child_id===childId&&!['assessment','baseline','language_assessment'].includes(s.protocol));
    if(kidSessions.length===0) return null;
    const totalAttempts=kidSessions.reduce((a,s)=>a+Number(s.total_attempts||0),0);
    if(totalAttempts===0) return null;
    const weighted=kidSessions.reduce((a,s)=>a+getSessionScore(s)*(Number(s.total_attempts||0)),0);
    const independentCorrect=kidSessions.reduce((a,s)=>a+Number(s.independent_count||0),0);
    return {score:Math.round(weighted/totalAttempts),totalAttempts,independentCorrect,sessionsCount:kidSessions.length};
}

function renderPCCResult(){
    const kidId=document.getElementById('std-kid-select').value;
    const container=document.getElementById('pcc-result-container');
    if(!kidId){container.innerHTML='';return}
    const result=calculateTrainingMetric(kidId);
    if(!result){container.innerHTML='<div class="card text-center" style="color:var(--text-muted)">لا توجد جلسات كافية لحساب مؤشر التدريب</div>';return}
    container.innerHTML=`
        <div class="card" style="text-align:center;border:2px solid var(--primary)">
            <div style="font-size:0.9rem;color:var(--text-muted);margin-bottom:8px">نسبة الصح المستقل في التدريب</div>
            <div style="font-size:3.5rem;font-weight:800;color:var(--primary);line-height:1">${result.score}%</div>
            <div style="font-size:0.8rem;color:var(--text-muted);margin-top:12px">مؤشر تدريبي داخلي — ليس درجة تشخيصية أو مقياس PCC السريري</div>
        </div>
        <div class="card">
            <h4 style="margin:0 0 12px">تفاصيل الحساب</h4>
            <div style="font-size:0.9rem">
                <div style="display:flex;justify-content:space-between;padding:8px 0;border-bottom:1px solid var(--border)"><span>إجمالي المحاولات:</span><strong>${result.totalAttempts}</strong></div>
                <div style="display:flex;justify-content:space-between;padding:8px 0;border-bottom:1px solid var(--border)"><span>المحاولات المستقلة:</span><strong>${result.independentCorrect}</strong></div>
                <div style="display:flex;justify-content:space-between;padding:8px 0"><span>عدد الجلسات:</span><strong>${result.sessionsCount}</strong></div>
            </div>
        </div>
        <div class="card" style="background:#FEF9C3;border-right:4px solid var(--accent)">
            <h4 style="margin:0 0 8px;color:#854D0E">تنبيه منهجي</h4>
            <p style="margin:0;font-size:0.85rem;color:#78350F">هذا الرقم يقيس أداء الطفل داخل تمارين التطبيق فقط، ولا يُستخدم لتحديد شدة اضطراب أو كبديل عن تحليل عيّنة كلام متصل.</p>
        </div>
        <button class="btn btn-primary w-full" data-onclick="exportPCCReport('${kidId}')"><i class="fa-solid fa-file-pdf"></i> تصدير التقرير PDF</button>
    `;
}

function exportPCCReport(kidId){
    const kid=kids.find(k=>k.id===kidId);
    const result=calculateTrainingMetric(kidId);
    if(!result) return showToast('لا توجد بيانات','error');
    const content=document.createElement('div');
    content.style.cssText='padding:24px;font-family:Cairo,Tajawal,sans-serif;direction:rtl;background:#fff;width:190mm';
    content.innerHTML=`
        <h1 style="color:#0F766E;text-align:center">تقرير نسبة الصح المستقل في التدريب</h1>
        <h2 style="color:#0F766E;border-bottom:2px solid;padding-bottom:8px">${escapeHTML(kid?.name||'')}</h2>
        <div style="font-size:2.5rem;text-align:center;font-weight:800;color:var(--primary);margin:16px 0">${result.score}%</div>
        <table style="width:100%;border-collapse:collapse">
            <tr><td style="padding:8px;border-bottom:1px solid #E2E8F0">إجمالي المحاولات</td><td>${result.totalAttempts}</td></tr>
            <tr><td style="padding:8px;border-bottom:1px solid #E2E8F0">المحاولات المستقلة</td><td>${result.independentCorrect}</td></tr>
            <tr><td style="padding:8px;border-bottom:1px solid #E2E8F0">عدد الجلسات</td><td>${result.sessionsCount}</td></tr>
        </table>
        <p style="font-size:0.8rem;color:#64748B;margin-top:24px">مؤشر داخلي محسوب من جلسات التطبيق — ليس مقياساً معيارياً أو تشخيصاً.</p>
        <p style="font-size:0.8rem;color:#64748B;text-align:center;margin-top:24px">— رفيق | rafeeq.app —</p>
    `;
    document.body.appendChild(content);
    html2pdf().set({margin:10,filename:`Training_${kid?.name||''}_${Date.now()}.pdf`,html2canvas:{scale:2,useCORS:true}}).from(content).save().then(()=>{
        document.body.removeChild(content);showToast('✅ تم التصدير','success');
    }).catch(()=>{document.body.removeChild(content);showToast('❌ خطأ','error')});
}

function renderCARSCalculator(){
    const container = document.getElementById('standardized-assessment-content');
    container.innerHTML = `
        <div class="card" style="background:linear-gradient(135deg,#F0FDFA,#E0F2FE);border-right:4px solid var(--primary)">
            <h4 style="margin:0 0 6px">قائمة ملاحظات أولية — ليست تشخيصاً</h4>
            <p style="margin:0;font-size:0.8rem;color:var(--text-muted)">بنود أصلية للفحص الأولي، وليست نسخة من CARS-2. سجّل ملاحظتك لكل بند؛ الناتج عدد بنود تحتاج مناقشة، وليس درجة شدة أو تشخيصاً.</p>
        </div>
        <div style="max-height:40vh; overflow-y:auto; padding-right:4px">
            ${SCALES.cars.items.map((item, i) => `
                <div style="margin-bottom:10px; background:#fff; padding:10px; border-radius:8px; border:1px solid var(--border)">
                    <label style="font-size:0.85rem;font-weight:700;display:block;margin-bottom:4px">${i+1}. ${item}</label>
                    <select class="form-control cars-item" data-item="${i}" data-onchange="calculateCARSScore()" style="font-size:0.85rem">
                        <option value="">-- اختر --</option>
                        <option value="0">لم يُلاحظ</option>
                        <option value="1">يُلاحظ أحياناً</option>
                        <option value="2">يُلاحظ بوضوح</option>
                    </select>
                </div>
            `).join('')}
        </div>
        <div id="cars-result" style="margin-top:16px"></div>
    `;
}

function calculateCARSScore(){
    // لا نُنتج مجموعاً أو درجة شدة — فقط عدّ بنود تحتاج مناقشة مع الأخصائي.
    const items=[...document.querySelectorAll('.cars-item')];
    const filled=items.filter(s=>s.value!==''&&s.value!=null).length;
    const flagged=items.filter(s=>Number(s.value)>=2).length;
    const result=document.getElementById('cars-result');
    if(!result)return;
    if(filled<items.length){result.innerHTML=`<p style="text-align:center;color:var(--text-muted);font-size:0.85rem">${filled}/${items.length} بند مكتمل</p>`;return}
    result.innerHTML=`
        <div style="background:#F0FDFA;border:2px solid var(--primary);padding:16px;border-radius:12px;text-align:center">
            <div style="font-size:1.1rem;font-weight:800;color:var(--primary)">قائمة ملاحظات أولية — ليست تشخيصاً</div>
            <div style="font-size:0.85rem;color:var(--text-muted);margin-top:8px">${flagged} بند من ${items.length} احتاج ملاحظة واضحة. هذا عدّ وصفي وليس درجة معيارية أو مؤشر شدة.</div>
        </div>
        <div class="card" style="background:#FEF9C3;border-right:4px solid var(--accent);font-size:0.85rem;color:#78350F">استخدم الملاحظات كأساس لطرح أسئلة على الأهل وإحالة الطفل لتقييم متخصص متكامل إذا لزم الأمر.</div>
    `;
}

// ═══════════════ البروفايل التنموي (Radar Chart) ═══════════════
let radarChartInstance = null;

function openDevelopmentalProfile(){
    if(kids.length === 0) return showToast('أضف طفل أول', 'error');
    const sel = document.getElementById('profile-kid-select');
    sel.innerHTML = kids.map(k => `<option value="${k.id}">${escapeHTML(k.name)}</option>`).join('');
    openModal('developmental-profile-modal');
    setTimeout(() => renderRadarChart(), 100);
}

function renderRadarChart(){
    const kidId = document.getElementById('profile-kid-select')?.value;
    if(!kidId) return;
    const kidSessions = sessions.filter(s => s.child_id === kidId);
    let slpScore = 0;
    if(kidSessions.length > 0){
        slpScore = Math.round(kidSessions.reduce((a,b)=>a+getSessionScore(b),0)/kidSessions.length);
    }
    const labels = ['التخاطب', 'العلاج الوظيفي', 'تعديل السلوك', 'الإدراك', 'الحركة', 'الاستقلالية'];
    // null = لا توجد بيانات — لا يُعرض كصفر، حتى لا يُقرأ كضعف في المجال
    const data = [kidSessions.length>0?slpScore:null, null, null, null, null, null];
    const ctx = document.getElementById('radarChart').getContext('2d');
    if(radarChartInstance) radarChartInstance.destroy();
    radarChartInstance = new Chart(ctx, {
        type: 'radar',
        data: {
            labels: labels,
            datasets: [{
                label: 'نسبة التقدم %',
                data: data,
                backgroundColor: 'rgba(15, 118, 110, 0.2)',
                borderColor: '#0F766E',
                pointBackgroundColor: '#0F766E',
                pointBorderColor: '#fff',
                pointHoverBackgroundColor: '#fff',
                pointHoverBorderColor: '#0F766E'
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            scales: { r: { beginAtZero: true, max: 100, ticks: { stepSize: 20, font: { family: 'Cairo' } }, pointLabels: { font: { family: 'Cairo', size: 12, weight: 'bold' } }, grid: { color: '#E2E8F0' } } },
            plugins: { legend: { display: false }, tooltip: { callbacks: { label: ctx => ctx.parsed.r===null?'غير متاح':`${ctx.label}: ${ctx.parsed.r}%` } } }
        }
    });
}

// ============ DISCLAIMER / ONBOARDING ============
function checkDisclaimerAndOnboard(){if(!localStorage.getItem('raf_disclaimer')){document.getElementById('disclaimer-modal')?.classList.add('active');return}document.getElementById('disclaimer-modal')?.classList.remove('active');if(!localStorage.getItem('raf_onboarded')){showOnboarding();return}}
function acceptDisclaimer(){
    localStorage.setItem('raf_disclaimer',Date.now().toString());
    closeModal('disclaimer-modal');
    // جاي من رابط تأكيد إيميل؟ كلمة المرور الأول، وبعدها التطبيق.
    if(signupPasswordPending() && window.RAFEEQ_PASSWORD_RESET && typeof window.RAFEEQ_PASSWORD_RESET.openNewPassword==='function'){
        setTimeout(function(){
            try{ window.RAFEEQ_PASSWORD_RESET.openNewPassword(false); }catch(e){}
            try{ showToast('حدد كلمة مرور لحسابك قبل ما تبدأ','info'); }catch(e){}
        },250);
        return;
    }
    // الترحيب جوه التطبيق بس — مش فوق شاشة الدخول (كان بيغطي زر الدخول التجريبي).
    if(!localStorage.getItem('raf_onboarded'))setTimeout(function(){var sh=document.getElementById('app-shell');if(!localStorage.getItem('raf_onboarded')&&sh&&!sh.classList.contains('hidden'))showOnboarding()},300);
}
function isSafariNonChrome(){try{const ua=navigator.userAgent;return /^((?!chrome|android|crios|fxios|edgios).)*safari/i.test(ua)}catch(e){return false}}
// تحذير المتصفح بقى يظهر بس لحظة استخدام ميزة صوتية والمتصفح مش داعمها
function notifyVoiceUnsupported(){
    if(isSafariNonChrome()&&!sessionStorage.getItem('raf_safari_seen')){
        sessionStorage.setItem('raf_safari_seen','1');
        const m=document.getElementById('safari-warning-modal');
        if(m){m.classList.add('active');return}
    }
    if(typeof showToast==='function')showToast('المتصفح لا يدعم التعرف على الصوت — استخدم Chrome','error');
}
// kept for backward compatibility: لم يعد يفتح تحذير عند الفتح
function checkBrowser(){}
const ONBOARDING_STEPS=[{icon:'👦',title:'أضف طفلك',desc:'اضغط إضافة'},{icon:'🎙️',title:'سجل صوتك',desc:'اذهب للأصوات'},{icon:'🎮',title:'ابدأ جلسة',desc:'سجل التلميحات'}];
// جاي من رابط استعادة كلمة مرور؟ شاشة كلمة المرور الأول، مش شاشة الترحيب
function recoveryFlowActive(){
    try{ if(window.RAFEEQ_PASSWORD_RESET && typeof window.RAFEEQ_PASSWORD_RESET.recoveryActive==='function' && window.RAFEEQ_PASSWORD_RESET.recoveryActive()) return true; }catch(e){}
    try{ if(sessionStorage.getItem('rafeeq_recovery_pending')==='1') return true; }catch(e){}
    return false;
}
function signupPasswordPending(){
    try{ return sessionStorage.getItem('rafeeq_signup_pending')==='1'; }catch(e){ return false; }
}
function showOnboarding(){if(recoveryFlowActive()||signupPasswordPending())return;onboardingStep=0;renderOnboardingStep();document.getElementById('onboarding-modal')?.classList.add('active')}
function renderOnboardingStep(){const s=ONBOARDING_STEPS[onboardingStep];const el=document.getElementById('onboarding-content');if(!el)return;el.innerHTML=`<div style="text-align:center;padding:1rem 0"><div style="line-height:1">${(typeof uiEmoji==='function')?uiEmoji(s.icon,null,64):s.icon}</div><h3>${s.title}</h3><p>${s.desc}</p><div style="margin-top:1rem;font-size:0.75rem;color:var(--text-muted)">${onboardingStep+1} من ${ONBOARDING_STEPS.length}</div></div>`;const nb=document.getElementById('onboarding-next');if(nb)nb.innerText=onboardingStep===ONBOARDING_STEPS.length-1?'ابدأ':'التالي'}
function nextOnboarding(){onboardingStep++;if(onboardingStep>=ONBOARDING_STEPS.length){skipOnboarding();return}renderOnboardingStep()}
function skipOnboarding(){localStorage.setItem('raf_onboarded',Date.now().toString());closeModal('onboarding-modal');checkBrowser()}

// ============ BACKUP & PARENT PORTAL ============
// PINs are kept in memory only (never persisted to sessionStorage/localStorage).
const parentPinCache = {};
const parentPinAttempts = {};
let activeParentToken = null, activeParentPin = null;
const PARENT_MAX_ATTEMPTS = 5;
const PARENT_LOCK_MS = 15 * 60 * 1000;

function parentLockRemaining(token){
    const a=parentPinAttempts[token];if(!a)return 0;
    // قفل جاي من السيرفر (retry_after_sec) — الأولوية له
    if(a.lockedUntil){const l=a.lockedUntil-Date.now();if(l<=0){delete parentPinAttempts[token];return 0}return l}
    const left=PARENT_LOCK_MS-(Date.now()-a.since);
    if(left<=0){delete parentPinAttempts[token];return 0}
    return a.count>=PARENT_MAX_ATTEMPTS?left:0;
}
async function exportAllData(){const data={kids,sessions,customWords:getCustomWords()};const blob=new Blob([JSON.stringify(data)],{type:'application/json'});const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download=`rafeeq-backup-${Date.now()}.json`;a.click();URL.revokeObjectURL(url);showToast('تم ✅','success')}

function secureBackupKeys(){
    const d=window.RAFEEQ_LOCAL_DATA;
    return (d&&Array.isArray(d.keys)&&d.keys.length)?d.keys:
      ['rafeeq_skills_v1','rafeeq_notes','rafeeq_plans','rafeeq_generalization','rafeeq_custom_words'];
}
async function collectSecureBackup(){
    const data={kids,sessions,customWords:getCustomWords(),exportedAt:new Date().toISOString()};
    secureBackupKeys().forEach(function(k){
        try{const raw=localStorage.getItem(k);if(raw!==null)data[k]=JSON.parse(raw)}catch(e){}
    });
    data.notes=data['rafeeq_notes']||[];
    data.skills=data['rafeeq_skills_v1']||{};
    return data;
}
let vaultMode=null,vaultFile=null,vaultInput=null;
function openVaultDialog(mode,file,input){
    if(!window.RAFEEQ_VAULT||!RAFEEQ_VAULT.available())return showToast('التشفير غير متاح في هذا المتصفح','error');
    vaultMode=mode;vaultFile=file||null;vaultInput=input||null;
    const title=document.getElementById('vault-modal-title');
    const hint=document.getElementById('vault-modal-hint');
    const confirmGroup=document.getElementById('vault-confirm-group');
    const submit=document.getElementById('vault-submit-btn');
    const err=document.getElementById('vault-error');
    if(!title||!submit)return;
    title.textContent=mode==='export'?'🔐 تصدير نسخة مشفّرة':'🔓 فتح نسخة مشفّرة';
    if(hint)hint.textContent=mode==='export'
      ?'كلمة المرور لازم ٨ أحرف على الأقل وتحتوي رقماً. مش متخزّنة عندنا — من غيرها مفيش استعادة.'
      :'اكتب كلمة المرور اللي استخدمتها وقت التصدير.';
    if(confirmGroup)confirmGroup.classList.toggle('hidden',mode!=='export');
    submit.textContent=mode==='export'?'تشفير وتنزيل':'فكّ واستيراد';
    if(err)err.textContent='';
    const p=document.getElementById('vault-password'),c=document.getElementById('vault-confirm');
    if(p)p.value='';if(c)c.value='';
    openModal('vault-modal');
    if(p)setTimeout(function(){try{p.focus()}catch(e){}},80);
}
function closeVaultDialog(){
    vaultMode=null;vaultFile=null;
    if(vaultInput){try{vaultInput.value=''}catch(e){}}
    vaultInput=null;
    const p=document.getElementById('vault-password'),c=document.getElementById('vault-confirm'),err=document.getElementById('vault-error');
    if(p)p.value='';if(c)c.value='';if(err)err.textContent='';
    closeModal('vault-modal');
}
function applySecureBackup(data){
    const clean=sanitizeBackup(data);
    if(!clean)throw new Error('bad format');
    if(clean.kids)kids=clean.kids;
    if(clean.sessions)sessions=clean.sessions;
    if(clean.customWords)saveCustomWords(clean.customWords);
    secureBackupKeys().forEach(function(k){
        if(data[k]===undefined)return;
        const v=data[k];
        try{localStorage.setItem(k,typeof v==='string'?v:JSON.stringify(v))}catch(e){}
    });
    updateUI();
    if(window.RAFEEQ_PROGRESS_TIMELINE&&window.RAFEEQ_PROGRESS_TIMELINE.refresh)window.RAFEEQ_PROGRESS_TIMELINE.refresh();
}
async function submitVaultDialog(){
    const p=document.getElementById('vault-password'),c=document.getElementById('vault-confirm'),err=document.getElementById('vault-error');
    const pin=p?p.value:'';
    if(err)err.textContent='';
    if(vaultMode==='export'){
        if(String(pin).length<8||!/\d/.test(String(pin))){if(err)err.textContent='كلمة المرور لازم ٨ أحرف على الأقل ورقم';return}
        if((c?c.value:'')!==pin){if(err)err.textContent='التأكيد مش مطابق';return}
        try{
            const env=await RAFEEQ_VAULT.seal(pin,await collectSecureBackup());
            RAFEEQ_VAULT.download('rafeeq-secure-'+Date.now()+'.rafeeq',env);
            if(window.RAFEEQ_SYSTEM_HEALTH)RAFEEQ_SYSTEM_HEALTH.recordExport();
            closeVaultDialog();
            showToast('✅ اتحفظت نسخة مشفّرة — احتفظ بالكلمة','success');
        }catch(e){if(err)err.textContent='فشل التشفير: '+(e.message||e)}
        return;
    }
    if(vaultMode==='import'){
        if(!vaultFile){if(err)err.textContent='مفيش ملف مختار';return}
        try{
            const env=JSON.parse(await vaultFile.text());
            applySecureBackup(await RAFEEQ_VAULT.open(pin,env));
            closeVaultDialog();
            showToast('✅ اتحفظت النسخة المشفّرة','success');
        }catch(e){if(err)err.textContent='كلمة المرور غلط أو الملف تالف'}
    }
}
function exportEncryptedBackup(){return openVaultDialog('export')}
function importEncryptedBackup(input){
    const file=input?.files?.[0]; if(!file)return;
    if(file.size>5*1024*1024){input.value='';return showToast('الملف كبير جداً (الحد ٥ ميجا)','error')}
    openVaultDialog('import',file,input);
}
function restoreLocalSnapshot(){
    if(!window.RAFEEQ_LOCAL_DATA||!RAFEEQ_LOCAL_DATA.available())return showToast('المخزن المحلي غير متاح','error');
    openModal('restore-modal');
}
async function confirmLocalRestore(){
    closeModal('restore-modal');
    try{
        const snap=await RAFEEQ_LOCAL_DATA.get('last_snapshot');
        if(!snap)return showToast('مفيش نسخة محلية لسه','info');
        await RAFEEQ_LOCAL_DATA.restore(snap);
        if(typeof loadSessions==='function')await loadSessions();
        if(typeof loadKids==='function')await loadKids();
        updateUI();
        showToast('✅ اترجّعت النسخة المحلية','success');
    }catch(e){showToast('فشل الاستعادة: '+(e.message||e),'error')}
}
window.exportEncryptedBackup=exportEncryptedBackup;
window.importEncryptedBackup=importEncryptedBackup;
window.restoreLocalSnapshot=restoreLocalSnapshot;
window.openVaultDialog=openVaultDialog;
window.closeVaultDialog=closeVaultDialog;
window.submitVaultDialog=submitVaultDialog;
window.confirmLocalRestore=confirmLocalRestore;
function requestPersistentStorage(){
    if(!window.RAFEEQ_STORAGE||!RAFEEQ_STORAGE.persistence())return showToast('المتصفح مش داعم للتخزين الدائم','info');
    RAFEEQ_STORAGE.requestPersistence().then(function(ok){
        showToast(ok?'✅ التخزين الدائم مفعّل':'المتصفح لم يمنح الإذن',ok?'success':'info');
        if(window.RAFEEQ_SYSTEM_HEALTH)RAFEEQ_SYSTEM_HEALTH.refresh();
    });
}
function openSystemHealth(){
    if(window.RAFEEQ_SYSTEM_HEALTH)return RAFEEQ_SYSTEM_HEALTH.open();
    showToast('وحدة صحة النظام غير متاحة','error');
}
function downloadHealthReport(){
    if(window.RAFEEQ_SYSTEM_HEALTH&&RAFEEQ_SYSTEM_HEALTH.download())showToast('✅ اتحمل تقرير التشخيص','success');
    else showToast('مفيش تقرير جاهز','info');
}
function notifySWUpdate(reg){
    window.__swUpdateReg=reg;
    var b=document.getElementById('sw-update-banner');if(b)b.classList.add('visible');
}
function applySWUpdate(){
    var reg=window.__swUpdateReg;if(!reg||!reg.waiting)return;
    window.__swUpdateRequested=true;
    reg.waiting.postMessage({type:'SKIP_WAITING'});
}
window.requestPersistentStorage=requestPersistentStorage;
window.openSystemHealth=openSystemHealth;
window.downloadHealthReport=downloadHealthReport;
window.applySWUpdate=applySWUpdate;
function importBackup(input){
    const file=input?.files?.[0]; if(!file)return;
    if(file.size>5*1024*1024)return showToast('الملف كبير جداً (الحد 5 ميجا)','error');
    const r=new FileReader();
    r.onload=e=>{
      try{
        const d=sanitizeBackup(JSON.parse(e.target.result));
        if(!d)throw new Error('bad format');
        if(d.kids)kids=d.kids;
        if(d.sessions)sessions=d.sessions;
        if(d.customWords)saveCustomWords(d.customWords);
        updateUI();showToast('تم ✅','success')
      }catch(err){showToast('خطأ في ملف النسخة الاحتياطية','error')}
      finally{input.value=''}
    };
    r.readAsText(file);
}

function humanError(e){
    var m=String((e&&e.message)||e||'');
    try{console.warn('[rafeeq]',m)}catch(_){}
    if(/Failed to fetch|NetworkError|Load failed|network|offline|fetch/i.test(m)) return 'مفيش اتصال بالإنترنت — جرب تاني.';
    if(/JWT|token|session|refresh|auth/i.test(m)) return 'الجلسة انتهت — سجّل دخول تاني.';
    if(/duplicate key|unique constraint/i.test(m)) return 'البيانات دي متسجلة بالفعل.';
    if(/permission|policy|row-level|RLS|not authorized|غير مصرح/i.test(m)) return 'مالكش صلاحية للعملية دي.';
    if(/does not exist|relation|schema cache|column .* does not/i.test(m)) return 'فيه إعداد ناقص على السيرفر — كلّم الدعم.';
    if(/Invalid login|invalid_credentials/i.test(m)) return 'الإيميل أو كلمة المرور غلط.';
    return 'تعذر إتمام العملية — جرب تاني.';
}
function showAuthError(msg){
    try{showToast('❌ '+msg,'error')}catch(e){}
    try{
        var b=document.getElementById('btn-auth');if(!b)return;
        var box=document.getElementById('auth-error');
        if(!box){box=document.createElement('div');box.id='auth-error';
            box.style.cssText='margin-top:10px;font-size:.85rem;color:#991B1B;background:#FEF2F2;border:1px solid #FCA5A5;border-radius:10px;padding:10px;text-align:center;line-height:1.8';
            b.parentElement.insertBefore(box,b);}
        box.textContent=msg;box.style.display='block';
    }catch(e){}
}
function num2(v){return String(v==null?'':v).replace(/[\u0660-\u0669]/g,function(d){return String('\u0660\u0661\u0662\u0663\u0664\u0665\u0666\u0667\u0668\u0669'.indexOf(d))});}
function fmtDay(iso){
    if(!iso) return '—';
    var d=new Date(iso); if(isNaN(d.getTime())) return String(iso);
    try{ return (typeof toArabicDigits==='function')?toArabicDigits(formatArDate(d)):formatArDate(d); }catch(e){ return String(iso); }
}
// المؤشر الكلي بيتكتب عربي-هندي زي باقي الشاشة
// منتقي التاريخ في المتصفح بيعرض أرقام لاتينية مهما عملنا — فبنكتب التاريخ المختار تحته بالعربي
function aisPeriodEcho(){
    try{
        [['ais-period-start','ais-period-start-ar'],['ais-period-end','ais-period-end-ar']].forEach(function(pair){
            var inp=document.getElementById(pair[0]), out=document.getElementById(pair[1]);
            if(!inp||!out)return;
            out.textContent = inp.value ? fmtDay(inp.value) : '';
        });
    }catch(e){}
}
function aisIndexAr(v){ return (typeof v==='number'&&isFinite(v)) ? (typeof toArabicDigits==='function'?toArabicDigits(v.toFixed(2)):v.toFixed(2)) + ' / ٣' : 'غير مقيس' }
function aisStatusLabel(st){
    return ({draft:'مسودة',partial:'جزئي',complete:'مكتمل',completed:'مكتمل',locked:'مقفول',signed:'معتمد'})[String(st||'').toLowerCase()]||'مسودة';
}
function retryCardHTML(title,actionExpr,sub){
    return '<div class="card text-center" style="padding:1.6rem"><div style="font-size:1.9rem;margin-bottom:.35rem">⚠️</div><div style="font-weight:800;margin-bottom:.35rem">'+title+'</div><div style="font-size:.85rem;color:var(--text-muted);margin-bottom:.9rem">'+(sub||'اتأكد من الاتصال بالإنترنت وجرب تاني.')+'</div><button class="btn btn-primary btn-sm" data-onclick="'+actionExpr+'"><i class="fa-solid fa-rotate-right"></i> حاول تاني</button></div>';
}
function emptyCardHTML(icon,title,sub,ctaLabel,actionExpr){
    return '<div class="empty-state"><i class="'+icon+'"></i><p style="font-weight:800;margin-bottom:.2rem">'+title+'</p>'+(sub?'<p style="font-size:.82rem;color:var(--text-muted);margin:0 0 .6rem">'+sub+'</p>':'')+(ctaLabel&&actionExpr?'<button class="btn btn-primary btn-sm" data-onclick="'+actionExpr+'">'+ctaLabel+'</button>':'')+'</div>';
}
function renderParentMessage(msg,withRetry){
    document.getElementById('parent-screen').classList.add('active');
    var extra=withRetry?'<button class="btn btn-primary btn-sm mt-2" data-onclick="retryParentPortal()"><i class="fa-solid fa-rotate-right"></i> حاول تاني</button>':'';
    document.getElementById('parent-content').innerHTML=`<div class="card text-center"><p style="margin:0 0 0.25rem;font-weight:700">${msg}</p>${extra}</div>`;
}
function cancelParentAccess(){
    try{closeModal('parent-access-modal')}catch(e){}
    try{if(window.location.hash.indexOf('#parent-')===0)history.replaceState(null,'',window.location.pathname)}catch(e){}
    exitParentPortal();
}
function clearVoiceSearch(){
    var el=document.getElementById('voice-search'); if(el){el.value='';}
    voiceListLimit=50; renderVoiceList();
}
function retryParentPortal(){
    if(activeParentToken) showParentPortal(activeParentToken);
}
// بوابة الأهل تعمل على نسخة مقيّدة من الجلسات دون إتلاف قائمة الأخصائي العامة.
let therapistSessionsBackup=null;
function restoreTherapistSessions(){
    if(therapistSessionsBackup){sessions=therapistSessionsBackup;therapistSessionsBackup=null}
}
function exitParentPortal(){
    document.getElementById('parent-screen')?.classList.remove('active');
    restoreTherapistSessions();
    navigateTo('home');
}
async function parentPortalFetch(token,pin){
    // وضع العرض: البوابة تشتغل ببيانات العرض المحلية بدل السيرفر
    if(currentUser&&currentUser.id==='demo-user'){
        const kid=(kids||[]).find(function(k){return String(k.parent_token||k.id)===String(token)});
        if(!kid) return {status:'not_found'};
        if(!pin) return {status:'pin_required'};
        if(String(pin)!==String(kid.parent_pin)) return {status:'bad_pin'};
        return {status:'ok',child:kid,sessions:(sessions||[]).filter(function(s){return s.child_id===kid.id})};
    }
    const {data,error}=await sb.rpc('parent_portal_get',{p_child_token:token,p_pin:pin||null});
    if(error) throw error;
    return data||{status:'not_found'};
}
async function handleParentResult(token,r){
    r = r || {status:'not_found'};
    if(r.status==='ok'){
        closeModal('parent-access-modal');
        await loadParentContent(r.child,r.sessions||[]);
        return;
    }
    if(r.status==='pin_required'){
        pendingParentToken=token;
        const inp=document.getElementById('parent-pin-input'); if(inp) inp.value='';
        document.getElementById('parent-access-modal').classList.add('active');
        return;
    }
    if(r.status==='bad_pin'){
        pendingParentToken=token;
        document.getElementById('parent-access-modal').classList.add('active');
        const left=Number(r.attempts_left);
        if(Number.isFinite(left)&&left>0){
            showToast(`الكود مش صح — فاضل ${toArabicDigits(left)} ${left===1?'محاولة':'محاولات'} قبل ما نقفل البوابة ١٥ دقيقة`,'error');
        }else if(Number.isFinite(left)&&left<=0){
            showToast('الكود مش صح — البوابة اتقفلت ١٥ دقيقة','error');
        }else{
            showToast('الكود مش صح — جرّب تاني','error');
        }
        return;
    }
    if(r.status==='locked'){
        closeModal('parent-access-modal');
        const secs=Number(r.retry_after_sec);
        const mins=Number.isFinite(secs)&&secs>0?Math.max(1,Math.ceil(secs/60)):15;
        // القفل على السيرفر؛ بنحتفظ بيه محلياً كمان عشان الشاشة تقول الوقت الصح لو حاول تاني بسرعة
        parentPinAttempts[token]={count:PARENT_MAX_ATTEMPTS,since:Date.now(),lockedUntil:Date.now()+mins*60000};
        renderParentMessage(`البوابة مقفولة مؤقتاً بعد ${toArabicDigits(PARENT_MAX_ATTEMPTS)} محاولات غلط. جرّب تاني بعد ${toArabicDigits(mins)} دقيقة، أو اطلب من الأخصائي كود جديد.`);
        return;
    }
    if(r.status==='expired'){
        closeModal('parent-access-modal');
        try{delete parentPinCache[token]}catch(e){}
        return renderParentMessage('الرابط ده انتهت صلاحيته. اطلب رابط جديد من الأخصائي.');
    }
    if(r.status==='revoked'){
        closeModal('parent-access-modal');
        try{delete parentPinCache[token]}catch(e){}
        return renderParentMessage('الرابط ده اتوقف. اطلب رابط جديد من الأخصائي.');
    }
    // not_found وأي حالة غير معروفة
    closeModal('parent-access-modal');
    renderParentMessage('الرابط ده مش صالح. اتأكد إنك فتحت آخر رابط وصلك من الأخصائي.');
}

async function showParentPortal(token){
    try{
        const locked=parentLockRemaining(token);
        if(locked)return renderParentMessage(`تم إيقاف المحاولات مؤقتاً. حاول بعد ${Math.ceil(locked/60000)} دقيقة.`);
        const saved=parentPinCache[token]||null;
        activeParentToken=token;activeParentPin=saved;
        const r=await parentPortalFetch(token,saved);
        if(saved&&r.status!=='ok')delete parentPinCache[token];
        await handleParentResult(token,r.status==='bad_pin'&&saved?{status:'pin_required'}:r);
    }catch(e){
        console.error(e);
        renderParentMessage('تعذر تحميل بيانات الطفل. اتأكد من الاتصال وجرب تاني.',true);
    }
}
async function verifyParentPin(){
    const input=document.getElementById('parent-pin-input');
    const pin=stripTags(input.value).slice(0,10);
    const token=pendingParentToken;
    if(!token)return;
    if(!/^\d{6}$/.test(pin))return showToast('الكود ٦ أرقام','error');
    const locked=parentLockRemaining(token);
    if(locked)return showToast(`البوابة مقفولة — جرّب بعد ${toArabicDigits(Math.max(1,Math.ceil(locked/60000)))} دقيقة`,'error');
    activeParentToken=token;activeParentPin=pin;
    try{
        const r=await parentPortalFetch(token,pin);
        input.value='';
        if(r.status==='ok'){
            delete parentPinAttempts[token];
            parentPinCache[token]=pin;
        }
        await handleParentResult(token,r);
    }catch(e){
        console.error(e);
        showToast('تعذر الاتصال — اتأكد من النت وجرّب تاني','error');
    }
}
async function loadParentContent(c,sessArg){
    document.getElementById('parent-screen').classList.add('active');
    const sess=Array.isArray(sessArg)?sessArg:[];
    if(!therapistSessionsBackup)therapistSessionsBackup=sessions;
    sessions=sess;
    const avg=sess.length?Math.round(sess.reduce((a,b)=>a+((b.independent_count||0)/Math.max(1,b.total_attempts)*100),0)/sess.length):0;
    const last3=sess.slice(0,3);
    const mastery=getMasteryStatus(c.id,c.current_goal?.replace('/','').replace('/','')||'س','word_first');
    const sessionsHtml=last3.length?last3.map(x=>{const d=x.created_at?fmtDay(x.created_at):'—';const p=Math.round(((x.independent_count||0)/Math.max(1,x.total_attempts))*100);return`<div style="padding:10px;background:#fff;border-radius:10px;margin-bottom:8px;border-right:3px solid ${p>=80?'var(--secondary)':'var(--accent)'}"><div style="display:flex;justify-content:space-between"><div><strong style="font-size:0.85rem">/${escapeHTML(x.target_sound)||'—'}/</strong><div style="font-size:0.7rem;color:var(--text-muted)">${d}</div></div><div style="font-weight:800;color:${p>=80?'var(--secondary)':'var(--accent)'}">${p}%</div></div></div>`}).join(''):'<p style="font-size:0.85rem;color:var(--text-muted);text-align:center;padding:1rem">لا توجد جلسات بعد</p>';
    const homeworkTarget=c.current_goal||'صوت /س/';
    document.getElementById('parent-content').innerHTML=`
        <div class="parent-section text-center"><h2 style="margin:0 0 0.5rem">${escapeHTML(c.name)}</h2><p style="margin:0;font-size:0.85rem">${c.age?yearsAr(c.age):'—'}</p></div>
        <div class="parent-section text-center" style="border:2px solid var(--primary)"><div style="font-size:2.8rem;font-weight:800;color:var(--primary)">${avg}%</div><p style="margin:0">متوسط الصح المستقل</p><p style="font-size:0.75rem;color:var(--text-muted);margin:0">${sessionsAr(sess.length)}</p></div>
        <div class="parent-section" style="background:#F0FDFA;border-right:4px solid var(--primary)"><h4 style="margin:0 0 0.5rem;color:var(--primary)"><i class="fa-solid fa-circle-info"></i> آخر جلسة ببساطة</h4><p id="parent-last-session-sentence" style="margin:0;font-size:0.9rem;line-height:1.9">${(function(){try{var l=sess[0];if(!l)return 'لسه مفيش جلسة مسجّلة لطفلك.';var tgt=(l.target_sound?('/'+l.target_sound+'/'):'هدف الجلسة')+(typeof levelLabel==='function'&&levelLabel(l.target_position)?(' في '+levelLabel(l.target_position)):'');return parentSentenceAr({targetLabel:tgt,total:l.total_attempts,indep:l.independent_count,prompted:l.prompted_count,durationSec:l.actual_duration_sec||0})}catch(e){return 'لسه مفيش جلسة مسجّلة لطفلك.'}})()}</p></div>
        <div class="parent-section"><h4 style="margin:0 0 0.75rem;color:var(--primary)"><i class="fa-solid fa-trophy"></i> الإتقان</h4><div style="display:flex;justify-content:space-between;margin-bottom:0.5rem"><span style="font-weight:700">${escapeHTML(homeworkTarget)}</span><span>${mastery.status}</span></div><div class="mastery-bar"><div class="mastery-fill" style="width:${mastery.pct}%"></div></div><p style="font-size:0.75rem;color:var(--text-muted);margin-top:0.5rem">${mastery.mastered?'✅ متقن':'محتاج تدريب'}</p></div>
        <div class="parent-section" style="background:#fef9c3;border-right:4px solid var(--accent)"><h4 style="margin:0 0 0.75rem;color:#854d0e"><i class="fa-solid fa-book"></i> الواجب المنزلي</h4><p style="margin:0 0 0.5rem;font-size:0.85rem">تدرب مع طفلك يومياً على:</p><div style="display:flex;gap:8px;flex-wrap:wrap"><span style="background:#fff;padding:6px 12px;border-radius:20px;font-weight:700;font-size:0.85rem">${homeworkTarget}</span><span style="background:#fff;padding:6px 12px;border-radius:20px;font-weight:700;font-size:0.85rem">5 دقائق × 3 مرات</span></div><p style="margin:0.75rem 0 0;font-size:0.75rem;color:var(--text-muted)">💡 شجع طفلك على النطق الصحيح بابتسامة</p></div>
        <div class="parent-section"><h4 style="margin:0 0 0.75rem;color:var(--primary)"><i class="fa-solid fa-clock-rotate-left"></i> آخر الجلسات</h4>${sessionsHtml}</div>
        <div class="parent-section" style="background:#f0fdf4;border-right:4px solid var(--secondary)"><h4 style="margin:0 0 0.5rem;color:#166534"><i class="fa-solid fa-check-circle"></i> نصائح للأهل</h4><ul style="margin:0;padding-right:1rem;font-size:0.85rem;color:var(--text-secondary)"><li>خصص 10 دقايق يومياً للتدريب</li><li>كافئ طفلك على أي محاولة صحيحة</li><li>متبدلش كلامه، قوله الصح بلطف</li></ul></div>
        <div class="parent-section" style="border-right:4px solid var(--primary)"><h4 style="margin:0 0 0.75rem;color:var(--primary)"><i class="fa-solid fa-chart-line"></i> 🏛️ مؤشر الدمج (AIS)</h4><div id="parent-ais" style="font-size:0.8rem;color:var(--text-muted)">جاري التحميل...</div></div>`;
    loadParentAIS();
}

async function loadParentAIS(){
    const box=document.getElementById('parent-ais');
    if(!box)return;
    if(typeof AIS==='undefined'){box.textContent='مؤشر الدمج غير محمّل.';return}
    if(!activeParentToken){box.textContent='افتح البوابة برابط الطفل أولاً.';return}
    if(currentUser&&currentUser.id==='demo-user'){
        var demoRows=[];try{demoRows=(JSON.parse(localStorage.getItem('rafeeq_demo_ais')||'[]')).filter(function(r){return String(r.child_id)===String((kids||[]).filter(function(k){return String(k.parent_token||k.id)===String(activeParentToken)})[0]?.id)})}catch(e){demoRows=[]}
        if(!demoRows.length){box.innerHTML='<div style="background:#f8fafc;padding:8px;border-radius:8px">لا توجد قياسات دمج بعد — أول قياس هو نقطة البداية.</div>';return}
        renderParentAISRows(box,demoRows);return;
    }
    try{
        if(!sb)throw new Error('Supabase غير متصل');
        const {data,error}=await sb.rpc('ais_parent_get',{p_child_token:activeParentToken,p_pin:activeParentPin});
        if(error)throw error;
        if(!data||data.status!=='ok'){
            const msg=data?.status==='locked'?'محاولات كثيرة — حاول بعد 15 دقيقة.':(data?.status==='pin_required'?'مطلوب PIN بوابة الأهل لعرض المؤشر.':'تعذر الوصول لبيانات المؤشر.');
            box.innerHTML=`<div style="background:#fef2f2;color:#991b1b;padding:8px;border-radius:8px">${escapeHTML(msg)}</div>`;
            return;
        }
        const rows=Array.isArray(data.assessments)?data.assessments:[];
        if(!rows.length){box.innerHTML='<div style="background:#f8fafc;padding:8px;border-radius:8px">لا توجد قياسات دمج بعد — أول قياس هو نقطة البداية.</div>';return}
        renderParentAISRows(box,rows);
    }catch(e){
        console.error(e);
        const missing=/ais_parent_get|does not exist|function|schema cache/i.test(String(e.message||''));
        box.innerHTML=missing?'<div style="background:#fef2f2;color:#991b1b;padding:8px;border-radius:8px">'+escapeHTML('خدمة المؤشر لسه مش متفعّلة على السيرفر.')+'</div>':'<div style="background:#fef2f2;color:#991b1b;padding:8px;border-radius:8px">'+escapeHTML('تعذر تحميل المؤشر.')+' <button class="btn btn-sm btn-outline" style="margin-top:6px" data-onclick="loadParentAIS()">حاول تاني</button></div>';
    }
}
function renderParentAISRows(box,rows){
        const v=AIS.formatForParent(rows[0],rows);
        const domains=v.domains.map(d=>`<div style="background:#fff;padding:6px;border-radius:8px;font-size:0.75rem">${d.icon} ${escapeHTML(d.label)}: <b>${d.measured?d.score.toFixed(2):'غير مقيس'}</b></div>`).join('');
        const statusBadge=v.declined?'🚫 غير مقيس (رفض الطفل)':(v.status==='partial'?'◐ جزئي':'✅ مكتمل');
        const history=rows.slice(0,3).map(r=>{const rv=AIS.formatForParent(r,rows);return`<div style="font-size:0.72rem;color:var(--text-muted);padding:4px 0;border-top:1px solid var(--border)">${escapeHTML(fmtDay(r.period_start))} → ${escapeHTML(fmtDay(r.period_end))} • ${rv.declined?'غير مقيس':(typeof rv.overall==='number'?aisIndexAr(rv.overall):'—')}</div>`}).join('');
        box.innerHTML=`<div style="background:#f0fdfa;border-right:3px solid var(--primary);padding:8px;border-radius:8px;margin-bottom:8px">
            <div style="font-size:0.72rem;color:var(--text-muted)">${escapeHTML(v.period)}</div>
            <div style="font-weight:800;color:var(--primary);margin:2px 0">${statusBadge}</div>
            ${v.declined?'':`<div style="display:grid;grid-template-columns:1fr 1fr;gap:5px;margin-top:6px">${domains}</div><div style="font-weight:800;margin-top:6px">المؤشر: ${typeof v.overall==='number'?v.overall.toFixed(2)+' / 3':'غير مقيس'}</div>`}
            <div style="font-size:0.75rem;color:var(--accent);font-weight:700;margin-top:6px">${escapeHTML(v.trend)}</div>
            <p style="font-size:0.7rem;color:var(--text-muted);margin:6px 0 0">${escapeHTML(v.note)}</p>
        </div>${history}`;
}

// ============ HISTORY & PROGRESS ============

// ===== مدخل بوابة الأهل داخل شاشة الطفل نفسها (مش أيقونة مشاركة بس) =====
function renderParentPortalEntry(hostId,kid){
    const host=document.getElementById(hostId);if(!host)return;
    if(!kid){host.innerHTML='';return}
    host.innerHTML=`<div class="card" style="margin:0 0 12px;border-right:4px solid var(--primary)">
      <div style="display:flex;align-items:center;gap:10px;margin-bottom:8px">
        <div style="width:38px;height:38px;border-radius:12px;background:#E0F2FE;color:var(--primary);display:flex;align-items:center;justify-content:center;font-size:1.05rem"><i class="fa-solid fa-user-shield"></i></div>
        <div style="flex:1">
          <div style="font-weight:800;font-size:.95rem;color:var(--ink)">بوابة الأهل — ${escapeHTML(kid.name)}</div>
          <div style="font-size:.74rem;color:var(--ink-3);font-weight:700;line-height:1.6">ولي الأمر يفتح رابط المتابعة بكود الدخول ويشوف التقدم والجلسات</div>
        </div>
      </div>
      <button class="btn btn-primary w-full" data-onclick="shareParentLink('${kid.id}')" style="min-height:44px"><i class="fa-solid fa-up-right-from-square"></i> افتح رابط بوابة الأهل</button>
      <button class="btn btn-ghost w-full mt-2" data-onclick="openParentPinFor('${kid.id}')" style="font-size:.78rem;min-height:38px"><i class="fa-solid fa-key"></i> عرض كود الدخول (PIN)</button>
    </div>`;
    if(window.cspBridge)try{window.cspBridge.scan(host)}catch(e){}
}
function openParentPinFor(id){
    const kid=(kids||[]).find(k=>k.id===id);if(!kid)return;
    const pin=String(kid.parent_pin||'');
    if(/^\d{6}$/.test(pin)){ showParentPin(pin); return }
    // الكود متخزن مشفّر على السيرفر، فمش بنقدر نعرضه — بنقول ده بصراحة ونعرض توليد كود جديد.
    const box=document.getElementById('parent-pin-value');
    if(box){ box.textContent='—'; box.style.letterSpacing='normal'; box.style.fontSize='.85rem'; box.textContent='الكود متخزن مشفّر على السيرفر، فمش ممكن يتعرض تاني. لو ولي الأمر مش معاه، ولّد كود جديد.' }
    const btn=document.getElementById('parent-pin-rotate-btn');
    if(btn){ btn.classList.remove('hidden'); btn.setAttribute('data-onclick',"closeModal('parent-pin-modal');rotateParentPin('"+kid.id+"')") }
    openModal('parent-pin-modal');
}

function openKidHistory(id){const kid=kids.find(k=>k.id===id);if(!kid)return;const ht=document.getElementById('history-title');if(ht)ht.innerHTML=`<i class="fa-solid fa-clock-rotate-left text-primary"></i> سجل ${escapeHTML(kid.name)}`;try{renderParentPortalEntry('history-parent-entry',kid)}catch(e){};navigateTo('history');renderHistory(id)}
function renderHistory(id){const c=document.getElementById('history-list');if(!c)return;let f=id?sessions.filter(s=>s.child_id===id):sessions;if(f.length===0){c.innerHTML='<div class="card text-center" style="padding:2rem"><p>لا يوجد جلسات</p></div>';return}c.innerHTML=f.map((s,i)=>{const d=s.created_at?formatArDate(new Date(s.created_at)):'—';const p=Math.round(((s.independent_count||0)/Math.max(1,s.total_attempts))*100);return`<div class="card" style="border-right:4px solid ${p>=80?'var(--secondary)':'var(--accent)'}"><div class="flex justify-between mb-2"><div><strong>${escapeHTML(s.child_name)||'—'} • /${s.target_sound||''}/</strong><br><span style="font-size:0.75rem;color:var(--text-muted)">${d}</span></div><div style="text-align:left"><div style="font-weight:800;color:${p>=80?'var(--secondary)':'var(--accent)'}">${p}%</div></div></div></div>`}).join('')}
function openProgressReport(id){const kid=kids.find(k=>k.id===id);if(!kid)return;const ks=sessions.filter(s=>s.child_id===id);const c=document.getElementById('progress-report-content');if(!c)return;if(ks.length===0){c.innerHTML=`<div class="card text-center"><h3>${escapeHTML(kid.name)}</h3><p>لا يوجد جلسات</p></div>`;try{renderParentPortalEntry('progress-parent-entry',kid)}catch(e){};navigateTo('progress');return}const avg=Math.round(ks.reduce((a,b)=>a+((b.independent_count||0)/Math.max(1,b.total_attempts)*100),0)/ks.length);c.innerHTML=`<div class="card text-center"><h2>${escapeHTML(kid.name)}</h2><p>${kid.age||'—'} سنة</p></div><div class="card text-center" style="border:2px solid var(--primary)"><div style="font-size:3rem;font-weight:800;color:var(--primary)">${avg}%</div><p>متوسط الدقة</p><p style="font-size:0.85rem;color:var(--text-muted)">${ks.length} جلسة</p></div><button class="btn btn-outline w-full" data-onclick="exportProgressPDF()"><i class="fa-solid fa-file-pdf text-danger"></i> PDF</button>`;try{renderParentPortalEntry('progress-parent-entry',kid)}catch(e){};navigateTo('progress')}
function exportProgressPDF(){if(typeof html2pdf==='undefined')return showToast('المكتبة مش محملة','error');html2pdf().set({margin:10,filename:`Progress_${Date.now()}.pdf`}).from(document.getElementById('progress-report-content')).save()}

// ============ TOOLS ============
async function openSessionPlanner(){
    openModal('planner-modal');
    const c=document.getElementById('planner-content');if(!c)return;
    fillClinicalKidSelect('plan-kid-select');
    c.innerHTML=`<div class="card" style="background:#f0f9ff"><h4>خطة جديدة</h4>
      <div class="input-group mt-2"><label class="input-label">الطفل</label><select id="plan-kid-select" class="form-control"></select></div>
      <div class="input-group"><label class="input-label">هدف الجلسة</label><input type="text" id="plan-goal" class="form-control" placeholder="مثال: نطق /س/"></div>
      <div class="input-group"><label class="input-label">الأنشطة</label><textarea id="plan-activities" class="form-control" rows="2"></textarea></div>
      <div class="input-group"><label class="input-label">التلميحات</label><select id="plan-hints" class="form-control"><option value="visual">بصري</option><option value="verbal">لفظي</option><option value="tactile">لمسي</option><option value="full">كامل</option></select></div>
      <button class="btn btn-primary w-full" data-onclick="saveSessionPlan()">حفظ الخطة</button></div>
      <h4 style="margin-top:1rem">الخطط المحفوظة</h4><div id="plans-list"><p style="text-align:center;color:var(--text-muted);font-size:0.85rem">بيتم التحميل…</p></div>`;
    fillClinicalKidSelect('plan-kid-select');
    const sel=document.getElementById('plan-kid-select');
    if(sel)sel.addEventListener('change',renderSessionPlans);
    await renderSessionPlans();
}
async function renderSessionPlans(){
    const host=document.getElementById('plans-list');if(!host)return;
    const kidId=document.getElementById('plan-kid-select')?.value||'';
    let rows=[];
    if(typeof CS!=='undefined'&&CS.signedIn()){
        const r=await CS.listPlans(kidId);rows=r.rows||[];
        if(r.error){host.innerHTML='<p style="text-align:center;color:var(--danger);font-size:.82rem">تعذر تحميل الخطط: '+escapeHTML(r.error)+'</p>';return}
    }else{
        if(typeof CS!=='undefined')rows=CS.localItems('plan',kidId);
        if(!rows.length){try{rows=(JSON.parse(localStorage.getItem('rafeeq_plans')||'[]')).map((p,i)=>({id:'local-'+i,goal:p.goal,activities:p.activities}))}catch(e){rows=[]}}
    }
    host.innerHTML = rows.length ? rows.map(p=>`<div class="card" style="border-right:4px solid var(--primary);padding:0.75rem"><div style="font-weight:700">${escapeHTML(p.goal||'')}</div><div style="font-size:0.75rem;color:var(--text-muted)">${escapeHTML(p.activities||'')||'—'}</div><button class="btn btn-sm btn-outline mt-2" data-onclick="deleteSessionPlan('${p.id}')" style="color:var(--danger)">حذف</button></div>`).join('') : '<p style="text-align:center;color:var(--text-muted);font-size:0.85rem">لا توجد خطط</p>';
}
async function saveSessionPlan(){
    const goal=document.getElementById('plan-goal').value.trim();if(!goal)return showToast('أدخل الهدف','error');
    const activities=document.getElementById('plan-activities').value.trim();
    const hints=document.getElementById('plan-hints').value;
    const kidId=document.getElementById('plan-kid-select')?.value||'';
    if(!kidId)return showToast('اختر الطفل الأول','error');
    let res={ok:true,local:true};
    if(typeof CS!=='undefined')res=await CS.addPlan(kidId,goal,activities,hints);
    if(!res||!res.ok)return showToast('مش قادر أحفظ الخطة — جرّب تاني','error');
    await renderSessionPlans();
    showToast(res.local?'⚠️ الخطة محفوظة على الجهاز — هتترفع لما الشبكة ترجع':'✅ تم الحفظ','success');
    if(res.local&&typeof CS!=='undefined')CS.renderSyncBadge();
}
async function deleteSessionPlan(id){
    if(typeof CS!=='undefined'&&CS.signedIn()&&id&&String(id).indexOf('local-')!==0){
        const r=await CS.deletePlan(id);
        if(!r.ok)return showToast('تعذر الحذف من السيرفر','error');
    }else{
        try{const saved=JSON.parse(localStorage.getItem('rafeeq_plans')||'[]');const i=Number(String(id).replace('local-',''));if(!isNaN(i)){saved.splice(i,1);localStorage.setItem('rafeeq_plans',JSON.stringify(saved))}}catch(e){}
    }
    await renderSessionPlans();
}

function startRewardSystem(){rewardCount=parseInt(localStorage.getItem('rafeeq_rewards')||'0');document.getElementById('reward-count').innerText=rewardCount;updateRewardVisual();openModal('reward-modal')}
function addReward(){rewardCount++;localStorage.setItem('rafeeq_rewards',rewardCount);document.getElementById('reward-count').innerText=rewardCount;updateRewardVisual();playSound('success');confetti({particleCount:30})}
function resetRewards(){if(!confirm('تصفير النجوم؟'))return;rewardCount=0;localStorage.setItem('rafeeq_rewards',0);document.getElementById('reward-count').innerText=0;updateRewardVisual()}
function updateRewardVisual(){const el=document.getElementById('reward-visual');if(!el)return;let s='';for(let i=0;i<Math.min(rewardCount,20);i++)s+='⭐';el.innerHTML=s||'✨'}

function startSessionTimer(){sessionTimerToolSeconds=0;sessionTimerToolRunning=false;updateSessionTimerDisplay();document.getElementById('session-timer-btn').innerText='ابدأ';openModal('session-timer-modal')}
function toggleSessionTimerTool(){const b=document.getElementById('session-timer-btn');if(sessionTimerToolRunning){clearInterval(sessionTimerToolInterval);sessionTimerToolRunning=false;b.innerText='استئناف'}else{sessionTimerToolInterval=setInterval(()=>{sessionTimerToolSeconds++;updateSessionTimerDisplay()},1000);sessionTimerToolRunning=true;b.innerText='إيقاف'}}
function resetSessionTimerTool(){clearInterval(sessionTimerToolInterval);sessionTimerToolRunning=false;sessionTimerToolSeconds=0;updateSessionTimerDisplay();document.getElementById('session-timer-btn').innerText='ابدأ'}
function updateSessionTimerDisplay(){const m=String(Math.floor(sessionTimerToolSeconds/60)).padStart(2,'0'),s=String(sessionTimerToolSeconds%60).padStart(2,'0');const el=document.getElementById('session-timer-display');if(el)el.innerText=`${m}:${s}`}

async function openMirrorTool(){try{openModal('mirror-modal');mirrorStream=await navigator.mediaDevices.getUserMedia({video:true,audio:false});document.getElementById('mirror-video').srcObject=mirrorStream;}catch(e){showToast('الكاميرا غير متاحة','error');closeMirror()}}
function closeMirror(){if(mirrorStream){mirrorStream.getTracks().forEach(t=>t.stop());mirrorStream=null}closeModal('mirror-modal')}

function openBreathingExercise(){openModal('breathing-modal');document.getElementById('breathing-step').innerText='استعد';document.getElementById('breathing-count').innerText='4';document.getElementById('breathing-circle').style.transform='scale(0.7)'}
function startBreathingCycle(){let step=0;const steps=[{name:'شهيق',count:4,scale:1.2},{name:'احبس',count:4,scale:1.2},{name:'زفير',count:4,scale:0.7},{name:'احبس',count:4,scale:0.7}];function runStep(){if(step>=steps.length*3){showToast('✅ خلصت التمرين!','success');closeBreathing();return}const s=steps[step%steps.length];document.getElementById('breathing-step').innerText=s.name;document.getElementById('breathing-circle').style.transform=`scale(${s.scale})`;let cnt=s.count;document.getElementById('breathing-count').innerText=cnt;clearInterval(breathingInterval);breathingInterval=setInterval(()=>{cnt--;document.getElementById('breathing-count').innerText=cnt;if(cnt<=0){clearInterval(breathingInterval);step++;setTimeout(runStep,300)}},1000)}runStep()}
function closeBreathing(){clearInterval(breathingInterval);clearTimeout(breathingTimeout);closeModal('breathing-modal')}

function openOralMotor(){openModal('oral-motor-modal');const c=document.getElementById('oral-motor-content');if(!c)return;c.innerHTML='<div class="card" style="background:#FEF9C3;border-right:4px solid var(--accent);font-size:0.78rem;color:#78350F;margin-bottom:10px">تمارين إحماء ووعي فقط، وليست بروتوكولاً لعلاج ضعف العضلات الفموية. استخدمها تهيئة للطفل قبل التدريب على الأصوات.</div>'+ORAL_MOTOR_EXERCISES.map(e=>`<div class="card" style="border-right:4px solid var(--accent);padding:0.75rem;cursor:pointer" data-onclick="playSound('success');showToast('${e.name}','success')"><div style="display:flex;align-items:center;gap:12px"><span style="font-size:2rem">${e.icon}</span><div><div style="font-weight:700">${e.name}</div><div style="font-size:0.8rem;color:var(--text-muted)">${e.desc}</div><div style="font-size:0.7rem;color:var(--accent);font-weight:700;margin-top:4px">${e.duration}</div></div></div></div>`).join('')}
function closeOralMotor(){closeModal('oral-motor-modal')}

async function openSoundMeter(){openModal('sound-meter-modal')}
async function startSoundMeter(){
    try{
        if(soundMeterStream){soundMeterStream.getTracks().forEach(t=>t.stop())}
        if(soundMeterCtx){ try{ soundMeterCtx.close() }catch(e){} soundMeterCtx = null; }
        soundMeterStream = await navigator.mediaDevices.getUserMedia({audio:true});
        const ctx = new (window.AudioContext||window.webkitAudioContext)();
        soundMeterCtx = ctx;
        const src = ctx.createMediaStreamSource(soundMeterStream);
        const analyser = ctx.createAnalyser();
        analyser.fftSize = 256;
        src.connect(analyser);
        const data = new Uint8Array(analyser.frequencyBinCount);
        clearInterval(soundMeterInterval);
        soundMeterInterval = setInterval(()=>{
            analyser.getByteFrequencyData(data);
            const avg = data.reduce((a,b)=>a+b,0)/data.length;
            const pct = Math.min(100, Math.round(avg/255*100));
            document.getElementById('sound-level-bar').style.width = pct+'%';
            document.getElementById('sound-db').innerText = pct+'%';
        },100);
        showToast('🎤 بيتكلم...','info');
    }catch(e){showToast('الميكروفون غير متاح','error')}
}
function closeSoundMeter(){
    if(soundMeterStream){soundMeterStream.getTracks().forEach(t=>t.stop());soundMeterStream=null}
    if(soundMeterCtx){ try{ soundMeterCtx.close() }catch(e){} soundMeterCtx = null; }
    clearInterval(soundMeterInterval);
    closeModal('sound-meter-modal');
}

function openBaselineAssessment(){
    openModal('baseline-modal');const c=document.getElementById('baseline-content');
    if(!c)return;
    if(kids.length===0){c.innerHTML='<p>أضف طفل أول</p>';return}
    c.innerHTML=`<div class="card" style="background:#FEF9C3;border-right:4px solid var(--accent);font-size:0.8rem;color:#78350F;margin-bottom:10px">هذا رقم تقديري يدوي، يُحفظ كـ «تقدير» ويُستبعد من كل التحليلات والرسوم البيانية. لا يعادل قياساً معيارياً.</div>
    <div class="input-group"><label class="input-label">الطفل</label><select id="baseline-kid" class="form-control">${kids.map(k=>`<option value="${k.id}">${escapeHTML(k.name)}</option>`).join('')}</select></div>
    <div class="input-group"><label class="input-label">الصوت</label><input type="text" id="baseline-sound" class="form-control" placeholder="س"></div>
    <div class="input-group"><label class="input-label">عدد المحاولات الفعلي</label><input type="number" id="baseline-trials" class="form-control" value="20" min="1" max="500"></div>
    <div class="input-group"><label class="input-label">عدد الاستجابات الصحيحة</label><input type="number" id="baseline-correct" class="form-control" value="0" min="0"></div>
    <button class="btn btn-primary w-full" data-onclick="saveBaseline()">حفظ كتقدير أولي</button>`;
}
async function saveBaseline(){
    const kidId=document.getElementById('baseline-kid').value;
    const sound=stripTags(document.getElementById('baseline-sound').value).trim().slice(0,20);
    const total=parseInt(document.getElementById('baseline-trials').value);
    const correct=parseInt(document.getElementById('baseline-correct').value);
    if(!sound)return showToast('أدخل الصوت','error');
    if(!Number.isFinite(total)||total<1||total>500)return showToast('عدد المحاولات لازم بين 1 و 500','error');
    if(!Number.isFinite(correct)||correct<0||correct>total)return showToast('عدد الصحيح لازم بين 0 و عدد المحاولات','error');
    const pct=Math.round(correct*100/total);
    const kid=kids.find(k=>k.id===kidId);
    const data={therapist_id:currentUser.id,child_id:kidId,child_name:kid?.name||'—',target_sound:sound,target_position:'baseline',position:'baseline',total_attempts:total,correct_count:correct,independent_count:correct,prompted_count:total-correct,accuracy_percentage:pct,weighted_score:pct,independent_pct:pct,protocol:'baseline',notes:'تقدير يدوي قبل التدريب — مستبعد من التحليلات',source:'baseline',is_estimate:true,clinic_id:userProfile?.clinic_id||null,counts:{independent:correct,prompted:total-correct}};
    if(currentUser.id!=='demo-user'){
        try{await submitSessionRecord(data);await loadSessions()}
        catch(e){console.error(e);return showToast(humanError(e),'error')}
    }
    showToast('✅ تم حفظ التقدير الأولي (مستبعد من التحليلات)','success');
    closeModal('baseline-modal');updateUI();
}

async function openGeneralizationTracker(){
    openModal('generalization-modal');
    const c=document.getElementById('generalization-content');if(!c)return;
    if(!kids||kids.length===0){c.innerHTML='<p>أضف طفل أول</p>';return}
    c.innerHTML=`<div class="input-group"><label class="input-label">الطفل</label><select id="gen-kid" class="form-control" data-onchange="renderGeneralizationRows()">${kids.map(k=>`<option value="${k.id}">${escapeHTML(k.name)}</option>`).join('')}</select></div>
      <div class="card"><h4>سجل التعميم</h4><div id="gen-rows"><p style="font-size:.82rem;color:var(--text-muted)">بيتم التحميل…</p></div>
      <p style="font-size:.72rem;color:var(--text-muted);margin:8px 0 0">التعميم بيتسجل لكل بيئة على حدة، ولو سجلت نفس البيئة تاني بيتحدّث مش بيتكرر.</p></div>`;
    await renderGeneralizationRows();
}
async function renderGeneralizationRows(){
    const host=document.getElementById('gen-rows');if(!host)return;
    const kidId=document.getElementById('gen-kid')?.value||'';
    let gen={};
    if(typeof CS!=='undefined'&&CS.signedIn()) gen=await CS.getGeneralization(kidId);
    else { try{const all=JSON.parse(localStorage.getItem('rafeeq_generalization')||'{}');gen=all[kidId]||{}}catch(e){gen={}} }
    const labels={home:'🏠 في البيت',school:'🏫 في المدرسة',clinic:'🏥 في العيادة'};
    host.innerHTML=['home','school','clinic'].map(env=>{
        const cur=gen[env]||'';
        const opt=(v,t)=>`<option value="${v}"${cur===v?' selected':''}>${t}</option>`;
        return `<div style="margin-top:0.75rem"><label class="input-label">${labels[env]}</label>
          <select class="form-control" data-onchange="saveGeneralization('${env}',this.value)">
            <option value=""${cur?'':' selected'}>-- اختر --</option>${opt('yes','✅ بيستخدمها')}${opt('sometimes','⚠️ أحياناً')}${opt('no','❌ لسه')}
          </select></div>`;
    }).join('');
}
async function saveGeneralization(env,val){
    if(!val)return;
    const kidId=document.getElementById('gen-kid')?.value||'';
    if(!kidId)return showToast('اختر الطفل','error');
    let res={ok:true,local:true};
    if(typeof CS!=='undefined')res=await CS.setGeneralization(kidId,env,val);
    if(!res||!res.ok)return showToast('مش قادر أحفظ — جرّب تاني','error');
    if(res.local){showToast('⚠️ محفوظ على الجهاز — هيترفع لما الشبكة ترجع','info');if(typeof CS!=='undefined')CS.renderSyncBadge()}
    else showToast('✅ تم الحفظ','success');
}

function openAdvancedProgressReport(){openModal('advanced-progress-modal');const c=document.getElementById('advanced-progress-content');if(!c)return;if(kids.length===0){c.innerHTML='<p>أضف طفل أول</p>';return}c.innerHTML=`<div class="input-group"><label class="input-label">الطفل</label><select id="adv-kid" class="form-control" data-onchange="renderAdvancedReport()">${kids.map(k=>`<option value="${k.id}">${escapeHTML(k.name)}</option>`).join('')}</select></div><div id="adv-report-body"></div>`;renderAdvancedReport()}
function renderAdvancedReport(){
    const kidId=document.getElementById('adv-kid')?.value;
    const body=document.getElementById('adv-report-body');
    if(!kidId||!body)return;
    const all=sessions.filter(s=>s.child_id===kidId);
    if(all.length===0){body.innerHTML='<p style="text-align:center;color:var(--text-muted);padding:2rem">لا توجد جلسات</p>';return}
    // استبعاد التقديرات اليدوية والتقييمات الأولية، وترتيب زمني صريح قبل حساب التحسن.
    const ts=s=>{const d=new Date(s.completed_at||s.created_at||0);return Number.isNaN(d.getTime())?0:d.getTime()};
    const ks=all.filter(s=>!['assessment','baseline','language_assessment'].includes(s.protocol)&&!s.is_estimate).sort((a,b)=>ts(a)-ts(b));
    if(ks.length===0){body.innerHTML='<p style="text-align:center;color:var(--text-muted);padding:2rem">لا توجد جلسات تدريب صالحة لهذا الطفل</p>';return}
    const vals=ks.map(getSessionScore);
    const avg=Math.round(vals.reduce((a,b)=>a+b,0)/vals.length);
    const best=Math.max(...vals),worst=Math.min(...vals);
    const improvement=ks.length>=2?vals[vals.length-1]-vals[0]:0;
    const excluded=all.length-ks.length;
    body.innerHTML=`<div class="card text-center"><div style="font-size:3rem;font-weight:800;color:var(--primary)">${avg}%</div><p>متوسط مؤشر التدريب (جلسات تدريب فقط)</p></div><div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:0.5rem;margin-bottom:1rem"><div class="card text-center" style="margin:0;padding:0.75rem"><div style="font-size:1.5rem;font-weight:800;color:var(--secondary)">${best}%</div><div style="font-size:0.7rem">أعلى</div></div><div class="card text-center" style="margin:0;padding:0.75rem"><div style="font-size:1.5rem;font-weight:800;color:var(--accent)">${worst}%</div><div style="font-size:0.7rem">أدنى</div></div><div class="card text-center" style="margin:0;padding:0.75rem"><div style="font-size:1.5rem;font-weight:800;color:${improvement>=0?'var(--secondary)':'var(--danger)'}">${improvement>=0?'+':''}${improvement}%</div><div style="font-size:0.7rem">أول → آخر جلسة</div></div></div><div class="card"><h4>عدد الجلسات: ${ks.length}${excluded?` <span style="font-size:0.75rem;color:var(--text-muted);font-weight:400">· مستبعد: ${excluded} تقدير/تقييم أولي</span>`:''}</h4><p style="margin:0;font-size:0.75rem;color:var(--text-muted)">التحسن محسوب بين أول وآخر جلسة بعد الترتيب الزمني.</p></div><div class="card" style="background:#FEF9C3;border-right:4px solid var(--accent);font-size:0.8rem;color:#78350F">مؤشر تدريبي داخل الجلسات فقط. لا يُغني عن فحص التعميم (خارج العيادة) والثبات (بعد توقف التدريب) ولا عن عيّنة كلام متصل.</div><button class="btn btn-primary w-full" data-onclick="exportAdvancedPDF()"><i class="fa-solid fa-file-pdf"></i> تصدير PDF</button>`}
function exportAdvancedPDF(){if(typeof html2pdf==='undefined')return;html2pdf().set({margin:10,filename:`Adv_Report_${Date.now()}.pdf`}).from(document.getElementById('advanced-progress-content')).save()}

function openNoteTaker(){openModal('note-modal');fillClinicalKidSelect('notes-kid-select');renderQuickNotes()}

// اختيار الطفل في شاشات الملاحظات والخطط — child_id إجباري على السيرفر.
function fillClinicalKidSelect(selectId,preferred){
    const sel=document.getElementById(selectId);if(!sel)return null;
    const list=(typeof kids!=='undefined'&&kids)?kids:[];
    const prev=preferred||sel.value;
    sel.innerHTML=list.map(k=>`<option value="${k.id}">${escapeHTML(k.name)}</option>`).join('')||'<option value="">مفيش أطفال</option>';
    if(prev&&list.some(k=>String(k.id)===String(prev)))sel.value=prev;
    else if(list.length)sel.value=list[0].id;
    return sel.value;
}

async function renderQuickNotes(){
    const list=document.getElementById('quick-notes-list');if(!list)return;
    const kidId=document.getElementById('notes-kid-select')?.value||'';
    list.innerHTML='<p style="font-size:0.8rem;color:var(--text-muted);text-align:center">بيتم التحميل…</p>';
    let rows=[];
    if(typeof CS!=='undefined'&&CS.signedIn()){
        const r=await CS.listNotes(kidId);
        rows=r.rows||[];
        if(r.error){list.innerHTML='<p style="font-size:0.8rem;color:var(--danger);text-align:center">تعذر تحميل الملاحظات من السيرفر: '+escapeHTML(r.error)+'</p>';return}
    }else{
        // وضع العرض / مش متسجل: اللي محفوظ على الجهاز للطفل ده
        if(typeof CS!=='undefined')rows=CS.localItems('note',kidId);
        if(!rows.length){try{rows=(JSON.parse(localStorage.getItem('rafeeq_notes')||'[]')).map((n,i)=>({id:'local-'+i,body:n.text,created_at:n.date}))}catch(e){rows=[]}}
    }
    list.textContent='';
    if(!rows.length){list.innerHTML='<p style="font-size:0.8rem;color:var(--text-muted);text-align:center">لا توجد ملاحظات</p>';return}
    rows.forEach((n)=>{
      const row=document.createElement('div');
      row.style.cssText='padding:10px;background:#f8fafc;border-radius:8px;margin-bottom:6px';
      const txt=document.createElement('div');txt.style.fontSize='0.85rem';txt.textContent=String(n.body||'').slice(0,500);
      const dt=document.createElement('div');dt.style.cssText='font-size:0.7rem;color:var(--text-muted);margin-top:4px';
      const d=new Date(n.created_at);dt.textContent=isNaN(d.getTime())?'—':formatArDateTime(d);
      const btn=document.createElement('button');btn.type='button';btn.className='btn btn-sm btn-ghost';
      btn.style.cssText='color:var(--danger);padding:2px 8px';btn.textContent='حذف';
      btn.addEventListener('click',()=>deleteQuickNote(n.id));
      row.append(txt,dt,btn);list.appendChild(row);
    });
}

async function saveQuickNote(){
    const box=document.getElementById('quick-note-text');
    const t=stripTags(box.value).slice(0,500);
    if(!t)return;
    const kidId=document.getElementById('notes-kid-select')?.value||'';
    if(!kidId)return showToast('اختر الطفل الأول','error');
    let res={ok:true,local:true};
    if(typeof CS!=='undefined')res=await CS.addNote(kidId,t);
    if(!res||!res.ok)return showToast('مش قادر أحفظ الملاحظة — جرّب تاني','error');
    box.value='';
    await renderQuickNotes();
    if(res.local){
        showToast('⚠️ الملاحظة محفوظة على الجهاز — هتترفع لما الشبكة ترجع','info');
        if(typeof CS!=='undefined')CS.renderSyncBadge();
    }else showToast('✅ الملاحظة محفوظة على السيرفر','success');
}

async function deleteQuickNote(id){
    if(typeof CS!=='undefined'&&CS.signedIn()&&id&&String(id).indexOf('local-')!==0){
        const r=await CS.deleteNote(id);
        if(!r.ok)return showToast('تعذر الحذف من السيرفر','error');
    }else{
        try{const notes=JSON.parse(localStorage.getItem('rafeeq_notes')||'[]');const i=Number(String(id).replace('local-',''));if(!isNaN(i)){notes.splice(i,1);localStorage.setItem('rafeeq_notes',JSON.stringify(notes))}}catch(e){}
    }
    await renderQuickNotes();
}

function openRandomizer(){openModal('randomizer-modal');document.getElementById('randomizer-display').innerText='🎲'}
function spinRandomizer(){const el=document.getElementById('randomizer-display');const items=['🍎','🐶','🚗','⭐','🏠','🌳','🐟','🎈','📚','☀️','🌙','🎨','🐱','🎵','🍕','🎯','⚽','🌈','🦋','🧸'];let count=0;const iv=setInterval(()=>{el.innerText=items[Math.floor(Math.random()*items.length)];count++;if(count>15){clearInterval(iv);playSound('success');confetti({particleCount:30})}},80)}

// ============ BOOK ============
function toggleMinimalPairsSection(){const protocol=document.getElementById('session-protocol-select').value;const section=document.getElementById('minimal-pairs-section');if(!section)return;if(protocol==='minimal_pairs'){section.classList.remove('hidden');}else{section.classList.add('hidden');}}
function renderBook(){const c=document.getElementById('book-content');if(!c)return;c.innerHTML=BOOK_CHAPTERS.map(ch=>`<div class="card" style="margin-bottom:1rem"><div class="flex items-center gap-2" data-onclick="toggleBookChapter('${ch.id}')" style="cursor:pointer;margin-bottom:0.5rem"><span style="font-size:1.5rem">${ch.icon}</span><h4 style="margin:0;font-size:1.05rem;flex:1">${ch.title}</h4><i class="fa-solid fa-chevron-down" style="color:var(--text-muted);font-size:0.8rem"></i></div><div id="book-ch-${ch.id}" class="hidden" style="font-size:0.9rem;line-height:1.9;white-space:pre-line;color:var(--text-secondary);margin-top:0.75rem;padding-top:0.75rem;border-top:1px solid var(--border)">${ch.content}</div></div>`).join('');}
function toggleBookChapter(id){const el=document.getElementById(`book-ch-${id}`);if(el)el.classList.toggle('hidden');}
async function downloadBookPDF(){if(typeof html2pdf==='undefined'){showToast('مكتبة PDF مش محملة','error');return;}const printDiv=document.createElement('div');printDiv.style.cssText='padding:2rem;font-family:Cairo,Tajawal,sans-serif;direction:rtl;background:#fff;color:#1E293B';printDiv.innerHTML=`<div style="text-align:center;margin-bottom:2rem;padding-bottom:1rem;border-bottom:3px solid #0F766E"><h1 style="color:#0F766E;margin:0;font-size:2rem">📖 رفيق في التخاطب</h1></div>${BOOK_CHAPTERS.map(ch=>`<div style="page-break-inside:avoid;margin-bottom:2rem"><h2 style="color:#0F766E;border-bottom:2px solid #0F766E;padding-bottom:0.5rem;font-size:1.3rem">${ch.icon} ${ch.title}</h2><p style="white-space:pre-line;line-height:1.9;font-size:0.95rem;color:#475569">${ch.content}</p></div>`).join('')}`;document.body.appendChild(printDiv);try{await html2pdf().set({margin:15,filename:`Rafeeq_Book_${Date.now()}.pdf`,html2canvas:{scale:2,useCORS:true},jsPDF:{unit:'mm',format:'a4',orientation:'portrait'}}).from(printDiv).save();showToast('✅ تم تحميل الكتاب','success');}catch(e){console.error(e);showToast('خطأ في التحميل','error');}finally{document.body.removeChild(printDiv);}}

// ============ مؤشر الدمج العربي (AIS) ============
let aisState = { answers: {}, settings: new Set(), informants: new Set(), assent: null, rows: [] };
function aisBlankAnswers(){const a={};if(typeof AIS!=='undefined')Object.keys(AIS.ITEMS).forEach(k=>a[k]=null);return a}
function onAISRating(key,value){aisState.answers[key]=(value==='skip')?null:Number(value);const el=document.getElementById('ais-'+key+'-state');if(el)el.textContent=(aisState.answers[key]===null)?'غير مقيس':(AIS.ANCHORS[aisState.answers[key]]?.label||'');updateAISLive()}
function onAISSetting(key,checked){if(checked)aisState.settings.add(key);else aisState.settings.delete(key)}
function onAISInformant(key,checked){if(checked)aisState.informants.add(key);else aisState.informants.delete(key)}
function onAISAssent(value){
    aisState.assent=(value===null||value===undefined)?null:!!value;
    const note=document.getElementById('ais-assent-note');
    if(note){
        note.textContent=aisState.assent===null?'لازم تحدد موافقة الطفل قبل الحفظ.':(aisState.assent?'تم تسجيل الموافقة — تقدر تسجّل المؤشرات.':'الطفل رفض المشاركة — هيتسجّل «غير مقيس» من غير أرقام.');
        note.style.color=aisState.assent===null?'var(--text-muted)':(aisState.assent?'var(--secondary)':'var(--danger)');
    }
    const form=document.getElementById('ais-form');
    if(form){form.style.opacity=aisState.assent===false?'0.45':'1';form.style.pointerEvents=aisState.assent===false?'none':''}
    updateAISLive();
}
function onAISChildChange(){aisState.answers=aisBlankAnswers();aisState.settings.clear();aisState.informants.clear();aisState.assent=null;document.querySelectorAll('#ais-settings input[type=checkbox]').forEach(i=>i.checked=false);document.querySelectorAll('#ais-informants input[type=checkbox]').forEach(i=>i.checked=false);document.querySelectorAll('input[name=ais_assent]').forEach(i=>i.checked=false);document.querySelectorAll('#ais-form input[type=radio]').forEach(i=>i.checked=false);AIS.DOMAINS.forEach(d=>d.items.forEach(k=>{const el=document.getElementById('ais-'+k+'-state');if(el)el.textContent='غير مقيس'}));onAISAssent(null);loadAIS()}
function updateAISLive(){if(typeof AIS==='undefined')return;const total=Object.keys(AIS.ITEMS).length;const sc=document.getElementById('ais-live-score');if(aisState.assent===false){if(sc)sc.textContent='غير مقيس';const c=document.getElementById('ais-live-count');if(c)c.textContent='0/'+total;return}const s=AIS.calculate(aisState.answers);if(sc)sc.textContent=(typeof s.overall==='number')?s.overall.toFixed(2)+' / 3':'—';const c=document.getElementById('ais-live-count');if(c)c.textContent=s.rated_count+'/'+total;const m=document.getElementById('ais-live-method');if(m)m.textContent=(typeof AIS.METHOD==='string')?AIS.METHOD:''}

function renderAISForm(){
    if(typeof AIS==='undefined'){showBootError('AIS غير محمّل — تأكد من ais.js');return}
    const sel=document.getElementById('ais-child-select');
    if(sel){
        sel.innerHTML=kids.length?kids.map(k=>`<option value="${escapeHTML(k.id)}">${escapeHTML(k.name)}</option>`).join(''):'<option value="">لا يوجد أطفال</option>';
        if(!sel.dataset.bound){sel.setAttribute('data-onchange','onAISChildChange()');sel.dataset.bound='1'}
    }
    const sd=document.getElementById('ais-settings');
    if(sd && !sd.dataset.ready){
        sd.innerHTML=AIS.SETTINGS.map(s=>`<label style="display:inline-flex;align-items:center;gap:4px;background:var(--primary-soft);color:var(--primary);padding:5px 9px;border-radius:9px;font-size:0.78rem;font-weight:700;cursor:pointer"><input type="checkbox" data-onchange="onAISSetting('${s.key}',event.target.checked)"> ${s.label}</label>`).join('');
        sd.dataset.ready='1';
    }
    const inf=document.getElementById('ais-informants');
    if(inf && !inf.dataset.ready){
        inf.innerHTML=AIS.INFORMANTS.map(s=>`<label style="display:inline-flex;align-items:center;gap:4px;background:#f0fdf4;color:#166534;padding:5px 9px;border-radius:9px;font-size:0.78rem;font-weight:700;cursor:pointer"><input type="checkbox" data-onchange="onAISInformant('${s.key}',event.target.checked)"> ${s.label}</label>`).join('');
        inf.dataset.ready='1';
    }
    const start=document.getElementById('ais-period-start'),end=document.getElementById('ais-period-end');
    if(start&&!start.value)start.value=new Date(Date.now()-29*864e5).toISOString().slice(0,10);
    if(end&&!end.value)end.value=new Date().toISOString().slice(0,10);
    [start,end].forEach(function(inp){if(inp&&!inp.dataset.bound){inp.setAttribute('data-onchange','updateAISPeriodLabel()');inp.dataset.bound='1'}});
    updateAISPeriodLabel();
    const form=document.getElementById('ais-form');
    if(form && !form.dataset.ready){
        const live=`<div class="card" style="background:#F0FDFA;border-right:4px solid var(--primary);margin-bottom:0.8rem"><div style="display:flex;justify-content:space-between;align-items:center"><div><div style="font-size:0.75rem;color:var(--text-muted)">المؤشر الحالي (للعرض)</div><div id="ais-live-score" style="font-size:1.4rem;font-weight:800;color:var(--primary)">—</div></div><div style="font-size:0.8rem;font-weight:700">المقيس: <span id="ais-live-count">0/12</span></div></div><p id="ais-live-method" style="font-size:0.7rem;color:var(--text-muted);margin:8px 0 0;line-height:1.7">${(typeof AIS.METHOD==='string')?AIS.METHOD:''}</p></div>`;
        const cards=AIS.DOMAINS.map(d=>`<div class="card" style="margin-bottom:0.8rem"><h4 style="margin:0 0 6px;font-size:1rem">${d.icon} ${d.label}</h4>${d.items.map(k=>`<div style="border-top:1px solid var(--border);padding-top:8px;margin-top:8px"><div style="font-size:0.85rem;font-weight:700">${AIS.ITEMS[k]}</div><div style="display:flex;flex-wrap:wrap;gap:5px;margin-top:6px">${AIS.ANCHORS.map(a=>`<label style="font-size:0.72rem;background:#f1f5f9;padding:4px 7px;border-radius:8px;cursor:pointer"><input type="radio" name="ais_${k}" data-onchange="onAISRating('${k}',${a.value})"> ${a.value}</label>`).join('')}<label style="font-size:0.72rem;background:#fef3c7;color:#92400e;padding:4px 7px;border-radius:8px;cursor:pointer"><input type="radio" name="ais_${k}" data-onchange="onAISRating('${k}','skip')"> غير مقيس</label></div><div id="ais-${k}-state" style="font-size:0.72rem;color:var(--text-muted);margin-top:4px">غير مقيس</div></div>`).join('')}</div>`).join('');
        form.innerHTML=live+cards;
        form.dataset.ready='1';
    }
    aisState.answers=aisBlankAnswers();
    aisState.informants.clear();
    aisState.assent=null;
    document.querySelectorAll('input[name=ais_assent]').forEach(i=>i.checked=false);
    onAISAssent(null);
    loadAIS();
}

async function loadAIS(){
    const box=document.getElementById('ais-history');if(!box)return;
    const childId=document.getElementById('ais-child-select')?.value;
    if(!childId){box.innerHTML='<div class="card" style="color:var(--text-muted)">اختر طفلاً أولاً</div>';return}
    let rows=[];
    if(currentUser&&currentUser.id==='demo-user'){
        try{rows=(JSON.parse(localStorage.getItem('rafeeq_demo_ais')||'[]')).filter(r=>r.child_id===childId)}catch(e){rows=[]}
    }else if(currentUser&&typeof sb!=='undefined'){
        const{data,error}=await sb.from('ais_assessments').select('*').eq('child_id',childId).order('period_start',{ascending:false}).limit(12);
        if(error){const missing=/ais_assessments|record_ais_assessment|does not exist|relation/i.test(error.message||'');box.innerHTML=missing?`<div class="card" style="color:var(--danger);font-size:0.85rem">${escapeHTML('خدمة المؤشر لسه مش متفعّلة على السيرفر — كلّم الدعم.')}</div>`:retryCardHTML('تعذر تحميل القياسات','loadAIS()','القياسات السابقة مش ظاهرة دلوقتي — المحفوظ على السيرفر مش متأثر.');return}
        rows=data||[];
    }
    aisState.rows=rows;
    renderAISHistory(rows);
}

function updateAISPeriodLabel(){
    var s=document.getElementById('ais-period-start'),e=document.getElementById('ais-period-end'),l=document.getElementById('ais-period-label');
    if(!l||!s||!e) return;
    l.textContent='الفترة: '+fmtDay(s.value)+' ← '+fmtDay(e.value);
}
function renderAISHistory(rows){
    const box=document.getElementById('ais-history');if(!box)return;
    if(!rows.length){box.innerHTML=emptyCardHTML('fa-solid fa-ruler-combined','لا توجد قياسات بعد','أول قياس هو نقطة البداية — املأ المؤشر فوق واحفظه.','ابدأ القياس','document.getElementById(\'ais-form\').scrollIntoView({behavior:\'smooth\',block:\'start\'})');return}
    const trend=AIS.trendText(rows);
    const cards=rows.slice(0,6).map(r=>{
        const s=r.scores||AIS.calculate(r.answers);
        const doms=AIS.DOMAINS.map(d=>{const v=s[d.key];return `<div style="background:#f8fafc;padding:6px;border-radius:8px;font-size:0.75rem">${d.icon} ${d.label}: <b>${typeof v==='number'?v.toFixed(2):'غير مقيس'}</b></div>`}).join('');
        const declined=AIS.isDeclined(r);
        return `<div class="card" style="margin-bottom:8px"><div style="font-size:0.75rem;color:var(--text-muted)">${escapeHTML(fmtDay(r.period_start))} → ${escapeHTML(fmtDay(r.period_end))} • ${escapeHTML(aisStatusLabel(r.status))}${declined?' • 🚫 رفض/غير مقيس':''}</div><div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;margin-top:6px">${doms}</div><div style="margin-top:6px;font-weight:800;color:var(--primary);font-size:0.9rem">المؤشر: ${aisIndexAr(s.overall)}</div>${declined?'<div style="font-size:0.7rem;color:var(--text-muted);margin-top:4px">ما اعتبرناش الرفض صفر، وما أدخلناش القياس في الاتجاه.</div>':''}</div>`;
    }).join('');
    box.innerHTML=`<div class="card" style="background:#fffbeb;border-right:4px solid var(--accent);margin-bottom:0.8rem;font-weight:700;font-size:0.85rem">${escapeHTML(trend)}</div><h3 style="font-size:1rem;margin:12px 0 6px">السجل</h3>${cards}`;
}

async function saveAIS(){
    if(typeof AIS==='undefined')return showToast('AIS غير محمّل','error');
    const childId=document.getElementById('ais-child-select')?.value;
    if(!childId)return showToast('اختر طفلاً أولاً','error');
    if(aisState.assent===null)return showToast('لازم تحدد موافقة الطفل أو رفضه أولاً','error');
    const declined=(aisState.assent===false);
    const answers={};Object.keys(AIS.ITEMS).forEach(k=>answers[k]=declined?null:(aisState.answers[k]===undefined?null:aisState.answers[k]));
    if(AIS.validateAnswers(answers).length)return showToast('فيه مؤشرات ناقصة أو غلط','error');
    const rated=Object.values(answers).filter(v=>typeof v==='number').length;
    if(!declined&&!rated)return showToast('لازم مؤشر واحد على الأقل','error');
    const settings=AIS.SETTINGS.filter(s=>aisState.settings.has(s.key)).map(s=>s.key);
    if(!declined&&!AIS.validSettings(settings))return showToast('السياقات: البيت + ورشة/مدرسة/عيادة','error');
    const informants={};AIS.INFORMANTS.forEach(s=>{if(aisState.informants.has(s.key))informants[s.key]=true});
    if(!declined&&!Object.keys(informants).length)return showToast('اختر مصدر ملاحظة واحد على الأقل','error');
    const start=document.getElementById('ais-period-start')?.value,end=document.getElementById('ais-period-end')?.value;
    if(!start||!end)return showToast('حدد فترة القياس','error');
    if(end<start)return showToast('تاريخ النهاية قبل البداية','error');
    const status=declined?'declined':(rated===12?'complete':'partial');
    // ✅ نسخة من نص البنود والمجالات وقت القياس: أي نسخة متخزنة على السيرفر ما تتناقضش مع الشاشة.
    const itemsSnapshot={};Object.keys(AIS.ITEMS).forEach(k=>itemsSnapshot[k]=AIS.ITEMS[k]);
    const payload={p_child_id:childId,p_period_start:start,p_period_end:end,p_answers:answers,p_informants:informants,p_settings:settings,p_status:status,
        p_evidence:{assent:!declined,items:itemsSnapshot,items_version:'v42',method:(typeof AIS.METHOD==='string'?AIS.METHOD:''),
            domains:AIS.DOMAINS.map(d=>({key:d.key,label:d.label,items:d.items}))}};
    if(currentUser&&currentUser.id==='demo-user'){
        let rows=[];try{rows=JSON.parse(localStorage.getItem('rafeeq_demo_ais')||'[]')}catch(e){}
        rows.unshift(Object.assign({id:'demo-'+Date.now(),child_id:childId,period_start:start,period_end:end,status:status,assent:!declined,scores:AIS.calculate(declined?{}:answers),created_at:new Date().toISOString()},payload));
        localStorage.setItem('rafeeq_demo_ais',JSON.stringify(rows.slice(0,30)));
        showToast('✅ اتحفظ (وضع تجريبي)','success');onAISChildChange();return;
    }
    const{error}=await sb.rpc('record_ais_assessment',payload);
    if(error)return showToast(/record_ais_assessment|does not exist|function/i.test(error.message||'')?'❌ خدمة المؤشر لسه مش متفعّلة على السيرفر':'❌ '+humanError(error),'error');
    showToast(declined?'✅ اتحفظ الرفض كـ«غير مقيس»':'✅ اتحفظ مؤشر الدمج','success');onAISChildChange();
}

async function exportAISReport(){
    if(typeof AIS==='undefined')return showToast('AIS غير محمّل','error');
    const rows=aisState.rows||[];
    if(!rows.length)return showToast('لا توجد قياسات للتصدير','error');
    const child=document.getElementById('ais-child-select')?.selectedOptions[0]?.textContent||'—';
    const latest=rows[0],v=AIS.formatForParent(latest,rows);
    const doms=v.domains.map(d=>`<tr><td style="padding:6px;border-bottom:1px solid #e2e8f0">${d.icon} ${escapeHTML(d.label)}</td><td style="padding:6px;border-bottom:1px solid #e2e8f0;text-align:left;font-weight:800">${d.measured?d.score.toFixed(2)+' / 3':'غير مقيس'}</td></tr>`).join('');
    const hist=rows.slice(0,6).map(r=>{const rv=AIS.formatForParent(r,rows);return`<div style="display:flex;justify-content:space-between;padding:4px 0;border-bottom:1px solid #f1f5f9;font-size:0.8rem"><span>${escapeHTML(fmtDay(r.period_start))} → ${escapeHTML(fmtDay(r.period_end))}</span><span>${rv.declined?'غير مقيس':(typeof rv.overall==='number'?aisIndexAr(rv.overall):'—')}</span></div>`}).join('');
    const infos=(AIS.INFORMANTS.filter(i=>latest.informants&&latest.informants[i.key]).map(i=>i.label).join('، '))||'—';
    const sets=(AIS.SETTINGS.filter(s=>(latest.settings||[]).includes(s.key)).map(s=>s.label).join('، '))||'—';
    const div=document.createElement('div');
    div.style.cssText='padding:24px;font-family:Cairo,Tajawal,sans-serif;direction:rtl;background:#fff;color:#1E293B';
    div.innerHTML=`<div style="text-align:center;border-bottom:3px solid #0F766E;padding-bottom:12px;margin-bottom:16px"><h1 style="color:#0F766E;margin:0;font-size:1.6rem">🏛️ مؤشر الدمج العربي (AIS)</h1><div style="font-size:0.85rem;color:#64748b">${escapeHTML(child)} • ${escapeHTML(v.period)}</div></div>
    <div style="background:${v.declined?'#fef2f2':'#f0fdfa'};padding:10px;border-radius:8px;margin-bottom:14px;font-weight:800">${v.declined?'🚫 غير مقيس — الطفل اختار عدم المشاركة':('المؤشر: '+(typeof v.overall==='number'?v.overall.toFixed(2)+' / 3':'غير مقيس'))}</div>
    ${v.declined?'':`<table style="width:100%;border-collapse:collapse;margin-bottom:14px">${doms}</table>`}
    <div style="background:#fffbeb;border-right:3px solid #f59e0b;padding:9px;margin-bottom:14px;font-size:0.85rem">${escapeHTML(v.trend)}</div>
    <div style="font-size:0.8rem;line-height:1.9;margin-bottom:14px"><b>السياقات:</b> ${escapeHTML(sets)}<br><b>مصادر الملاحظة:</b> ${escapeHTML(infos)}</div>
    <h3 style="font-size:1rem;margin:0 0 6px">السجل الزمني</h3>${hist}
    <p style="font-size:0.75rem;color:#64748b;border-top:1px solid #e2e8f0;margin-top:16px;padding-top:10px">مؤشر وصفي تتبّعي — مش تشخيص، مش درجة طاعة، ومفيش مقارنة بين الأطفال. أي انخفاض يُقرأ كإشارة لمراجعة البيئة والدعم.<br>رفيق — ${formatArDate(new Date())}</p>`;
    document.body.appendChild(div);
    try{
        if(typeof html2pdf==='undefined')throw new Error('مكتبة PDF غير محملة');
        await html2pdf().set({margin:12,filename:`AIS_report_${Date.now()}.pdf`,html2canvas:{scale:2,useCORS:true},jsPDF:{unit:'mm',format:'a4',orientation:'portrait'}}).from(div).save();
        showToast('✅ تم تصدير التقرير','success');
    }catch(e){showToast('تعذر تصدير التقرير: '+e.message,'error')}
    finally{document.body.removeChild(div)}
}

// ============ AUTH & BOOT ============
function switchAuthMode(m){authMode=m;const tl=document.getElementById('tab-login'),ts=document.getElementById('tab-signup'),btn=document.getElementById('btn-auth'),ng=document.getElementById('name-group'),hint=document.getElementById('auth-hint');if(m==='login'){if(tl){tl.style.background='#fff';tl.style.color='var(--primary)';}if(ts){ts.style.background='transparent';ts.style.color='var(--text-muted)';}if(btn)btn.innerHTML='<i class="fa-solid fa-right-to-bracket"></i> تسجيل الدخول';if(ng)ng.style.display='none';if(hint)hint.innerHTML='معندكش حساب؟ اضغط "حساب جديد"'}else{if(ts){ts.style.background='#fff';ts.style.color='var(--primary)';}if(tl){tl.style.background='transparent';tl.style.color='var(--text-muted)';}if(btn)btn.innerHTML='<i class="fa-solid fa-user-plus"></i> إنشاء حساب';if(ng)ng.style.display='block';if(hint)hint.innerHTML='✨ <b>14 يوم مجاني</b>'}}
async function handleAuth(){
    const email=document.getElementById('auth-email').value.trim(),pass=document.getElementById('auth-password').value.trim(),name=document.getElementById('auth-name').value.trim();
    if(authMode==='signup'){var _emErr=(typeof emailShapeError==='function')?emailShapeError(email):'';if(_emErr)return showAuthError(_emErr);}
    else if(!email||!email.includes('@'))return showAuthError('الإيميل ده مش مظبوط — شوفه تاني.');
    if(!pass||pass.length<8)return showAuthError('كلمة المرور قصيرة — 8 حروف على الأقل.');
    if(!/\d/.test(pass))return showAuthError('كلمة المرور محتاجة رقم على الأقل.');
    const btn=document.getElementById('btn-auth'),old=btn.innerHTML;btn.innerHTML='<i class="fa-solid fa-spinner fa-spin"></i>...';btn.disabled=true;
    try{var _eb=document.getElementById('auth-error');if(_eb)_eb.style.display='none'}catch(e){}
    try{
        if(authMode==='signup'){
            const dn=name||email.split('@')[0];
            const{data,error}=await sb.auth.signUp({email,password:pass,options:{data:{name:dn}}});
            if(error)throw error;
            if(data.user){
                await sb.from('therapists').upsert({id:data.user.id,email:email,name:dn,subscription_status:'trial',trial_start:new Date().toISOString(),trial_end:new Date(Date.now()+14*24*60*60*1000).toISOString()});
                // ✅ تثبيت الإسناد وقت التسجيل (مش وقت الدفع) — RPC على السيرفر
                if(data.session){currentUser=data.user;if(window.rafeeqReferral)await window.rafeeqReferral.bindAfterAuth(email);showToast('🎉 أهلاً بك!','success');await initApp();setTimeout(function(){try{trialOfferOpen()}catch(e){}},700)}
                else{showToast('✅ راجع إيميلك','success');setTimeout(()=>{btn.innerHTML=old;btn.disabled=false;switchAuthMode('login')},4000);return}
            }
        }else{
            const{data,error}=await sb.auth.signInWithPassword({email,password:pass});
            if(error){if(error.message.includes('Invalid login'))throw new Error('الإيميل أو كلمة المرور غلط');if(error.message.includes('Email not confirmed'))throw new Error('الإيميل مش متفعل');throw error}
            if(data.session){currentUser=data.user;if(window.rafeeqReferral)await window.rafeeqReferral.bindAfterAuth(email);await initApp();showToast('✅ أهلاً بعودتك!','success')}
        }
    }catch(err){
        // لو الرسالة عربية فهي رسالة التطبيق نفسها — متتحولش لرسالة عامة.
        var _m=(err&&/[\u0600-\u06FF]/.test(err.message||''))?err.message:humanError(err);
        showAuthError(_m);
    }finally{btn.innerHTML=old;btn.disabled=false}
}

/* ===== أول جلسة بعد التسجيل: عرض جلسة قبل أي ملف طفل =====
   وضع العرض بيمشي على نفس مسار demo-user، والمسار ده ما بيكتبش على السيرفر
   (record_session وsave_report_draft وfinalize_report كلهم بيقفوا عنده). */
function trialOfferOpen(){
    try{
        if(document.getElementById('trial-offer'))return;
        // متقاطعش الشغل اللي الشخص بيعمله: مفيش عرض فوق تقرير أو جلسة شغالة.
        try{var _pg=(document.querySelector('.page.active')||{}).id||'';if(/report|session|progress/i.test(_pg))return}catch(e){}
        // العرض هو أول حاجة يشوفها — من غير ما تكون شاشة «أضف طفلك» واقفة وراه
        try{ if(typeof skipOnboarding==='function') skipOnboarding(); }catch(e){}
        var d=document.createElement('div');
        d.id='trial-offer';
        d.style.cssText='position:fixed;inset:0;background:rgba(15,23,42,.55);z-index:99998;display:flex;align-items:center;justify-content:center;padding:18px';
        d.innerHTML='<div style="background:#fff;border-radius:16px;max-width:420px;width:100%;padding:20px;direction:rtl;text-align:right">'+
          '<div style="font-size:1.1rem;font-weight:800;margin-bottom:8px">جرّب جلسة دلوقتي</div>'+
          '<p style="font-size:.86rem;color:#475569;line-height:1.9;margin:0 0 6px">دي جلسة عرض ببيانات تجريبية — مش بياناتك، ومش بتتحفظ على السيرفر.</p>'+
          '<p style="font-size:.8rem;color:#64748B;line-height:1.9;margin:0 0 14px">هتشوف جلسة كاملة وتقرير جاهز في آخرها. بعدها، لو حبيت، تضيف طفلك وتشتغل على بياناتك.</p>'+
          '<button class="btn btn-primary w-full" data-onclick="trialOfferAccept()">جرّب جلسة دلوقتي</button>'+
          '<button class="btn btn-outline w-full" style="margin-top:8px" data-onclick="trialOfferSkip()">أضف طفلي الأول</button>'+
        '</div>';
        document.body.appendChild(d);
    }catch(e){}
}
window.trialOfferAccept=function(){
    try{sessionStorage.setItem('rafeeq_trial_from_signup','1')}catch(e){}
    var d=document.getElementById('trial-offer');if(d)d.remove();
    try{enterDemoMode()}catch(e){}
    setTimeout(function(){try{trialBanner()}catch(e){}},120);
    setTimeout(function(){try{navigateTo('session')}catch(e){}},500);
};
window.trialOfferSkip=function(){
    var d=document.getElementById('trial-offer');if(d)d.remove();
    try{openModal('add-kid-modal')}catch(e){}
};
function trialModeOn(){try{return sessionStorage.getItem('rafeeq_trial_from_signup')==='1'&&typeof currentUser!=='undefined'&&currentUser&&currentUser.id==='demo-user'}catch(e){return false}}
function trialBanner(){
    if(!trialModeOn())return;
    try{
        var b=document.getElementById('demo-banner');
        if(b){
            b.innerHTML='⚠️ وضع العرض — جلسة ببيانات تجريبية، مفيش حاجة بتتحفظ على السيرفر. <button class="link-btn" data-onclick="trialBackToAccount()">ارجع لحسابي</button>';
            b.classList.remove('hidden');
        }
    }catch(e){}
}
window.trialBackToAccount=function(){
    try{sessionStorage.removeItem('rafeeq_trial_from_signup')}catch(e){}
    location.reload();
};
function trialReportCTA(){
    if(!trialModeOn())return;
    try{
        var view=document.getElementById('view-report');if(!view)return;
        if(document.getElementById('trial-cta'))return;
        var card=document.createElement('div');
        card.id='trial-cta';
        card.style.cssText='background:#ECFDF5;border:1px solid #6EE7B7;border-radius:12px;padding:12px;margin:12px 0';
        card.innerHTML='<div style="font-weight:800;color:#065F46;margin-bottom:6px">عايز تحفظ شغل حقيقي؟ أضف طفلك.</div>'+
          '<p style="font-size:.82rem;color:#065F46;line-height:1.8;margin:0 0 8px">الجلسة اللي شفتها كانت عرض ببيانات تجريبية. عشان تحفظ جلسات وتقارير حقيقية، محتاج ملف طفل وموافقة ولي الأمر.</p>'+
          '<button class="btn btn-primary btn-sm" data-onclick="trialGoAddChild()">أضف طفلك</button>';
        var anchor=view.querySelector('.rp-actions');
        if(anchor&&anchor.parentNode)anchor.parentNode.insertBefore(card,anchor);else view.appendChild(card);
    }catch(e){}
}
window.trialGoAddChild=function(){
    try{sessionStorage.setItem('rafeeq_after_trial','addkid');sessionStorage.removeItem('rafeeq_trial_from_signup')}catch(e){}
    location.reload();
};
function resumeAfterTrial(){
    try{
        if(sessionStorage.getItem('rafeeq_after_trial')==='addkid'&&typeof currentUser!=='undefined'&&currentUser&&currentUser.id!=='demo-user'){
            sessionStorage.removeItem('rafeeq_after_trial');
            setTimeout(function(){try{openModal('add-kid-modal')}catch(e){}},700);
        }
        trialBanner();
        trialReportCTA();
    }catch(e){}
}
function enterDemoMode(){
    currentUser={id:'demo-user',email:'demo@rafeeq.app',user_metadata:{name:'د. سارة'}};
    userProfile={subscription_status:'active',role:'clinic_admin',trial_start:new Date().toISOString(),trial_end:new Date(Date.now()+14*24*60*60*1000).toISOString()};
    kids = [
        {id:'k1', name:'يوسف', age:4, diagnosis:'تأخر لغوي', current_goal:'صوت /س/', parent_token:'demo-1', parent_pin:'123456'},
        {id:'k2', name:'مريم', age:5, diagnosis:'لدغة سين', current_goal:'صوت /ر/', parent_token:'demo-2', parent_pin:'123456'},
        {id:'k3', name:'عمر', age:3, diagnosis:'تأخر نطق', current_goal:'صوت /ب/', parent_token:'demo-3', parent_pin:'123456'}
    ];
    sessions = [
        {id: 's1', activities_count:20, assisted_count:3, error_count:1, independent_pct:80, child_id:'k1', child_name:'يوسف', target_sound:'س', target_position:'word_first', total_attempts:20, independent_count:16, prompted_count:4, accuracy_percentage:80, created_at: new Date(Date.now()-1*24*60*60*1000).toISOString()},
        {id: 's2', activities_count:20, assisted_count:6, error_count:2, independent_pct:60, child_id:'k2', child_name:'مريم', target_sound:'ر', target_position:'word_first', total_attempts:20, independent_count:12, prompted_count:8, accuracy_percentage:60, created_at: new Date(Date.now()-2*24*60*60*1000).toISOString()},
        {id: 's3', activities_count:20, assisted_count:2, error_count:0, independent_pct:90, child_id:'k3', child_name:'عمر', target_sound:'ب', target_position:'word_first', total_attempts:20, independent_count:18, prompted_count:2, accuracy_percentage:90, created_at: new Date(Date.now()-3*24*60*60*1000).toISOString()},
        {id: 's4', activities_count:20, assisted_count:2, error_count:1, independent_pct:85, child_id:'k1', child_name:'يوسف', target_sound:'س', target_position:'word_first', total_attempts:20, independent_count:17, prompted_count:3, accuracy_percentage:85, created_at: new Date(Date.now()-4*24*60*60*1000).toISOString()},
        {id: 's5', activities_count:20, assisted_count:4, error_count:1, independent_pct:75, child_id:'k2', child_name:'مريم', target_sound:'ر', target_position:'word_first', total_attempts:20, independent_count:15, prompted_count:5, accuracy_percentage:75, created_at: new Date(Date.now()-5*24*60*60*1000).toISOString()}
    ];
    // أرقام الأطفال بتتحسب من جلسات العرض نفسها — مفيش رقم مكتوب باليد يخالف اللي في الشاشات التانية.
    kids.forEach(function(k){
        var ks=sessions.filter(function(x){return x.child_id===k.id});
        k.totalSessions=ks.length;
        k.avgAccuracy=ks.length?Math.round(ks.reduce(function(a,x){return a+(x.accuracy_percentage||0)},0)/ks.length):0;
    });
    currentDailyPlan = {
        id: 'demo',
        plan_date: new Date().toISOString().split('T')[0],
        daily_plan_items: [
            {id: 'p1', child_id:'k1', child_name:'يوسف', scheduled_time:'09:00', expected_duration_min:45, target_sound:'س', target_level:'word_first', status:'completed', accuracy_pct:85, actual_duration_sec:2400},
            {id: 'p2', child_id:'k2', child_name:'مريم', scheduled_time:'10:30', expected_duration_min:30, target_sound:'ر', target_level:'word_first', status:'pending'},
            {id: 'p3', child_id:'k3', child_name:'عمر', scheduled_time:'12:00', expected_duration_min:45, target_sound:'ب', target_level:'word_first', status:'pending'}
        ]
    };
    localStorage.setItem('rafeeq_demo_kids', JSON.stringify(kids));
    localStorage.setItem('rafeeq_demo_sessions', JSON.stringify(sessions));
    localStorage.setItem('rafeeq_demo_plan', JSON.stringify(currentDailyPlan));
    document.getElementById('auth-screen').classList.remove('active');
    document.getElementById('app-shell').classList.remove('hidden');
    document.getElementById('demo-banner').classList.remove('hidden');
    updateUI();
    setTimeout(function(){try{if(!localStorage.getItem('raf_onboarded')&&localStorage.getItem('raf_disclaimer'))showOnboarding()}catch(e){}},500);
    try{if(typeof tryRestoreSessionDraft==='function')tryRestoreSessionDraft()}catch(e){}
    if(window.location.hash.indexOf('#parent-')===0){
        setTimeout(function(){showParentPortal(window.location.hash.replace('#parent-',''))},400);
    }
}
async function initApp(){
    // ✅ NEW: ربط المستخدم بـ Sentry
    if (typeof currentUser !== 'undefined' && currentUser && currentUser.id) {
        window.dispatchEvent(new CustomEvent('user-logged-in', { detail: { id: currentUser.id } }));
    }
    document.getElementById('auth-screen')?.classList.remove('active');
    document.getElementById('app-shell')?.classList.remove('hidden');
    const{data:profile}=await sb.from('therapists').select('*').eq('id',currentUser.id).maybeSingle();
    userProfile = profile || {subscription_status:'trial',role:'therapist',trial_start:new Date().toISOString(),trial_end:new Date(Date.now()+14*24*60*60*1000).toISOString()};
    await loadSessions();await loadKids();updateUI();syncPendingSessions();
    try{if(typeof tryRestoreSessionDraft==='function')tryRestoreSessionDraft()}catch(e){}
}

var kidsLoadError=null; // window-visible: ui-v2.js بيقرأه
async function loadKids(){
    if(!currentUser || !currentUser.id || currentUser.id === 'demo-user') return; 
    const {data, error} = await sb.from('children').select('*').eq('therapist_id', currentUser.id).order('created_at', {ascending:false});
    if(error) {
        console.error("🔴 خطأ تحميل الأطفال:", error.message);
        kidsLoadError = error.message || 'تعذر التحميل';
        try{ if(typeof renderKidsList==='function' && document.getElementById('kids-list-container')) renderKidsList(); }catch(e){}
        return;
    }
    kidsLoadError = null;
    kids = data || [];
    for(let k of kids){
        const ks = sessions.filter(s => s.child_id === k.id && !['assessment','baseline','language_assessment'].includes(s.protocol));
        k.totalSessions = ks.length;
        k.avgAccuracy = ks.length ? Math.round(ks.reduce((a,b)=>a+getSessionScore(b),0)/ks.length) : 0;
    }
}

async function retryLoadKids(){
    kidsLoadError=null;
    const box=document.getElementById('kids-list-container');
    if(box) box.innerHTML='<div class="text-center p-4"><i class="fa-solid fa-spinner fa-spin" style="font-size:1.4rem;color:var(--primary)"></i></div>';
    await loadSessions();
    await loadKids();
    try{ if(typeof renderKidsList==='function') renderKidsList(); }catch(e){}
    try{ if(typeof updateUI==='function') updateUI(); }catch(e){}
}
let sessionsLoadIncomplete=false;
async function loadSessions(){
    if(!currentUser || !currentUser.id || currentUser.id === 'demo-user') return;
    // مفيش سقف صامت: بنجيب كل الجلسات على صفحات بدل ما ناخد آخر ٥٠٠ ونسكت
    const PAGE=1000, MAX_PAGES=60;
    let all=[], from=0, pages=0;
    sessionsLoadIncomplete=false;
    while(pages<MAX_PAGES){
        const {data, error} = await sb.from('session_logs').select('*').eq('therapist_id', currentUser.id).order('created_at', {ascending:false}).range(from, from+PAGE-1);
        if(error){
            console.error("🔴 خطأ تحميل الجلسات:", error.message);
            if(!all.length) return;           // مفيش أي حاجة محمّلة — الحالة اللي فوق هتتعامل
            sessionsLoadIncomplete=true;      // جزء اتحمّل والباقي فشل
            break;
        }
        const chunk=data||[];
        all=all.concat(chunk);
        pages++;
        if(chunk.length<PAGE) break;
        from+=PAGE;
        if(pages===MAX_PAGES) sessionsLoadIncomplete=true;
    }
    if(sessionsLoadIncomplete) console.warn('تحميل الجلسات ما كملش — الأرقام محسوبة على', all.length, 'جلسة');
    // التقديرات اليدوية (baseline/assessment) لا تدخل التحليلات
    sessions = all.filter(s=>s.is_estimate!==true);
}

function bootApp(){
    if(localStorage.getItem('rafeeq_dark_mode') === 'true') {
        document.body.classList.add('dark-mode');
        const btn = document.getElementById('dark-mode-btn');
        if(btn) btn.innerHTML = '<i class="fa-solid fa-sun"></i>';
    }
    if('speechSynthesis'in window){
        try{window.speechSynthesis.getVoices();window.speechSynthesis.onvoiceschanged = () => window.speechSynthesis.getVoices()}catch(_){}
    }
    if(window.location.hash.startsWith('#parent-')){
        showParentPortal(window.location.hash.replace('#parent-',''));
        return;
    }
    sb.auth.getSession().then(({data:{session}})=>{if(session){currentUser=session.user;initApp();setTimeout(function(){try{resumeAfterTrial()}catch(e){}},2500)}}).catch(e=>showBootError(e));
    if('serviceWorker'in navigator){
        navigator.serviceWorker.register('service-worker.js')
            .then(function(reg){
                console.log('PWA OK');
                if(navigator.serviceWorker.controller&&reg.waiting){notifySWUpdate(reg);return}
                reg.addEventListener('updatefound',function(){
                    var nw=reg.installing;if(!nw)return;
                    nw.addEventListener('statechange',function(){
                        if(nw.state==='installed'&&navigator.serviceWorker.controller&&reg.waiting)notifySWUpdate(reg);
                    });
                });
            })
            .catch(e=>console.warn('PWA not available:', e.message));
    }
}
function startBoot(){
    try{
        const q=window.location.search;
        if(q.indexOf('reset=1')!==-1){resetClientState();return}
        // رابط استعادة كلمة المرور: الوحدة تفتح نافذة الجديدة بعد التحقق من الجلسة المؤقتة.
        if(window.RAFEEQ_PASSWORD_RESET && window.RAFEEQ_PASSWORD_RESET.isRecoveryURL()){
            window.RAFEEQ_PASSWORD_RESET.handleRecovery();return;
        }
        if(q.indexOf('demo=1')!==-1){enterDemoMode();return}
        // زر صفحة التعريف: يفتح تبويب «حساب جديد» جاهز
        if(q.indexOf('signup=1')!==-1){bootApp();setTimeout(function(){try{switchAuthMode('signup')}catch(e){}},900);return}
        bootApp();
    }catch(e){showBootError(e)}
}
if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',startBoot,{once:true});
else startBoot();