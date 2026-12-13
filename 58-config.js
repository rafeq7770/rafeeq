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
const SUPABASE_URL='https://egfghaburpehmuhyepjd.supabase.co';
const SUPABASE_KEY='sb_publishable_S1myIjMgZ3KLeoINoUBASg_JqJBkh6Y';
const sb=supabase.createClient(SUPABASE_URL,SUPABASE_KEY);

// ❌ ADMIN_EMAIL removed: admin access is decided by Supabase RLS + RPC is_current_user_admin.
//    See supabase-rls-fix.sql. Never trust an email/role stored in browser JS.
const PLAN_PRICES = Object.freeze({ starter: 79, pro: 199, clinic: 499 });

// ============ STATE ============
let currentUser=null,userProfile=null,kids=[],sessions=[];
let currentSession={trials:[],trials_log:[],index:0,total:0,independent:0,prompted:0,kidId:null,sound:'',level:'',protocol:'',isScenario:false,isStory:false,isMinimalPairs:false};
let recognition=null,chartInstance=null;
let adminCurrentTab='users',adminAllTherapists=[],adminAllPayments=[];
let selectedPlanType='pro',selectedPlanPrice=199;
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
const HIERARCHY=[{key:'isolation',label:'حرف مفرد',icon:'🔤'},{key:'syllable',label:'مقطع',icon:'📝'},{key:'word_first',label:'كلمة - أول',icon:'▶️'},{key:'word_mid',label:'كلمة - وسط',icon:'⏸️'},{key:'word_last',label:'كلمة - آخر',icon:'⏹️'},{key:'phrase',label:'جملة اسمية',icon:'💬'},{key:'sentence',label:'جملة فعلية',icon:'🗣️'}];

// ✅ قاعدة إتقان واحدة تُستخدم في كل مكان (واجهة + جلسة + تقارير)
// الإتقان = أداء مستقل ≥80% في جلستين على يومين مختلفين.
// weighted_score يظل مؤشراً تدريبياً فقط؛ لا يمنح إتقاناً بمفرده.
// المنطق المهني: establishment → generalization → maintenance (ASHA).
const MASTERY_RULE=Object.freeze({minScore:80,minIndependent:80,sessions:2,distinctDays:2});
function getSessionScore(s){
    if(!s) return 0;
    const w=Number(s.weighted_score);
    if(Number.isFinite(w)) return Math.max(0,Math.min(100,w));
    if(Number.isFinite(Number(s.independent_pct))) return Math.max(0,Math.min(100,Number(s.independent_pct)));
    const a=Number(s.accuracy_percentage);
    return Number.isFinite(a)?Math.max(0,Math.min(100,a)):0;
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
    const valid=(Array.isArray(list)?list:[]).filter(s=>!['assessment','baseline','language_assessment','dynamic_assessment'].includes(s.protocol)&&s.is_estimate!==true);
    const good=valid.filter(s=>getSessionScore(s)>=MASTERY_RULE.minScore && getIndependentPct(s)>=MASTERY_RULE.minIndependent);
    const days=new Set(good.map(getSessionDay).filter(Boolean));
    const mastered=good.length>=MASTERY_RULE.sessions && days.size>=MASTERY_RULE.distinctDays;
    return {mastered,count:good.length,days:days.size,needed:MASTERY_RULE.sessions,pct:Math.min(100,Math.round(good.length/MASTERY_RULE.sessions*100)),independentMin:MASTERY_RULE.minIndependent,status:mastered?'متقن ✅':`${good.length}/${MASTERY_RULE.sessions} جلسات مستقلة (${days.size}/${MASTERY_RULE.distinctDays} أيام)`};
}

