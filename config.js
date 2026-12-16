// ============ CONFIG & SUPABASE ============
// ✅ CSP: النسخة العامة من canvas-confetti بتبني Worker من blob:، وده ممنوع مع script-src 'self'.
//    نستبدلها بنسخة ترسم على canvas عادي (بدون worker) — نفس الشكل، صفر console errors.
if (window.confetti && typeof window.confetti.create === 'function') {
    var _confettiCanvas = document.createElement('canvas');
    _confettiCanvas.style.cssText = 'position:fixed;top:0;left:0;width:100%;height:100%;pointer-events:none;z-index:9999';
    document.body.appendChild(_confettiCanvas);
    var _confettiDraw = window.confetti.create(_confettiCanvas, { useWorker: false, resize: true });
    // احترام prefers-reduced-motion: مفيش تأثيرات متحركة لما المستخدم يطلب تقليل الحركة.
    window.confetti = function () {
        if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
        return _confettiDraw.apply(this, arguments);
    };
    window.confetti.create = function () { return _confettiDraw; };
}
// رابط استعادة كلمة المرور لازم يتلقط قبل createClient — المكتبة بتستهلك الـhash
// وتمسحه من العنوان، فبعد كده مفيش أثر يقول إن الشخص جاي من رابط استعادة.
try{
    var _hrefNow=window.location.href||'';
    if(/type=recovery/.test(_hrefNow)||/[?&]recovery=1/.test(_hrefNow)){
        sessionStorage.setItem('rafeeq_recovery_pending','1');
    }
    // نفس الحكاية لتأكيد الإيميل بعد التسجيل: لازم يحدد كلمة مرور قبل ما يدخل التطبيق
    if(/type=signup/.test(_hrefNow)){
        sessionStorage.setItem('rafeeq_signup_pending','1');
    }
}catch(e){}
const SUPABASE_URL='https://egfghaburpehmuhyepjd.supabase.co';
const SUPABASE_KEY='sb_publishable_S1myIjMgZ3KLeoINoUBASg_JqJBkh6Y';
const sb=supabase.createClient(SUPABASE_URL,SUPABASE_KEY);

// ❌ ADMIN_EMAIL removed: admin access is decided by Supabase RLS + RPC is_current_user_admin.
//    See supabase-rls-fix.sql. Never trust an email/role stored in browser JS.
const PLAN_PRICES = Object.freeze({ pro: 250 }); // الاشتراك الشهري — الرقم هنا وفي landing.html فقط

// ============ STATE ============
let currentUser=null,userProfile=null,kids=[],sessions=[];
let currentSession={trials:[],trials_log:[],index:0,total:0,independent:0,prompted:0,kidId:null,sound:'',level:'',protocol:'',isScenario:false,isStory:false,isMinimalPairs:false};
let recognition=null,chartInstance=null;
let adminCurrentTab='users',adminAllTherapists=[],adminAllPayments=[];
let selectedPlanType='pro',selectedPlanPrice=250;
let currentLibTab='atlas';
let voiceRecorder=null,voiceChunks=[],recordedBlob=null,currentRecWord=null;
let pendingParentToken=null,onboardingStep=0;
let isFocusMode=false,isClinicModeActive=false;
let currentSessionMode='articulation';
let consecutiveSuccesses=0,consecutiveFailures=0,autoAdjustEnabled=true;
let icfAssessment=null,authMode='login';
let voiceCmdRecognition=null,isVoiceCmdActive=false;
let dysfluencyCount=0,speechTimerInterval=null,speechTimerSeconds=0,isSpeechTimerRunning=false;
let assessmentAnswers={};
let rewardCount=0,sessionTimerToolInterval=null,sessionTimerToolSeconds=0,sessionTimerToolRunning=false;
let mirrorStream=null,soundMeterStream=null,soundMeterInterval=null;
let breathingInterval=null,breathingTimeout=null;
let currentScaleTab = 'pcc'; // ✅ جديد للمقاييس

// ============ CONSTANTS ============
const PROMPT_LEVELS={independent:{label:'مستقل',score:100,color:'var(--secondary)',bg:'#dcfce7'},visual:{label:'بصري',score:75,color:'#3b82f6',bg:'#dbeafe'},verbal:{label:'لفظي',score:50,color:'var(--accent)',bg:'#fef3c7'},tactile:{label:'لمسي',score:25,color:'#f97316',bg:'#fed7aa'},full:{label:'كامل',score:0,color:'var(--danger)',bg:'#fecaca'},wrong:{label:'خطأ',score:0,color:'var(--danger)',bg:'#fecaca'}};
const HIERARCHY=[{key:'isolation',label:'حرف مفرد',icon:'🔤'},{key:'syllable',label:'مقطع',icon:'📝'},{key:'word_first',label:'كلمة - أول',icon:'▶️'},{key:'word_mid',label:'كلمة - وسط',icon:'⏸️'},{key:'word_last',label:'كلمة - آخر',icon:'⏹️'},{key:'phrase',label:'عبارة من كلمتين',icon:'💬'},{key:'sentence',label:'جملة كاملة',icon:'🗣️'},{key:'conversation',label:'كلام تلقائي/محادثة',icon:'🌊'}];
// المستويات اللي بتبني مادة الكلمات (بقية المستويات ليها مادة خاصة).
const WORD_LEVELS=['word_first','word_mid','word_last'];
// إطار كل مستوى: إيه المطلوب من الطفل بالظبط (بيتعرض كتلميح للأخصائي، مش كجملة مفروضة).
const LEVEL_FRAME={
    isolation:'قول الصوت لوحده',
    syllable:'قول الصوت في مقطع',
    word_first:'قول الكلمة',
    word_mid:'قول الكلمة',
    word_last:'قول الكلمة',
    phrase:'حط الكلمة في عبارة من كلمتين (دي … / عايز …)',
    sentence:'حط الكلمة في جملة كاملة',
    conversation:'اسأل سؤال مفتوح واستنى جملة تلقائية'
};
const SESSION_KIND_LABELS={scenario:'سيناريو روتين',story:'قصة تفاعلية',semantic:'لغة (تصنيف دلالي)',minimal_pairs:'تمييز سمعي',language_assessment:'تقييم لغوي',dynamic_assessment:'تقييم ديناميكي',assessment:'تقييم',baseline:'خط أساس'};
function levelLabel(k){if(SESSION_KIND_LABELS[k])return SESSION_KIND_LABELS[k];const h=HIERARCHY.find(function(x){return x.key===k});return h?h.label:(k||'')}
function levelPositionWord(k){
    return ({isolation:'الصوت المفرد',syllable:'المقاطع',word_first:'أول الكلمة',word_mid:'وسط الكلمة',word_last:'آخر الكلمة',phrase:'عبارة من كلمتين',sentence:'جملة كاملة',conversation:'الكلام التلقائي',scenario:'الموقف الروتيني',story:'جمل القصة',semantic:'التصنيف الدلالي',minimal_pairs:'التمييز السمعي'})[k]||'الكلمات';
}
function homeworkFor(sound,level){
    if(level==='scenario') return 'كرّر نفس الروتين في البيت بنفس الكلمات (8 كلمات) في الموقف الحقيقي — مرة واحدة في اليوم، و10 دقايق كفاية.';
    if(level==='story') return 'اقرأ القصة تاني واسأل أسئلة الفهم الخمسة، وخلّي الطفل يحكيها بكلماته.';
    return 'تدريب /'+(sound||'—')+'/ في '+levelPositionWord(level)+' — 10 دقايق يومياً، الأفضل تقسيمها على 3 مرات قصيرة، وموقف واحد بره العيادة (البيت أو المدرسة).';
}
// ✅ قاعدة إتقان واحدة تُستخدم في كل مكان (واجهة + جلسة + تقارير)
// الإتقان = جلستان على يومين مختلفين، نسبة ≥80%، وكل جلسة فيها ≥10 محاولات.
// السبب: جلسة 4 محاولات بنسبة 80% هي 3 من 4 — مش عيّنة كفاية عشان نقول «اتقن».
// weighted_score يظل مؤشراً تدريبياً فقط؛ لا يمنح إتقاناً بمفرده.
// المنطق المهني: establishment → generalization → maintenance (ASHA).
const MASTERY_RULE=Object.freeze({minScore:80,minIndependent:80,sessions:2,distinctDays:2,minTrials:10});
const MASTERY_TRIALS_NOTE='الجلسة بتتحسب في الإتقان لو فيها '+MASTERY_RULE.minTrials+' محاولات على الأقل. الجلسة الأقصر بتتسجل وبتظهر في السجل، بس مش بتُحتسب كدليل إتقان.';
function getSessionTrials(s){
    if(!s) return 0;
    const t=Number(s.total_attempts);
    if(Number.isFinite(t)&&t>0) return t;
    const logs=Array.isArray(s.trials)?s.trials:[];
    return logs.length;
}
// الرقم الوحيد المعروض لأي جلسة = نسبة الصح المستقل (من غير مساعدة ÷ كل المحاولات).
// مفيش خلطة موزونة: أوزان التلميحات (100/75/50/25) ما وراهاش معيار منشور، فاتشالت من العرض والحساب.
// weighted_score اللي بيرجع من السيرفر (لحد ما يتعدّل) مش بيتقري هنا.
// ✅ فحص شكل الإيميل قبل إنشاء أي حساب جديد. مش بيمنع الدخول لحساب موجود.
//    القاعدة: الامتداد الأخير (بعد آخر نقطة) لازم يكون حروف بس. عشان كده
//    'asc.12@gmail.com.1992' مرفوض — فيه نقطة زيادة بعد الامتداد.
//    وsubdomains مقبولة: name@mail.example.co.uk
function emailShapeError(email){
    var v=String(email==null?'':email).trim();
    if(!v)return 'اكتب الإيميل الأول';
    if(/\s/.test(v))return 'الإيميل مش فيه مسافات — اكتبه كله ورا بعضه';
    var parts=v.split('@');
    if(parts.length!==2)return 'الإيميل لازم يكون فيه @ واحدة بس، زي name@gmail.com';
    var local=parts[0],dom=parts[1];
    if(!local)return 'الإيميل ناقص الاسم اللي قبل @ — زي name@gmail.com';
    if(/^\.|\.$|\.\./.test(local))return 'قبل @ فيه نقطة زيادة — زي name@gmail.com';
    if(!dom)return 'الإيميل ناقصه الجزء اللي بعد @ — زي gmail.com';
    if(/^\.|\.$|\.\./.test(dom))return 'بعد @ فيه نقطة زيادة — زي gmail.com';
    var labels=dom.split('.');
    if(labels.length<2)return 'بعد @ لازم يكون فيه نقطة وامتداد، زي gmail.com';
    var tld=labels[labels.length-1];
    if(!/^[A-Za-z]{2,24}$/.test(tld))return 'بعد النقطة الأخيرة لازم يكون امتداد الموقع بحروف بس (زي com أو net). الأرقام أو نقطة زيادة بعد الامتداد بتخلي الإيميل مش صحيح';
    for(var i=0;i<labels.length;i++){
        if(!/^[A-Za-z0-9-]{1,63}$/.test(labels[i]))return 'فيه جزء في الدومين مش صح — الدومين بيبقى حروف وأرقام وشرطة بس';
    }
    return '';
}
function getSessionScore(s){
    return getIndependentPct(s);
}
function getSessionDay(s){
    const d=new Date(s?.completed_at||s?.created_at||0);
    if(Number.isNaN(d.getTime())) return '';
    return `${d.getFullYear()}-${d.getMonth()+1}-${d.getDate()}`;
}
// الاستقلالية مصدرها الخادم (independent_pct)؛ نرجع للمعدل المحسوب للصفوف القديمة فقط.
function getIndependentPct(s){
    if(!s) return 0;
    const p=Number(s.independent_pct);
    if(Number.isFinite(p)) return Math.max(0,Math.min(100,p));
    const ind=Number(s.independent_count),tot=Number(s.total_attempts);
    if(Number.isFinite(ind)&&Number.isFinite(tot)&&tot>0) return Math.max(0,Math.min(100,ind/tot*100));
    return 0;
}
function evaluateMastery(list){
    // التقييمات والتقديرات الآلية مستبعدة — تماماً زي supabase-clinical-safety.sql (coalesce(is_estimate,false)=false).
    // السيناريو والقصة والتمييز السمعي والتصنيف الدلالي مش مستويات إتقان — دول تعميم ولغة.
    const NON_MASTERY_POSITIONS=['scenario','story','minimal_pairs','semantic'];
    const valid=(Array.isArray(list)?list:[]).filter(s=>
        !['assessment','baseline','language_assessment','dynamic_assessment'].includes(s.protocol)
        && s.is_estimate!==true
        && NON_MASTERY_POSITIONS.indexOf(String(s.target_position||s.position||''))===-1
    );
    const accurate=valid.filter(s=>getSessionScore(s)>=MASTERY_RULE.minScore && getIndependentPct(s)>=MASTERY_RULE.minIndependent);
    // ✅ شرط عدد المحاولات: جلسة أقل من 10 محاولات ما بتحسبش إتقان مهما كانت نسبتها.
    const good=accurate.filter(s=>getSessionTrials(s)>=MASTERY_RULE.minTrials);
    const shortCount=accurate.length-good.length;
    const days=new Set(good.map(getSessionDay).filter(Boolean));
    const mastered=good.length>=MASTERY_RULE.sessions && days.size>=MASTERY_RULE.distinctDays;
    let status;
    if(mastered) status='متقن';
    else if(shortCount>0&&good.length<MASTERY_RULE.sessions) status='محتاج جلسة تانية: '+shortCount+' جلسة بدقة كافية بس أقل من '+MASTERY_RULE.minTrials+' محاولة (مش محسوبة)';
    else status=`${good.length}/${MASTERY_RULE.sessions} جلسات مستقلة (${days.size}/${MASTERY_RULE.distinctDays} أيام)`;
    return {mastered,count:good.length,days:days.size,needed:MASTERY_RULE.sessions,shortCount,minTrials:MASTERY_RULE.minTrials,pct:Math.min(100,Math.round(good.length/MASTERY_RULE.sessions*100)),independentMin:MASTERY_RULE.minIndependent,status};
}



const PHONEME_ATLAS={'ب':{n:'الباء',aMin:2,aMax:3,w1:['باب','بطة','بيت'],w2:['صابون','طبيب'],w3:['قلب','دب','أرنب','عنب']},'ت':{n:'التاء',aMin:3,aMax:4,w1:['توت','تفاح','تاج'],w2:['كتب','مفتاح'],w3:['بنت','زيت','بيت']},'ث':{n:'الثاء',aMin:4,aMax:6,w1:['ثعلب','ثوم'],w2:['مثلث','أثاث'],w3:['حديث','بحث']},'ج':{n:'الجيم',aMin:4,aMax:5,w1:['جمل','جبل'],w2:['نجمة','سجادة'],w3:['برج','ثلج']},'ح':{n:'الحاء',aMin:4,aMax:6,w1:['حمار','حصان'],w2:['بحر','نحلة'],w3:['صح','ريح']},'خ':{n:'الخاء',aMin:4,aMax:6,w1:['خبز','خروف'],w2:['مخدة','بخار'],w3:['شيخ','بطيخ']},'د':{n:'الدال',aMin:2,aMax:3,w1:['دب','دجاجة'],w2:['مدينة','هدية'],w3:['قرد','ورد']},'ذ':{n:'الذال',aMin:4,aMax:6,w1:['ذهب','ذئب'],w2:['مذيع','أذن'],w3:['لذيذ','أخذ']},'ر':{n:'الراء',aMin:5,aMax:6,w1:['رمان','رمل'],w2:['برتقال','فراولة'],w3:['قمر','بحر']},'ز':{n:'الزاي',aMin:5,aMax:6,w1:['زرافة','زيتون'],w2:['مزرعة','جزر'],w3:['خبز','كنز']},'س':{n:'السين',aMin:4,aMax:5,w1:['سمكة','ساعة'],w2:['مدرسة','مسجد'],w3:['شمس','رأس']},'ش':{n:'الشين',aMin:4,aMax:5,w1:['شمس','شجرة'],w2:['مشط','مشمش'],w3:['ريش','عيش']},'ص':{n:'الصاد',aMin:6,aMax:7,w1:['صقر','صاروخ'],w2:['مصري','مصر'],w3:['مقص','خلاص']},'ض':{n:'الضاد',aMin:6,aMax:7,w1:['ضفدع','ضوء'],w2:['مضرب','بيضة'],w3:['أرض','بعض']},'ط':{n:'الطاء',aMin:5,aMax:6,w1:['طائر','طماطم'],w2:['مطر','بطة'],w3:['بساط','قط']},'ظ':{n:'الظاء',aMin:6,aMax:7,w1:['ظبي','ظهر'],w2:['مظلة','منظار'],w3:['حظ','حفظ']},'ع':{n:'العين',aMin:4,aMax:6,w1:['عين','عصفور'],w2:['معلمة','ملعقة'],w3:['ممنوع','شارع']},'غ':{n:'الغين',aMin:5,aMax:6,w1:['غزال','غيمة'],w2:['بغداد','بغل'],w3:['صمغ','بلغ']},'ف':{n:'الفاء',aMin:3,aMax:4,w1:['فيل','فراولة'],w2:['مفتاح','تلفون'],w3:['خروف','سيف']},'ق':{n:'القاف',aMin:5,aMax:6,w1:['قمر','قطة'],w2:['نقطة','بقرة'],w3:['ورق','طبق']},'ك':{n:'الكاف',aMin:4,aMax:5,w1:['كلب','كتاب'],w2:['مكتب','سكر'],w3:['ديك','سمك']},'ل':{n:'اللام',aMin:4,aMax:5,w1:['ليمون','لبن'],w2:['قلم','ملعقة'],w3:['جمل','ليل']},'م':{n:'الميم',aMin:1,aMax:2,w1:['ماما','موزة'],w2:['قميص','ليمون'],w3:['قلم','فم']},'ن':{n:'النون',aMin:2,aMax:3,w1:['نمر','نحلة'],w2:['عنب','سنجاب'],w3:['عين','فن']},'هـ':{n:'الهاء',aMin:2,aMax:4,w1:['هدهد','هلال'],w2:['نهر','شهر'],w3:['وجه','مياه']},'و':{n:'الواو',aMin:2,aMax:3,w1:['وردة','ولد'],w2:['موزة','نور'],w3:['دلو','جرو']},'ي':{n:'الياء',aMin:2,aMax:3,w1:['يد','يوم'],w2:['بيت','كيس'],w3:['كرسي','شاي']},'ء':{n:'الهمزة',aMin:2,aMax:4,w1:['أسد','أرنب'],w2:['سأل','سؤال'],w3:['بدأ','قرأ']}};

// محطات النمو مشتقّة من أعمار الأطلس نفسه (aMin) — عشان ما يبقاش في جدولين بأعمار متضاربة.
// الرقم = أول عمر بيظهر فيه الصوت في الأطلس، مش عمر الإتقان الكامل.
const PHONEME_CLASS={'ب':'شفوية','م':'شفوية','و':'شفوية','ف':'شفوية أسنانية','ت':'لثوية أمامية','د':'لثوية أمامية','ن':'لثوية أمامية','ل':'لثوية أمامية','ر':'لثوية مكرّرة','س':'صفيرية','ز':'صفيرية','ص':'صفيرية مفخمة','ش':'غارية','ج':'غارية-لثوية','ث':'بين أسنانية','ذ':'بين أسنانية','ظ':'بين أسنانية مفخمة','ط':'لثوية مفخمة','ض':'لثوية مفخمة','ك':'طبقية','غ':'طبقية','خ':'طبقية','ق':'لهوية','ح':'حلقية','ع':'حلقية','هـ':'حنجرية','ء':'حنجرية (وقف مزمار)'};
const MILESTONES=(function(){
    const bands={};
    Object.keys(PHONEME_ATLAS).forEach(function(s){
        const a=PHONEME_ATLAS[s].aMin;
        const key=a+'-'+(a+1);
        (bands[key]=bands[key]||[]).push(s);
    });
    return Object.keys(bands).sort(function(a,b){return parseInt(a,10)-parseInt(b,10)}).map(function(k){
        return {age:k+' سنوات',letters:bands[k],note:bands[k].map(function(s){return PHONEME_CLASS[s]||''}).filter(function(v,i,arr){return arr.indexOf(v)===i}).join(' / ')};
    });
})();
// ✅ المصدر مكتوب صريح في الأطلس وفي الشاشة (قرار v42): معايير أردنية واحدة، مش «دراسات عربية» بدون نسبة.
// المصدر: Amayreh & Dyson (1998), The acquisition of Arabic consonants, JSLHR 41(3), 642–653 —
// 180 طفلاً أردنياً من 2;0 لـ6;4، ومعيار الاكتساب 75% صح في كل مواضع الكلمة.
// الأصوات المتأخرة (ث ذ ظ ض ص ق ع ز ...) مكمّلة بـ Amayreh (2003) لحد 8;4.
const PHONEME_AGE_SOURCE='Amayreh & Dyson (1998) — معايير اكتساب الأصوات عند أطفال أردنيين (180 طفلاً، 2;0–6;4، معيار 75% في كل مواضع الكلمة)، والأصوات المتأخرة مكمّلة بـ Amayreh (2003) لحد 8;4.';
const PHONEME_AGE_NOTE='الأعمار دي مأخوذة من معايير أردنية (Amayreh & Dyson 1998)، ومقرّبة لسنتين، ومسجّلة كعمر ظهور أول — مش عمر إتقان كامل ومش حد تشخيصي. اللهجة المصرية بتحقق /ج/ و/ق/ و/ث/ و/ذ/ و/ظ/ بشكل مختلف، فالعمر مرجع للأخصائي مع ملاحظة اللهجة.';
const PHONEME_AGE_CAVEATS=['ث','ذ','ز','ع','ق','ج','هـ','ي'];
const PHONEME_AGE_CAVEAT_NOTE='تنبيه أمانة: في 8 أصوات (ث ذ ز ع ق ج هـ ي) الملخصات المنشورة لنفس الدراسة بتختلف في تصنيف العمر (بعضها بيحطها بعد 6;4 في النطق الفصيح)، فالعمر المكتوب هنا مرجع تقديري مش حد تشخيصي — راجع جدول الورقة الأصلية قبل ما تستخدمه في تقرير.';
const MILESTONES_NOTE='المحطات دي مشتقّة من أعمار الظهور الأولى في نفس أطلس الأصوات ('+PHONEME_AGE_SOURCE.split('—')[0].trim()+')، ومش عمر إتقان كامل ومش معيار تشخيصي.';
const DIALECTS=[{v:'egyptian',l:'مصرية'},{v:'levantine',l:'شامية'},{v:'gulf',l:'خليجية'},{v:'saudi',l:'حجازية/نجدية'},{v:'maghrebi',l:'مغاربية'},{v:'other',l:'أخرى'}];

// ✅ قاعدة اللهجة: حروف بتختلف تحقيقها بين اللهجات العربية.
// لو حصل إبدال/خطأ على حرف من دول، ما نعتبرهوش «خطأ صوتي» نهائي — غالباً فرق لهجي.
// القرار: نعلّم الجلسة `is_estimate` (تقدير آلي مستبعد من الإتقان) لحد ما الأخصائي يراجعها.
const DIALECT_SENSITIVE=Object.freeze({
    egyptian:['ق','ج','ض','ظ','ر'],
    levantine:['ق','ج','ض','ظ','ك'],
    gulf:['ق','ج','ض','ظ','ر'],
    saudi:['ق','ج','ض','ظ','ر'],
    maghrebi:['ق','ج','ض','ظ','ر'],
    other:[]
});
function dialectSensitiveLetters(word,dialect){
    const set=DIALECT_SENSITIVE[dialect||'other']||[];
    return Array.from(new Set(String(word||'').split(''))).filter(ch=>set.includes(ch));
}
function dialectReviewNeeded(logs,kid){
    const d=kid&&kid.dialect?kid.dialect:'other';
    if(d==='other') return false;
    return (Array.isArray(logs)?logs:[]).some(x=>
        x&&x.errorType==='substitution'&&dialectSensitiveLetters(x.w||x.word||'',d).length>0
    );
}

// ✅ تقييم ديناميكي: اختبار → تعليم → إعادة اختبار (test–teach–retest).
// الف gain الكبير بعد تعليم قليل يرجّح «فرق لغوي/قابلية تعلّم»؛ الضعيف يرجّح إحالة لتقييم متكامل.
// دايمّا تقديري (is_estimate) ومش درجة معيارية ولا تشخيص.
function dynamicAssessmentRecord(pre,post,help){
    const pct=a=>{const v=Array.isArray(a)?a:[];if(!v.length)return null;return Math.round(v.filter(x=>x&&x.prompt==='independent').length/v.length*100)};
    const before=pct(pre),after=pct(post);
    const gain=(before===null||after===null)?null:after-before;
    const interpretation=gain===null?'بيانات غير كافية — مفيش تفسير':
        gain>=25?'استجابة للتعليم — يرجّح فرق لغوي/ثقافي، ويحتاج تأكيد الأخصائي':
        gain>=10?'تحسّن محدود — قياس إضافي في سياق ثانٍ':
        'تحسّن ضعيف رغم التعليم — يُنصح بإحالة لتقييم متكامل';
    return {before,after,gain,help:String(help||'نمذجة + تكرار موجّه'),interpretation,protocol:'dynamic_assessment',is_estimate:true};
}

// ============ السيناريوهات (روتين يومي للتعميم) ============
// 8 عناصر لكل سيناريو (كانت 5) عشان السيناريو يبقى قابل للاستخدام كجلسة مش عيّنة.
// كل خطوة ليها تلميح سريري مبني على الكلمة نفسها: سؤال مفتوح + أول مقطع كتلميح لفظي.
// السيناريو مش مادة محمّلة على صوت واحد: بيدرّب التعميم في موقف حقيقي.
const SCENARIO_RAW={
    morning:{name:'الصباح',icon:'🌅',ask:'إيه اللي بيحصل في الصبح قبل ما نخرج؟',steps:[['منبه','⏰'],['سرير','🛏️'],['حمام','🚿'],['فطار','🍳'],['مدرسة','🏫'],['فرشة سنان','🪥'],['هدوم','👕'],['شنطة','🎒']]},
    wakeup:{name:'الصحيان',icon:'☀️',ask:'إيه أول حاجة بتعملها لما تصحى؟',steps:[['عين','👁️'],['صحي','🙋'],['تمدد','🧘'],['شبشب','🩴'],['وش','😊'],['مخدة','🛌'],['بطانية','🛏️'],['ستارة','🪟']]},
    evening:{name:'المساء',icon:'🌆',ask:'إيه اللي بنعمله في المساء؟',steps:[['غروب','🌇'],['عشاء','🍽️'],['تلفزيون','📺'],['حكاية','📖'],['نور','💡'],['كنبة','🛋️'],['ملعقة','🥄'],['طبق','🍽️']]},
    bathroom:{name:'الحمام',icon:'🚿',ask:'إيه اللي بنستخدمه في الحمام؟',steps:[['حمام','🚿'],['مية','💧'],['صابون','🧼'],['فوطة','🧻'],['إيد','🤲'],['شامبو','🧴'],['معجون','🦷'],['فرشاة','🪥']]},
    eating:{name:'الأكل',icon:'🍽️',ask:'إيه اللي على السفرة وقت الأكل؟',steps:[['سفرة','🍽️'],['طبق','🍛'],['معلقة','🥄'],['عيش','🍞'],['مية','💧'],['كوباية','🥤'],['شوكة','🍴'],['حلة','🍲']]},
    sleep:{name:'النوم',icon:'🌙',ask:'إيه اللي بنعمله قبل ما ننام؟',steps:[['بيجاما','🩱'],['سرير','🛏️'],['مخدة','🛌'],['حكاية','📖'],['نور','💡'],['بطانية','🛏️'],['دبدوب','🧸'],['ساعة','⏰']]},
    school:{name:'المدرسة',icon:'🏫',ask:'إيه اللي في شنطة المدرسة؟',steps:[['شنطة','🎒'],['قلم','✏️'],['كراسة','📓'],['أستاذ','👨‍🏫'],['أصحاب','👦'],['كتاب','📚'],['مسطرة','📏'],['ممحاة','🧽']]},
    play:{name:'اللعب',icon:'⚽',ask:'إيه اللي بنلعب بيه؟',steps:[['لعبة','🧸'],['كرة','⚽'],['عربية','🚗'],['عروسة','🪆'],['مكعبات','🧱'],['بازل','🧩'],['بالونة','🎈'],['دبدوب','🧸']]},
    dressing:{name:'اللبس',icon:'👕',ask:'إيه اللي بنلبسه؟',steps:[['تيشيرت','👕'],['بنطلون','👖'],['شراب','🧦'],['جزمة','👟'],['طاقية','🧢'],['جاكيت','🧥'],['فيست','🦺'],['نضارة','👓']]},
    prayer:{name:'الصلاة',icon:'🕌',ask:'إيه اللي بنعمله قبل الصلاة؟',steps:[['سجادة','🧎'],['وضوء','💧'],['تكبير','🙏'],['سجود','🤲'],['دعاء','🤲'],['مسجد','🕌'],['أذان','🕌'],['قرآن','📖']]},
    shopping:{name:'التسوق',icon:'🛒',ask:'إيه اللي بنجيبه من السوق؟',steps:[['سوق','🏪'],['عربية','🛒'],['فلوس','💰'],['كاشير','💳'],['شنطة','🛍️'],['سلة','🧺'],['ميزان','⚖️'],['خضار','🥬']]},
    doctor:{name:'عند الدكتور',icon:'🏥',ask:'إيه اللي بنستخدمه عند الدكتور؟',steps:[['دكتور','👨‍⚕️'],['سماعة','🩺'],['دوا','💊'],['حقنة','💉'],['عيادة','🏥'],['ترمومتر','🌡️'],['لاصق','🩹'],['كمامة','😷']]},
    visit:{name:'زيارة',icon:'🏠',ask:'إيه اللي بنعمله لما نزور حد؟',steps:[['تيتة','👵'],['جدو','👴'],['شاي','☕'],['كيك','🍰'],['سلام','👋'],['باب','🚪'],['كنبة','🛋️'],['صور','🖼️']]},
    birthday:{name:'عيد ميلاد',icon:'🎂',ask:'إيه اللي في عيد الميلاد؟',steps:[['تورتة','🎂'],['شمع','🕯️'],['بالون','🎈'],['هدية','🎁'],['أغنية','🎵'],['عصير','🧃'],['كيك','🍰'],['صحاب','👦']]},
    eid:{name:'العيد',icon:'🎉',ask:'إيه اللي بنعمله في العيد؟',steps:[['عيدية','💵'],['هدوم','👕'],['حلاوة','🍬'],['تهنئة','🎊'],['زيارة','🚗'],['مسجد','🕌'],['صور','🖼️'],['عربية','🚗']]},
    travel:{name:'السفر',icon:'✈️',ask:'إيه اللي بنجهزه للسفر؟',steps:[['شنطة','🧳'],['مطار','✈️'],['طيارة','🛫'],['تذكرة','🎫'],['باسبور','📘'],['تاكسي','🚕'],['فندق','🏨'],['بحر','🌊']]}
};
// أول مقطع من الكلمة كتلميح لفظي (مش تخمين: هو بداية الكلمة نفسها).
function firstCue(word){
    var w=String(word||'').trim();
    if(w.length<=2) return w;
    var parts=w.split(' ');
    var head=parts[0];
    return (head.length<=2?head:head.slice(0,2))+'…';
}
const SCENARIOS=(function(){
    var out={};
    Object.keys(SCENARIO_RAW).forEach(function(id){
        var raw=SCENARIO_RAW[id];
        out[id]={name:raw.name,icon:raw.icon,ask:raw.ask,steps:raw.steps.map(function(x){
            return {w:x[0],e:x[1],p:'scenario',hint:'اسأل: «'+raw.ask+'» — ولو ماردش قدّم أول مقطع: «'+firstCue(x[0])+'».'};
        })};
    });
    return out;
})();