const PHONEME_ATLAS={'ب':{n:'الباء',aMin:2,aMax:3,w1:['باب','بطة','بيت'],w2:['أرنب','صابون'],w3:['قلب','دب','عنب']},'ت':{n:'التاء',aMin:3,aMax:4,w1:['توت','تفاح','تاج'],w2:['بيت','كتب'],w3:['بنت','زيت']},'ث':{n:'الثاء',aMin:4,aMax:6,w1:['ثعلب','ثوم'],w2:['مثلث'],w3:['حديث']},'ج':{n:'الجيم',aMin:4,aMax:5,w1:['جمل','جبل'],w2:['نجمة'],w3:['برج']},'ح':{n:'الحاء',aMin:4,aMax:6,w1:['حمار','حصان'],w2:['بحر'],w3:['صح','ريح']},'خ':{n:'الخاء',aMin:4,aMax:6,w1:['خبز','خروف'],w2:['مخدة'],w3:['شيخ','بطيخ']},'د':{n:'الدال',aMin:2,aMax:3,w1:['دب','دجاجة'],w2:['مدينة'],w3:['قرد','ورد']},'ذ':{n:'الذال',aMin:4,aMax:6,w1:['ذهب','ذئب'],w2:['مذيع'],w3:['لذيذ']},'ر':{n:'الراء',aMin:5,aMax:6,w1:['رمان','رمل'],w2:['برتقال'],w3:['قمر','بحر']},'ز':{n:'الزاي',aMin:5,aMax:6,w1:['زرافة','زيتون'],w2:['مزرعة'],w3:['جزر','خبز']},'س':{n:'السين',aMin:4,aMax:5,w1:['سمكة','ساعة'],w2:['مدرسة'],w3:['شمس','رأس']},'ش':{n:'الشين',aMin:4,aMax:5,w1:['شمس','شجرة'],w2:['مشط'],w3:['ريش','عيش']},'ص':{n:'الصاد',aMin:6,aMax:7,w1:['صقر','صاروخ'],w2:['مصري'],w3:['مصر','حص']},'ض':{n:'الضاد',aMin:6,aMax:7,w1:['ضفدع','ضوء'],w2:['مضرب'],w3:['أرض','بعض']},'ط':{n:'الطاء',aMin:5,aMax:6,w1:['طائر','طماطم'],w2:['مطر'],w3:['بساط']},'ظ':{n:'الظاء',aMin:6,aMax:7,w1:['ظبي','ظهر'],w2:['مظلة'],w3:['حظ']},'ع':{n:'العين',aMin:4,aMax:6,w1:['عين','عصفور'],w2:['معلمة'],w3:['ممنوع']},'غ':{n:'الغين',aMin:5,aMax:6,w1:['غزال','غيمة'],w2:['بغداد'],w3:['بغل']},'ف':{n:'الفاء',aMin:3,aMax:4,w1:['فيل','فراولة'],w2:['مفتاح'],w3:['خروف','سيف']},'ق':{n:'القاف',aMin:5,aMax:6,w1:['قمر','قطة'],w2:['مقل'],w3:['ورق','حق']},'ك':{n:'الكاف',aMin:4,aMax:5,w1:['كلب','كتاب'],w2:['مكتب'],w3:['ديك','سمك']},'ل':{n:'اللام',aMin:4,aMax:5,w1:['ليمون','لبن'],w2:['قلم'],w3:['جمل','ليل']},'م':{n:'الميم',aMin:1,aMax:2,w1:['ماما','موزة'],w2:['قميص'],w3:['قلم','فم']},'ن':{n:'النون',aMin:2,aMax:3,w1:['نمر','نحلة'],w2:['عنب'],w3:['عين','فن']},'هـ':{n:'الهاء',aMin:2,aMax:4,w1:['هدهد','هلال'],w2:['نهر'],w3:['وجه']},'و':{n:'الواو',aMin:2,aMax:3,w1:['وردة','ولد'],w2:['موزة'],w3:['نور','دلو']},'ي':{n:'الياء',aMin:2,aMax:3,w1:['يد','يوم'],w2:['بيت'],w3:['كرسي']},'ء':{n:'الهمزة',aMin:2,aMax:4,w1:['أسد','أرنب'],w2:['سأل'],w3:['بدأ']}};

const MILESTONES=[{age:'2-3 سنوات',letters:['ب','م','د','ن','و','ي','هـ','ء'],note:'الشفوية'},{age:'3-4 سنوات',letters:['ت','ك','ف','غ'],note:'الأمامية'},{age:'4-5 سنوات',letters:['س','ش','ل','ج','ح','خ'],note:'الصفيرية'},{age:'5-6 سنوات',letters:['ر','ز','ط','ق','ع'],note:'الأصعب'},{age:'6-7 سنوات',letters:['ص','ض','ظ','ث','ذ'],note:'المفخمة'}];
// ⚠️ لا نكتب فوق أعمار الأطلس الأصلية (المأخوذة من دراسات اكتساب عربية) بجدول المحطات التبسيطي.
// الأعمار تقريبية ومحكومة باللهجة (مصرية/أردنية/كويتية/حجازية) وليست معايير تشخيصية.
const PHONEME_AGE_NOTE='الأعمار تقريبية وتختلف حسب اللهجة والبيئة؛ ليست معياراً تشخيصياً.';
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