// ============ القصص التفاعلية ============
// كل خطوة ليها سؤال فهم مكتوب على الجملة نفسها (كان «إيه اللي حصل؟» عام لكل القصص).
// القصة روتين مش مادة محمّلة على صوت واحد، و«sounds» بتتحسب من كلماتها.
const STORY_RAW={
    morning:{title:'صباح أحمد',icon:'🌅',color:'#F59E0B',sounds:['ش','م','ط'],steps:[
        ['أحمد صحي من النوم شاف الشمس. قول: شمس','شمس','☀️','أحمد شاف إيه لما صحي؟'],
        ['غسل وشه بالميّة. قول: وش','وش','😊','غسل إيه بالميّة؟'],
        ['لبس قميص. قول: قميص','قميص','👕','لبس إيه؟'],
        ['فطر مع ماما. قول: فطار','فطار','🍳','فطر مع مين؟'],
        ['راح المدرسة بالشنطة. قول: شنطة','شنطة','🎒','راح فين بالشنطة؟']]},
    wakeup:{title:'الصحيان',icon:'☀️',color:'#FBBF24',sounds:['ش','ي'],steps:[
        ['أحمد صحي من النوم. قول: صحي','صحي','🙋','مين اللي صحي من النوم؟'],
        ['فتح عينه. قول: عين','عين','👁️','فتح إيه؟'],
        ['اتمدد في السرير. قول: تمدد','تمدد','🧘','اتمدد فين؟'],
        ['لبس الشبشب. قول: شبشب','شبشب','🩴','لبس إيه في رجله؟'],
        ['راح الحمام يغسل وشه. قول: وش','وش','😊','راح الحمام يعمل إيه؟']]},
    evening:{title:'مساء العيلة',icon:'🌆',color:'#8B5CF6',sounds:['و','ر'],steps:[
        ['الشمس غابت. قول: غروب','غروب','🌇','الشمس عملت إيه؟'],
        ['العيلة قعدت تاكل عشاء. قول: عشاء','عشاء','🍽️','العيلة قعدت تاكل إيه؟'],
        ['أحمد شاف تلفزيون. قول: تلفزيون','تلفزيون','📺','أحمد شاف إيه؟'],
        ['ماما قالت حكاية. قول: حكاية','حكاية','📖','ماما قالت إيه؟'],
        ['قفلوا النور. قول: نور','نور','💡','قفلوا إيه؟']]},
    prayer:{title:'وقت الصلاة',icon:'🕌',color:'#10B981',sounds:['ء','د'],steps:[
        ['أحمد سمع الأذان. قول: أذان','أذان','🕌','أحمد سمع إيه؟'],
        ['فرش السجادة. قول: سجادة','سجادة','🧎','فرش إيه؟'],
        ['توضى بالميّة. قول: وضوء','وضوء','💧','توضى بإيه؟'],
        ['كبر وصلى. قول: صلى','صلى','🙏','أحمد عمل إيه بعد ما كبّر؟'],
        ['دعى ربنا. قول: دعاء','دعاء','🤲','دعى لمين؟']]},
    animals:{title:'حديقة الحيوان',icon:'🦁',color:'#10B981',sounds:['د','ق','هـ'],steps:[
        ['راح حديقة الحيوان. قول: حديقة','حديقة','🌳','راح فين؟'],
        ['شاف أسد كبير. قول: أسد','أسد','🦁','شاف إيه كبير؟'],
        ['شاف فيل بيشرب. قول: فيل','فيل','🐘','مين اللي بيشرب؟'],
        ['شاف زرافة طويلة. قول: زرافة','زرافة','🦒','مين اللي طويل؟'],
        ['شاف قرد يلعب. قول: قرد','قرد','🐒','مين اللي بيلعب؟']]},
    market:{title:'السوق',icon:'🍎',color:'#EF4444',sounds:['س','و','م'],steps:[
        ['راح السوق مع ماما. قول: سوق','سوق','🏪','راح فين؟'],
        ['شروا تفاح أحمر. قول: تفاح','تفاح','🍎','شروا إيه أحمر؟'],
        ['شروا موز. قول: موز','موز','🍌','شروا إيه كمان؟'],
        ['شروا سمك. قول: سمك','سمك','🐟','شروا إيه من السوق؟'],
        ['رجعوا بالشنطة. قول: شنطة','شنطة','🛍️','رجعوا بإيه؟']]},
    shopping:{title:'يوم التسوق',icon:'🛒',color:'#EC4899',sounds:['ش','ر','هـ'],steps:[
        ['ماما راحت السوق. قول: سوق','سوق','🏪','ماما راحت فين؟'],
        ['خدت عربية كبيرة. قول: عربية','عربية','🛒','خدت إيه؟'],
        ['حطت فيها الحاجات. قول: حاجات','حاجات','📦','حطت إيه في العربية؟'],
        ['دفعت للكاشير. قول: كاشير','كاشير','💳','دفعت لمين؟'],
        ['رجعت بالشنطة. قول: شنطة','شنطة','🛍️','رجعت بإيه؟']]},
    eid:{title:'فرحة العيد',icon:'🎉',color:'#F59E0B',sounds:['هـ','د','ي'],steps:[
        ['جه العيد. قول: عيد','عيد','🎉','جه إيه؟'],
        ['أحمد لبس هدوم جديدة. قول: هدوم','هدوم','👕','لبس إيه؟'],
        ['خد عيدية من بابا. قول: عيدية','عيدية','💵','خد إيه من بابا؟'],
        ['راح زار تيتة. قول: تيتة','تيتة','👵','راح زار مين؟'],
        ['أكل حلاوة. قول: حلاوة','حلاوة','🍬','أكل إيه؟']]},
    doctor:{title:'عند الدكتور',icon:'🏥',color:'#EF4444',sounds:['ت','ب','ع'],steps:[
        ['أحمد تعبان. قول: تعبان','تعبان','🤒','أحمد ماله؟'],
        ['راح للدكتور. قول: دكتور','دكتور','👨‍⚕️','راح لمين؟'],
        ['الدكتور سمع صدره. قول: سمع','سمع','🩺','الدكتور عمل إيه؟'],
        ['كتبله دوا. قول: دوا','دوا','💊','كتبله إيه؟'],
        ['رجع البيت يرتاح. قول: بيت','بيت','🏠','رجع فين؟']]},
    travel:{title:'رحلة سعيدة',icon:'✈️',color:'#3B82F6',sounds:['ر','ط','ء'],steps:[
        ['أحمد هيسافر. قول: سفر','سفر','✈️','أحمد هيعمل إيه؟'],
        ['جهز الشنطة. قول: شنطة','شنطة','🧳','جهز إيه؟'],
        ['راح المطار بالعربية. قول: مطار','مطار','🛫','راح فين؟'],
        ['طلع الطيارة. قول: طيارة','طيارة','✈️','طلع إيه؟'],
        ['شاف السحاب من فوق. قول: سحاب','سحاب','☁️','شاف إيه من فوق؟']]}
};
const INTERACTIVE_STORIES=(function(){
    var out={};
    Object.keys(STORY_RAW).forEach(function(id){
        var raw=STORY_RAW[id];
        var steps=raw.steps.map(function(x){return {sentence:x[0],word:x[1],emoji:x[2],q:x[3]};});
        out[id]={title:raw.title,icon:raw.icon,color:raw.color,sounds:raw.sounds,steps:steps,
            questions:steps.map(function(s){return s.q;})};
    });
    return out;
})();
const STORY_QUESTIONS_NOTE='أسئلة الفهم مكتوبة على كل جملة من القصة نفسها، مش سؤال عام. القصة روتين للغة والتعميم، مش مادة محمّلة على صوت واحد.';

const SEMANTIC_CATEGORIES={
    fruits:{name:'فواكه',icon:'🍎',items:[{w:'تفاح',e:'🍎'},{w:'موز',e:'🍌'},{w:'برتقال',e:'🍊'},{w:'عنب',e:'🍇'},{w:'فراولة',e:'🍓'},{w:'بطيخ',e:'🍉'},{w:'مانجو',e:'🥭'},{w:'خوخ',e:'🍑'}]},
    vegetables:{name:'خضروات',icon:'🥕',items:[{w:'طماطم',e:'🍅'},{w:'خيار',e:'🥒'},{w:'جزر',e:'🥕'},{w:'بصل',e:'🧅'},{w:'بطاطس',e:'🥔'},{w:'فلفل',e:'🫑'},{w:'كوسة',e:'🥒'},{w:'باذنجان',e:'🍆'}]},
    pets:{name:'حيوانات أليفة',icon:'🐶',items:[{w:'كلب',e:'🐶'},{w:'قطة',e:'🐱'},{w:'أرنب',e:'🐰'},{w:'عصفور',e:'🐦'},{w:'سمكة',e:'🐟'},{w:'سلحفاة',e:'🐢'},{w:'هامستر',e:'🐹'},{w:'ببغاء',e:'🦜'}]},
    wild_animals:{name:'حيوانات برية',icon:'🦁',items:[{w:'أسد',e:'🦁'},{w:'فيل',e:'🐘'},{w:'زرافة',e:'🦒'},{w:'قرد',e:'🐒'},{w:'نمر',e:'🐯'},{w:'دب',e:'🐻'},{w:'ذئب',e:'🐺'},{w:'غوريلا',e:'🦍'}]},
    birds:{name:'طيور',icon:'🦅',items:[{w:'حمامة',e:'🕊️'},{w:'بطة',e:'🦆'},{w:'ديك',e:'🐓'},{w:'كتكوت',e:'🐤'},{w:'نسر',e:'🦅'},{w:'بومة',e:'🦉'},{w:'بجعة',e:'🦢'},{w:'طاووس',e:'🦚'}]},
    insects:{name:'حشرات',icon:'🐝',items:[{w:'نملة',e:'🐜'},{w:'نحلة',e:'🐝'},{w:'فراشة',e:'🦋'},{w:'دبانة',e:'🪰'},{w:'بعوضة',e:'🦟'},{w:'صرصار',e:'🪳'},{w:'عنكبوت',e:'🕷️'},{w:'جرادة',e:'🦗'}]},
    body:{name:'جسم الإنسان',icon:'👁️',items:[{w:'عين',e:'👁️'},{w:'إيد',e:'🤚'},{w:'رجل',e:'🦵'},{w:'ودن',e:'👂'},{w:'مناخير',e:'👃'},{w:'فم',e:'👄'},{w:'شعر',e:'💇'},{w:'سنان',e:'🦷'}]},
    clothes:{name:'هدوم',icon:'👕',items:[{w:'تيشيرت',e:'👕'},{w:'بنطلون',e:'👖'},{w:'شراب',e:'🧦'},{w:'جزمة',e:'👟'},{w:'طاقية',e:'🧢'},{w:'جاكيت',e:'🧥'},{w:'فيست',e:'🦺'},{w:'كرفتة',e:'👔'}]},
    colors:{name:'ألوان',icon:'🎨',items:[{w:'أحمر',e:'🔴'},{w:'أخضر',e:'🟢'},{w:'أصفر',e:'🟡'},{w:'أزرق',e:'🔵'},{w:'أبيض',e:'⚪'},{w:'أسود',e:'⚫'},{w:'برتقالي',e:'🟠'},{w:'بنفسجي',e:'🟣'}]},
    transport:{name:'مواصلات',icon:'🚗',items:[{w:'عربية',e:'🚗'},{w:'باص',e:'🚌'},{w:'طيارة',e:'✈️'},{w:'قطر',e:'🚆'},{w:'مركب',e:'🚢'},{w:'عجلة',e:'🚲'},{w:'تاكسي',e:'🚕'},{w:'مترو',e:'🚇'}]},
    school:{name:'أدوات مدرسية',icon:'📚',items:[{w:'قلم',e:'✏️'},{w:'كراسة',e:'📓'},{w:'كتاب',e:'📚'},{w:'شنطة',e:'🎒'},{w:'مسطرة',e:'📏'},{w:'ممحاة',e:'🧽'},{w:'ألوان',e:'🖍️'},{w:'مقص',e:'✂️'}]},
    kitchen:{name:'أدوات مطبخ',icon:'🍽️',items:[{w:'طبق',e:'🍽️'},{w:'كوباية',e:'🥤'},{w:'معلقة',e:'🥄'},{w:'شوكة',e:'🍴'},{w:'سكينة',e:'🔪'},{w:'حلة',e:'🍲'},{w:'طاسة',e:'🍳'},{w:'صينية',e:'🍱'}]},
    furniture:{name:'أثاث',icon:'🪑',items:[{w:'كرسي',e:'🪑'},{w:'ترابيزة',e:'🪑'},{w:'سرير',e:'🛏️'},{w:'دولاب',e:'🚪'},{w:'كنبة',e:'🛋️'},{w:'مراية',e:'🪞'},{w:'سجادة',e:'🧶'},{w:'ستارة',e:'🪟'}]},
    hygiene:{name:'أدوات نظافة',icon:'🧼',items:[{w:'صابون',e:'🧼'},{w:'فوطة',e:'🧻'},{w:'فرشاة',e:'🪥'},{w:'معجون',e:'🦷'},{w:'شامبو',e:'🧴'},{w:'مشط',e:'💈'},{w:'مكنسة',e:'🧹'},{w:'سطل',e:'🪣'}]},
    jobs:{name:'مهن',icon:'👷',items:[{w:'دكتور',e:'👨‍⚕️'},{w:'مهندس',e:'👷'},{w:'مدرس',e:'👨‍🏫'},{w:'طباخ',e:'👨‍🍳'},{w:'نجار',e:'🪚'},{w:'حلاق',e:'💈'},{w:'سواق',e:'🚗'},{w:'شرطي',e:'👮'}]},
    toys:{name:'ألعاب',icon:'🧸',items:[{w:'كورة',e:'⚽'},{w:'عروسة',e:'🪆'},{w:'عربية',e:'🚗'},{w:'مكعبات',e:'🧱'},{w:'بالونة',e:'🎈'},{w:'بازل',e:'🧩'},{w:'طيارة',e:'✈️'},{w:'دبدوب',e:'🧸'}]},
    medical:{name:'أدوات طبية',icon:'🏥',items:[{w:'سماعة',e:'🩺'},{w:'حقنة',e:'💉'},{w:'دوا',e:'💊'},{w:'ترمومتر',e:'🌡️'},{w:'لاصق',e:'🩹'},{w:'كمامة',e:'😷'},{w:'سرنجة',e:'💉'},{w:'شاش',e:'🩹'}]},
    places:{name:'أماكن',icon:'🏠',items:[{w:'بيت',e:'🏠'},{w:'مدرسة',e:'🏫'},{w:'مستشفى',e:'🏥'},{w:'مسجد',e:'🕌'},{w:'حديقة',e:'🌳'},{w:'سوق',e:'🏪'},{w:'مطعم',e:'🍽️'},{w:'ملعب',e:'⚽'}]},
    drinks:{name:'مشروبات',icon:'🥤',items:[{w:'مية',e:'💧'},{w:'لبن',e:'🥛'},{w:'عصير',e:'🧃'},{w:'شاي',e:'🍵'},{w:'قهوة',e:'☕'},{w:'كولا',e:'🥤'},{w:'سموزي',e:'🍹'},{w:'حليب',e:'🥛'}]},
    sweets:{name:'حلويات',icon:'🍰',items:[{w:'تورتة',e:'🎂'},{w:'بسبوسة',e:'🍰'},{w:'كنافة',e:'🍮'},{w:'بسكوت',e:'🍪'},{w:'شوكولاتة',e:'🍫'},{w:'آيس كريم',e:'🍨'},{w:'مهلبية',e:'🍮'},{w:'قطايف',e:'🥟'}]}
};

// ============ خطط العلاج (كل الأصوات) ============
// خطة لكل صوت من الـ28، مبنية على سلّم المستويات نفسه (حرف ← مقطع ← كلمة أول/وسط/آخر ← عبارة ← جملة ← محادثة).
// التلميحات مخرجية قياسية (مكان وطريقة الإنتاج)، والأنشطة من كلمات الأطلس والبنك — مش بروتوكول تجاري.
// المدة المكتوبة افتراضية، والبداية والجرعة قرار الأخصائي.
const PLAN_NOTE='خطة لكل صوت من الـ28، هدف كل مرحلة من سلّم المستويات، والتلميح المخرجي مكتوب للصوت نفسه. الأنشطة من كلمات الأطلس والبنك، ومعيار الإتقان هو معيار التطبيق (جلستان في يومين بنسبة ≥80% وكل جلسة ≥10 محاولات). المدة افتراضية وقرار الأخصائي.';
const ARTICULATION_CUES={
    'ب':'اقفل الشفتين، احبس الهوا وراهم، وبعدين أطلقه دفعة واحدة (وقف أنفي).',
    'ت':'طرف اللسان على اللثة ورا الأسنان العلوية، وأطلق هوا بسيط.',
    'ث':'طرف اللسان بين الأسنان، وهوا ناعم مستمر — من غير صوت.',
    'ج':'وسط اللسان مرتفع ناحية سقف الحلق، اقفل لحظة وبعدين أطلق بالصوت.',
    'ح':'هوا دافي مستمر من الحلق، ومن غير ما الصوت يطلع من الأنف.',
    'خ':'خلف اللسان يرتفع ناحية سقف الحلق، وهوا خشن مستمر (زي النَفَس على النضارة).',
    'د':'طرف اللسان على اللثة، أطلق زي /ت/ بس بالصوت.',
    'ذ':'طرف اللسان بين الأسنان مع صوت مستمر.',
    'ر':'طرف اللسان يرتفع ناحية اللثة من غير ما يلمس، مع اهتزاز خفيف — ابدأ من /د/ سريع.',
    'ز':'أسنان قريبة وطرف اللسان ورا الأسنان السفلية، هوا مستمر بالصوت (زي الدبانة).',
    'س':'ابتسامة عريضة، طرف اللسان ورا الأسنان السفلية، وهوا بارد على اليد.',
    'ش':'الشفتين مدوّرين لقدام، وسط اللسان مرتفع، وهوا دافي وأطول من /س/.',
    'ص':'زي /س/ بس اللسان أعمق والفم أوسع (تفخيم) — قارنها بـ /س/ بالسمع.',
    'ض':'طرف اللسان على اللثة بحافة أوسع مع تفخيم، والصوت مجهور.',
    'ط':'زي /ت/ بس بتفخيم — اللسان أعرض وأعمق.',
    'ظ':'زي /ذ/ بس بتفخيم — طرف اللسان بين الأسنان وصوت أعمق.',
    'ع':'احبس النفس من الحلق وطلّع صوت مجهور من الحلق، ومن غير ما يطلع من الأنف.',
    'غ':'زي /خ/ بس بالصوت — خلف اللسان لفوق.',
    'ف':'الأسنان العلوية على الشفة السفلية، وهوا مستمر.',
    'ق':'خلف اللسان يلمس أقصى سقف الحلق، احبس الهوا وبعدين أطلقه.',
    'ك':'خلف اللسان يرتفع لسقف الحلق، اقفل واحبس الهوا وبعدين أطلقه — /ق/ من قدام شوية.',
    'ل':'طرف اللسان على اللثة ورا الأسنان، والصوت يعدي من جنب اللسان.',
    'م':'اقفل الشفتين والصوت يطلع من الأنف — حسّس الطفل بالاهتزاز على مناخيره.',
    'ن':'طرف اللسان على اللثة والصوت من الأنف.',
    'هـ':'نَفَس دافي من غير احتكاك — زي البخار على المراية.',
    'و':'الشفتين مدوّرين لقدام من غير احتكاك.',
    'ي':'وسط اللسان مرتفع والشفتين مبسوطة (زي /ي/ في «يد»).',
    'ء':'حبسة قصيرة في الحلق وبعدها إطلاق — زي «أ» في «أسد».'
};
const TREATMENT_PLANS=(function(){
    var plans=[];
    Object.keys(PHONEME_ATLAS).forEach(function(s){
        var p=PHONEME_ATLAS[s];
        var syl=(s==='ء')?['أَ','أُ','إِ']:[s+'ا',s+'و',s+'ي'];
        var w1=(p.w1||[]).slice(0,3), w2=(p.w2||[]).slice(0,3), w3=(p.w3||[]).slice(0,3);
        var cue=ARTICULATION_CUES[s]||'تلميح مخرج: بيّن للطفل مكان الصوت في فمه بالمرآة.';
        var frame=(w1[0]||s);
        plans.push({
            id:'plan-'+s, sound:s, name:p.n+' — خطة /'+s+'/',
            age:p.aMin+'-'+p.aMax+' سنوات',
            duration:'مدة تقديرية: 4–8 أسابيع (قرار الأخصائي)',
            cue:cue,
            levels:['isolation','syllable','word_first','word_mid','word_last','phrase','sentence','conversation'],
            goals:[
                'إنتاج /'+s+'/ لوحده في 8 من 10 محاولات مستقلة',
                'إنتاج /'+s+'/ في مقطع ('+syl.join(' / ')+') بنسبة ≥80%',
                'إنتاج /'+s+'/ في أول الكلمة بنسبة ≥80% في جلستين',
                'إنتاج /'+s+'/ في وسط الكلمة بنسبة ≥80%',
                'إنتاج /'+s+'/ في آخر الكلمة بنسبة ≥80%',
                'إنتاج /'+s+'/ في عبارة من كلمتين (دي '+frame+' / عايز '+frame+')',
                'إنتاج /'+s+'/ في جملة كاملة، وقياس تعميم بره العيادة'
            ],
            exercises:[
                'تلميح مخرج: '+cue,
                'مقاطع متكررة: '+syl.join(' / '),
                'كلمات أول: '+(w1.join(' • ')||'من البنك'),
                'كلمات وسط: '+(w2.join(' • ')||'من البنك'),
                'كلمات آخر: '+(w3.join(' • ')||'من البنك'),
                'عبارة/جملة: حط الكلمة في «دي '+frame+'» و«عايز '+frame+'»',
                'محادثة: سؤال مفتوح فيه كلمة الصوت + موقف من البيت أو المدرسة'
            ],
            words:{first:w1,mid:w2,last:w3},
            mastery:'إتقان: جلستان مستقلتان في يومين مختلفين بنسبة ≥80%، وكل جلسة ≥10 محاولات'
        });
    });
    return plans;
})();

// ✅ بنك الكلمات الموسع (+60% كلمات)
const DEFAULT_WORDS={
'ب':[{w:'بطة',e:'🦆',p:'word_first'},{w:'باب',e:'🚪',p:'word_first'},{w:'بيت',e:'🏠',p:'word_first'},{w:'بقر',e:'🐄',p:'word_first'},{w:'بالون',e:'🎈',p:'word_first'},{w:'صابون',e:'🧼',p:'word_mid'},{w:'خبز',e:'🍞',p:'word_mid'},{w:'أرنب',e:'🐰',p:'word_last'},{w:'طبيب',e:'👨‍⚕️',p:'word_mid'},{w:'قلب',e:'❤️',p:'word_last'},{w:'عنب',e:'🍇',p:'word_last'},{w:'لعب',e:'🎮',p:'word_last'},{w:'كتب',e:'📚',p:'word_last'}],
'ت':[{w:'توت',e:'🍇',p:'word_first'},{w:'تفاح',e:'🍎',p:'word_first'},{w:'تاج',e:'👑',p:'word_first'},{w:'تمساح',e:'🐊',p:'word_first'},{w:'تمر',e:'🌴',p:'word_first'},{w:'كتاب',e:'📚',p:'word_mid'},{w:'كتكوت',e:'🐤',p:'word_mid'},{w:'فستان',e:'👗',p:'word_mid'},{w:'برتقال',e:'🍊',p:'word_mid'},{w:'بيت',e:'🏠',p:'word_last'},{w:'بنت',e:'👧',p:'word_last'},{w:'زيت',e:'🫒',p:'word_last'},{w:'وقت',e:'⏰',p:'word_last'}],
'ث':[{w:'ثعلب',e:'🦊',p:'word_first'},{w:'ثوم',e:'🧄',p:'word_first'},{w:'ثور',e:'🐂',p:'word_first'},{w:'ثلج',e:'❄️',p:'word_first'},{w:'مثلث',e:'🔺',p:'word_mid'},{w:'أثاث',e:'🛋️',p:'word_mid'},{w:'مؤثر',e:'💫',p:'word_mid'},{w:'حديث',e:'💬',p:'word_last'},{w:'بحث',e:'🔍',p:'word_last'},{w:'حادث',e:'⚠️',p:'word_last'}],
'ج':[{w:'جمل',e:'🐪',p:'word_first'},{w:'جبل',e:'⛰️',p:'word_first'},{w:'جزر',e:'🥕',p:'word_first'},{w:'جرس',e:'🔔',p:'word_first'},{w:'جاكيت',e:'🧥',p:'word_first'},{w:'نجمة',e:'⭐',p:'word_mid'},{w:'عجلة',e:'🛞',p:'word_mid'},{w:'حجرة',e:'🏠',p:'word_mid'},{w:'سجادة',e:'🧶',p:'word_mid'},{w:'برج',e:'🏢',p:'word_last'},{w:'ثلج',e:'❄️',p:'word_last'},{w:'حج',e:'🕋',p:'word_last'}],
'ح':[{w:'حمار',e:'🐴',p:'word_first'},{w:'حصان',e:'🐎',p:'word_first'},{w:'حوت',e:'🐋',p:'word_first'},{w:'حافلة',e:'🚌',p:'word_first'},{w:'حمامة',e:'🕊️',p:'word_first'},{w:'بحر',e:'🌊',p:'word_mid'},{w:'نحلة',e:'🐝',p:'word_mid'},{w:'رحمة',e:'🤲',p:'word_mid'},{w:'سحابة',e:'☁️',p:'word_mid'},{w:'صح',e:'✅',p:'word_last'},{w:'ريح',e:'💨',p:'word_last'},{w:'فتح',e:'🚪',p:'word_last'},{w:'ملح',e:'🧂',p:'word_last'}],
'خ':[{w:'خبز',e:'🍞',p:'word_first'},{w:'خروف',e:'🐑',p:'word_first'},{w:'خيار',e:'🥒',p:'word_first'},{w:'خفاش',e:'🦇',p:'word_first'},{w:'خوخة',e:'🍑',p:'word_first'},{w:'مخدة',e:'🛌',p:'word_mid'},{w:'بخار',e:'♨️',p:'word_mid'},{w:'شخير',e:'😴',p:'word_mid'},{w:'مخبز',e:'🥐',p:'word_mid'},{w:'شيخ',e:'👴',p:'word_last'},{w:'بطيخ',e:'🍉',p:'word_last'},{w:'مطبخ',e:'🍳',p:'word_last'},{w:'صاروخ',e:'🚀',p:'word_last'}],
'د':[{w:'دب',e:'🐻',p:'word_first'},{w:'دجاجة',e:'🐔',p:'word_first'},{w:'دكتور',e:'👨‍⚕️',p:'word_first'},{w:'دلفين',e:'🐬',p:'word_first'},{w:'درج',e:'🪜',p:'word_first'},{w:'مدينة',e:'🏙️',p:'word_mid'},{w:'هدية',e:'🎁',p:'word_mid'},{w:'مدرسة',e:'🏫',p:'word_mid'},{w:'مدفع',e:'💣',p:'word_mid'},{w:'قرد',e:'🐒',p:'word_last'},{w:'ورد',e:'🌹',p:'word_last'},{w:'أسد',e:'🦁',p:'word_last'},{w:'بلد',e:'🌍',p:'word_last'}],
'ذ':[{w:'ذهب',e:'🥇',p:'word_first'},{w:'ذئب',e:'🐺',p:'word_first'},{w:'ذرة',e:'🌽',p:'word_first'},{w:'ذيل',e:'🐕',p:'word_first'},{w:'مذيع',e:'🎤',p:'word_mid'},{w:'أذن',e:'👂',p:'word_mid'},{w:'مذكرة',e:'📓',p:'word_mid'},{w:'مؤذن',e:'🕌',p:'word_mid'},{w:'لذيذ',e:'😋',p:'word_last'},{w:'أخذ',e:'✋',p:'word_last'},{w:'معاذ',e:'👦',p:'word_last'}],
'ر':[{w:'رمان',e:'🍎',p:'word_first'},{w:'رمل',e:'🏖️',p:'word_first'},{w:'رأس',e:'🗣️',p:'word_first'},{w:'راكون',e:'🦝',p:'word_first'},{w:'ريشة',e:'🪶',p:'word_first'},{w:'برتقال',e:'🍊',p:'word_mid'},{w:'فراولة',e:'🍓',p:'word_mid'},{w:'كرنفال',e:'🎉',p:'word_mid'},{w:'شرارة',e:'⚡',p:'word_mid'},{w:'قمر',e:'🌙',p:'word_last'},{w:'بحر',e:'🌊',p:'word_last'},{w:'نور',e:'💡',p:'word_last'},{w:'خير',e:'✨',p:'word_last'},{w:'تمر',e:'🌴',p:'word_last'}],
'ز':[{w:'زرافة',e:'🦒',p:'word_first'},{w:'زيتون',e:'🫒',p:'word_first'},{w:'زر',e:'🔘',p:'word_first'},{w:'زبالة',e:'🗑️',p:'word_first'},{w:'زلزال',e:'🌋',p:'word_first'},{w:'مزرعة',e:'🚜',p:'word_mid'},{w:'مزيكا',e:'🎵',p:'word_mid'},{w:'ميزان',e:'⚖️',p:'word_mid'},{w:'جزرة',e:'🥕',p:'word_mid'},{w:'جزر',e:'🥕',p:'word_mid'},{w:'خبز',e:'🍞',p:'word_last'},{w:'كنز',e:'💎',p:'word_last'},{w:'عزيز',e:'🥰',p:'word_last'}],
'س':[{w:'سمكة',e:'🐟',p:'word_first'},{w:'ساعة',e:'⌚',p:'word_first'},{w:'سكر',e:'🍬',p:'word_first'},{w:'سرير',e:'🛏️',p:'word_first'},{w:'سيارة',e:'🚗',p:'word_first'},{w:'مدرسة',e:'🏫',p:'word_mid'},{w:'أسانسير',e:'🛗',p:'word_mid'},{w:'مسجد',e:'🕌',p:'word_mid'},{w:'مسطرة',e:'📏',p:'word_mid'},{w:'شمس',e:'☀️',p:'word_last'},{w:'رأس',e:'🗣️',p:'word_last'},{w:'كأس',e:'🏆',p:'word_last'},{w:'فانوس',e:'🏮',p:'word_last'}],
'ش':[{w:'شمس',e:'☀️',p:'word_first'},{w:'شجرة',e:'🌳',p:'word_first'},{w:'شباك',e:'🪟',p:'word_first'},{w:'شوكة',e:'🍴',p:'word_first'},{w:'شنطة',e:'🎒',p:'word_first'},{w:'مشط',e:'💈',p:'word_mid'},{w:'مشروع',e:'📋',p:'word_mid'},{w:'مشمش',e:'🍑',p:'word_mid'},{w:'مشروب',e:'🥤',p:'word_mid'},{w:'ريش',e:'🪶',p:'word_last'},{w:'عيش',e:'🍞',p:'word_last'},{w:'عرش',e:'👑',p:'word_last'},{w:'قرش',e:'🦈',p:'word_last'}],
'ص':[{w:'صقر',e:'🦅',p:'word_first'},{w:'صاروخ',e:'🚀',p:'word_first'},{w:'صندوق',e:'📦',p:'word_first'},{w:'صابون',e:'🧼',p:'word_first'},{w:'صيف',e:'☀️',p:'word_first'},{w:'مصري',e:'🇪🇬',p:'word_mid'},{w:'مصاصة',e:'🍭',p:'word_mid'},{w:'بصل',e:'🧅',p:'word_mid'},{w:'عصير',e:'🧃',p:'word_mid'},{w:'حص',e:'🐴',p:'word_last'},{w:'مقص',e:'✂️',p:'word_last'},{w:'خلاص',e:'✅',p:'word_last'}],
'ض':[{w:'ضفدع',e:'🐸',p:'word_first'},{w:'ضوء',e:'💡',p:'word_first'},{w:'ضرس',e:'🦷',p:'word_first'},{w:'ضحكة',e:'😂',p:'word_first'},{w:'ضفيرة',e:'👧',p:'word_first'},{w:'مضرب',e:'🏓',p:'word_mid'},{w:'مضحك',e:'😂',p:'word_mid'},{w:'مضمضة',e:'😷',p:'word_mid'},{w:'بيضة',e:'🥚',p:'word_mid'},{w:'أرض',e:'🌍',p:'word_last'},{w:'بعض',e:'🤏',p:'word_last'},{w:'بيض',e:'🥚',p:'word_last'},{w:'عرض',e:'📺',p:'word_last'}],
'ط':[{w:'طائر',e:'🐦',p:'word_first'},{w:'طماطم',e:'🍅',p:'word_first'},{w:'طبيب',e:'👨‍⚕️',p:'word_first'},{w:'طبل',e:'🥁',p:'word_first'},{w:'طاووس',e:'🦚',p:'word_first'},{w:'مطر',e:'🌧️',p:'word_mid'},{w:'بطة',e:'🦆',p:'word_mid'},{w:'قطار',e:'🚂',p:'word_mid'},{w:'شطيرة',e:'🥪',p:'word_mid'},{w:'بساط',e:'🧶',p:'word_last'},{w:'قط',e:'🐱',p:'word_last'},{w:'خط',e:'✍️',p:'word_last'},{w:'بسيط',e:'👌',p:'word_last'}],
'ظ':[{w:'ظبي',e:'🦌',p:'word_first'},{w:'ظهر',e:'🤚',p:'word_first'},{w:'ظرف',e:'✉️',p:'word_first'},{w:'ظل',e:'🌳',p:'word_first'},{w:'مظلة',e:'☂️',p:'word_mid'},{w:'مظلوم',e:'😢',p:'word_mid'},{w:'منظار',e:'🔭',p:'word_mid'},{w:'حظ',e:'🍀',p:'word_last'},{w:'حفظ',e:'📖',p:'word_last'},{w:'لفظ',e:'💬',p:'word_last'}],
'ع':[{w:'عين',e:'👁️',p:'word_first'},{w:'عصفور',e:'🐦',p:'word_first'},{w:'عنب',e:'🍇',p:'word_first'},{w:'عسل',e:'🍯',p:'word_first'},{w:'عربية',e:'🚗',p:'word_first'},{w:'معلمة',e:'👩‍🏫',p:'word_mid'},{w:'ملعقة',e:'🥄',p:'word_mid'},{w:'معجزة',e:'✨',p:'word_mid'},{w:'معكرونة',e:'🍝',p:'word_mid'},{w:'ممنوع',e:'🚫',p:'word_last'},{w:'شارع',e:'🛣️',p:'word_last'},{w:'سريع',e:'⚡',p:'word_last'},{w:'دافع',e:'🎯',p:'word_last'}],
'غ':[{w:'غزال',e:'🦌',p:'word_first'},{w:'غيمة',e:'☁️',p:'word_first'},{w:'غرفة',e:'🛋️',p:'word_first'},{w:'غواصة',e:'🚢',p:'word_first'},{w:'بغداد',e:'🏙️',p:'word_mid'},{w:'مغربي',e:'🇲🇦',p:'word_mid'},{w:'مغامرة',e:'🗺️',p:'word_mid'},{w:'بلغ',e:'📢',p:'word_last'},{w:'صمغ',e:'🧴',p:'word_last'},{w:'فراغ',e:'🏜️',p:'word_last'}],
'ف':[{w:'فيل',e:'🐘',p:'word_first'},{w:'فراولة',e:'🍓',p:'word_first'},{w:'فانوس',e:'🏮',p:'word_first'},{w:'فلفل',e:'🫑',p:'word_first'},{w:'فستان',e:'👗',p:'word_first'},{w:'مفتاح',e:'🔑',p:'word_mid'},{w:'تلفون',e:'📞',p:'word_mid'},{w:'مفرش',e:'🛏️',p:'word_mid'},{w:'مفرمة',e:'🍖',p:'word_mid'},{w:'خروف',e:'🐑',p:'word_last'},{w:'سيف',e:'⚔️',p:'word_last'},{w:'ملف',e:'📁',p:'word_last'},{w:'حرف',e:'✏️',p:'word_last'}],
'ق':[{w:'قمر',e:'🌙',p:'word_first'},{w:'قطة',e:'🐱',p:'word_first'},{w:'قلم',e:'✏️',p:'word_first'},{w:'قرد',e:'🐒',p:'word_first'},{w:'قبعة',e:'🎩',p:'word_first'},{w:'نقطة',e:'⚫',p:'word_mid'},{w:'بقرة',e:'🐄',p:'word_mid'},{w:'ناقة',e:'🐪',p:'word_mid'},{w:'دقيقة',e:'⏰',p:'word_mid'},{w:'ورق',e:'📄',p:'word_last'},{w:'حق',e:'👝',p:'word_last'},{w:'برق',e:'⚡',p:'word_last'},{w:'طبق',e:'🍽️',p:'word_last'}],
'ك':[{w:'كلب',e:'🐶',p:'word_first'},{w:'كتاب',e:'📚',p:'word_first'},{w:'كرسي',e:'🪑',p:'word_first'},{w:'كرة',e:'⚽',p:'word_first'},{w:'كوباية',e:'🥤',p:'word_first'},{w:'مكتب',e:'🪑',p:'word_mid'},{w:'سكر',e:'🍬',p:'word_mid'},{w:'مكتوب',e:'✍️',p:'word_mid'},{w:'مكواة',e:'♨️',p:'word_mid'},{w:'ديك',e:'🐓',p:'word_last'},{w:'سمك',e:'🐟',p:'word_last'},{w:'شباك',e:'🪟',p:'word_last'},{w:'ملك',e:'👑',p:'word_last'}],
'ل':[{w:'ليمون',e:'🍋',p:'word_first'},{w:'لبن',e:'🥛',p:'word_first'},{w:'لعبة',e:'🧸',p:'word_first'},{w:'لسان',e:'👅',p:'word_first'},{w:'لوحة',e:'🖼️',p:'word_first'},{w:'قلم',e:'✏️',p:'word_mid'},{w:'ملعقة',e:'🥄',p:'word_mid'},{w:'تليفون',e:'📱',p:'word_mid'},{w:'بليلة',e:'🍮',p:'word_mid'},{w:'عسل',e:'🍯',p:'word_last'},{w:'جمل',e:'🐪',p:'word_last'},{w:'ليل',e:'🌃',p:'word_last'},{w:'فيل',e:'🐘',p:'word_last'},{w:'نمل',e:'🐜',p:'word_last'}],
'م':[{w:'ماما',e:'👩',p:'word_first'},{w:'موزة',e:'🍌',p:'word_first'},{w:'مدرسة',e:'🏫',p:'word_first'},{w:'مفتاح',e:'🔑',p:'word_first'},{w:'مية',e:'💧',p:'word_first'},{w:'قميص',e:'👕',p:'word_mid'},{w:'ليمون',e:'🍋',p:'word_mid'},{w:'كمان',e:'🎻',p:'word_mid'},{w:'نمور',e:'🐯',p:'word_mid'},{w:'قلم',e:'✏️',p:'word_last'},{w:'فم',e:'👄',p:'word_last'},{w:'نجم',e:'⭐',p:'word_last'},{w:'ختم',e:'🏷️',p:'word_last'}],
'ن':[{w:'نمر',e:'🐯',p:'word_first'},{w:'نحلة',e:'🐝',p:'word_first'},{w:'نار',e:'🔥',p:'word_first'},{w:'نظارة',e:'👓',p:'word_first'},{w:'نافذة',e:'🪟',p:'word_first'},{w:'عنب',e:'🍇',p:'word_mid'},{w:'سنجاب',e:'🐿️',p:'word_mid'},{w:'كمان',e:'🎻',p:'word_last'},{w:'بنطلون',e:'👖',p:'word_mid'},{w:'عين',e:'👁️',p:'word_last'},{w:'فن',e:'🎨',p:'word_last'},{w:'سن',e:'🦷',p:'word_last'},{w:'حضن',e:'🤗',p:'word_last'}],
'هـ':[{w:'هدهد',e:'🐦',p:'word_first'},{w:'هلال',e:'🌙',p:'word_first'},{w:'هاتف',e:'📱',p:'word_first'},{w:'هدية',e:'🎁',p:'word_first'},{w:'نهر',e:'🏞️',p:'word_mid'},{w:'شهر',e:'📅',p:'word_mid'},{w:'زهرة',e:'🌸',p:'word_mid'},{w:'سهرة',e:'🌙',p:'word_mid'},{w:'وجه',e:'😊',p:'word_last'},{w:'مياه',e:'💧',p:'word_last'},{w:'شفة',e:'👄',p:'word_last'}],
'و':[{w:'وردة',e:'🌹',p:'word_first'},{w:'ولد',e:'👦',p:'word_first'},{w:'وحش',e:'👹',p:'word_first'},{w:'وسادة',e:'🛏️',p:'word_first'},{w:'وجه',e:'😊',p:'word_first'},{w:'موزة',e:'🍌',p:'word_mid'},{w:'جوافة',e:'🍈',p:'word_mid'},{w:'حوض',e:'🛁',p:'word_mid'},{w:'ثوب',e:'👘',p:'word_mid'},{w:'دلو',e:'🪣',p:'word_last'},{w:'جرو',e:'🐶',p:'word_last'},{w:'نمو',e:'📈',p:'word_last'},{w:'عدو',e:'😠',p:'word_last'}],
'ي':[{w:'يد',e:'✋',p:'word_first'},{w:'يوم',e:'☀️',p:'word_first'},{w:'ياسمين',e:'🌼',p:'word_first'},{w:'يمامة',e:'🕊️',p:'word_first'},{w:'يخت',e:'⛵',p:'word_first'},{w:'بيت',e:'🏠',p:'word_mid'},{w:'عربية',e:'🚗',p:'word_mid'},{w:'كيس',e:'🛍️',p:'word_mid'},{w:'فيل',e:'🐘',p:'word_mid'},{w:'كرسي',e:'🪑',p:'word_last'},{w:'شاي',e:'🍵',p:'word_last'},{w:'نادي',e:'🏟️',p:'word_last'},{w:'عالي',e:'⬆️',p:'word_last'}],
'ء':[{w:'أسد',e:'🦁',p:'word_first'},{w:'أرنب',e:'🐰',p:'word_first'},{w:'أسرة',e:'👨‍👩‍👧',p:'word_first'},{w:'أذن',e:'👂',p:'word_first'},{w:'أوضة',e:'🛏️',p:'word_first'},{w:'سأل',e:'❓',p:'word_mid'},{w:'مؤمن',e:'🙏',p:'word_mid'},{w:'مئذنة',e:'🕌',p:'word_mid'},{w:'سؤال',e:'📝',p:'word_mid'},{w:'بدأ',e:'🚀',p:'word_last'},{w:'قرأ',e:'📖',p:'word_last'},{w:'ملجأ',e:'🏠',p:'word_last'},{w:'مرفأ',e:'⛵',p:'word_last'}]
};