const SCENARIOS={
    morning:{name:'الصباح',icon:'🌅',steps:[{w:'منبه',e:'⏰'},{w:'سرير',e:'🛏️'},{w:'حمام',e:'🚿'},{w:'فطار',e:'🍳'},{w:'مدرسة',e:'🏫'}]},
    wakeup:{name:'الصحيان',icon:'☀️',steps:[{w:'عين',e:'👁️'},{w:'صحي',e:'🙋'},{w:'تمدد',e:'🧘'},{w:'شبشب',e:'🩴'},{w:'وش',e:'😊'}]},
    evening:{name:'المساء',icon:'🌆',steps:[{w:'غروب',e:'🌇'},{w:'عشاء',e:'🍽️'},{w:'تلفزيون',e:'📺'},{w:'حكاية',e:'📖'},{w:'نور',e:'💡'}]},
    bathroom:{name:'الحمام',icon:'🚿',steps:[{w:'حمام',e:'🚿'},{w:'مية',e:'💧'},{w:'صابون',e:'🧼'},{w:'فوطة',e:'🧻'},{w:'إيد',e:'🤲'}]},
    eating:{name:'الأكل',icon:'🍽️',steps:[{w:'سفرة',e:'🍽️'},{w:'طبق',e:'🍛'},{w:'معلقة',e:'🥄'},{w:'عيش',e:'🍞'},{w:'مية',e:'💧'}]},
    sleep:{name:'النوم',icon:'🌙',steps:[{w:'بيجاما',e:'🩱'},{w:'سرير',e:'🛏️'},{w:'مخدة',e:'🛌'},{w:'حكاية',e:'📖'},{w:'نور',e:'💡'}]},
    school:{name:'المدرسة',icon:'🏫',steps:[{w:'شنطة',e:'🎒'},{w:'قلم',e:'✏️'},{w:'كراسة',e:'📓'},{w:'أستاذ',e:'👨‍🏫'},{w:'أصحاب',e:'👦'}]},
    play:{name:'اللعب',icon:'⚽',steps:[{w:'لعبة',e:'🧸'},{w:'كرة',e:'⚽'},{w:'عربية',e:'🚗'},{w:'عروسة',e:'🪆'},{w:'مكعبات',e:'🧱'}]},
    dressing:{name:'اللبس',icon:'👕',steps:[{w:'تيشيرت',e:'👕'},{w:'بنطلون',e:'👖'},{w:'شراب',e:'🧦'},{w:'جزمة',e:'👟'},{w:'طاقية',e:'🧢'}]},
    prayer:{name:'الصلاة',icon:'🕌',steps:[{w:'سجادة',e:'🧎'},{w:'وضوء',e:'💧'},{w:'تكبير',e:'🙏'},{w:'سجود',e:'🤲'},{w:'دعاء',e:'🤲'}]},
    shopping:{name:'التسوق',icon:'🛒',steps:[{w:'سوق',e:'🏪'},{w:'عربية',e:'🛒'},{w:'فلوس',e:'💰'},{w:'كاشير',e:'💳'},{w:'شنطة',e:'🛍️'}]},
    doctor:{name:'عند الدكتور',icon:'🏥',steps:[{w:'دكتور',e:'👨‍⚕️'},{w:'سماعة',e:'🩺'},{w:'دوا',e:'💊'},{w:'حقنة',e:'💉'},{w:'عيادة',e:'🏥'}]},
    visit:{name:'زيارة',icon:'🏠',steps:[{w:'تيتة',e:'👵'},{w:'جدة',e:'👴'},{w:'شاي',e:'☕'},{w:'كيك',e:'🍰'},{w:'سلام',e:'👋'}]},
    birthday:{name:'عيد ميلاد',icon:'🎂',steps:[{w:'تورتة',e:'🎂'},{w:'شمع',e:'🕯️'},{w:'بالون',e:'🎈'},{w:'هدية',e:'🎁'},{w:'أغنية',e:'🎵'}]},
    eid:{name:'العيد',icon:'🎉',steps:[{w:'عيدية',e:'💵'},{w:'هدوم',e:'👕'},{w:'حلاوة',e:'🍬'},{w:'تهنئة',e:'🎊'},{w:'زيارة',e:'🚗'}]},
    travel:{name:'السفر',icon:'✈️',steps:[{w:'شنطة',e:'🧳'},{w:'مطار',e:'✈️'},{w:'طيارة',e:'🛫'},{w:'تذكرة',e:'🎫'},{w:'باسبور',e:'📘'}]}
};