const DAILY_WORDS={
'ب':[{w:'برغر',e:'🍔',p:'word_first'},{w:'بامية',e:'🥒',p:'word_first'},{w:'لبن',e:'🥛',p:'word_mid'}],
'ت':[{w:'تيشيرت',e:'👕',p:'word_first'},{w:'تليفون',e:'📱',p:'word_first'},{w:'كتكوت',e:'🐤',p:'word_mid'}],
'ث':[{w:'ثلج',e:'❄️',p:'word_first'},{w:'مثلجات',e:'🍦',p:'word_mid'}],
'ج':[{w:'جاكيت',e:'🧥',p:'word_first'},{w:'جرس',e:'🔔',p:'word_first'},{w:'مجبول',e:'🍲',p:'word_mid'}],
'ح':[{w:'حمام',e:'🚿',p:'word_first'},{w:'حلاق',e:'💈',p:'word_first'},{w:'مرح',e:'😄',p:'word_last'}],
'خ':[{w:'خبز',e:'🍞',p:'word_first'},{w:'خفيف',e:'🪶',p:'word_first'},{w:'شيخ',e:'👴',p:'word_last'}],
'د':[{w:'دونت',e:'🍩',p:'word_first'},{w:'دربكة',e:'🥁',p:'word_first'},{w:'دبدوب',e:'🧸',p:'word_first'},{w:'مدينة',e:'🏙️',p:'word_mid'}],
'ذ':[{w:'ذرة',e:'🌽',p:'word_first'},{w:'لذيذ',e:'😋',p:'word_last'}],
'ر':[{w:'ريموت',e:'📺',p:'word_first'},{w:'راديو',e:'📻',p:'word_first'},{w:'كورة',e:'⚽',p:'word_mid'}],
'ز':[{w:'زبادي',e:'🥛',p:'word_first'},{w:'زبالة',e:'🗑️',p:'word_first'},{w:'أوزة',e:'🦢',p:'word_mid'}],
'س':[{w:'ساندوتش',e:'🥪',p:'word_first'},{w:'سرير',e:'🛏️',p:'word_first'},{w:'كاس',e:'🥤',p:'word_last'}],
'ش':[{w:'شوكولاتة',e:'🍫',p:'word_first'},{w:'شنطة',e:'🎒',p:'word_first'},{w:'كرش',e:'😄',p:'word_last'}],
'ص':[{w:'صاروخ',e:'🚀',p:'word_first'},{w:'صالة',e:'🛋️',p:'word_first'},{w:'مصاصة',e:'🍭',p:'word_mid'}],
'ض':[{w:'ضحك',e:'😂',p:'word_first'},{w:'مضرب',e:'🏓',p:'word_mid'},{w:'أرض',e:'🌍',p:'word_last'}],
'ط':[{w:'طبل',e:'🥁',p:'word_first'},{w:'طبق',e:'🍽️',p:'word_first'},{w:'بساط',e:'🧶',p:'word_last'}],
'ظ':[{w:'ظرف',e:'✉️',p:'word_first'},{w:'مظلة',e:'☂️',p:'word_mid'}],
'ع':[{w:'عربية',e:'🚗',p:'word_first'},{w:'عصير',e:'🧃',p:'word_first'},{w:'شارع',e:'🛣️',p:'word_last'}],
'غ':[{w:'غلاية',e:'🫖',p:'word_first'},{w:'غيتار',e:'🎸',p:'word_first'},{w:'صمغ',e:'🧴',p:'word_last'}],
'ف':[{w:'فلفل',e:'🫑',p:'word_first'},{w:'فستان',e:'👗',p:'word_first'},{w:'تليفون',e:'📱',p:'word_mid'}],
'ق':[{w:'قبقاب',e:'🩴',p:'word_first'},{w:'قفاز',e:'🧤',p:'word_first'},{w:'بقرة',e:'🐄',p:'word_mid'},{w:'طبق',e:'🍽️',p:'word_last'}],
'ك':[{w:'كرسي',e:'🪑',p:'word_first'},{w:'كرة',e:'⚽',p:'word_first'},{w:'سمك',e:'🐟',p:'word_last'}],
'ل':[{w:'لبس',e:'👕',p:'word_first'},{w:'لعب',e:'🎮',p:'word_first'},{w:'عسل',e:'🍯',p:'word_last'}],
'م':[{w:'مية',e:'💧',p:'word_first'},{w:'موبايل',e:'📱',p:'word_first'},{w:'نجم',e:'⭐',p:'word_last'}],
'ن':[{w:'نضافة',e:'🧹',p:'word_first'},{w:'نوم',e:'😴',p:'word_first'},{w:'أذن',e:'👂',p:'word_last'}],
'هـ':[{w:'هدوم',e:'👕',p:'word_first'},{w:'هليكوبتر',e:'🚁',p:'word_first'},{w:'وجه',e:'😊',p:'word_last'}],
'و':[{w:'واي فاي',e:'📶',p:'word_first'},{w:'وش',e:'😊',p:'word_first'},{w:'دلو',e:'🪣',p:'word_last'}],
'ي':[{w:'يوم',e:'📅',p:'word_first'},{w:'يويو',e:'🪀',p:'word_first'},{w:'كرسي',e:'🪑',p:'word_last'}],
'ء':[{w:'أوضة',e:'🛏️',p:'word_first'},{w:'أكل',e:'🍽️',p:'word_first'},{w:'قرأ',e:'📖',p:'word_last'}]
};

const MINIMAL_PAIRS={"س-ش":{"name":"السين والشين","icon":"🔊","target":"س","a":"س","b":"ش","pairs":[{"target":{"w":"سيف","e":"⚔️"},"distractor":{"w":"شيف","e":"👨‍🍳"}},{"target":{"w":"سكر","e":"🍬"},"distractor":{"w":"شكر","e":"🙏"}},{"target":{"w":"سوق","e":"🏪"},"distractor":{"w":"شوق","e":"💭"}},{"target":{"w":"سعر","e":"💰"},"distractor":{"w":"شعر","e":"💇"}},{"target":{"w":"سمع","e":"👂"},"distractor":{"w":"شمع","e":"🕯️"}},{"target":{"w":"ساب","e":"✋"},"distractor":{"w":"شاب","e":"👦"}},{"target":{"w":"سبع","e":"🦁"},"distractor":{"w":"شبع","e":"🍽️"}}]},"ق-ك":{"name":"القاف والكاف","icon":"🔉","target":"ق","a":"ق","b":"ك","pairs":[{"target":{"w":"قلب","e":"❤️"},"distractor":{"w":"كلب","e":"🐶"}},{"target":{"w":"قبر","e":"⚰️"},"distractor":{"w":"كبر","e":"📏"}},{"target":{"w":"قاس","e":"📏"},"distractor":{"w":"كاس","e":"🥤"}},{"target":{"w":"قرش","e":"🦈"},"distractor":{"w":"كرش","e":"😄"}}]},"ر-ل":{"name":"الراء واللام","icon":"🔊","target":"ر","a":"ر","b":"ل","pairs":[{"target":{"w":"قمر","e":"🌙"},"distractor":{"w":"قمل","e":"🐛"}},{"target":{"w":"رحمة","e":"🤲"},"distractor":{"w":"لحمة","e":"🥩"}},{"target":{"w":"ريال","e":"💵"},"distractor":{"w":"ليال","e":"🌙"}},{"target":{"w":"ورد","e":"🌹"},"distractor":{"w":"ولد","e":"👦"}},{"target":{"w":"نمر","e":"🐯"},"distractor":{"w":"نمل","e":"🐜"}},{"target":{"w":"مرح","e":"😄"},"distractor":{"w":"ملح","e":"🧂"}}]},"ب-م":{"name":"الباء والميم","icon":"🔉","target":"ب","a":"ب","b":"م","pairs":[{"target":{"w":"قلب","e":"❤️"},"distractor":{"w":"قلم","e":"✏️"}},{"target":{"w":"بال","e":"🧠"},"distractor":{"w":"مال","e":"💰"}},{"target":{"w":"باس","e":"😘"},"distractor":{"w":"ماس","e":"💎"}},{"target":{"w":"بر","e":"🌾"},"distractor":{"w":"مر","e":"😖"}},{"target":{"w":"بين","e":"↔️"},"distractor":{"w":"مين","e":"❓"}},{"target":{"w":"جبل","e":"⛰️"},"distractor":{"w":"جمل","e":"🐪"}},{"target":{"w":"ثوب","e":"👘"},"distractor":{"w":"ثوم","e":"🧄"}}]},"ت-ط":{"name":"التاء والطاء","icon":"🔊","target":"ت","a":"ت","b":"ط","pairs":[{"target":{"w":"تين","e":"🍈"},"distractor":{"w":"طين","e":"🟫"}},{"target":{"w":"توب","e":"👗"},"distractor":{"w":"طوب","e":"🧱"}}],"note":"مجموعة صغيرة (زوجان): التاء والطاء نفس المخرج والفرق في التفخيم، فالأزواج القليلة طبيعية. عدد محاولات الجلسة بيتحدد بعدد الأزواج."},"د-ض":{"name":"الدال والضاد","icon":"🔉","target":"د","a":"د","b":"ض","pairs":[{"target":{"w":"درب","e":"🛤️"},"distractor":{"w":"ضرب","e":"👊"}},{"target":{"w":"دل","e":"🪣"},"distractor":{"w":"ضل","e":"🌳"}}]},"ذ-ز":{"name":"الذال والزاي","icon":"🔊","target":"ذ","a":"ذ","b":"ز","pairs":[{"target":{"w":"ذرع","e":"📏"},"distractor":{"w":"زرع","e":"🌱"}},{"target":{"w":"ذل","e":"😔"},"distractor":{"w":"زل","e":"🎢"}}]},"ث-س":{"name":"الثاء والسين","icon":"🔉","target":"ث","a":"ث","b":"س","pairs":[{"target":{"w":"ثار","e":"🔥"},"distractor":{"w":"سار","e":"🚶"}},{"target":{"w":"ثور","e":"🐂"},"distractor":{"w":"سور","e":"🏰"}}]},"ص-س":{"name":"الصاد والسين","icon":"🔊","target":"ص","a":"ص","b":"س","pairs":[{"target":{"w":"صيف","e":"☀️"},"distractor":{"w":"سيف","e":"⚔️"}},{"target":{"w":"صار","e":"🚀"},"distractor":{"w":"سار","e":"🚶"}},{"target":{"w":"صاب","e":"💧"},"distractor":{"w":"ساب","e":"✋"}},{"target":{"w":"صحاب","e":"👦"},"distractor":{"w":"سحاب","e":"☁️"}}]},"ض-د":{"name":"الضاد والدال","icon":"🔉","target":"ض","a":"ض","b":"د","pairs":[{"target":{"w":"ضرب","e":"👊"},"distractor":{"w":"درب","e":"🛤️"}},{"target":{"w":"بعض","e":"🤏"},"distractor":{"w":"بعد","e":"⏭️"}}]},"ظ-ز":{"name":"الظاء والزاي","icon":"🔊","target":"ظ","a":"ظ","b":"ز","pairs":[{"target":{"w":"ظهر","e":"🤚"},"distractor":{"w":"زهر","e":"🌸"}},{"target":{"w":"ظل","e":"🌳"},"distractor":{"w":"زل","e":"🎢"}},{"target":{"w":"ظن","e":"🤔"},"distractor":{"w":"زن","e":"🐝"}}]},"ع-ء":{"name":"العين والهمزة","icon":"🔉","target":"ع","a":"ع","b":"ء","pairs":[{"target":{"w":"عين","e":"👁️"},"distractor":{"w":"أين","e":"📍"}},{"target":{"w":"عمر","e":"📅"},"distractor":{"w":"أمر","e":"📜"}},{"target":{"w":"عمل","e":"🛠️"},"distractor":{"w":"أمل","e":"🌟"}}]},"غ-ق":{"name":"الغين والقاف","icon":"🔊","target":"غ","a":"غ","b":"ق","pairs":[{"target":{"w":"غرب","e":"🌅"},"distractor":{"w":"قرب","e":"📏"}},{"target":{"w":"غرد","e":"🐦"},"distractor":{"w":"قرد","e":"🐒"}}],"note":"مجموعة صغيرة (زوجان). زوّدها من بنكك لو محتاج تكرار أطول."},"ف-ب":{"name":"الفاء والباء","icon":"🔉","target":"ف","a":"ف","b":"ب","pairs":[{"target":{"w":"فاس","e":"⛏️"},"distractor":{"w":"باس","e":"😘"}},{"target":{"w":"فوز","e":"🏆"},"distractor":{"w":"بوز","e":"👄"}}]},"هـ-خ":{"name":"الهاء والخاء","icon":"🔊","target":"هـ","a":"هـ","b":"خ","pairs":[{"target":{"w":"هان","e":"😌"},"distractor":{"w":"خان","e":"🏨"}},{"target":{"w":"هال","e":"🌿"},"distractor":{"w":"خال","e":"👨"}}],"note":"مجموعة صغيرة (زوجان)."},"و-ي":{"name":"الواو والياء","icon":"🔉","target":"و","a":"و","b":"ي","pairs":[{"target":{"w":"ولد","e":"👦"},"distractor":{"w":"يلد","e":"👶"}},{"target":{"w":"وعد","e":"📜"},"distractor":{"w":"يعد","e":"🔢"}}]},"ن-م":{"name":"النون والميم","icon":"🔊","target":"ن","a":"ن","b":"م","pairs":[{"target":{"w":"ناس","e":"👥"},"distractor":{"w":"ماس","e":"💎"}},{"target":{"w":"نال","e":"🎁"},"distractor":{"w":"مال","e":"💰"}},{"target":{"w":"لون","e":"🎨"},"distractor":{"w":"لوم","e":"😠"}},{"target":{"w":"فن","e":"🎨"},"distractor":{"w":"فم","e":"👄"}}]},"ل-ن":{"name":"اللام والنون","icon":"🔉","target":"ل","a":"ل","b":"ن","pairs":[{"target":{"w":"لوم","e":"😠"},"distractor":{"w":"نوم","e":"😴"}},{"target":{"w":"ليل","e":"🌃"},"distractor":{"w":"نيل","e":"🏞️"}}]},"ج-ي":{"name":"الجيم والياء","icon":"🔊","target":"ج","a":"ج","b":"ي","pairs":[{"target":{"w":"جد","e":"👴"},"distractor":{"w":"يد","e":"✋"}}],"note":"مجموعة غير كافية للتمييز: فحصنا كل كلمات التطبيق (489 كلمة) وما لقيناش ولا زوج دنيى ج/ي غير «جد/يد»، لأن /ج/ و/ي/ قليل ما يلتقوا في نفس بنية الكلمة عند الطفل. اشتغل على الصوت بجلسة كلمات من البنك، ولو محتاج تمييز استخدم تباين متاح زي ج/ر (جمل/رمل).","thin":true},"ك-ت":{"name":"الكاف والتاء","icon":"🔉","target":"ك","a":"ك","b":"ت","pairs":[{"target":{"w":"كيس","e":"🛍️"},"distractor":{"w":"تيس","e":"🐐"}},{"target":{"w":"بيك","e":"👉"},"distractor":{"w":"بيت","e":"🏠"}}]},"ح-هـ":{"name":"الحاء والهاء","icon":"🔊","target":"ح","a":"ح","b":"هـ","pairs":[{"target":{"w":"حي","e":"🌱"},"distractor":{"w":"هي","e":"👩"}},{"target":{"w":"حال","e":"📊"},"distractor":{"w":"هال","e":"🌿"}}],"note":"مجموعة صغيرة (زوجان)."},"ث-ت":{"name":"الثاء والتاء (توقّف)","icon":"🔊","target":"ث","a":"ث","b":"ت","pairs":[{"target":{"w":"ثلج","e":"❄️"},"distractor":{"w":"تلج","e":"🧊"}},{"target":{"w":"ثوم","e":"🧄"},"distractor":{"w":"توم","e":"🧄"}}],"dialect":"egyptian","note":"أزواج مصرية: الطفل اللي بيوقف الثاء بيقول «تلج» و«توم»."},"ذ-د":{"name":"الذال والدال (توقّف)","icon":"🔉","target":"ذ","a":"ذ","b":"د","pairs":[{"target":{"w":"ذيل","e":"🐕"},"distractor":{"w":"ديل","e":"🐕"}},{"target":{"w":"ذهب","e":"🥇"},"distractor":{"w":"دهب","e":"🥇"}}],"dialect":"egyptian","note":"أزواج مصرية: توقّف الذال بيطلع «ديل» و«دهب»."},"ق-ء":{"name":"القاف والهمزة","icon":"🔊","target":"ق","a":"ق","b":"ء","pairs":[{"target":{"w":"قلم","e":"✏️"},"distractor":{"w":"ألم","e":"😖"}},{"target":{"w":"قمر","e":"🌙"},"distractor":{"w":"أمر","e":"📜"}}],"dialect":"egyptian","note":"في اللهجة المصرية القاف بتتقال همزة (قلم ← ألم). الأزواج دي للتمييز بين النطقين، مش لتصحيح اللهجة."}}

// ✅ بوابة اللهجة (قرار v42): أزواج (ث→ت، ذ→د، ق→ء) بتظهر بس لما لهجة الطفل «مصرية».
// مش بنحذفها من البيانات: بنخفيها عن الطفل اللي مش مصري، لأنها بتعلّمه إن نطق لهجته غلط.
function pairGroupAllowed(key,dialect){
    var g=(typeof MINIMAL_PAIRS!=='undefined')?MINIMAL_PAIRS[key]:null;
    if(!g) return false;
    if(!g.dialect) return true;
    return String(dialect||'other')===g.dialect;
}
function availablePairGroups(dialect){
    return Object.keys(typeof MINIMAL_PAIRS!=='undefined'?MINIMAL_PAIRS:{}).filter(function(k){return pairGroupAllowed(k,dialect)});
}
function hiddenPairGroups(dialect){
    return Object.keys(typeof MINIMAL_PAIRS!=='undefined'?MINIMAL_PAIRS:{}).filter(function(k){return !pairGroupAllowed(k,dialect)});
}
function kidDialect(kidId){
    try{
        var k=(Array.isArray(kids)?kids:[]).filter(function(x){return String(x.id)===String(kidId)})[0];
        return (k&&k.dialect)?k.dialect:'other';
    }catch(e){return 'other'}
}

// ✅ المحتوى المكمّل (قرار v42): الموسيقى والأكاديمي مكتوب عليهم «مكمّل» صريح في الشاشة،
// مش متلبّسين لبس علاج أو تقييم.
const SUPPLEMENTARY=Object.freeze({
    music:{label:'مكمّل — مش علاج موسيقي',short:'مكمّل',note:'إيقاع ولحن وتمييز سمعي بأصوات مولّدة. لعب تعليمي، مش علاج موسيقي، ومش اختبار سمع، ومش بيدخل في حساب الإتقان ولا في AIS.'},
    academic:{label:'مكمّل — تمهيد أكاديمي',short:'مكمّل',note:'وعي صوتي وعدد ومقارنة وجمع كتمهيد. مش تقييم قراءة ولا استعداد مدرسي، ومش بديل لتقييم تعليمي متخصص.'}
});

const SCIENTIFIC_REFERENCES=[
    {title:'Van Riper, C. (1939)',desc:'Speech Correction: Principles and Methods',tag:'منهجية'},
    {title:'Amayreh & Dyson (1998)',desc:'The acquisition of Arabic consonants',tag:'أطلس'},
    {title:'Sander (1972)',desc:'When are Speech Sounds Learned?',tag:'نمو'},
    {title:'McLeod & Crowe (2018)',desc:'Consonant Acquisition in 27 Languages',tag:'نمو'},
    {title:'WHO - ICF',desc:'التصنيف الدولي للأداء والصحة — الإصدار المدمج (ICF-CY لم يعد مدعوماً)',tag:'تقييم'},
    {title:'Baker & McLeod (2011)',desc:'Evidence-based practice',tag:'إتقان'},
    {title:'عبد العزيز (2011)',desc:'اختبار نمو وظائف اللغة',tag:'أدوات'},
    {title:'ELO-L (لبنان)',desc:'بطارية تقييم لغوي',tag:'أدوات'},
    {title:'Neumann et al. (2024)',desc:'Interventions for DLD',tag:'أدلة'},
    {title:'Pavelko & Owens (2017)',desc:'مقاييس SUGAR لعيّنة اللغة (MLU_S / TNW / CPS / WPS) — رفيق ما بيدّعيش إنتاجها',tag:'أدوات'},
    {title:'Harding et al. (2024)',desc:'مراجعة نطاق لتدخلات اضطرابات الأصوات الكلامية (DOI: 10.1136/bmjopen-2023-081446)',tag:'أدلة'}
];

// ⚠️ تمارين الفم غير الكلامية: الدليل على إنها بتحسّن النطق ضعيف. بتتعرض هنا كوعي فموي/تسخين، مش كعلاج للنطق.
const ORAL_MOTOR_NOTE='تمارين الفم غير الكلامية (نفخ، لسان لفوق وتحت، ابتسامة) الدليل على إنها بتحسّن النطق ضعيف. استخدمها كتسخين أو وعي فموي لو حبيت، ومتعتمدش عليها كخطة نطق. الأفضل تلميح المخرج جوّه الصوت نفسه.';
const ORAL_MOTOR_EXERCISES=[
    {name:'نفخ البالون',desc:'انفخ خدودك كأنك بتنفخ بالون',duration:'5 مرات',icon:'🎈'},
    {name:'الشفايف',desc:'ضم شفايفك كأنك بتقول "أووو"',duration:'10 مرات',icon:'😗'},
    {name:'اللسان فوق',desc:'مد لسانك لفوق ولمس سقف الحلق',duration:'10 مرات',icon:'👅'},
    {name:'اللسان تحت',desc:'مد لسانك لتحت ولمس الأسنان السفلية',duration:'10 مرات',icon:'👅'},
    {name:'تمرين الابتسامة',desc:'ابتسم ابتسامة عريضة وخليها 5 ثوان',duration:'10 مرات',icon:'😁'},
    {name:'تمرين القبلة',desc:'اعمل صوت قبلة بالشفايف',duration:'10 مرات',icon:'💋'},
    {name:'المضغ',desc:'امضغ كأنك بتاكل لبان',duration:'30 ثانية',icon:'🍬'},
    {name:'الشفط',desc:'اشفط خدودك جوه كأنك بترضع',duration:'10 مرات',icon:'😙'}
];

const CONFETTI_PRESETS=[
    {particleCount:50,spread:60,origin:{y:0.6}},
    {particleCount:30,angle:60,spread:55,origin:{x:0}},
    {particleCount:80,spread:100,colors:['#10B981','#F59E0B','#EF4444']}
];

// ============ ASSESSMENT SCALES (المقاييس المعيارية) ============
const SCALES = {
    pcc: {
        name: 'نسبة الصح المستقل في التدريب',
        source: null,
        type: 'training_metric',
        description: 'مؤشر تدريبي داخلي: الصح المستقل ÷ إجمالي المحاولات (من غير أوزان). ليس مقياساً معيارياً ولا درجة PCC السريرية المستخلصة من كلام متصل.'
    },
    cars: {
        name: 'قائمة ملاحظات أولية — ليست تشخيصاً',
        source: null,
        type: 'observation_checklist',
        // بنود أصلية غير منسوخة من CARS-2 (أداة مرخّصة من PRO-ED). لا تُنتج درجة معيارية.
        items: [
            'التواصل مع الأقران والبالغين', 'فهم التعليمات اليومية', 'التعبير عن الاحتياجات',
            'الاستجابة عند مناداته بالاسم', 'متابعة الإشارة أو النظر', 'التقليد في اللعب',
            'اللعب الرمزي والتخيلي', 'الاستجابة للأصوات اليومية', 'الاستجابة للمثيرات البصرية',
            'التكيف مع تغيير الروتين', 'الاستمرار في نشاط لفترة', 'تنظيم مستوى النشاط',
            'التعبير عن المشاعر', 'الاعتمادية في المهام اليومية', 'الانطباع العام أثناء الجلسة'
        ],
        scoring: {
            min: 0, max: 30,
            interpretation: [
                { max: 30, label: 'قائمة ملاحظات أولية — ليست درجة معيارية ولا تشخيصاً', severity: 'screen' }
            ]
        }
    }
};