const INTERACTIVE_STORIES={
    morning:{title:'صباح أحمد',icon:'🌅',color:'#F59E0B',targetSound:'ص',steps:[{sentence:'أحمد صحي من النوم شاف الشمس. قول: شمس',word:'شمس',emoji:'☀️'},{sentence:'غسل وشه بالميّة. قول: وش',word:'وش',emoji:'😊'},{sentence:'لبس قميص. قول: قميص',word:'قميص',emoji:'👕'},{sentence:'فطر مع ماما. قول: فطار',word:'فطار',emoji:'🍳'},{sentence:'راح المدرسة بالشنطة. قول: شنطة',word:'شنطة',emoji:'🎒'}]},
    wakeup:{title:'الصحيان',icon:'☀️',color:'#FBBF24',targetSound:'ص',steps:[{sentence:'أحمد صحي من النوم. قول: صحي',word:'صحي',emoji:'🙋'},{sentence:'فتح عينه. قول: عين',word:'عين',emoji:'👁️'},{sentence:'اتمدد في السرير. قول: تمدد',word:'تمدد',emoji:'🧘'},{sentence:'لبس الشبشب. قول: شبشب',word:'شبشب',emoji:'🩴'},{sentence:'راح الحمام يغسل وشه. قول: وش',word:'وش',emoji:'😊'}]},
    evening:{title:'مساء العيلة',icon:'🌆',color:'#8B5CF6',targetSound:'س',steps:[{sentence:'الشمس غابت. قول: غروب',word:'غروب',emoji:'🌇'},{sentence:'العيلة قعدت تاكل عشاء. قول: عشاء',word:'عشاء',emoji:'🍽️'},{sentence:'أحمد شاف تلفزيون. قول: تلفزيون',word:'تلفزيون',emoji:'📺'},{sentence:'ماما قالت حكاية. قول: حكاية',word:'حكاية',emoji:'📖'},{sentence:'قفلوا النور. قول: نور',word:'نور',emoji:'💡'}]},
    prayer:{title:'وقت الصلاة',icon:'🕌',color:'#10B981',targetSound:'ص',steps:[{sentence:'أحمد سمع الأذان. قول: أذان',word:'أذان',emoji:'🕌'},{sentence:'فرش السجادة. قول: سجادة',word:'سجادة',emoji:'🧎'},{sentence:'توضى بالميّة. قول: وضوء',word:'وضوء',emoji:'💧'},{sentence:'كبر وصلى. قول: صلى',word:'صلى',emoji:'🙏'},{sentence:'دعى ربنا. قول: دعاء',word:'دعاء',emoji:'🤲'}]},
    animals:{title:'حديقة الحيوان',icon:'🦁',color:'#10B981',targetSound:'س',steps:[{sentence:'راح حديقة الحيوان. قول: حديقة',word:'حديقة',emoji:'🌳'},{sentence:'شاف أسد كبير. قول: أسد',word:'أسد',emoji:'🦁'},{sentence:'شاف فيل بيشرب. قول: فيل',word:'فيل',emoji:'🐘'},{sentence:'شاف زرافة طويلة. قول: زرافة',word:'زرافة',emoji:'🦒'},{sentence:'شاف قرد يلعب. قول: قرد',word:'قرد',emoji:'🐒'}]},
    market:{title:'السوق',icon:'🍎',color:'#EF4444',targetSound:'س',steps:[{sentence:'راح السوق مع ماما. قول: سوق',word:'سوق',emoji:'🏪'},{sentence:'شروا تفاح أحمر. قول: تفاح',word:'تفاح',emoji:'🍎'},{sentence:'شروا موز. قول: موز',word:'موز',emoji:'🍌'},{sentence:'شروا سمك. قول: سمك',word:'سمك',emoji:'🐟'},{sentence:'رجعوا بالشنطة. قول: شنطة',word:'شنطة',emoji:'🛍️'}]},
    shopping:{title:'يوم التسوق',icon:'🛒',color:'#EC4899',targetSound:'س',steps:[{sentence:'ماما راحت السوق. قول: سوق',word:'سوق',emoji:'🏪'},{sentence:'خدت عربية كبيرة. قول: عربية',word:'عربية',emoji:'🛒'},{sentence:'حطت فيها الحاجات. قول: حاجات',word:'حاجات',emoji:'📦'},{sentence:'دفعت للكاشير. قول: كاشير',word:'كاشير',emoji:'💳'},{sentence:'رجعت بالشنطة. قول: شنطة',word:'شنطة',emoji:'🛍️'}]},
    eid:{title:'فرحة العيد',icon:'🎉',color:'#F59E0B',targetSound:'ع',steps:[{sentence:'جه العيد. قول: عيد',word:'عيد',emoji:'🎉'},{sentence:'أحمد لبس هدوم جديدة. قول: هدوم',word:'هدوم',emoji:'👕'},{sentence:'خد عيدية من بابا. قول: عيدية',word:'عيدية',emoji:'💵'},{sentence:'راح زار تيتة. قول: تيتة',word:'تيتة',emoji:'👵'},{sentence:'أكل حلاوة. قول: حلاوة',word:'حلاوة',emoji:'🍬'}]},
    doctor:{title:'عند الدكتور',icon:'🏥',color:'#EF4444',targetSound:'د',steps:[{sentence:'أحمد تعبان. قول: تعبان',word:'تعبان',emoji:'🤒'},{sentence:'راح للدكتور. قول: دكتور',word:'دكتور',emoji:'👨‍⚕️'},{sentence:'الدكتور سمع صدره. قول: سمع',word:'سمع',emoji:'🩺'},{sentence:'كتبله دوا. قول: دوا',word:'دوا',emoji:'💊'},{sentence:'رجع البيت يرتاح. قول: بيت',word:'بيت',emoji:'🏠'}]},
    travel:{title:'رحلة سعيدة',icon:'✈️',color:'#3B82F6',targetSound:'س',steps:[{sentence:'أحمد هيسافر. قول: سفر',word:'سفر',emoji:'✈️'},{sentence:'جهز الشنطة. قول: شنطة',word:'شنطة',emoji:'🧳'},{sentence:'راح المطار بالعربية. قول: مطار',word:'مطار',emoji:'🛫'},{sentence:'طلع الطيارة. قول: طيارة',word:'طيارة',emoji:'✈️'},{sentence:'شاف السحاب من فوق. قول: سحاب',word:'سحاب',emoji:'☁️'}]}
};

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

const TREATMENT_PLANS=[{id:'s-1',sound:'س',name:'لدغة سين أمامية',age:'4-6',duration:'4 أسابيع',goals:['نطق /س/ في مقطع','نطق /س/ في بداية الكلمة'],exercises:['تمرين المرآة','تدريب الابتسامة'],mastery:'80% دقة'},{id:'r-1',sound:'ر',name:'الراء - تأسيس',age:'4-8',duration:'8 أسابيع',goals:['إصدار /ر/ مفرد','نطق /ر/ في مقطع'],exercises:['تكرار طرف اللسان'],mastery:'80% دقة'},{id:'l-1',sound:'ل',name:'اللام - تأسيس',age:'4-7',duration:'4 أسابيع',goals:['نطق /ل/ في مقطع'],exercises:['رفع طرف اللسان'],mastery:'80% دقة'},{id:'k-1',sound:'ك',name:'الكاف - تأسيس',age:'4-7',duration:'4 أسابيع',goals:['نطق /ك/ في مقطع'],exercises:['تمرين الكحة'],mastery:'80% دقة'},{id:'b-1',sound:'ب',name:'الباء - تأسيس',age:'3-6',duration:'3 أسابيع',goals:['نطق /ب/ في مقطع'],exercises:['تمرين الشفايف'],mastery:'90% دقة'}];