// ============ HELPERS ============
function showToast(msg,type='info'){const c=document.getElementById('toast-container');if(!c)return;c.setAttribute('aria-live','polite');/* رسالة واحدة في المرة */try{var _ap=document.getElementById('adaptive-prompt');if(_ap&&type!=='error'){return} /* برومبت التكيّف مفتوح — مانكدّسش رسالة تانية فوقه */if(_ap)_ap.remove();[...c.querySelectorAll('.toast')].forEach(function(x){x.remove()})}catch(e){};const t=document.createElement('div');t.className=`toast ${type}`;t.setAttribute('role','status');const icons={success:'fa-circle-check',error:'fa-circle-exclamation',info:'fa-circle-info'};t.innerHTML=`<i class="fa-solid ${icons[type]||icons.info}"></i> <span></span>`;const span=t.querySelector('span');if(span){const _s=String(msg==null?'':msg).slice(0,300);let _ok=false;try{const _re=/((?:\p{Extended_Pictographic}|\uFE0F|\u200D)+)/gu;let _last=0,_m;while((_m=_re.exec(_s))){if(_m.index>_last)span.appendChild(document.createTextNode(_s.slice(_last,_m.index)));const _chunk=_m[0];const _img=(typeof uiEmoji==='function')?uiEmoji(_chunk,null,16):_chunk;if(_img&&_img!==_chunk){const _w=document.createElement('span');_w.style.cssText='display:inline-block;vertical-align:-3px;margin:0 2px';_w.innerHTML=_img;span.appendChild(_w)}else span.appendChild(document.createTextNode(_chunk));_last=_m.index+_m[0].length}if(_last<_s.length)span.appendChild(document.createTextNode(_s.slice(_last)));_ok=true}catch(e){_ok=false}if(!_ok)span.textContent=_s}c.appendChild(t);setTimeout(()=>{t.style.opacity='0';setTimeout(()=>t.remove(),300)},3200)}
// ✅ كل كتابات session_logs تمر عبر RPC واحد، فالخادم هو من يحسب الدرجات ويتحقق من الصلاحية
async function submitSessionRecord(d){
    const data=d||{};
    const args={
        p_child_id:data.child_id||null,
        p_child_name:String(data.child_name||'').slice(0,120),
        p_target_sound:String(data.target_sound||'').slice(0,60),
        p_target_position:String(data.target_position||data.position||'').slice(0,60),
        p_position:String(data.position||data.target_position||'').slice(0,60),
        p_trials:Array.isArray(data.trials)?data.trials:[],
        p_protocol:String(data.protocol||'session').slice(0,40),
        p_notes:String(data.notes||'').slice(0,4000),
        p_clinic_id:data.clinic_id||null,
        p_brand_id:data.brand_id||(window.rafeeqBrand?window.rafeeqBrand.current():null),
        p_actual_duration_sec:Math.max(0,Math.round(Number(data.actual_duration_sec)||0)),
        p_source:String(data.source||'session').slice(0,30),
        p_counts:data.counts||null,
        p_is_estimate:!!data.is_estimate
    };
    const {data:row,error}=await sb.rpc('record_session',args);
    if(error) throw error;
    return row;
}
// ✅ وصولية المودالات: تركيز جوّه النافذة، Esc يقفل، ورجوع التركيز للي فتحها.
var modalStack = [];
var modalReturnFocus = new WeakMap();
function modalFocusable(el){
    if(!el||el.disabled)return false;
    if(el.getAttribute('aria-hidden')==='true')return false;
    var s=window.getComputedStyle?window.getComputedStyle(el):null;
    if(s&&(s.display==='none'||s.visibility==='hidden'))return false;
    return true;
}
function openModal(id){
    const el=document.getElementById(id);if(!el)return;
    modalReturnFocus.set(el,document.activeElement);
    el.classList.add('active');
    modalStack=modalStack.filter(function(x){return x!==id});modalStack.push(id);
    const first=Array.prototype.find.call(el.querySelectorAll('input:not([type="hidden"]),select,textarea,button,[tabindex]:not([tabindex="-1"])'),modalFocusable);
    if(first)try{first.focus()}catch(e){}
}
function closeModal(id){
    const el=document.getElementById(id);if(!el)return;
    el.classList.remove('active');
    modalStack=modalStack.filter(function(x){return x!==id});
    const back=modalReturnFocus.get(el);
    if(back&&document.contains(back))try{back.focus()}catch(e){}
}
document.addEventListener('keydown',function(e){
    var id=modalStack[modalStack.length-1];
    while(id){
        var el=document.getElementById(id);
        if(el&&el.classList.contains('active'))break;
        modalStack.pop();id=modalStack[modalStack.length-1];
    }
    if(!id)return;
    var box=document.getElementById(id);if(!box)return;
    if(e.key==='Escape'){e.preventDefault();closeModal(id);return;}
    if(e.key!=='Tab')return;
    var nodes=Array.prototype.filter.call(box.querySelectorAll('a[href],button:not([disabled]),input:not([disabled]):not([type="hidden"]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])'),modalFocusable);
    if(!nodes.length)return;
    var first=nodes[0],last=nodes[nodes.length-1],cur=document.activeElement;
    if(e.shiftKey&&cur===first){e.preventDefault();last.focus()}
    else if(!e.shiftKey&&cur===last){e.preventDefault();first.focus()}
    else if(nodes.indexOf(cur)===-1){e.preventDefault();first.focus()}
});
// كود الأهل سرّي — لا يظهر في إشعار عابر قد يراه غير ولي الأمر.
function showParentPin(pin){const el=document.getElementById('parent-pin-value');if(el)el.textContent=String(pin||'');openModal('parent-pin-modal')}
function playSound(type){try{const ctx=new(window.AudioContext||window.webkitAudioContext)();const osc=ctx.createOscillator(),gain=ctx.createGain();osc.connect(gain);gain.connect(ctx.destination);if(type==='success'){osc.type='sine';osc.frequency.setValueAtTime(800,ctx.currentTime);osc.frequency.exponentialRampToValueAtTime(1200,ctx.currentTime+0.1)}else{osc.type='triangle';osc.frequency.setValueAtTime(300,ctx.currentTime);osc.frequency.exponentialRampToValueAtTime(150,ctx.currentTime+0.2)}gain.gain.setValueAtTime(0.5,ctx.currentTime);gain.gain.exponentialRampToValueAtTime(0.01,ctx.currentTime+0.3);osc.start();osc.stop(ctx.currentTime+0.3)}catch(e){}}
function twemojiCode(emoji){return [...emoji].map(c=>c.codePointAt(0).toString(16)).filter(c=>c!=='fe0f').join('-')}
// الأيقونة بقت من حزمة محلية (assets/emoji) — نفس الشكل على أي جهاز، وشغالة أوفلاين.
function getTwemojiUrl(emoji){if(!emoji)return'';return`assets/emoji/${twemojiCode(emoji)}.svg`}
function getTwemojiCdn(emoji){if(!emoji)return'';return`https://cdn.jsdelivr.net/gh/jdecked/twemoji@15.0.3/assets/svg/${twemojiCode(emoji)}.svg`}
function getKidAvatar(name){return`https://api.dicebear.com/7.x/adventurer/svg?seed=${encodeURIComponent(name||'child')}&backgroundColor=b6e3f4,c0aede,d1d4f9,ffdfbf,ffd5dc`}
// أيقونة واجهة من نفس الحزمة المحلية (بدل ما الإيموجي يطلع مربع فاضي على أجهزة من غير خط إيموجي)

// ===== تنسيق عربي ثابت للتواريخ (بدون الاعتماد على إعدادات المتصفح) =====
function formatArDate(d){
    var x=d||new Date();
    var M=['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'];
    return x.getDate()+' '+M[x.getMonth()]+' '+x.getFullYear();
}
function formatArDateTime(d){
    var x=d||new Date();var h=x.getHours();var ap=h>=12?'م':'ص';var h12=h%12||12;
    return formatArDate(x)+'، '+h12+':'+('0'+x.getMinutes()).slice(-2)+' '+ap;
}
// ===== تحويل أي إيموجي مكتوب كنص في الـHTML لأيقونة محلية (بدل المربع الفاضي) =====
function sweepStaticEmoji(root){
    try{
        if(!document.body)return;
        var skip={SCRIPT:1,STYLE:1,TEXTAREA:1,INPUT:1,OPTION:1,CODE:1,PRE:1,SELECT:1};
        var protect='[contenteditable],[contenteditable="true"],#rep-s,#rep-o,#rep-a,#rep-p,#report-textarea,#wa-textarea,#clinical-notes,#history-list,#custom-words-list,#kids-list,#session-notes,.rp-doc,#report-content-to-pdf,#chat-list,#toast-container,[data-user-content]';
        var re=/((?:\p{Extended_Pictographic}(?:\uFE0F|\u200D\p{Extended_Pictographic})*)+)/u;
        var walker=document.createTreeWalker(root||document.body,NodeFilter.SHOW_TEXT,null);
        var nodes=[];while(walker.nextNode())nodes.push(walker.currentNode);
        nodes.forEach(function(n){
            var p=n.parentElement;
            if(!p||skip[p.tagName])return;
            if(p.closest&&(p.closest('.ui-emoji-text')||p.closest(protect)))return;
            var s=n.nodeValue;if(!s)return;
            re.lastIndex=0;if(!re.test(s))return;
            var fs=16;try{fs=parseFloat(getComputedStyle(p).fontSize)||16}catch(e){}
            var px=Math.max(14,Math.min(56,Math.round(fs*0.92)));
            var frag=document.createDocumentFragment();var last=0;var m;var r2=new RegExp(re.source,'gu');
            while((m=r2.exec(s))){
                if(m.index>last)frag.appendChild(document.createTextNode(s.slice(last,m.index)));
                var chunk=m[0];var img=(typeof uiEmoji==='function')?uiEmoji(chunk,null,px):chunk;
                if(img&&img!==chunk){var w=document.createElement('span');w.className='ui-emoji-inline';w.style.cssText='display:inline-block;vertical-align:-0.15em;margin:0 2px';w.innerHTML=img;frag.appendChild(w)}
                else frag.appendChild(document.createTextNode(chunk));
                last=m.index+m[0].length;
            }
            if(last<s.length)frag.appendChild(document.createTextNode(s.slice(last)));
            if(n.parentNode)n.parentNode.replaceChild(frag,n);
        });
    }catch(e){}
}
if(document.readyState==='loading'){document.addEventListener('DOMContentLoaded',function(){setTimeout(function(){sweepStaticEmoji();sweepArabicDigits()},60)})}
else{setTimeout(function(){sweepStaticEmoji();sweepArabicDigits()},60)}
// مراقبة خفيفة: أي محتوى جديد يتعمله sweep للأرقام (مع تأخير بسيط)
(function(){
    if(typeof MutationObserver!=='function')return;
    var t=null;
    var obs=new MutationObserver(function(){clearTimeout(t);t=setTimeout(function(){try{sweepArabicDigits()}catch(e){}},140)});
    function start(){try{obs.observe(document.body,{childList:true,subtree:true,characterData:true})}catch(e){}}
    if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else start();
})();


// ===== أرقام عربية-هندية في الواجهة العربية =====
// كل الأرقام اللاتينية اللي بتظهر في نص الواجهة بتتحوّل ٠١٢٣٤٥٦٧٨٩، مع حماية
// المدخلات والمحتوى اللي بيكتبه المستخدم والأكواد والروابط (PIN، توكن، إيميل، رقم تليفون).
var AR_DIGITS=['٠','١','٢','٣','٤','٥','٦','٧','٨','٩'];
function toArabicDigits(str){
    return String(str==null?'':str).replace(/[0-9]/g,function(d){return AR_DIGITS[+d]});
}
// جمع عربي سليم: ٣–١٠ بياخدوا «محاولات»، والباقي «محاولة»
// ===== فصل الصح المستقل عن الصح بمساعدة، والخطأ نتيجة مش مستوى مساعدة =====
// مستقل = صح من غير مساعدة. بصري/لفظي/لمسي/كامل = صح بعد مساعدة (مستويات المساعدة بس). خطأ = نتيجة منفصلة.
var HELP_LEVELS=['visual','verbal','tactile','full'];
var HELP_LABELS={visual:'بصري',verbal:'لفظي',tactile:'لمسي',full:'كامل'};
function _n(x){return toArabicDigits(String(Number(x)||0))}
function splitFromDist(dist,total,ind){
    dist=dist||{};
    var sp={total:Number(total)||0,ind:Number(ind)||0,assisted:null,error:null,notInd:0,help:{}};
    var hasKeys=HELP_LEVELS.some(function(k){return dist[k]})||dist.wrong!=null||dist.independent!=null&&dist.prompted==null;
    if(dist.prompted!=null&&!HELP_LEVELS.some(function(k){return dist[k]})&&!dist.wrong){
        sp.notInd=Number(dist.prompted)||Math.max(0,sp.total-sp.ind);return sp;
    }
    var a=0;HELP_LEVELS.forEach(function(k){var v=Number(dist[k])||0;if(v){sp.help[k]=v;a+=v}});
    sp.assisted=a;sp.error=Number(dist.wrong)||0;
    if(dist.independent!=null)sp.ind=Number(dist.independent)||0;
    sp.notInd=sp.assisted+sp.error;
    return sp;
}
function splitFromTrials(trials,total,ind){
    var d={};(trials||[]).forEach(function(t){if(t&&t.prompt)d[t.prompt]=(d[t.prompt]||0)+1});
    if(d.independent==null)d.independent=0;
    return splitFromDist(d,(trials||[]).length||total,d.independent);
}
// صف جلسة محفوظة: المحاولات لو موجودة، وإلا أعمدة assisted_count/error_count (بعد تطبيق ملف قاعدة البيانات)، وإلا المجموع بس.
function splitOfRow(s){
    s=s||{};var total=getSessionTrials(s),ind=Number(s.independent_count)||0;
    if(Array.isArray(s.trials)&&s.trials.length&&s.trials[0]&&s.trials[0].prompt)return splitFromTrials(s.trials,total,ind);
    var a=Number(s.assisted_count),e=Number(s.error_count);
    if(s.assisted_count!=null&&s.error_count!=null&&Number.isFinite(a)&&Number.isFinite(e)&&ind+a+e===total)
        return {total:total,ind:ind,assisted:a,error:e,notInd:a+e,help:{}};
    return {total:total,ind:ind,assisted:null,error:null,notInd:Math.max(0,total-ind),help:{}};
}
function splitIndPct(sp){return sp.total>0?Math.round(sp.ind/sp.total*100):0}
// جملة: «٧ صح مستقل، و٢ صح بمساعدة، و١ خطأ». mode='parent' بلغة بسيطة.
function splitSentenceAr(sp,mode){
    var indLbl=mode==='parent'?'صح لوحده':'صح مستقل',asLbl=mode==='parent'?'صح بمساعدة':'صح بمساعدة';
    var parts=[_n(sp.ind)+' '+indLbl];
    if(sp.assisted==null){ if(sp.notInd>0)parts.push(_n(sp.notInd)+' بمساعدة أو خطأ'); }
    else{ if(sp.assisted>0)parts.push(_n(sp.assisted)+' '+asLbl); if(sp.error>0)parts.push(_n(sp.error)+' خطأ'); }
    return parts.join('، و');
}
function splitHelpText(sp){
    var out=[];HELP_LEVELS.forEach(function(k){if(sp.help&&sp.help[k])out.push(HELP_LABELS[k]+' ('+_n(sp.help[k])+')')});
    return out.length?out.join(' | '):'لا يوجد';
}
// صفوف جدول O في التقرير: بتحل محل «نسبة النجاح المرجّحة» و«المحاولات بتلميحات» و«توزيع التلميحات».
function splitRowsHtml(sp){
    var td='padding:8px; border-bottom:1px solid #E2E8F0;';
    function row(l,v){return '<tr><td style="'+td+'"><strong>'+l+':</strong></td><td style="'+td+'">'+v+'</td></tr>'}
    var h=row('صح مستقل',_n(sp.ind)+' ('+_n(splitIndPct(sp))+'٪ من المحاولات)');
    if(sp.assisted==null){
        h+=row('بمساعدة أو خطأ',_n(sp.notInd)+' <span style="font-size:.72rem;color:#64748B">(التفصيل بين الصح بمساعدة والخطأ مش محفوظ لهذه الجلسة)</span>');
    }else{
        h+=row('صح بمساعدة',_n(sp.assisted));
        if(Object.keys(sp.help||{}).length)h+=row('مستوى المساعدة (للصح بمساعدة بس)',splitHelpText(sp));
        h+=row('خطأ',_n(sp.error));
    }
    return h;
}
function splitSoapText(sp){
    var t='- صح مستقل: '+_n(sp.ind)+' ('+_n(splitIndPct(sp))+'٪)';
    if(sp.assisted==null)t+='\n- بمساعدة أو خطأ: '+_n(sp.notInd)+' (التفصيل غير محفوظ)';
    else t+='\n- صح بمساعدة: '+_n(sp.assisted)+(Object.keys(sp.help||{}).length?'\n- مستوى المساعدة: '+splitHelpText(sp):'')+'\n- خطأ: '+_n(sp.error);
    return t;
}
// نص ملخّص (SOAP/واتساب): أرقام النظام عربية-هندية، وكلام الأخصائي (الملاحظات) زي ما اتكتب بالظبط.
function arabicDigitsKeepNotes(text,notes){
    var TOKEN='\u0001NOTES\u0001';
    var t=String(text).split(TOKEN).map(function(part){return toArabicDigits(part)}).join(TOKEN);
    return t.split(TOKEN).join(String(notes==null?'':notes));
}
function attemptsAr(n){
    var x=Math.abs(Number(n)||0);
    if(x===1)return 'محاولة واحدة';
    if(x===2)return 'محاولتين';
    if(x>=3&&x<=10)return toArabicDigits(x)+' محاولات';
    return toArabicDigits(x)+' محاولة';
}
// عدّاد عربي سليم: ١ مفرد، ٢ مثنى، ٣–١٠ جمع، ١١+ مفرد منصوب. forms = [مفرد، مثنى، جمع، تمييز]
function arCount(n,forms){
    var x=Math.abs(Math.round(Number(n)||0));
    if(x===1)return forms[0];
    if(x===2)return forms[1];
    if(x>=3&&x<=10)return toArabicDigits(x)+' '+forms[2];
    return toArabicDigits(x)+' '+forms[3];
}
function yearsAr(n){return arCount(n,['سنة واحدة','سنتان','سنوات','سنة'])}
function sessionsAr(n){return arCount(n,['جلسة واحدة','جلستان','جلسات','جلسة'])}
function secondsAr(n){return arCount(n,['ثانية واحدة','ثانيتان','ثوانٍ','ثانية'])}
function minutesAr(n){return arCount(n,['دقيقة واحدة','دقيقتان','دقائق','دقيقة'])}
// كارت «عدد الأنشطة»: يظهر بس لو أكتر من نشاط واحد (رقم ١ جنب ١٠ محاولات بيعمل سؤال غلط).
function setActivitiesCard(n){
    var b=document.getElementById('rep-tasks');if(!b)return;
    var card=b.closest('.rp-fact')||b.parentElement;
    n=Number(n)||0;
    b.innerText=n>1?toArabicDigits(n):'—';
    if(card)card.style.display=n>1?'':'none';
}
// مدة بالعربي بترتيب طبيعي: «دقيقتان و٨ ثوانٍ» أو «٤٥ ثانية». صفر/ناقص = غير متاحة.
function durationAr(sec){
    sec=Math.round(Number(sec)||0);
    if(sec<=0)return 'غير متاحة';
    var m=Math.floor(sec/60),r=sec%60;
    if(m<=0)return secondsAr(r);
    if(r===0)return minutesAr(m);
    return minutesAr(m)+' و'+secondsAr(r);
}
// تحويل الأرقام جوه HTML من غير ما يلمس أي CSS أو أرقام في style/class
function arabicDigitsInHtml(html){
    try{
        if(typeof document==='undefined')return html;
        var t=document.createElement('div');
        t.innerHTML=String(html==null?'':html);
        var w=document.createTreeWalker(t,NodeFilter.SHOW_TEXT,null),ns=[];
        while(w.nextNode())ns.push(w.currentNode);
        ns.forEach(function(n){ if(/[0-9]/.test(n.nodeValue)) n.nodeValue=toArabicDigits(n.nodeValue) });
        return t.innerHTML;
    }catch(e){return html}
}
// نفس الفكرة على عنصر موجود في الصفحة (تقرير مطبوع مثلاً)
function arabicDigitsIn(el){
    try{
        if(!el)return;
        var skip={SCRIPT:1,STYLE:1,TEXTAREA:1,INPUT:1,CODE:1,PRE:1};
        var w=document.createTreeWalker(el,NodeFilter.SHOW_TEXT,null),ns=[];
        while(w.nextNode())ns.push(w.currentNode);
        ns.forEach(function(n){
            var p=n.parentElement;
            if(!p||skip[p.tagName])return;
            if(p.closest&&p.closest('[data-latin],[dir="ltr"],.ltr'))return;
            if(/[0-9]/.test(n.nodeValue)) n.nodeValue=toArabicDigits(n.nodeValue);
        });
    }catch(e){}
}
function sweepArabicDigits(root){
    try{
        if(!document.body)return;
        var skip={SCRIPT:1,STYLE:1,TEXTAREA:1,INPUT:1,OPTION:1,CODE:1,PRE:1,SELECT:1};
        var protect='[contenteditable],[contenteditable="true"],[dir="ltr"],.ltr,[data-latin],'+
            '#parent-pin-value,#parent-pin-input,#rep-s,#rep-o,#rep-a,#rep-p,#report-textarea,'+
            '#wa-textarea,#clinical-notes,#history-list,#custom-words-list,#kids-list,'+
            '#session-notes,.rp-doc,#report-content-to-pdf,#chat-list,[data-user-content],'+
            '.word-display,#game-word,#session-restore-banner';
        var ids=/pin|token|link|url|email|phone|iban|card|code|otp|vault|receipt/i;
        var walker=document.createTreeWalker(root||document.body,NodeFilter.SHOW_TEXT,null);
        var nodes=[];while(walker.nextNode())nodes.push(walker.currentNode);
        nodes.forEach(function(n){
            var p=n.parentElement;
            if(!p||skip[p.tagName])return;
            if(p.closest&&p.closest(protect))return;
            if(p.id&&ids.test(p.id))return;
            if(p.className&&typeof p.className==='string'&&ids.test(p.className))return;
            var s=n.nodeValue;if(!s||!/[0-9]/.test(s))return;
            n.nodeValue=toArabicDigits(s);
        });
    }catch(e){}
}