// ✅ بنك الكلمات الموسع (+60% كلمات)
const DEFAULT_WORDS={
'ب':[{w:'بطة',e:'🦆',p:'word_first'},{w:'باب',e:'🚪',p:'word_first'},{w:'بيت',e:'🏠',p:'word_first'},{w:'بقر',e:'🐄',p:'word_first'},{w:'بالون',e:'🎈',p:'word_first'},{w:'صابون',e:'🧼',p:'word_mid'},{w:'خبز',e:'🍞',p:'word_mid'},{w:'أرنب',e:'🐰',p:'word_mid'},{w:'طبيب',e:'👨‍⚕️',p:'word_mid'},{w:'قلب',e:'❤️',p:'word_last'},{w:'عنب',e:'🍇',p:'word_last'},{w:'لعب',e:'🎮',p:'word_last'},{w:'كتب',e:'📚',p:'word_last'}],
'ت':[{w:'توت',e:'🍇',p:'word_first'},{w:'تفاح',e:'🍎',p:'word_first'},{w:'تاج',e:'👑',p:'word_first'},{w:'تمساح',e:'🐊',p:'word_first'},{w:'تمر',e:'🌴',p:'word_first'},{w:'كتاب',e:'📚',p:'word_mid'},{w:'كتكوت',e:'🐤',p:'word_mid'},{w:'فستان',e:'👗',p:'word_mid'},{w:'برتقال',e:'🍊',p:'word_mid'},{w:'بيت',e:'🏠',p:'word_last'},{w:'بنت',e:'👧',p:'word_last'},{w:'زيت',e:'🫒',p:'word_last'},{w:'وقت',e:'⏰',p:'word_last'}],
'ث':[{w:'ثعلب',e:'🦊',p:'word_first'},{w:'ثوم',e:'🧄',p:'word_first'},{w:'ثور',e:'🐂',p:'word_first'},{w:'ثلج',e:'❄️',p:'word_first'},{w:'مثلث',e:'🔺',p:'word_mid'},{w:'أثاث',e:'🛋️',p:'word_mid'},{w:'مؤثر',e:'💫',p:'word_mid'},{w:'حديث',e:'💬',p:'word_last'},{w:'بحث',e:'🔍',p:'word_last'},{w:'حادث',e:'⚠️',p:'word_last'}],
'ج':[{w:'جمل',e:'🐪',p:'word_first'},{w:'جبل',e:'⛰️',p:'word_first'},{w:'جزر',e:'🥕',p:'word_first'},{w:'جرس',e:'🔔',p:'word_first'},{w:'جاكيت',e:'🧥',p:'word_first'},{w:'نجمة',e:'⭐',p:'word_mid'},{w:'عجلة',e:'🛞',p:'word_mid'},{w:'حجرة',e:'🏠',p:'word_mid'},{w:'سجادة',e:'🧶',p:'word_mid'},{w:'برج',e:'🏢',p:'word_last'},{w:'ثلج',e:'❄️',p:'word_last'},{w:'حج',e:'🕋',p:'word_last'}],
'ح':[{w:'حمار',e:'🐴',p:'word_first'},{w:'حصان',e:'🐎',p:'word_first'},{w:'حوت',e:'🐋',p:'word_first'},{w:'حافلة',e:'🚌',p:'word_first'},{w:'حمامة',e:'🕊️',p:'word_first'},{w:'بحر',e:'🌊',p:'word_mid'},{w:'نحلة',e:'🐝',p:'word_mid'},{w:'رحمة',e:'🤲',p:'word_mid'},{w:'سحابة',e:'☁️',p:'word_mid'},{w:'صح',e:'✅',p:'word_last'},{w:'ريح',e:'💨',p:'word_last'},{w:'فتح',e:'🚪',p:'word_last'},{w:'ملح',e:'🧂',p:'word_last'}],
'خ':[{w:'خبز',e:'🍞',p:'word_first'},{w:'خروف',e:'🐑',p:'word_first'},{w:'خيار',e:'🥒',p:'word_first'},{w:'خفاش',e:'🦇',p:'word_first'},{w:'خوخة',e:'🍑',p:'word_first'},{w:'مخدة',e:'🛌',p:'word_mid'},{w:'بخار',e:'♨️',p:'word_mid'},{w:'شخير',e:'😴',p:'word_mid'},{w:'مخبز',e:'🥐',p:'word_mid'},{w:'شيخ',e:'👴',p:'word_last'},{w:'بطيخ',e:'🍉',p:'word_last'},{w:'مطبخ',e:'🍳',p:'word_last'},{w:'صاروخ',e:'🚀',p:'word_last'}],
'د':[{w:'دب',e:'🐻',p:'word_first'},{w:'دجاجة',e:'🐔',p:'word_first'},{w:'دكتور',e:'👨‍⚕️',p:'word_first'},{w:'دلفين',e:'🐬',p:'word_first'},{w:'درج',e:'🪜',p:'word_first'},{w:'مدينة',e:'🏙️',p:'word_mid'},{w:'هدية',e:'🎁',p:'word_mid'},{w:'مدرسة',e:'🏫',p:'word_mid'},{w:'مدفع',e:'💣',p:'word_mid'},{w:'قرد',e:'🐒',p:'word_last'},{w:'ورد',e:'🌹',p:'word_last'},{w:'أسد',e:'🦁',p:'word_last'},{w:'بلد',e:'🌍',p:'word_last'}],
'ذ':[{w:'ذهب',e:'🥇',p:'word_first'},{w:'ذئب',e:'🐺',p:'word_first'},{w:'ذرة',e:'🌽',p:'word_first'},{w:'ذيل',e:'🐕',p:'word_first'},{w:'مذيع',e:'🎤',p:'word_mid'},{w:'أذن',e:'👂',p:'word_mid'},{w:'مذكرة',e:'📓',p:'word_mid'},{w:'مؤذن',e:'🕌',p:'word_mid'},{w:'لذيذ',e:'😋',p:'word_last'},{w:'أخذ',e:'✋',p:'word_last'},{w:'معاذ',e:'👦',p:'word_last'}],
'ر':[{w:'رمان',e:'🍎',p:'word_first'},{w:'رمل',e:'🏖️',p:'word_first'},{w:'رأس',e:'🗣️',p:'word_first'},{w:'راكون',e:'🦝',p:'word_first'},{w:'ريشة',e:'🪶',p:'word_first'},{w:'برتقال',e:'🍊',p:'word_mid'},{w:'فراولة',e:'🍓',p:'word_mid'},{w:'كرنفال',e:'🎉',p:'word_mid'},{w:'شرارة',e:'⚡',p:'word_mid'},{w:'قمر',e:'🌙',p:'word_last'},{w:'بحر',e:'🌊',p:'word_last'},{w:'نور',e:'💡',p:'word_last'},{w:'خير',e:'✨',p:'word_last'},{w:'تمر',e:'🌴',p:'word_last'}],
'ز':[{w:'زرافة',e:'🦒',p:'word_first'},{w:'زيتون',e:'🫒',p:'word_first'},{w:'زر',e:'🔘',p:'word_first'},{w:'زبالة',e:'🗑️',p:'word_first'},{w:'زلزال',e:'🌋',p:'word_first'},{w:'مزرعة',e:'🚜',p:'word_mid'},{w:'مزيكا',e:'🎵',p:'word_mid'},{w:'ميزان',e:'⚖️',p:'word_mid'},{w:'جزرة',e:'🥕',p:'word_mid'},{w:'جزر',e:'🥕',p:'word_last'},{w:'خبز',e:'🍞',p:'word_last'},{w:'كنز',e:'💎',p:'word_last'},{w:'عزيز',e:'🥰',p:'word_last'}],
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
'ن':[{w:'نمر',e:'🐯',p:'word_first'},{w:'نحلة',e:'🐝',p:'word_first'},{w:'نار',e:'🔥',p:'word_first'},{w:'نظارة',e:'👓',p:'word_first'},{w:'نافذة',e:'🪟',p:'word_first'},{w:'عنب',e:'🍇',p:'word_mid'},{w:'سنجاب',e:'🐿️',p:'word_mid'},{w:'كمان',e:'🎻',p:'word_mid'},{w:'بنطلون',e:'👖',p:'word_mid'},{w:'عين',e:'👁️',p:'word_last'},{w:'فن',e:'🎨',p:'word_last'},{w:'سن',e:'🦷',p:'word_last'},{w:'حضن',e:'🤗',p:'word_last'}],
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

const MINIMAL_PAIRS={
'س-ش':{name:'السين والشين',icon:'🔊',target:'س',pairs:[
    {target:{w:'سيف',e:'⚔️'},distractor:{w:'شيف',e:'👨‍🍳'}},
    {target:{w:'سكر',e:'🍬'},distractor:{w:'شكر',e:'🙏'}},
    {target:{w:'سوق',e:'🏪'},distractor:{w:'شوق',e:'💭'}},
    {target:{w:'سعر',e:'💰'},distractor:{w:'شعر',e:'💇'}},
    {target:{w:'سمع',e:'👂'},distractor:{w:'شمع',e:'🕯️'}},
    {target:{w:'ساب',e:'✋'},distractor:{w:'شاب',e:'👦'}},
    {target:{w:'سبع',e:'🦁'},distractor:{w:'شبع',e:'🍽️'}}
]},
'ق-ك':{name:'القاف والكاف',icon:'🔉',target:'ق',pairs:[
    {target:{w:'قلب',e:'❤️'},distractor:{w:'كلب',e:'🐶'}},
    {target:{w:'قبر',e:'⚰️'},distractor:{w:'كبر',e:'📏'}},
    {target:{w:'قال',e:'💬'},distractor:{w:'كال',e:'⚖️'}},
    {target:{w:'قلم',e:'✏️'},distractor:{w:'كلم',e:'💬'}},
    {target:{w:'قاس',e:'📏'},distractor:{w:'كاس',e:'🥤'}},
    {target:{w:'قرب',e:'📏'},distractor:{w:'كرب',e:'😖'}}
]},
'ر-ل':{name:'الراء واللام',icon:'🔊',target:'ر',pairs:[
    {target:{w:'قمر',e:'🌙'},distractor:{w:'قمل',e:'🐛'}},
    {target:{w:'رحمة',e:'🤲'},distractor:{w:'لحمة',e:'🥩'}},
    {target:{w:'ريال',e:'💵'},distractor:{w:'ليال',e:'🌙'}}
]},
'ب-م':{name:'الباء والميم',icon:'🔉',target:'ب',pairs:[
    {target:{w:'قلب',e:'❤️'},distractor:{w:'قلم',e:'✏️'}},
    {target:{w:'بال',e:'🧠'},distractor:{w:'مال',e:'💰'}},
    {target:{w:'باس',e:'😘'},distractor:{w:'ماس',e:'💎'}},
    {target:{w:'بر',e:'🌾'},distractor:{w:'مر',e:'😖'}},
    {target:{w:'بين',e:'↔️'},distractor:{w:'مين',e:'❓'}},
    {target:{w:'حال',e:'😊'},distractor:{w:'مال',e:'💰'}}
]},
'ت-ط':{name:'التاء والطاء',icon:'🔊',target:'ت',pairs:[
    {target:{w:'تين',e:'🍈'},distractor:{w:'طين',e:'🟫'}},
    {target:{w:'توب',e:'🙏'},distractor:{w:'طوب',e:'🧱'}},
    {target:{w:'مات',e:'💀'},distractor:{w:'ماط',e:'↔️'}}
]},
'د-ض':{name:'الدال والضاد',icon:'🔉',target:'د',pairs:[
    {target:{w:'درب',e:'🛤️'},distractor:{w:'ضرب',e:'👊'}},
    {target:{w:'دل',e:'🪣'},distractor:{w:'ضل',e:'🌳'}},
    {target:{w:'داق',e:'👅'},distractor:{w:'ضاق',e:'😤'}}
]},
'ذ-ز':{name:'الذال والزاي',icon:'🔊',target:'ذ',pairs:[
    {target:{w:'ذرع',e:'📏'},distractor:{w:'زرع',e:'🌱'}},
    {target:{w:'ذل',e:'😔'},distractor:{w:'زل',e:'🎢'}},
    {target:{w:'ذاد',e:'🛡️'},distractor:{w:'زاد',e:'📈'}}
]},
'ث-س':{name:'الثاء والسين',icon:'🔉',target:'ث',pairs:[
    {target:{w:'ثوم',e:'🧄'},distractor:{w:'سوم',e:'💰'}},
    {target:{w:'ثار',e:'🔥'},distractor:{w:'سار',e:'🚶'}},
    {target:{w:'ثور',e:'🐂'},distractor:{w:'سور',e:'🏰'}}
]},
'ص-س':{name:'الصاد والسين',icon:'🔊',target:'ص',pairs:[
    {target:{w:'صيف',e:'☀️'},distractor:{w:'سيف',e:'⚔️'}},
    {target:{w:'صار',e:'🚀'},distractor:{w:'سار',e:'🚶'}},
    {target:{w:'صاب',e:'💧'},distractor:{w:'ساب',e:'✋'}},
    {target:{w:'صبر',e:'🕊️'},distractor:{w:'سبر',e:'🔍'}}
]},
'ض-د':{name:'الضاد والدال',icon:'🔉',target:'ض',pairs:[
    {target:{w:'ضرب',e:'👊'},distractor:{w:'درب',e:'🛤️'}},
    {target:{w:'بعض',e:'🤏'},distractor:{w:'بعد',e:'⏭️'}},
    {target:{w:'رضا',e:'😊'},distractor:{w:'ردا',e:'👘'}}
]},
'ظ-ز':{name:'الظاء والزاي',icon:'🔊',target:'ظ',pairs:[
    {target:{w:'ظهر',e:'🤚'},distractor:{w:'زهر',e:'🌸'}},
    {target:{w:'ظل',e:'🌳'},distractor:{w:'زل',e:'🎢'}},
    {target:{w:'ظن',e:'🤔'},distractor:{w:'زن',e:'🐝'}}
]},
'ع-ء':{name:'العين والهمزة',icon:'🔉',target:'ع',pairs:[
    {target:{w:'عين',e:'👁️'},distractor:{w:'أين',e:'📍'}},
    {target:{w:'عمر',e:'📅'},distractor:{w:'أمر',e:'📜'}},
    {target:{w:'عمل',e:'🛠️'},distractor:{w:'أمل',e:'🌟'}}
]},
'غ-ق':{name:'الغين والقاف',icon:'🔊',target:'غ',pairs:[
    {target:{w:'غال',e:'💎'},distractor:{w:'قال',e:'💬'}},
    {target:{w:'غرب',e:'🌅'},distractor:{w:'قرب',e:'📏'}}
]},
'ف-ب':{name:'الفاء والباء',icon:'🔉',target:'ف',pairs:[
    {target:{w:'فاس',e:'⛏️'},distractor:{w:'باس',e:'😘'}},
    {target:{w:'فار',e:'🐭'},distractor:{w:'بار',e:'🏖️'}},
    {target:{w:'فوز',e:'🏆'},distractor:{w:'بوز',e:'👄'}}
]},
'هـ-خ':{name:'الهاء والخاء',icon:'🔊',target:'هـ',pairs:[
    {target:{w:'هان',e:'😌'},distractor:{w:'خان',e:'🏨'}},
    {target:{w:'نهر',e:'🏞️'},distractor:{w:'نخر',e:'😴'}}
]},
'و-ي':{name:'الواو والياء',icon:'🔉',target:'و',pairs:[
    {target:{w:'ولد',e:'👦'},distractor:{w:'يلد',e:'👶'}},
    {target:{w:'نور',e:'💡'},distractor:{w:'نير',e:'✨'}},
    {target:{w:'دلو',e:'🪣'},distractor:{w:'دلي',e:'👈'}}
]},
'ن-م':{name:'النون والميم',icon:'🔊',target:'ن',pairs:[
    {target:{w:'ناس',e:'👥'},distractor:{w:'ماس',e:'💎'}},
    {target:{w:'نال',e:'🎁'},distractor:{w:'مال',e:'💰'}},
    {target:{w:'لون',e:'🎨'},distractor:{w:'لوم',e:'😠'}}
]},
'ل-ن':{name:'اللام والنون',icon:'🔉',target:'ل',pairs:[
    {target:{w:'لوم',e:'😠'},distractor:{w:'نوم',e:'😴'}},
    {target:{w:'ليل',e:'🌃'},distractor:{w:'نيل',e:'🏞️'}}
]},
'ج-ي':{name:'الجيم والياء',icon:'🔊',target:'ج',pairs:[
    {target:{w:'جد',e:'👴'},distractor:{w:'يد',e:'✋'}},
    {target:{w:'جمل',e:'🐪'},distractor:{w:'يمل',e:'🤞'}}
]},
'ك-ت':{name:'الكاف والتاء',icon:'🔉',target:'ك',pairs:[
    {target:{w:'كيس',e:'🛍️'},distractor:{w:'تيس',e:'🐐'}},
    {target:{w:'بيك',e:'👉'},distractor:{w:'بيت',e:'🏠'}}
]},
'ح-هـ':{name:'الحاء والهاء',icon:'🔊',target:'ح',pairs:[
    {target:{w:'حال',e:'😊'},distractor:{w:'هال',e:'🌿'}},
    {target:{w:'حي',e:'🌱'},distractor:{w:'هي',e:'👩'}}
]}
};

const SCIENTIFIC_REFERENCES=[
    {title:'Van Riper, C. (1939)',desc:'Speech Correction: Principles and Methods',tag:'منهجية'},
    {title:'Amayreh & Dyson (1998)',desc:'The acquisition of Arabic consonants',tag:'أطلس'},
    {title:'Sander (1972)',desc:'When are Speech Sounds Learned?',tag:'نمو'},
    {title:'McLeod & Crowe (2018)',desc:'Consonant Acquisition in 27 Languages',tag:'نمو'},
    {title:'WHO - ICF',desc:'التصنيف الدولي للأداء والصحة — الإصدار المدمج (ICF-CY لم يعد مدعوماً)',tag:'تقييم'},
    {title:'Baker & McLeod (2011)',desc:'Evidence-based practice',tag:'إتقان'},
    {title:'عبد العزيز (2011)',desc:'اختبار نمو وظائف اللغة',tag:'أدوات'},
    {title:'ELO-L (لبنان)',desc:'بطارية تقييم لغوي',tag:'أدوات'},
    {title:'Neumann et al. (2024)',desc:'Interventions for DLD',tag:'أدلة'}
];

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
        name: 'نسبة النجاح في التدريب',
        source: null,
        type: 'training_metric',
        description: 'مؤشر تدريبي داخلي: مجموع أوزان الاستجابات ÷ إجمالي المحاولات. ليس مقياساً معيارياً ولا درجة PCC السريرية المستخلصة من كلام متصل.'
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
function showToast(msg,type='info'){const c=document.getElementById('toast-container');if(!c)return;c.setAttribute('aria-live','polite');const t=document.createElement('div');t.className=`toast ${type}`;t.setAttribute('role','status');const icons={success:'fa-circle-check',error:'fa-circle-exclamation',info:'fa-circle-info'};t.innerHTML=`<i class="fa-solid ${icons[type]||icons.info}"></i> <span></span>`;const span=t.querySelector('span');if(span)span.textContent=String(msg==null?'':msg).slice(0,300);c.appendChild(t);setTimeout(()=>{t.style.opacity='0';setTimeout(()=>t.remove(),300)},3200)}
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
function getTwemojiUrl(emoji){if(!emoji)return'';const codepoints=[...emoji].map(c=>c.codePointAt(0).toString(16)).join('-');return`https://cdn.jsdelivr.net/gh/jdecked/twemoji@15.0.3/assets/svg/${codepoints.replace(/-fe0f/g,'')}.svg`}
function getKidAvatar(name){return`https://api.dicebear.com/7.x/adventurer/svg?seed=${encodeURIComponent(name||'child')}&backgroundColor=b6e3f4,c0aede,d1d4f9,ffdfbf,ffd5dc`}
function getWordImageUrl(word,emoji){const e=emoji||'🔤';const svg='<svg xmlns="http://www.w3.org/2000/svg" width="220" height="220"><rect width="100%" height="100%" fill="#F0FDFA"/><text x="50%" y="56%" font-size="120" text-anchor="middle" dominant-baseline="middle">'+e+'</text></svg>';const local='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg);return{local:local,fallback:local}}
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