function uiEmoji(ch,cls,px){const u=getTwemojiUrl(ch);if(!u)return ch;const sz=px||18;return '<img class="ui-emoji'+(cls?' '+cls:'')+'" src="'+u+'" data-ch="'+ch.replace(/"/g,'&quot;')+'" alt="" width="'+sz+'" height="'+sz+'" loading="lazy" decoding="async">'}
// شبكة أمان: لو أي أيقونة محلية ناقصة، نجرّب الـCDN مرة واحدة وبعدها نحط الحرف نفسه بدل مربع الصورة المكسورة.
document.addEventListener('error',function(e){var el=e.target;if(!el||el.tagName!=='IMG')return;var ch=el.getAttribute&&el.getAttribute('data-ch');if(!ch)return;var s=document.createElement('span');s.className=(el.className||'')+' ui-emoji-text';s.textContent=ch;if(el.width)s.style.fontSize=el.width+'px';el.replaceWith(s)},true);
function getWordImageUrl(word,emoji){const e=emoji||'🔤';const fontSvg='data:image/svg+xml;charset=utf-8,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="220" height="220"><rect width="100%" height="100%" fill="#F0FDFA"/><text x="50%" y="56%" font-size="120" text-anchor="middle" dominant-baseline="middle">'+e+'</text></svg>');const tw=getTwemojiUrl(e);const photo=(typeof wordPhotoFor==='function')?wordPhotoFor(word):null;if(photo)return{local:photo,fallback:tw||fontSvg,photo:true};if(tw)return{local:tw,fallback:fontSvg,emoji:true};return{local:fontSvg,fallback:fontSvg}}
function generatePin(){const a=new Uint32Array(1);crypto.getRandomValues(a);return String(100000+(a[0]%900000))}
function generateToken(){const a=new Uint8Array(16);crypto.getRandomValues(a);return 'p_'+Array.from(a,b=>b.toString(16).padStart(2,'0')).join('')}
function shuffleArray(arr){const a=[...arr];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a}
function isProUser(){if(!userProfile)return false;if(userProfile.subscription_status==='active')return true;if(userProfile.subscription_status==='trial'){const endDate=userProfile.trial_end?new Date(userProfile.trial_end):new Date(new Date(userProfile.trial_start).getTime()+14*24*60*60*1000);return new Date()<=endDate;}return false}
function triggerHaptic() { if (navigator.vibrate) { navigator.vibrate(10); } }
function toggleDarkMode() { document.body.classList.toggle('dark-mode'); const isDark = document.body.classList.contains('dark-mode'); localStorage.setItem('rafeeq_dark_mode', isDark ? 'true' : 'false'); const btn = document.getElementById('dark-mode-btn'); if(btn) btn.innerHTML = isDark ? '<i class="fa-solid fa-sun"></i>' : '<i class="fa-solid fa-moon"></i>'; }

// ============ BOOK CONTENT ============
const BOOK_CHAPTERS = [
    {id:'intro',title:'المقدمة',icon:'📝',content:`إنت مش محتاج تبقى خارق عشان تساعد طفل يتكلم..
إنت محتاج تفهم هو محتاج إيه، وتكون عارف إيدك هتتحرك إزاي.

كلنا بدأنا كده.. بنمسك الملف، وبنبص للطفل، وبنقول "أبدأ منين؟"..
الكتاب ده مش كتاب أكاديمي تقيل. ده "دفتر" فيه خلاصة سنين شغل في التخاطب.

هتلاقي فيه إجابات لأسئلة بتتكرر علينا كل يوم: "أزود تكرارات إزاي؟"، "أقنع الأهل إزاي؟"، "أكتب التقرير إزاي؟".`},
    {id:'ch1',title:'الفصل الأول: من فين تبدأ؟',icon:'🎯',content:`خطة الجلسة في 5 دقايق:

• الخطوة الأولى (اقعد على الأرض): بلاش تبدأ بأسئلة. انزل لمستوى الطفل، العب معاه شوية. ده بيخلق "تواصل" قبل أي تدريب.

• الخطوة الثانية (الشغل بالعينة): اختبر عينة من الأصوات اللي غالباً بتتقن في سنه. سجل ده في دماغك أو على ورقة صغيرة.

• الخطوة الثالثة (حدد هدف واحد): متعملش 5 أهداف في جلسة واحدة. اختار هدف واحد بس.

💡 خليك فاكر: الطفل بيحس بيك. لو إنت متوتر، هو هيتوتر. ابتسم وخلي الجلسة لعبة مش امتحان.`},
    {id:'ch2',title:'الفصل التاني: أشهر طريقتين في العلاج',icon:'🗣️',content:`1️⃣ طريقة فان رايبر (Van Riper): "السلم الموسيقي"
تخيل إن النطق سلم بيت، والطفل لازم يطلع درجة درجة.
• أول درجة (الصوت لوحده): "قول سـسـسـس" (زي صوت الأفعى).
• تاني درجة (مقطع): "سـا، سـو، سـي".
• تالت درجة (كلمة): "سمكة"، "ساعة" (في أول الكلمة)، وبعدين "مسجد" (في النص)، وبعدين "باص" (في الآخر).
• خامس درجة (جملة): "عايز سمكة".

⚠️ متستعجلش وتنط من الصوت للكلمة على طول. لو الطفل مش عارف ينطق "س" لوحدها، مستحيل ينطقها في كلمة.

2️⃣ طريقة الأزواج الدنيا (Minimal Pairs): "بص على وشي"
دي مخصوصة للأطفال اللي بيستبدلوا حرف بحرف (زي "شمس" بدل "سيف").
• الفكرة: الطفل مش عارف إن فيه فرق. إحنا هنوريه الفرق.
• هات صورتين: صورة "سيف" وصورة "شيف".
• قدام الطفل: "اديني السيف". لو ادالك الشيف، يبقى مش سامع الفرق.
• اللعبة: خليه هو اللي يقولك، وإنت تنفذ. لو قال "سيف" إنت تعمل نفسك خايف. لو قال "شيف" تعمل نفسك بتعجن.`},
    {id:'ch3',title:'الفصل التالت: 100 تكرار في 30 دقيقة',icon:'⏱️',content:`أكبر مشكلة هي إن الوقت بيخلص والطفل ملوش مزاج يكرر. الحل مش الضغط، الحل إنك تخلي التكرار متعة.

1️⃣ قاعدة "التخريب المقصود" (Sabotage):
حط المكعبات في علبة مقفولة. أول ما يحاول يفتحها، قوله "عايز إيه؟ قول: افتح". وافتحها لو قالها.

2️⃣ استراتيجية "التسمية المتكررة" (Focused Stimulation):
وأنتوا بتلعبوا بعربية: "دي عربية. عربية كبيرة. العربية بتاعتك. عربية حمرا". إنت قلت عربية 4 مرات في 10 ثواني.

3️⃣ "التوسيع" (Expansion):
الطفل قال "مية". إنت ترد: "مية باردة. عايز مية؟". إنت عرفت توصل له إن فيه جملة كاملة.

4️⃣ اللعب اللي بيتكرر (Repetitive Play):
نفخ البالون، بناء برج مكعبات ووقوعه، فتح وقفل الصندوق. كل حركة، إنت بتقول معاها الكلمة المستهدفة.`},
    {id:'ch4',title:'الفصل الرابع: إزاي تكسب الأهل',icon:'👨‍👩‍👦',content:`الطفل بيقعد معاك نص ساعة في الأسبوع، لكن بيقعد مع أهله 167 ساعة في الأسبوع! لو الأهل مش معاك، مجهودك هيروح هدر.

1️⃣ قاعدة الـ 10 دقايق (الجودة أهم من الكمية):
مترهقش الأم. قولها: "عايزين 10 دقايق بس في اليوم، بس يكونوا 10 دقايق شغل صح".

2️⃣ إنت القدوة (Show, Don't Tell):
في الجلسة، إنت شجعه قدامها. قولها: "بصي يا أم أحمد، أنا لما بقوله (عايز عربية)، بروح أجيبها فوراً وبضحك. إنتي كمان لما يطلب منك حاجة، طنشي الغلط وكبري الكلمة الصح".

3️⃣ بنك الكلمات حسب بيئة الطفل:
اسأل الأم: "إيه الأكل اللي هو بيحبه؟ إيه اللعبة اللي بينام وهو ماسكها؟".

4️⃣ شيل شبح "الملفات الورقية":
بوابة الأهل في تطبيق رفيق معمولة عشان ده بالظبط. أول ما تخلص الجلسة، ادوس مشاركة، التطبيق بيبعت للأم رسالة واتساب فيها لينك.`},
    {id:'ch5',title:'الفصل الخامس: نظام رفيق',icon:'🚀',content:`إزاي يخلصك من الورق والقلم:

1️⃣ قبل الجلسة (تجهيز في ثانية):
تفتح تطبيق رفيق، تختار الصوت، وتختار الكلمة. التطبيق بيجيبلك الصور والكلمات جاهزة.

2️⃣ أثناء الجلسة (تركيزك فين؟):
إنت هتكون ماسك الموبايل، ومفيش ورقة. كل ما الطفل يقول الكلمة صح، تدوس زرار "مستقل" (والتطبيق بيطلع مفرقعات وتشجيع). لو احتاج تلميح، تدوس "بصري" أو "لفظي". التطبيق بيعد وراك.

💡 سر التطبيق: "تسجيل صوتك" للأخصائي. سجل صوتك إنت بتقول "سمكة". التطبيق هيشغل صوتك إنت، وده بيبني علاقة وألفة مع الطفل.

3️⃣ بعد الجلسة (التقرير السحري):
خلصت الجلسة؟ بتدوس إنهاء. التطبيق بيجمعلك كل الأرقام دي في تقرير جاهز (تقرير SOAP). بتحتاج تبعت للأهل؟ تضغط زرار واتساب.

إنت كده وفرت ساعة كاملة كنت بتقعدها تكتب التقرير.`},
    {id:'conclusion',title:'الخاتمة',icon:'❤️',content:`في النهاية، لازم تفتكر دايماً إن التطبيق مش بديل عنك. التطبيق مجرد أداة.

إنت اللي بتلمس قلب الطفل، وإنت اللي بتبني ثقة الأم، وإنت اللي بتشوف الدموع لما الطفل بينطق أول كلمة صح.

تطبيق "رفيق" اتعمل عشان يشيل عن كتفك "الحمل الإداري" بتاع الورق والتقارير، عشان تقدر تركز 100% في اللي إنت شاطر فيه: إنك تساعد طفل يتكلم.

بص للكتاب ده كإنه بداية.. ومع تطبيق رفيق، البداية دي هتكون أسرع وأسهل.

نتمنى لك رحلة موفقة، ودايماً في خدمة أطفالنا. ❤️

— فريق تطبيق رفيق`}
];// ============================================================
// config.js — إعدادات رفيق (بدون أي أسرار)
// ============================================================

const CONFIG = {
  // ⚠️ غير القيمتين دول بقيمك من Supabase
  SUPABASE_URL: 'https://YOUR-PROJECT.supabase.co',
  SUPABASE_ANON_KEY: 'YOUR-ANON-KEY',

  // التطبيق
  APP_NAME: 'رفيق',
  APP_VERSION: '3.0.0',
  APP_URL: 'https://rafiq-app.com',

  // الميزات
  FEATURES: {
    ENABLE_ABC: true,
    ENABLE_FUNCTIONAL_PROFILE: true,
    ENABLE_GAS: true,
    ENABLE_ENVIRONMENT_MAP: true,
    ENABLE_STRENGTHS_LOG: true,
    ENABLE_FAMILY_CARD: true,
    ENABLE_REFERRAL: false
  },

  // الأداء
  SYNC_INTERVAL_MS: 30000,
  SENTRY_LOAD_DELAY_MS: 2000
};

// ❌ امسح أي حاجة زي دي من الملف القديم:
// const ADMIN_EMAIL = '...';
// const SECRET = '...';
// const SERVICE_ROLE_KEY = '...';