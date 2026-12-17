// ============ SESSION LOGIC ============

// Helper: يبني تسلسل محاولات عادل (round-robin + shuffle)
function buildTrialSequence(pool, count=20){
    if(!pool || pool.length === 0) return [];
    const shuffled = shuffleArray(pool);
    if(shuffled.length >= count){
        return avoidAdjacentDuplicates(shuffled.slice(0, count));
    }
    const result = [];
    const cycles = Math.ceil(count / shuffled.length);
    for(let c = 0; c < cycles; c++){
        const cycle = shuffleArray(shuffled);
        for(const item of cycle){
            if(result.length >= count) break;
            result.push(item);
        }
    }
    return avoidAdjacentDuplicates(result);
}

function avoidAdjacentDuplicates(arr){
    if(arr.length < 2) return arr;
    for(let i = 1; i < arr.length; i++){
        if(arr[i].w === arr[i-1].w){
            for(let j = i + 1; j < arr.length; j++){
                if(arr[j].w !== arr[i-1].w){
                    [arr[i], arr[j]] = [arr[j], arr[i]];
                    break;
                }
            }
        }
    }
    return arr;
}

function buildRepeatedSequence(steps, cycles){
    const result = [];
    for(let c = 0; c < cycles; c++){
        for(const step of steps) result.push(step);
    }
    return result;
}

function switchSessionMode(m){
    currentSessionMode=m;
    const ta=document.getElementById('tab-articulation'),tl=document.getElementById('tab-language'),ma=document.getElementById('mode-articulation'),ml=document.getElementById('mode-language');
    if(m==='articulation'){ta.classList.add('active');tl.classList.remove('active');ma.classList.remove('hidden');ml.classList.add('hidden')}
    else{tl.classList.add('active');ta.classList.remove('active');ml.classList.remove('hidden');ma.classList.add('hidden')}
}

// مادة مستوى «مقطع»: الصوت مع حركة (سا / سو / سي) بدل ما نعرض الحرف لوحده.
function syllablePool(sound){
    const s=String(sound||'').replace(/[\/\s]/g,'');
    if(!s) return [];
    const forms = s==='ء' ? ['أَ','أُ','إِ'] : [s+'ا', s+'و', s+'ي'];
    return forms.map(function(w){ return {w:w,e:'📝',p:'syllable'} });
}
// بنك واحد للصوت والموضع: الافتراضي + اليومي + كلماتك، بدون تكرار.
function wordPool(sound,level){
    const seen={}, out=[];
    function push(arr){
        (arr||[]).forEach(function(x){
            const w=String((x&&x.w)||'').trim();
            if(!w) return;
            const k=level+'|'+w;
            if(seen[k]) return;
            seen[k]=1;
            out.push({w:w,e:(x&&x.e)||'🔤',p:level});
        });
    }
    push(((typeof DEFAULT_WORDS!=='undefined'&&DEFAULT_WORDS[sound])||[]).filter(function(x){return x.p===level}));
    push(((typeof DAILY_WORDS!=='undefined'&&DAILY_WORDS[sound])||[]).filter(function(x){return x.p===level}));
    if(typeof getCustomWordsForSound==='function'){ try{ push(getCustomWordsForSound(sound,level)); }catch(e){} }
    return out;
}

function startSession(){
    if(userProfile&&userProfile.subscription_status==='expired'){showToast('التجربة انتهت — الحساب للقراءة فقط','error');try{showExpiredScreenOnce()}catch(e){}return}

    const p=document.getElementById('session-protocol-select').value;
    if(p==='minimal_pairs'&&currentSessionMode==='articulation')return startMinimalPairsSession();
    const kidId=document.getElementById('session-kid-select').value;if(!kidId)return showToast('اختر طفلاً','error');
    let pool=[],sound='',level='';
    if(currentSessionMode==='articulation'){
        sound=document.getElementById('session-sound-select').value;
        level=document.getElementById('session-level-select').value;
        if(level==='isolation'){
            pool=[{w:sound,e:'🔤',p:level}];
        }else if(level==='syllable'){
            pool=syllablePool(sound);
        }else if(level==='phrase'||level==='sentence'||level==='conversation'){
            // المستويات دي بتحتاج كلمات من كل المواضع، والمطلوب من الطفل بيتحدد في LEVEL_FRAME.
            pool=shuffleArray(wordPool(sound,'word_first').concat(wordPool(sound,'word_mid'),wordPool(sound,'word_last')))
                .slice(0,8).map(x=>({w:x.w,e:x.e,p:level}));
        }else{
            pool=wordPool(sound,level);
        }
    }else{
        const cat=document.getElementById('session-category-select').value;
        sound='لغة';
        level='semantic';
        pool=SEMANTIC_CATEGORIES[cat].items.map(i=>({...i,p:'semantic'}));
    }
    if(pool.length===0){showToast(`⚠️ مفيش كلمات لـ "${sound}" — أضف من بنك الكلمات`,'error');pool=[{w:sound,e:'❓',p:level}]}
    
    const final = buildTrialSequence(pool, 20);
    
    currentSession={startedAt:Date.now(),actual_duration_sec:0,source:'session',is_estimate:false,trials:final,trials_log:[],index:0,total:0,independent:0,prompted:0,kidId,sound,level,protocol:currentSessionMode,isScenario:false,isStory:false,isMinimalPairs:false};
    consecutiveSuccesses=0;consecutiveFailures=0;
    document.getElementById('session-setup').classList.add('hidden');
    document.getElementById('session-game').classList.remove('hidden');
    renderTrial();
}

// ✅ تقييم ديناميكي (test–teach–retest): اختبار قصير → تعليم موجّه → إعادة الاختبار.
// تقديري دايماً ومستبعد من الإتقان؛ بيفرّق «فرق لغوي» عن «اضطراب» بالاستجابة للتعليم.
function startDynamicProbe(){
    const kidId=document.getElementById('session-kid-select')?.value;
    if(!kidId)return showToast('اختر طفلاً أولاً','error');
    const sound=document.getElementById('session-sound-select')?.value||'س';
    const pool=(DEFAULT_WORDS[sound]||[]).filter(x=>x.p==='word_first').slice(0,5);
    if(!pool.length)return showToast('مفيش كلمات كافية لهذا الصوت','error');
    const pre=buildTrialSequence(pool,5).map(x=>Object.assign({},x,{dynPhase:'pre'}));
    const post=buildTrialSequence(pool,5).map(x=>Object.assign({},x,{dynPhase:'post'}));
    const trials=pre.concat([{w:'تعلّم موجّه',e:'🧠',p:'teach',dynPhase:'teach'}],post);
    currentSession={startedAt:Date.now(),actual_duration_sec:0,source:'session',is_estimate:true,
        trials,trials_log:[],index:0,total:0,independent:0,prompted:0,kidId,sound,level:'word_first',
        protocol:'dynamic_assessment',isScenario:false,isStory:false,isMinimalPairs:false,
        dynamic:{sound,pre:[],post:[],help:'نمذجة + تكرار موجّه'}};
    consecutiveSuccesses=0;consecutiveFailures=0;
    document.getElementById('session-setup').classList.add('hidden');
    document.getElementById('session-game').classList.remove('hidden');
    renderTrial();
    showToast('اختبار → تعليم → إعادة اختبار','info');
}
function continueDynamicProbe(){
    currentSession.index++;
    if(currentSession.index>=currentSession.trials.length)return finishSession();
    renderTrial();
}

function startScenario(id){
    const sc=SCENARIOS[id];
    if(!sc)return;
    if(kids.length===0)return showToast('أضف طفلاً','error');
    const kidId=document.getElementById('session-kid-select').value||kids[0].id;
    // كل خطوة معاها تلميحها (سؤال مفتوح + أول مقطع)، والسيناريو مش محمّل على صوت واحد.
    const baseSteps=sc.steps.map(s=>({w:s.w,e:s.e,p:'scenario',hint:s.hint||''}));
    const trials=buildRepeatedSequence(baseSteps, 3);
    currentSession={startedAt:Date.now(),actual_duration_sec:0,source:'session',is_estimate:false,trials,trials_log:[],index:0,total:0,independent:0,prompted:0,kidId,sound:'روتين',level:'scenario',protocol:'van_riper',isScenario:true,scenarioName:sc.name,scenarioAsk:sc.ask||'',isStory:false,isMinimalPairs:false};
    navigateTo('session');
    document.getElementById('session-setup').classList.add('hidden');
    document.getElementById('session-game').classList.remove('hidden');
    renderTrial();
}

function startStory(id){
    const st=INTERACTIVE_STORIES[id];
    if(!st)return;
    if(kids.length===0)return showToast('أضف طفلاً','error');
    const kidId=document.getElementById('session-kid-select')?.value||kids[0].id;
    const baseSteps=st.steps.map(s=>({w:s.word,e:s.emoji,p:'story',sentence:s.sentence,q:s.q||''}));
    const trials=buildRepeatedSequence(baseSteps, 2);
    currentSession={startedAt:Date.now(),actual_duration_sec:0,source:'session',is_estimate:false,trials,trials_log:[],index:0,total:0,independent:0,prompted:0,kidId,sound:'قصة',level:'story',protocol:'story',isScenario:false,isStory:true,storyTitle:st.title,isMinimalPairs:false};
    navigateTo('session');
    document.getElementById('session-setup').classList.add('hidden');
    document.getElementById('session-game').classList.remove('hidden');
    renderTrial();
    showToast(`📖 ${st.title}`,'success');
}

async function startQuickDemo(){
    if(kids.length===0)return showToast('أضف طفلاً','error');
    currentSessionMode='articulation';
    const kidId=kids[0].id;
    const pool=[
        ...(DEFAULT_WORDS['س']||[]).filter(x=>x.p==='word_first'),
        ...(DAILY_WORDS['س']||[]).filter(x=>x.p==='word_first')
    ];
    if(pool.length===0){pool=[{w:'سمكة',e:'🐟',p:'word_first'},{w:'ساعة',e:'⌚',p:'word_first'},{w:'سكر',e:'🍬',p:'word_first'},{w:'سرير',e:'🛏️',p:'word_first'},{w:'ساندوتش',e:'🥪',p:'word_first'}]}
    const trials=buildTrialSequence(pool, 20);
    currentSession={startedAt:Date.now(),actual_duration_sec:0,source:'session',is_estimate:false,trials,trials_log:[],index:0,total:0,independent:0,prompted:0,kidId,sound:'س',level:'word_first',protocol:'van_riper',isScenario:false,isStory:false,isMinimalPairs:false};
    navigateTo('session');
    document.getElementById('session-setup').classList.add('hidden');
    document.getElementById('session-game').classList.remove('hidden');
    renderTrial();
    showToast('تجربة سريعة!','info');
}

// ============ MINIMAL PAIRS ============
// قائمة الأزواج بتتبني من البيانات نفسها، عشان أي مجموعة جديدة تظهر بدون ما ننسى نضيفها في الـHTML.
function fillMinimalPairOptions(){
    const sel=document.getElementById('minimal-pair-select');
    if(!sel||typeof MINIMAL_PAIRS==='undefined')return;
    // ✅ بوابة اللهجة: الأزواج المصرية (ث→ت، ذ→د، ق→ء) بتظهر بس لما لهجة الطفل مصرية.
    const kidId=document.getElementById('session-kid-select')?.value||'';
    const dialect=(typeof kidDialect==='function')?kidDialect(kidId):'other';
    const allowed=(typeof availablePairGroups==='function')?availablePairGroups(dialect):Object.keys(MINIMAL_PAIRS);
    const hidden=(typeof hiddenPairGroups==='function')?hiddenPairGroups(dialect):[];
    const cur=sel.value;
    sel.innerHTML='<option value="">-- اختر --</option>'+allowed.map(function(k){
        const g=MINIMAL_PAIRS[k]||{};
        const n=(g.pairs||[]).length;
        return '<option value="'+k+'">'+(g.name||k)+(n?' ('+n+')':'')+'</option>';
    }).join('');
    if(cur&&allowed.indexOf(cur)!==-1)sel.value=cur; else sel.value='';
    const note=document.getElementById('minimal-pair-note');
    if(note){
        note.textContent=hidden.length
            ? 'مخفي للطفل ده: '+hidden.map(function(k){return (MINIMAL_PAIRS[k]||{}).name||k}).join('، ')+' — دي أزواج لهجة مصرية وبتظهر بس لما لهجة الطفل «مصرية».'
            : 'كل المجموعات متاحة: لهجة الطفل مصرية، فأزواج توقّف الثاء والذال وتحقيق القاف ظاهرة.';
    }
}
document.addEventListener('DOMContentLoaded',function(){
    fillMinimalPairOptions();
    document.getElementById('session-kid-select')?.addEventListener('change',fillMinimalPairOptions);
});
function startMinimalPairsSession(){
    const kidId=document.getElementById('session-kid-select').value;
    if(!kidId)return showToast('اختر طفلاً','error');
    const pk=document.getElementById('minimal-pair-select').value;
    if(!pk)return showToast('اختر الزوج','error');
    const pd=MINIMAL_PAIRS[pk];
    if(!pd)return showToast('خطأ','error');
    // ✅ نفس بوابة اللهجة: مينفعش جلسة على مجموعة مخفية للطفل ده.
    if(typeof pairGroupAllowed==='function'&&!pairGroupAllowed(pk,kidDialect(kidId)))
        return showToast('المجموعة دي أزواج لهجة مصرية — متاحة للطفل المصري بس','error');
    
    // عدد المحاولات بيتحدد بعدد الأزواج (4 محاولات لكل زوج، من 6 لـ 20) بدل ما نكرر زوج واحد 20 مرة.
    const pairTrials=Math.min(20,Math.max(6,pd.pairs.length*4));
    const final=buildTrialSequence(pd.pairs, pairTrials);
    
    currentSession={startedAt:Date.now(),actual_duration_sec:0,source:'session',is_estimate:false,trials:final,trials_log:[],index:0,total:0,independent:0,prompted:0,kidId,sound:pk,pairTarget:pd.target,pairName:pd.name,level:'minimal_pairs',protocol:'minimal_pairs',isMinimalPairs:true,isScenario:false,isStory:false};
    consecutiveSuccesses=0;consecutiveFailures=0;
    document.getElementById('session-setup').classList.add('hidden');
    document.getElementById('session-game').classList.remove('hidden');
    renderMinimalPairsTrial();
}

function renderMinimalPairsTrial(){
    try{saveSessionDraft()}catch(e){}
    const t=currentSession.trials[currentSession.index];
    if(!t)return finishSession();
    const isLeft=Math.random()<0.5;
    const left=isLeft?t.target:t.distractor;
    const right=isLeft?t.distractor:t.target;
    document.getElementById('game-image').style.display='none';
    document.getElementById('game-word').style.display='none';
    const hint=document.getElementById('game-hint');hint.innerHTML=(typeof uiEmoji==='function'?uiEmoji('🎯'):'')+' اسمع الكلمة واختار الصورة الصحيحة — لو احتجت، استمع تاني';
    const listen=document.getElementById('listen-btn');
    listen.style.display='inline-flex';
    listen.innerHTML='<i class="fa-solid fa-volume-high text-primary"></i> استمع تاني';
    listen.onclick=()=>speakWord(t.target.w);
    document.getElementById('error-type-section').style.display='none';
    document.getElementById('game-level-badge').innerHTML=(typeof uiEmoji==='function'?uiEmoji('🔊')+' ':'')+'تمييز سمعي';
    const m=document.querySelector('.mascot-container');if(m)m.style.display='none';
    const box=document.getElementById('mp-dynamic-container');
    box.textContent='';
    // قاعدة الاتساق: الكارتين في نفس الزوج بنفس النوع — صورة مع صورة، أو رسم مع رسم.
    // خلط صورة واقعية مع رسم بيبقى إشارة (cue) للطفل مش تمييز سمعي.
    const _pA=(typeof wordPhotoFor==='function')?wordPhotoFor(t.target.w):null;
    const _pB=(typeof wordPhotoFor==='function')?wordPhotoFor(t.distractor.w):null;
    const _usePhoto=!!(_pA&&_pB);
    [left,right].forEach(item=>{
        const card=document.createElement('div');card.className='mp-card'+(_usePhoto?' mp-card-photo':'');
        const img=document.createElement('img');
        img.src=_usePhoto?(wordPhotoFor(item.w)||getTwemojiUrl(item.e)):(typeof getTwemojiUrl==='function'?getTwemojiUrl(item.e):'');
        img.alt='صورة للاختيار';
        // لو الأيقونة المحلية ناقصة: نحاول الـCDN، وبعدها نحط الحرف نفسه — مفيش مربع مكسور وسط الاختيار.
        img.setAttribute('data-ch',item.e||'');
        // لا نعرض الكلمة مكتوبة: المهمة تمييز سمعي وليست قراءة/matching لطفل قبل المدرسة.
        card.append(img);
        card.addEventListener('click',()=>handleMPSel(card,item.w,t.target.w));
        box.appendChild(card);
    });
    box.classList.add('mp-container');
    document.getElementById('game-score').innerText=`${currentSession.index+1} / ${currentSession.trials.length}`;
    speakWord(t.target.w);
}

function handleMPSel(el,sel,tgt){
    const ok=sel===tgt;
    if(ok){el.style.background='#f0fdf4';el.style.borderColor='var(--secondary)';playSound('success');currentSession.independent++;currentSession.trials_log.push({word:tgt,prompt:'independent'})}
    else{el.style.background='#fef2f2';el.style.borderColor='var(--danger)';playSound('fail');currentSession.prompted++;currentSession.trials_log.push({word:tgt,selected:sel,prompt:'wrong',errorType:null});document.getElementById('error-type-section').style.display='block';showToast(`❌ "${sel}" بدل "${tgt}" — اختر نوع الخطأ`,'error')}
    currentSession.total++;
    setTimeout(()=>{currentSession.index++;if(currentSession.index>=currentSession.trials.length)return finishSession();renderMinimalPairsTrial()},1200);
}

// ============ RENDER TRIAL ============
function renderTrial(){
    try{saveSessionDraft()}catch(e){}
    document.getElementById('game-image').style.display='flex';
    document.getElementById('game-word').style.display='block';
    document.getElementById('listen-btn').style.display='inline-flex';
    document.getElementById('error-type-section').style.display='block';
    document.getElementById('mp-dynamic-container').innerHTML='';
    const m=document.querySelector('.mascot-container');if(m)m.style.display='block';
    const t=currentSession.trials[currentSession.index];
    
    // خطوة التعليم في التقييم الديناميكي — مش محاولة، فما تُحسبش ضمن total.
    if(t && t.dynPhase==='teach'){
        document.getElementById('game-image').innerHTML='';
        const box=document.getElementById('game-word');
        box.innerHTML='<b>'+(typeof uiEmoji==='function'?uiEmoji('🧠'):'')+' خطوة التعليم</b><div style="font-size:.82rem;line-height:1.8;margin-top:6px">اسمع الكلمات من الأخصائي، قولها وراه، وبعدين نعيد نفس الاختبار عشان نشوف أثر التعليم.</div>';
        document.getElementById('game-hint').innerHTML='<span style="color:#6d28d9">تعلّم موجّه — نمذجة + تكرار</span>';
        {const _b=document.getElementById('game-level-badge');_b.innerHTML=(typeof uiEmoji==='function')?uiEmoji('🔁')+' ':'';_b.appendChild(document.createTextNode('تقييم ديناميكي — تعليم'));}
        const btn=document.createElement('button');
        btn.className='btn btn-primary';btn.style.marginTop='10px';
        btn.setAttribute('data-onclick','continueDynamicProbe()');btn.textContent='أكمل الإعادة ➜';
        box.appendChild(btn);
        if(window.cspBridge)window.cspBridge.scan(box);
        return;
    }

    // ✅ حماية: لو الكلمة مش موجودة اقفل الجلسة
    if(!t || !t.w) return finishSession(); 
    
    const img=getWordImageUrl(t.w,t.e);
    const _isIso=(t.p==='isolation')||(currentSession.level==='isolation');
    if(_isIso){
        // المستوى ده مالوش كلمة ولا صورة — بنعرض الصوت نفسه بوضوح، مش أيقونة عامة تبان صورة ناقصة
        document.getElementById('game-image').innerHTML='<div style="display:flex;flex-direction:column;align-items:center;justify-content:center;height:100%;gap:8px">'+
          '<div style="font-size:4.6rem;font-weight:800;color:#0F766E;line-height:1.05">'+escTxt(String(t.w||''))+'</div>'+
          '<div style="font-size:.78rem;color:#64748B">الصوت المفرد — المستوى ده من غير صورة</div></div>';
    } else {
    document.getElementById('game-image').innerHTML=`<img src="${img.local}" class="${img.photo?'word-photo-fill':(img.emoji?'word-emoji-fill':'')}" alt="${t.w}" data-onerror="this.onerror=null;this.src='${img.fallback}'">`;
    }
    if(t.sentence)document.getElementById('game-word').innerHTML=`<div style="font-size:0.85rem;color:#64748B;font-weight:600;margin-bottom:8px">${t.sentence}</div><div>${t.w}</div>`;
    else document.getElementById('game-word').innerText=t.w;
    // سؤال الفهم / التلميح السريري الخاص بالخطوة دي (مش تلميح عام).
    if(currentSession.isStory&&t.q){
        var qd=document.createElement('div');
        qd.style.cssText='font-size:.8rem;color:#0369a1;font-weight:700;margin-top:8px;background:#f0f9ff;padding:6px 8px;border-radius:8px';
        qd.innerHTML=(typeof uiEmoji==='function'?uiEmoji('❓')+' ':'')+'سؤال فهم: ';qd.appendChild(document.createTextNode(t.q));
        document.getElementById('game-word').appendChild(qd);
    }else if(currentSession.isScenario&&t.hint){
        var hd=document.createElement('div');
        hd.style.cssText='font-size:.8rem;color:#92400E;font-weight:700;margin-top:8px;background:#fffbeb;padding:6px 8px;border-radius:8px';
        hd.innerHTML=(typeof uiEmoji==='function'?uiEmoji('💡')+' ':'')+'';hd.appendChild(document.createTextNode(t.hint));
        document.getElementById('game-word').appendChild(hd);
    }
    // إطار المستوى: بيقول للأخصائي المطلوب من الطفل، مش جملة مفروضة على الكلمة.
    var frame=(typeof LEVEL_FRAME!=='undefined')?LEVEL_FRAME[currentSession.level]:'';
    if(frame&&['phrase','sentence','conversation'].indexOf(currentSession.level)!==-1){
        var fdiv=document.createElement('div');
        fdiv.style.cssText='font-size:.78rem;color:#64748B;font-weight:600;margin-top:6px';
        fdiv.textContent=frame;
        document.getElementById('game-word').appendChild(fdiv);
    }
    document.getElementById('game-score').innerText=currentSession.isScenario?`${currentSession.scenarioName}: ${currentSession.index+1}/${currentSession.trials.length}`:currentSession.isStory?`${currentSession.storyTitle}: ${currentSession.index+1}/${currentSession.trials.length}`:`${currentSession.index+1} من ${currentSession.trials.length}`;
    const lvl=HIERARCHY.find(h=>h.key===currentSession.level);
    {const _b=document.getElementById('game-level-badge');
     const _ic=currentSession.isStory||currentSession.isScenario?'📖':(lvl?lvl.icon:(currentSession.level==='semantic'?'🧠':''));
     const _lb=currentSession.isStory?'قصة':currentSession.isScenario?'قصة':(lvl?lvl.label:(currentSession.level==='semantic'?'لغة':currentSession.level));
     _b.innerHTML=(typeof uiEmoji==='function'&&_ic)?uiEmoji(_ic)+' ':'';_b.appendChild(document.createTextNode(_lb));}
    document.getElementById('game-hint').innerHTML='';
    checkVoiceAndUpdateBtn(t.w);
    if(isClinicModeActive)updateClinicDisplay();
}

async function checkVoiceAndUpdateBtn(w){
    if(!w) return; // ✅ حماية
    const r=await hasVoice(w);
    const b=document.getElementById('listen-btn'),h=document.getElementById('game-hint');
    if(r){b.innerHTML='<i class="fa-solid fa-volume-high text-primary"></i> استمع';b.style.borderColor='var(--secondary)';b.style.background='#f0fdf4';h.innerHTML='<span style="color:var(--secondary)"><i class="fa-solid fa-check-circle"></i> صوت الأخصائي</span>';b.onclick=speakCurrentWord;setTimeout(async()=>{await playVoice(w)},400)}
    else{b.innerHTML='<i class="fa-solid fa-microphone text-accent"></i> سجل';b.style.borderColor='var(--accent)';b.style.background='#fffbeb';h.innerHTML='<span style="color:var(--accent)"><i class="fa-solid fa-exclamation-triangle"></i> صوت المتصفح</span>';b.onclick=()=>openRecordModal(w)}
}

async function speakWord(w){
    if(!w) return;
    let ok=false;
    try{ ok=await playVoice(w); }catch(e){ ok=false; }
    if(ok) return;
    if('speechSynthesis' in window){
        const u=new SpeechSynthesisUtterance(w);u.lang='ar-EG';u.rate=0.8;
        const voices=window.speechSynthesis.getVoices().filter(v=>v.lang.toLowerCase().startsWith('ar'));
        if(voices.length) u.voice=voices.find(v=>v.lang.includes('EG'))||voices[0];
        window.speechSynthesis.speak(u);
    }
}
async function speakCurrentWord(){
    const t=currentSession.trials[currentSession.index];if(!t)return;
    const ok=await playVoice(t.w);
    if(!ok){if('speechSynthesis'in window){const u=new SpeechSynthesisUtterance(t.w);u.lang='ar-EG';u.rate=0.85;const v=window.speechSynthesis.getVoices();const ar=v.filter(x=>x.lang.startsWith('ar'));if(ar.length>0)u.voice=ar.find(x=>x.lang.includes('EG'))||ar[0];window.speechSynthesis.speak(u);showToast('🔊 صوت المتصفح','info')}else{showToast('سجل صوتك','info');openRecordModal(t.w)}}
}

// ============ ERROR TYPE ============
function recordErrorType(type){
    if(currentSession.trials_log.length===0)return showToast('سجل تلميح','info');
    const last=currentSession.trials_log[currentSession.trials_log.length-1];
    if(last.prompt==='independent')return showToast('المستقل لا يحتاج','info');
    last.errorType=type;
    const labels={substitution:'إبدال',omission:'حذف',distortion:'تشويه'};
    ['substitution','omission','distortion'].forEach(t=>{const b=document.getElementById('err-'+t);if(!b)return;if(t===type){b.style.background='#dc2626';b.style.color='#fff';b.style.borderColor='#dc2626'}else{b.style.background='#fff';b.style.color='#991b1b';b.style.borderColor='#fecaca'}});
    showToast(`✅ ${labels[type]}`,'success');
}
function resetErrorTypeButtons(){['substitution','omission','distortion'].forEach(t=>{const b=document.getElementById('err-'+t);if(b){b.style.background='#fff';b.style.color='#991b1b';b.style.borderColor='#fecaca'}})}

// ============ ICF ============
function setICFAssessment(v){icfAssessment=(icfAssessment===v)?null:v;const y=document.getElementById('icf-yes'),n=document.getElementById('icf-no');if(y){y.style.background=icfAssessment===true?'#8b5cf6':'#fff';y.style.color=icfAssessment===true?'#fff':'#5b21b6'}if(n){n.style.background=icfAssessment===false?'#8b5cf6':'#fff';n.style.color=icfAssessment===false?'#fff':'#5b21b6'}showToast(icfAssessment===null?'تم إلغاء الاختيار':(icfAssessment?'✅ تؤثر':'✅ لا تؤثر'),'info')}

// ============ HANDLE PROMPT ============
function handlePrompt(level){
    // ✅ حماية: لو إحنا في وضع Minimal Pairs، الكيبورد والأوامر الصوتية متشتغلش
    if(currentSession.isMinimalPairs) return; 
    
    const t=currentSession.trials[currentSession.index];
    if(!t) return;
    currentSession.trials_log.push({word:t.w,prompt:level,errorType:level==='wrong'?null:undefined});
    if(currentSession.dynamic){
        const bucket=t.dynPhase==='pre'?'pre':(t.dynPhase==='post'?'post':null);
        if(bucket)currentSession.dynamic[bucket].push({word:t.w,prompt:level});
    }
    if(level==='wrong'){
        playSound('fail');showToast('خطأ — اختر نوع الخطأ ثم أكمل','error');
        currentSession.prompted++;
        consecutiveFailures++;consecutiveSuccesses=0;
        if(autoAdjustEnabled&&consecutiveFailures>=3){showAdaptiveSuggestion('down');consecutiveFailures=0}
        resetErrorTypeButtons();
        currentSession.total++;
        currentSession.index++;
        if(currentSession.index>=currentSession.trials.length)return finishSession();
        renderTrial();
        return;
    }
    
    currentSession.total++;
    
    if(level==='independent'){
        currentSession.independent++;playSound('success');consecutiveSuccesses++;consecutiveFailures=0;
        // مفيش كونفيتي مع كل محاولة — كان بيتراكم فوق كارت الكلمة ويغطيها.
        if(Math.random()>0.7)showToast('ممتاز! 🌟','success');
        if(autoAdjustEnabled&&consecutiveSuccesses>=3){showAdaptiveSuggestion('up');consecutiveSuccesses=0}
    }else{
        currentSession.prompted++;const p=PROMPT_LEVELS[level];showToast(`تلميح ${p.label}`,'info');
        consecutiveFailures++;consecutiveSuccesses=0;
        if(autoAdjustEnabled&&consecutiveFailures>=3){showAdaptiveSuggestion('down');consecutiveFailures=0}
    }
    resetErrorTypeButtons();
    currentSession.index++;
    if(currentSession.index>=currentSession.trials.length)return finishSession();
    renderTrial();
}

var _adaptiveOpen=false,_adaptiveLastKey='';
function clearAdaptivePrompt(){try{var e=document.getElementById('adaptive-prompt');if(e)e.remove()}catch(e){}_adaptiveOpen=false}
function showAdaptiveSuggestion(dir){
    if(_adaptiveOpen)return; // رسالة واحدة في المرة
    const levels=['isolation','syllable','word_first','word_mid','word_last','phrase','sentence'];
    const ci=levels.indexOf(currentSession.level);
    let s='',nl='',at='';
    if(dir==='up'&&ci<levels.length-1){nl=levels[ci+1];const ln=HIERARCHY.find(h=>h.key===nl)?.label||nl;s=`🎯 <b>تكيف:</b> ارفع المستوى إلى "${ln}"`;at='رفع'}
    else if(dir==='down'&&ci>0){nl=levels[ci-1];const ln=HIERARCHY.find(h=>h.key===nl)?.label||nl;s=`💡 <b>تكيف:</b> بسّط المستوى إلى "${ln}"`;at='خفض'}
    if(!s)return;
    var _key=dir+':'+nl+':'+(currentSession.kidId||'')+':'+(currentSession.sound||'')+':'+(currentSession.level||'');
    if(_key===_adaptiveLastKey)return; // نفس التغيير ما يتكررش
    _adaptiveLastKey=_key;_adaptiveOpen=true;
    const c=document.getElementById('toast-container'),t=document.createElement('div');
    try{[...c.querySelectorAll('.toast')].forEach(function(x){x.remove()})}catch(e){} // رسالة واحدة في المرة
    t.className='toast info';t.id='adaptive-prompt';
    t.style.cssText='background:#0F766E;padding:16px;display:block;border-right:4px solid #F59E0B;max-width:340px;pointer-events:auto';
    t.innerHTML=`${s}<div style="margin-top:10px;display:flex;gap:8px"><button data-onclick="clearAdaptivePrompt();acceptAdaptiveChange('${nl}')" style="background:white;color:#0F766E;border:none;padding:6px 14px;border-radius:8px;font-weight:700;cursor:pointer;font-family:inherit">${at}</button><button data-onclick="clearAdaptivePrompt()" style="background:rgba(255,255,255,0.2);color:white;border:none;padding:6px 14px;border-radius:8px;font-weight:700;cursor:pointer;font-family:inherit">تجاهل</button></div>`;
    c.appendChild(t);
    setTimeout(()=>{if(t.parentElement)t.remove();_adaptiveOpen=false},15000);
}
function acceptAdaptiveChange(n){currentSession.level=n;_adaptiveLastKey='';clearAdaptivePrompt();const lvl=HIERARCHY.find(h=>h.key===n);{const _b=document.getElementById('game-level-badge');_b.innerHTML=(typeof uiEmoji==='function'&&lvl)?uiEmoji(lvl.icon)+' ':'';_b.appendChild(document.createTextNode(lvl?lvl.label:n));}consecutiveSuccesses=0;consecutiveFailures=0;showToast('✅ تم تعديل المستوى','success')}

// ============ FINISH SESSION & REPORT ============

// ===== مساعد كتابة التقرير: مسودة الأهداف والأرقام من بيانات الجلسة نفسها =====
// بدون أي API خارجي وبدون أي استنتاج سريري: كل رقم هنا مأخوذ من الجلسة المسجّلة.
function _arNum(n){ try{ return (typeof toArabicDigits==='function')?toArabicDigits(String(n==null?'':n)):String(n) }catch(e){ return String(n) } }

function _arMinutes(sec){
    sec = Number(sec)||0;
    if(sec<=0) return 'المدة مش مسجّلة';
    var m = Math.floor(sec/60), r = Math.round(sec%60);
    return durationAr(sec);
}

function _promptWords(dist){
    var labels={visual:'بصري',verbal:'لفظي',tactile:'لمسي',full:'كامل'};
    var out=[];
    HELP_LEVELS.forEach(function(k){
        if(dist && dist[k]) out.push(labels[k]+' '+_arNum(dist[k]));
    });
    return out;
}

// المسودة النصية لقسم O — قابلة للتحرير، وبتتحط فوق جدول الأرقام.
function objectiveDraftAr(o){
    o = o || {};
    var target = o.targetLabel || o.target || 'غير محدد';
    var total = Number(o.total)||0, indep = Number(o.indep)||0, prompted = Number(o.prompted)||0;
    var parts = [];
    parts.push('استهدفت الجلسة ' + target + (o.kidName ? ' مع ' + o.kidName : '') + '.');
    if(total>0){
        var _sp = o.split || splitFromDist(o.dist, total, indep);
        parts.push('اتسجلت ' + attemptsAr(total) + ': ' + splitSentenceAr(_sp) + '.');
    } else {
        parts.push('مفيش محاولات مسجّلة في الجلسة دي.');
    }
    var pw = _promptWords(o.dist);
    if(pw.length) parts.push('مستوى المساعدة في الصح بمساعدة: ' + pw.join('، ') + '.');
    var errs = '';
    if (o.errorBreakdown && typeof o.errorBreakdown === 'object') {
        var _el = [];
        if (o.errorBreakdown.substitution > 0) _el.push('إبدال ' + _arNum(o.errorBreakdown.substitution));
        if (o.errorBreakdown.omission > 0) _el.push('حذف ' + _arNum(o.errorBreakdown.omission));
        if (o.errorBreakdown.distortion > 0) _el.push('تشويه ' + _arNum(o.errorBreakdown.distortion));
        errs = _el.join('، ');
    } else if (o.errorText && !/لا توجد|لا يوجد/.test(o.errorText)) {
        errs = o.errorText;
    }
    if(errs) parts.push('أنواع الأخطاء المسجّلة: ' + errs + '.');
    parts.push('مدة الجلسة: ' + _arMinutes(o.durationSec) + '.');
    if(o.dateLabel) parts.push('تاريخ الجلسة: ' + _arNum(o.dateLabel) + '.');
    return parts.join(' ');
}

// جملة واحدة لبوابة الأهل — بلغة عادية بدون أي مصطلح سريري.
function parentSentenceAr(o){
    o = o || {};
    var target = o.targetLabel || o.target || '';
    var total = Number(o.total)||0, indep = Number(o.indep)||0, prompted = Number(o.prompted)||0;
    if(!total) return 'لسه مفيش جلسة مسجّلة لطفلك.';
    var s = 'آخر جلسة كانت على ' + target + ': ' + attemptsAr(total) + '، ' + splitSentenceAr(o.split || {total:total,ind:indep,assisted:null,error:null,notInd:prompted,help:{}}, 'parent');
    s += (Number(o.durationSec) > 0) ? ('، وخدت ' + _arMinutes(o.durationSec) + '.') : '، والمدة مش مسجّلة.';
    return s;
}

async function finishSession(){
    if(userProfile&&userProfile.subscription_status==='expired'){showToast('التجربة انتهت — الحساب للقراءة فقط','error');try{showExpiredScreenOnce()}catch(e){}return}
    if(currentSession.total===0){try{clearSessionDraft()}catch(e){}return navigateTo('home');}
    try{clearSessionDraft()}catch(e){}
    const total=currentSession.total,indep=currentSession.independent,prompted=currentSession.prompted;
    const ip=total>0?Math.round(indep/total*100):0; // نسبة الاستقلال فقط
    const sp=splitFromTrials(currentSession.trials_log,total,indep);
    const wp=ip; // مفيش نسبة موزونة: الرقم الوحيد هو نسبة الصح المستقل
    const duration=Math.max(0,Math.round((Date.now()-(currentSession.startedAt||Date.now()))/1000));
    const kid=kids.find(k=>k.id==currentSession.kidId);const kn=kid?kid.name:'الطفل';

    // ✅ قاعدة اللهجة: إبدال على حرف حسّاس للهجة = احتمال فرق لهجي → تقدير آلي مستبعد من الإتقان.
    const dialectFlag=dialectReviewNeeded(currentSession.trials_log,kid);
    // ✅ التقييم الديناميكي دايماً تقديري، ومعاه تفسير قابلية التعلّم.
    const dynamicRec=currentSession.dynamic?dynamicAssessmentRecord(currentSession.dynamic.pre,currentSession.dynamic.post,currentSession.dynamic.help):null;
    const finalIsEstimate=currentSession.is_estimate===true||dialectFlag||!!dynamicRec;
    
    // ✅ حماية: لو الصوت مش موجود نستخدم قيمة افتراضية
    const safeSound = currentSession.sound || 'غير محدد'; 
    const safeLevel = currentSession.level || 'غير محدد';
    const targetStr = currentSession.isScenario ? `سيناريو: ${currentSession.scenarioName||''}`
        : currentSession.isStory ? `قصة: ${currentSession.storyTitle||''}`
        : currentSession.isMinimalPairs ? `تمييز سمعي: ${currentSession.pairName||''}`
        : `${safeSound} - ${(typeof levelLabel==='function'?levelLabel(safeLevel):(HIERARCHY.find(h=>h.key===safeLevel)?.label||safeLevel))}`;
    
    // توزيع التلميحات
    const dist={};
    currentSession.trials_log.forEach(x=>{dist[x.prompt]=(dist[x.prompt]||0)+1});
    
    // تحليل الأخطاء
    const errBreakdown={substitution:0,omission:0,distortion:0};
    currentSession.trials_log.forEach(x=>{if(x.errorType&&errBreakdown[x.errorType]!==undefined)errBreakdown[x.errorType]++});
    
    const mastery=(currentSession.isScenario||currentSession.isStory)?null:getMasteryStatus(currentSession.kidId,safeSound,safeLevel);
    const rawNotes=document.getElementById('clinical-notes')?.value||'';
    const notes=[rawNotes,
        dialectFlag?'⚠️ فرق لهجي محتمل على حرف حسّاس للهجة — الجلسة تقديرية ومستبعدة من الإتقان لحد مراجعة الأخصائي.':'',
        dynamicRec?'🔁 تقييم ديناميكي (اختبار→تعليم→إعادة): قبل '+dynamicRec.before+'% / بعد '+dynamicRec.after+'% / الفرق '+(dynamicRec.gain===null?'—':(dynamicRec.gain>=0?'+':'')+dynamicRec.gain+'%')+' — '+dynamicRec.interpretation:''
    ].filter(Boolean).join('\n');
    
    // إرسال الداتا — الخادم يحسب الدرجات ولا نثق في حسابات المتصفح
    const trials=currentSession.trials_log.map((x,i)=>({
        index:i+1,word:String(x.word||x.w||''),prompt:x.prompt,errorType:x.errorType||null,
        selected:x.selected||null,position:safeLevel
    }));
    const _activitiesCount=new Set(currentSession.trials_log.map(x=>String(x.word||x.w||'')).filter(Boolean)).size;
    const sessionData={
        activities_count:_activitiesCount,
        therapist_id:currentUser.id,child_id:currentSession.kidId,child_name:kn,
        target_sound:safeSound,target_position:safeLevel,position:safeLevel,
        total_attempts:total,correct_count:indep,independent_count:indep,prompted_count:prompted,
        independent_pct:ip,weighted_score:ip,accuracy_percentage:ip,assisted_count:sp.assisted,error_count:sp.error,protocol:currentSession.protocol,
        error_breakdown:errBreakdown,trials:trials,
        actual_duration_sec:duration,source:'session',is_estimate:finalIsEstimate,
        created_at:new Date().toISOString(),completed_at:new Date().toISOString(),notes:notes,
        clinic_id:userProfile?.clinic_id||null
    };
    
    let saved=false;
    if(currentUser.id!=='demo-user'){
        try{
            const row=await submitSessionRecord(sessionData);
            if(row) sessionData.id=row.id;
            sessionData.independent_pct=Number.isFinite(Number(row?.independent_pct))?Number(row.independent_pct):ip;
            sessionData.weighted_score=sessionData.independent_pct;
            sessionData.accuracy_percentage=sessionData.independent_pct;
            sessionData.mastery_met=!!row?.mastery_met;
            await loadSessions();await loadKids();saved=true;
            if(typeof lastReportSessionId!=='undefined') lastReportSessionId=sessionData.id||null;
            if(typeof updatePlanItemOnFinish === 'function') await updatePlanItemOnFinish(sessionData);
        }catch(err){
            console.error('Session save failed:',err);
            await saveSessionLocally(sessionData);
            showToast('⚠️ الجلسة محفوظة محلياً','error');
            sessions.unshift(sessionData);
        }
    }else{
        sessions.unshift(sessionData);
        localStorage.setItem('rafeeq_demo_sessions',JSON.stringify(sessions));
        saved=true;
    }
    
    // ============ التقرير العلمي الجديد ============
    const today = formatArDate(new Date());
    const therapistName = currentUser?.user_metadata?.name || userProfile?.name || 'الأخصائي';
    const kidAge = kid?.age ? yearsAr(kid.age) : 'غير محدد';
    
    // صياغة التلميحات
    let promptsArr = [];
    HELP_LEVELS.forEach(k => {
        if(dist[k]) promptsArr.push(`${PROMPT_LEVELS[k].label} (${dist[k]})`);
    });
    const promptsText = promptsArr.length ? promptsArr.join(' | ') : 'لا يوجد';
    
    // صياغة الأخطاء
    let errList = [];
    if (errBreakdown.substitution > 0) errList.push(`إبدال (${errBreakdown.substitution})`);
    if (errBreakdown.omission > 0) errList.push(`حذف (${errBreakdown.omission})`);
    if (errBreakdown.distortion > 0) errList.push(`تشويه (${errBreakdown.distortion})`);
    const errText = errList.length > 0 ? errList.join(' | ') : 'لا توجد أخطاء مسجلة';
    
    // ICF
    const icfText = icfAssessment !== null ? (icfAssessment ? 'نعم، تؤثر على المشاركة' : 'لا، لا تؤثر على المشاركة') : 'لم يتم التقييم';

    // ملء الـ HTML
    if (document.getElementById('rep-kid-name')) {
        document.getElementById('rep-kid-name').innerText = kn;
        document.getElementById('rep-date').innerText = today;
        document.getElementById('rep-kid-info').innerText = `${kn} (${kidAge})`;
        document.getElementById('rep-therapist').innerText = therapistName;
        // كارت المدة = المدة بس (عدد المحاولات مكانه جدول O)
        document.getElementById('rep-duration').innerText = durationAr(duration);
        setActivitiesCard(_activitiesCount); // عدد الكلمات/الأنشطة المختلفة اللي اتسجّلت فعلاً في الجلسة
        
        // S = اللي اتقال/اتلاحظ، مش استنتاج من نسبة الدقة.
        const goalText = kid && kid.current_goal ? kid.current_goal : 'غير مسجّل';
        const planMismatch = goalText!=='غير مسجّل' && !(goalText.indexOf('/'+safeSound+'/')!==-1 || goalText.indexOf(safeSound)!==-1);
        document.getElementById('rep-s').innerHTML = `
            <p style="margin-bottom:8px;"><strong>هدف الجلسة:</strong> ${escapeHTML(targetStr)}</p>
            <p style="margin-bottom:8px;"><strong>هدف الخطة المسجّل للطفل:</strong> ${escapeHTML(goalText)}${planMismatch?' <span style="color:#B45309">(مختلف عن هدف الجلسة — راجع الخطة قبل الاعتماد)</span>':''}</p>
            <p style="margin-bottom:8px;"><strong>الملاحظات السريرية:</strong> ${escapeHTML(notes) || 'لا توجد ملاحظات إضافية.'}</p>
            <p style="margin-bottom:0;font-size:.78rem;color:#64748B">التفاعل والمزاج ما بيتقاسوش من نسبة الصح. لو محتاجهم في التقرير، اكتبهم في الملاحظات.</p>
        `;
        
        // مسودة تلقائية من أرقام الجلسة — الأخصائي يراجعها ويكمّلها
        var _dist={};currentSession.trials_log.forEach(function(x){_dist[x.prompt]=(_dist[x.prompt]||0)+1});
        var _lvl=HIERARCHY.find(function(h){return h.key===safeLevel});
        var _draft=objectiveDraftAr({targetLabel:targetStr,kidName:kn,total:total,indep:indep,prompted:prompted,dist:_dist,split:sp,errorText:errText,durationSec:duration,dateLabel:today});
        document.getElementById('rep-o').innerHTML = `
            <div style="background:#F0FDFA;border:1px solid #99F6E4;border-radius:10px;padding:10px 12px;margin-bottom:10px">
                <div style="font-size:.74rem;font-weight:800;color:#0F766E;margin-bottom:4px">مسودة تلقائية من أرقام الجلسة — راجعها وكمّلها</div>
                <p style="margin:0;font-size:.86rem;line-height:1.9;color:#0F172A">${escapeHTML(_draft)}</p>
            </div>
            <table style="width:100%; border-collapse: collapse; margin-top: 5px;">
                <tr><td style="padding:8px; border-bottom:1px solid #E2E8F0; width: 40%;"><strong>الهدف:</strong></td><td style="padding:8px; border-bottom:1px solid #E2E8F0;">${targetStr}</td></tr>
                <tr><td style="padding:8px; border-bottom:1px solid #E2E8F0;"><strong>إجمالي المحاولات:</strong></td><td style="padding:8px; border-bottom:1px solid #E2E8F0;">${total}</td></tr>
                ${splitRowsHtml(sp)}
                <tr><td style="padding:8px; border-bottom:1px solid #E2E8F0;"><strong>أنواع الأخطاء:</strong></td><td style="padding:8px; border-bottom:1px solid #E2E8F0;">${errText}</td></tr>
            </table>
        `;
        
        const minT=(typeof MASTERY_RULE!=='undefined')?MASTERY_RULE.minTrials:10;
        const shortSession = total < minT
            ? `<p style="margin-bottom:8px;color:#92400E"><strong>ملاحظة:</strong> الجلسة فيها ${attemptsAr(total)} بس، والحد الأدنى لدليل الإتقان ${attemptsAr(minT)}. الجلسة مسجّلة، بس <strong>مش هتتحسب في الإتقان</strong> — محتاجة جلسة تانية.</p>`
            : '';
        document.getElementById('rep-a').innerHTML = `
            <p style="margin-bottom:8px;"><strong>حالة الإتقان:</strong> ${mastery?mastery.status:'تُحسب عبر جلستين في يومين مختلفين بنسبة ≥80%، وكل جلسة ≥'+(typeof MASTERY_RULE!=='undefined'?MASTERY_RULE.minTrials:10)+' محاولة'}</p>
            <p style="margin-bottom:8px;"><strong>تحليل الأداء:</strong> ${splitSentenceAr(sp)}. ${ip >= 80 ? 'استقلال قوي في هذه الجلسة.' : 'يحتاج إلى تقليل المساعدة أو تبسيط المستوى.'}</p>
            ${shortSession}
            <p style="margin-bottom:8px;"><strong>التقييم الوظيفي (ICF):</strong> ${icfText}</p>
            <p style="margin-bottom:0;font-size:.78rem;color:#64748B">التقييم مبني على محاولات الجلسة دي بس، مش على عيّنة كلام متصل.</p>
        `;
        
        const hw = (typeof homeworkFor==='function') ? homeworkFor(safeSound,safeLevel) : ('تدريب /'+safeSound+'/ 10 دقايق يومياً.');
        document.getElementById('rep-p').innerHTML = `
            <p style="margin-bottom:8px;"><strong>الإجراء:</strong> ${mastery?.mastered ? 'الانتقال للمستوى التالي (مع تثبيت المستوى الحالي)' : 'الاستمرار في نفس المستوى مع تعديل التلميحات'}.</p>
            <p style="margin-bottom:8px;"><strong>الواجب المنزلي:</strong> ${hw}</p>
            <p style="margin-bottom:8px;"><strong>التعميم:</strong> نفس المستوى مع شخص أو مكان تاني قبل ما ترفع المستوى.</p>
            <p style="margin-bottom:0;"><strong>التوصيات:</strong> ${ip < 50 ? 'مراجعة خطة العلاج مع الفريق.' : 'الاستمرار في الخطة الحالية.'}</p>
        `;
        
        // For Textarea fallback
        const soapText = arabicDigitsKeepNotes(`📋 تقرير جلسة (SOAP)\n\n👤 الطفل: ${kn} (${kidAge})\n📅 التاريخ: ${today}\n⏱️ المدة: ${durationAr(duration)}\n👨‍⚕️ الأخصائي: ${therapistName}\n\n🟢 S (الملاحظات):\n- هدف الجلسة: ${targetStr}\n- هدف الخطة: ${kid&&kid.current_goal?kid.current_goal:'غير مسجّل'}\n- ملاحظات: \u0001NOTES\u0001.\n\n🔵 O (البيانات):\n- الهدف: ${targetStr}\n- المحاولات: ${total}\n${splitSoapText(sp)}\n- أنواع الأخطاء: ${errText}\n\n🟡 A (التقييم):\n- الإتقان: ${mastery?mastery.status:'تُحسب عبر جلستين في يومين مختلفين'}.\n- عوامل بيئية/وظيفية (اختياري): ${icfText}\n${total<10?'- ملاحظة: جلسة قصيرة (أقل من 10 محاولات).\n':''}\n🔴 P (الخطة):\n- الإجراء: ${mastery?.mastered?'الانتقال':'الاستمرار'}.\n- الواجب: ${(typeof homeworkFor==='function')?homeworkFor(safeSound,safeLevel):('تدريب '+safeSound+' يومياً')}\n- التعميم: موقف واحد بره العيادة.`, notes || 'لا يوجد');
        
        document.getElementById('report-textarea').value = soapText;
        
        const wa = `👋 تقرير ${kn}:\n🎯 ${safeSound}\n📊 ${attemptsAr(total)}\n✅ ${splitSentenceAr(sp)}\n📝 \u0001NOTES\u0001`;
        document.getElementById('wa-textarea').value = arabicDigitsKeepNotes(wa, notes || 'لا توجد ملاحظات');
    }
    
    icfAssessment=null;
    // ✅ إصلاح مشكلة العناصر المحذوفة
    if(document.getElementById('icf-yes')) {
        document.getElementById('icf-yes').style.background='#fff';
        document.getElementById('icf-yes').style.color='#5b21b6';
    }
    if(document.getElementById('icf-no')) {
        document.getElementById('icf-no').style.background='#fff';
        document.getElementById('icf-no').style.color='#5b21b6';
    }
    const notesField = document.getElementById('clinical-notes');
    if(notesField) notesField.value='';
    
    navigateTo('report');updateUI();
    // مفيش كونفيتي بعد الجلسة: الشاشة اللي بعدها هي التقرير، والطبقة كانت بتغطيه أثناء المراجعة. الاحتفال بالتلميح الناجح شغال زي ما هو.
}

function confirmEndSession(){if(currentSession.total===0)return showToast('لم تسجل','info');if(confirm('إنهاء؟'))finishSession()}

// ✅ تصدير التقرير: بنستخدم طباعة المتصفح (حفظ كـ PDF) بدل html2canvas.
//    html2canvas بيكسر تشكيل العربي (سطور متراكبة وحروف مقطوعة)، والطباعة
//    بتطلع نفس الورقة بالظبط بخطوط عربية سليمة ونص قابل للبحث.
function exportPDF(){
    if(!isProUser()){showToast('PDF متاح فقط في الباقة الاحترافية','info');openModal('paywall-modal');return}
    const element = document.getElementById('report-content-to-pdf');
    if(!element) return showToast('التقرير غير موجود', 'error');
    if(!document.getElementById('view-report') || document.getElementById('view-report').classList.contains('hidden')){
        navigateTo('report');
    }
    showToast('اختر «حفظ كـ PDF» من نافذة الطباعة', 'info');
    document.body.classList.add('printing-report');
    // تصغير بسيط لمقاس الخط وقت الطباعة عشان الورقة تطلع صفحة واحدة
    const rootEl = document.documentElement, prevFont = rootEl.style.fontSize;
    rootEl.style.fontSize = '14px';
    const done = function () {
        document.body.classList.remove('printing-report');
        rootEl.style.fontSize = prevFont;
        window.removeEventListener('afterprint', done);
    };
    window.addEventListener('afterprint', done);
    setTimeout(function () {
        try { window.print(); } catch (e) { showToast('تعذر فتح الطباعة', 'error'); done(); }
        setTimeout(done, 1500);
    }, 120);
}

function collectReportContent(){
    const get=id=>document.getElementById(id)?.innerText?.trim()||'';
    return {
        child:get('rep-kid-name'),date:get('rep-date'),therapist:get('rep-therapist'),
        duration:get('rep-duration'),s:get('rep-s'),o:get('rep-o'),a:get('rep-a'),p:get('rep-p'),
        reviewed_at:document.getElementById('report-reviewed-at')?.value||new Date().toISOString()
    };
}
async function reportSaveGuard(){
    try{
        if(!currentUser||!currentUser.id||currentUser.id==='demo-user'){
            showToast('دي بيانات عرض. سجّل دخول كأخصائي عشان تحفظ أو تعتمد التقرير.','info');
            return false;
        }
        if(typeof sb!=='undefined'&&sb&&sb.auth&&sb.auth.getSession){
            const r=await sb.auth.getSession();
            const se=r&&r.data&&r.data.session;
            if(!se||!se.user){showToast('محتاج تسجيل دخول ساري عشان تحفظ أو تعتمد التقرير.','info');return false}
        }
        return true;
    }catch(e){showToast('مش قادر أتحقق من تسجيل الدخول دلوقتي. جرّب تاني.','error');return false}
}
// ✅ جلسة العرض (demo) أو الجلسة اللي لسه ما وصلتش للسيرفر معرّفها محلي (demo-/local-)، مش UUID.
//    save_report_draft و finalize_report بياخدوا p_session_id uuid، فبنحوّل المعرّف قبل أي نداء.
//    الجلسة المحلية بتترفع الأول وناخد معرّفها الحقيقي، عشان الاعتماد يشتغل من دوسة واحدة.
function isServerSessionId(v){return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(String(v==null?'':v).trim())}
function findLocalSession(id){try{return (typeof sessions!=='undefined'&&Array.isArray(sessions))?sessions.find(function(x){return x&&String(x.id)===String(id)})||null:null}catch(e){return null}}
var NO_SERVER_SESSION_MSG='التقرير ده مش مربوط بجلسة محفوظة على السيرفر (بيانات عرض). اعمل جلسة جديدة بحسابك عشان تحفظ أو تعتمد.';
async function ensureServerSessionId(){
    if(typeof currentUser==='undefined'||!currentUser||!currentUser.id||currentUser.id==='demo-user')return null;
    if(isServerSessionId(lastReportSessionId))return lastReportSessionId;
    var local=findLocalSession(lastReportSessionId);
    if(!local)return null;
    var row=await submitSessionRecord(local);
    if(!row||!isServerSessionId(row.id))throw new Error('السيرفر مارجّعش رقم الجلسة');
    local.id=row.id;
    if(Number.isFinite(Number(row.independent_pct)))local.independent_pct=Number(row.independent_pct);
    local.mastery_met=!!row.mastery_met;
    lastReportSessionId=row.id;
    try{sessionStorage.setItem('rafeeq_last_report',String(row.id))}catch(e){}
    // الجلسة بقت على السيرفر — نشيل نسختها المنتظرة عشان ما تتسجلش مرتين
    try{
        var pending=await getPendingSessions();
        for(var i=0;i<pending.length;i++){
            var p=pending[i];
            if(p&&String(p.child_id)===String(local.child_id)&&String(p.created_at)===String(local.created_at))await clearPendingSession(p.id);
        }
    }catch(e){}
    try{await loadSessions()}catch(e){}
    return row.id;
}
// ✅ التقرير المعتمد ما بيتغيرش: السيرفر بيرفض أي كتابة عليه ('Final report is immutable').
//    فبنقرا الحالة الأول، ولو معتمد بنحفظ اللي الأخصائي كتبه كمسودة تعديل على الجهاز بدل ما نضيّعه.
function reportAmendmentKey(sid){return 'rafeeq_report_amendment:'+String(sid)}
function saveLocalAmendment(sid,content,clientId){try{localStorage.setItem(reportAmendmentKey(sid),JSON.stringify({content:content,clientId:clientId||null,savedAt:new Date().toISOString()}))}catch(e){}}
function clearLocalAmendment(sid){try{localStorage.removeItem(reportAmendmentKey(sid))}catch(e){}}
// ✅ رقم التعديل (client_id) بيتولّد أول ما الأخصائي يبدأ التعديل ويفضل مع المسودة على الجهاز،
//    فأي إعادة محاولة بعد نت مقطوع بترجع نفس السجل على السيرفر بدل ما تكتب واحد تاني.
function reportAmendCidKey(sid){return 'rafeeq_report_amend_cid:'+String(sid)}
function reportAmendClientId(sid){
    try{
        var k=reportAmendCidKey(sid),v=localStorage.getItem(k);
        if(v)return v;
        var cid=(window.crypto&&typeof crypto.randomUUID==='function')?crypto.randomUUID():'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g,function(c){var r=Math.random()*16|0,x=c==='x'?r:(r&0x3|0x8);return x.toString(16)});
        localStorage.setItem(k,cid);
        return cid;
    }catch(e){return null}
}
function clearReportAmendClientId(sid){try{localStorage.removeItem(reportAmendCidKey(sid))}catch(e){}}
// رسايل السيرفر بتتقال زي ما هي، بس بالعربي وبنفس المعنى — مش بتتحول لجملة عامة.
function amendErrorAr(msg){
    var m=String(msg||'');
    if(/Only a signed report can be amended/i.test(m))return 'التعديل بيتم على نسخة موقعة بس — التقرير ده لسه ما اتوقعش';
    if(/Report belongs to another therapist/i.test(m))return 'التقرير ده لأخصائي تاني — مش من حقك تعدله';
    if(/An amendment needs text/i.test(m))return 'التعديل محتاج نص — اكتب اللي اتغير';
    if(/Report not found/i.test(m))return 'التقرير مش موجود على السيرفر';
    return m;
}
function amendmentBodyText(c){
    c=c||collectReportContent();
    var parts=[];
    [['s','S'],['o','O'],['a','A'],['p','P']].forEach(function(kv){
        var t=String(c[kv[0]]||'').replace(/\r/g,'').replace(/[ \t]+\n/g,'\n').replace(/\n{3,}/g,'\n\n').trim();
        if(t)parts.push(kv[1]+':\n'+t);
    });
    return parts.join('\n\n').slice(0,8000);
}
async function reportAmendmentsFor(reportId){
    try{
        if(typeof sb==='undefined'||!sb||!reportId)return [];
        var r=await sb.from('report_amendments').select('*').eq('report_id',reportId).order('created_at');
        if(r&&r.error)throw r.error;
        return (r&&Array.isArray(r.data))?r.data:[];
    }catch(e){return []}
}
function renderReportAmendments(rows,row){
    try{
        var view=document.getElementById('view-report');if(!view)return;
        var old=document.getElementById('report-amendments');if(old)old.remove();
        if(!rows||!rows.length)return;
        var baseN=Number((row&&(row.version||row.revision||row.report_version))||1);
        var box=document.createElement('div');
        box.id='report-amendments';
        box.style.cssText='background:#FFFBEB;border:1px solid #FCD34D;border-radius:12px;padding:12px;margin:12px 0;font-size:.82rem;line-height:1.9';
        var h='<div style="font-weight:800;color:#92400E;margin-bottom:6px">تعديلات على النسخة الموقعة — منفصلة عن النص الأصلي</div>';
        rows.forEach(function(a){
            var when='';
            try{if(a.created_at)when=toArabicDigits(new Date(a.created_at).toLocaleString('ar-EG',{day:'numeric',month:'long',year:'numeric',hour:'2-digit',minute:'2-digit'}))}catch(e){}
            var who=(a.author_name||a.author||a.created_by||a.therapist_name||'—');
            var vN=Number(a.amends_version_no||baseN||1);
            var body=(a.body!=null?a.body:(a.text!=null?a.text:(a.content!=null?a.content:'')));
            h+='<div style="border-top:1px solid #FDE68A;padding-top:8px;margin-top:8px">'+
               '<div style="font-weight:700;color:#92400E">يعدّل النسخة الموقّعة رقم '+toArabicDigits(vN)+' — '+escTxt(who)+(when?' — '+escTxt(when):'')+'</div>'+
               '<div style="white-space:pre-wrap;margin-top:4px;color:#1F2937">'+escTxt(String(body))+'</div>'+
               '</div>';
        });
        box.innerHTML=h;
        var anchor=view.querySelector('.rp-actions');
        if(anchor&&anchor.parentNode)anchor.parentNode.insertBefore(box,anchor);else view.appendChild(box);
    }catch(e){}
}
async function loadReportAmendments(sid,row){
    try{
        var r=row||await reportRowFor(sid);
        if(!r||!r.id)return [];
        var rows=await reportAmendmentsFor(r.id);
        renderReportAmendments(rows,r);
        return rows;
    }catch(e){return []}
}
// الكتابة: التعديل بيروح للسيرفر الأول؛ النسخة المحلية بقت انتظار مش مقصد.
async function submitReportAmendment(sid,row){
    if(!row||!row.id)return false;
    var content=collectReportContent();
    var body=amendmentBodyText(content);
    if(!body||!body.trim()){showToast('مفيش نص للتعديل — اكتب اللي اتغير الأول','info');return false}
    var cid=reportAmendClientId(sid);
    if(!cid){showToast('تعذر تجهيز رقم التعديل على الجهاز','error');return false}
    saveLocalAmendment(sid,content,cid);
    var res=null;
    try{res=await sb.rpc('add_report_amendment',{p_report_id:row.id,p_body:body,p_client_id:cid})}catch(e){res={error:e}}
    if(res&&res.error){
        showToast('التعديل ما وصلش للسيرفر: '+amendErrorAr(res.error.message||'')+' — محفوظ على الجهاز وتقدر تبعته تاني','error');
        showReportApproval(row,sid);
        return false;
    }
    clearLocalAmendment(sid);clearReportAmendClientId(sid);
    await loadReportAmendments(sid,row);
    showReportApproval(row,sid);
    showToast('✅ التعديل اتسجل على التقرير المعتمد','success');
    return true;
}
window.retryReportAmendment=async function(){
    try{
        var sid=lastReportSessionId;
        if(!sid)return showToast('مفيش تقرير مفتوح','info');
        var row=await reportRowFor(sid);
        if(!row)return showToast('مش لاقي التقرير على السيرفر','error');
        await submitReportAmendment(sid,row);
    }catch(e){showToast('تعذر إرسال التعديل: '+(e.message||''),'error')}
};
function localAmendment(sid){try{var v=localStorage.getItem(reportAmendmentKey(sid));return v?JSON.parse(v):null}catch(e){return null}}
async function reportRowFor(sid){
    try{
        if(typeof sb==='undefined'||!sb||!sid)return null;
        var r=await sb.from('reports').select('id,status,signed_by,finalized_at,updated_at').eq('session_id',sid).maybeSingle();
        return (r&&!r.error)?r.data:null;
    }catch(e){return null}
}
function showReportApproval(row,sid){
    try{
        var view=document.getElementById('view-report');if(!view)return;
        var old=document.getElementById('report-approval-banner');if(old)old.remove();
        if(!row||row.status!=='final')return;
        var am=localAmendment(sid),when='';
        try{if(row.finalized_at)when=toArabicDigits(new Date(row.finalized_at).toLocaleString('ar-EG',{day:'numeric',month:'long',year:'numeric',hour:'2-digit',minute:'2-digit'}))}catch(e){}
        var d=document.createElement('div');
        d.id='report-approval-banner';
        d.style.cssText='background:#ECFDF5;border:1px solid #6EE7B7;color:#065F46;border-radius:12px;padding:10px 12px;font-size:.82rem;line-height:1.8;margin:10px 0';
        d.innerHTML='<strong>✅ التقرير ده معتمد.</strong> وقّعه '+escTxt(row.signed_by||'—')+(when?' في '+escTxt(when):'')+'. النسخة الموقعة ما بتتعدلش — أي تعديل بيتسجل تحتها كتعديل منفصل باسم صاحبه وتاريخه.'+
            (am?'<div style="margin-top:6px;display:flex;gap:6px;flex-wrap:wrap"><button class="btn btn-outline btn-sm" data-onclick="restoreReportAmendment()">استرجاع التعديلات المحفوظة</button><button class="btn btn-outline btn-sm" data-onclick="retryReportAmendment()">إرسال التعديل المحفوظ</button></div>':'');
        var anchor=view.querySelector('.rp-actions');
        if(anchor&&anchor.parentNode)anchor.parentNode.insertBefore(d,anchor);else view.appendChild(d);
        loadReportAmendments(sid,row);
    }catch(e){}
}
window.restoreReportAmendment=function(){
    try{
        var am=localAmendment(lastReportSessionId);
        if(!am||!am.content)return showToast('مفيش تعديلات محفوظة على الجهاز','info');
        ['s','o','a','p'].forEach(function(k){var el=document.getElementById('rep-'+k);if(el&&am.content[k]!=null)el.innerText=am.content[k]});
        showToast('✅ رجّعت التعديلات المحفوظة','success');
    }catch(e){showToast('تعذر الاسترجاع','error')}
};

async function saveReportDraft(){
    if(!(await reportSaveGuard()))return;
    if(!lastReportSessionId)return showToast('لا توجد جلسة مرتبطة بهذا التقرير','error');
    var sid;
    try{sid=await ensureServerSessionId()}catch(e){return showToast('تعذر تجهيز الجلسة للحفظ: '+(e.message||''),'error')}
    if(!sid)return showToast(NO_SERVER_SESSION_MSG,'info');
    var row=await reportRowFor(sid);
    if(row&&row.status==='final'){
        return submitReportAmendment(sid,row);
    }
    try{
        const {error}=await sb.rpc('save_report_draft',{p_session_id:sid,p_content:collectReportContent()});
        if(error)throw error;
        showToast('✅ تم حفظ مسودة التقرير','success');
    }catch(e){showToast('تعذر حفظ المسودة: '+(e.message||''),'error')}
}
async function finalizeReport(){
    if(!(await reportSaveGuard()))return;
    if(!lastReportSessionId)return showToast('لا توجد جلسة مرتبطة بهذا التقرير','error');
    const signature=stripTags(document.getElementById('report-signature')?.value||'').trim().slice(0,120);
    if(signature.length<2)return showToast('اكتب اسم التوقيع أولاً','error');
    if(!confirm('تأكيد اعتماد التقرير؟ لن يمكن تعديله بعد الاعتماد.'))return;
    var sid;
    try{sid=await ensureServerSessionId()}catch(e){return showToast('تعذر تجهيز الجلسة للاعتماد: '+(e.message||''),'error')}
    if(!sid)return showToast(NO_SERVER_SESSION_MSG,'info');
    var existing=await reportRowFor(sid);
    if(existing&&existing.status==='final'){
        return submitReportAmendment(sid,existing);
    }
    try{
        // الاعتماد محتاج مسودة موجودة. لو مفيش، بنحفظها هنا — عشان الزرار يشتغل من دوسة واحدة.
        var res=await sb.rpc('finalize_report',{p_session_id:sid,p_signature:signature});
        if(res.error&&/draft report not found/i.test(String(res.error.message||''))){
            var draft=await sb.rpc('save_report_draft',{p_session_id:sid,p_content:collectReportContent()});
            if(draft.error)throw draft.error;
            res=await sb.rpc('finalize_report',{p_session_id:sid,p_signature:signature});
        }
        if(res.error)throw res.error;
        showReportApproval(res.data,sid);
        showToast('✅ تم اعتماد التقرير','success');
    }catch(e){showToast('تعذر الاعتماد: '+(e.message||''),'error')}
}

/* ===== مستند مطبوع: موافقة ولي الأمر + ملف الطفل ===== */
var CONSENT_STATEMENTS=[
 'أوافق على استخدام بيانات الطفل لأغراض علاجية فقط',
 'أفهم أن التطبيق أداة مساعدة وليس بديلاً عن التقييم الطبي',
 'أوافق على الاحتفاظ بالتسجيلات الصوتية على الجهاز لمدة 30 يوماً كحد أقصى، وتُحذف تلقائياً بعدها',
 'يحق لي سحب الموافقة في أي وقت'
];
function printDocOpen(html,filename,title){
    closePrintDoc();
    var d=document.createElement('div');
    d.id='print-doc-root';
    d.style.cssText='position:fixed;inset:0;background:#fff;z-index:99999;overflow:auto;padding:24px 16px;direction:rtl;color:#1E293B';
    d.innerHTML='<div id="print-doc-inner" style="max-width:760px;margin:0 auto;font-size:.9rem;line-height:1.95">'+html+'</div>'+
      '<div id="print-doc-actions" style="position:sticky;bottom:0;background:#fff;border-top:1px solid #E2E8F0;padding:10px 0;display:flex;gap:8px;justify-content:center;max-width:760px;margin:0 auto">'+
      '<button class="btn btn-primary" data-onclick="savePrintDocPDF()">حفظ PDF</button>'+
      '<button class="btn btn-outline" data-onclick="window.print()">طباعة</button>'+
      '<button class="btn btn-outline" data-onclick="closePrintDoc()">إغلاق</button></div>';
    d.setAttribute('data-doc-name',filename);
    d.setAttribute('data-doc-title',title||'');
    document.body.appendChild(d);
    window.__printDocName=filename;
    return d;
}
window.closePrintDoc=function(){var d=document.getElementById('print-doc-root');if(d)d.remove()};
window.savePrintDocPDF=function(){
    var inner=document.getElementById('print-doc-inner');
    if(!inner)return;
    if(typeof html2pdf==='undefined')return showToast('مكتبة PDF مش محملة','error');
    html2pdf().set({margin:10,filename:(window.__printDocName||'rafeeq.pdf'),html2canvas:{scale:2,useCORS:true},jsPDF:{unit:'mm',format:'a4',orientation:'portrait'}}).from(inner).save();
};
function docHeader(title,sub){
    return '<div style="text-align:center;border-bottom:2px solid #0F766E;padding-bottom:10px;margin-bottom:16px">'+
      '<div style="font-size:1.15rem;font-weight:800;color:#0F766E">'+escTxt(title)+'</div>'+
      (sub?'<div style="font-size:.78rem;color:#64748B;margin-top:2px">'+escTxt(sub)+'</div>':'')+'</div>';
}
function docRow(k,v){return '<div style="display:flex;justify-content:space-between;gap:12px;padding:5px 0;border-bottom:1px solid #E2E8F0"><span style="color:#475569">'+escTxt(k)+'</span><strong style="text-align:left">'+escTxt(String(v==null?'—':v))+'</strong></div>'}
function arDateFull(d){
    try{return toArabicDigits(new Date(d).toLocaleString('ar-EG',{day:'numeric',month:'long',year:'numeric',hour:'2-digit',minute:'2-digit'}))}catch(e){return '—'}
}
function therapistDisplayName(){
    try{
        if(typeof currentUser!=='undefined'&&currentUser){
            var n=(currentUser.user_metadata&&currentUser.user_metadata.name)||(typeof userProfile!=='undefined'&&userProfile&&userProfile.name)||'';
            if(n)return String(n);
            if(currentUser.email)return String(currentUser.email).split('@')[0];
        }
    }catch(e){}
    return '—';
}
// ✅ موافقة ولي الأمر: بتتطبع من سجل الموافقة اللي على السيرفر. لو مفيش سجل، مش بنطبع إقرار مش مسجل.
async function openConsentPrint(kidId){
    try{
        var kid=(typeof kids!=='undefined'&&Array.isArray(kids))?kids.find(function(k){return String(k.id)===String(kidId)}):null;
        if(!kid)return showToast('الطفل مش موجود في القائمة','error');
        if(typeof sb==='undefined'||!sb)return showToast('محتاج تسجيل دخول عشان تطبع الموافقة','info');
        var r=await sb.from('consent_records').select('*').eq('child_id',kidId).order('signed_at',{ascending:false}).limit(1);
        var rec=(r&&r.data&&r.data[0])||null;
        if(!rec){
            return showToast('مفيش سجل موافقة محفوظ على السيرفر للطفل ده — مش هنطبع إقرار مش مسجل','error');
        }
        var signed=rec.signed_at?arDateFull(rec.signed_at):'—';
        var html=docHeader('إقرار موافقة ولي أمر الطفل','نسخة مطبوعة من سجل الموافقة الإلكتروني — رفيق')+
          '<div style="margin-bottom:12px">'+
            docRow('اسم الطفل',kid.name||'—')+
            docRow('العمر',(kid.age||'—')+' سنة')+
            docRow('التشخيص',kid.diagnosis||'غير مسجّل')+
            docRow('هدف الخطة',kid.current_goal||'غير مسجّل')+
            docRow('الأخصائي المسؤول',therapistDisplayName())+
            docRow('تاريخ الموافقة',signed)+
            docRow('نسخة الإقرار',rec.version||'v1.0')+
            docRow('طريقة الموافقة',rec.method==='in_app_checkbox'?'إقرار داخل التطبيق (مربع موافقة)':(rec.method||'—'))+
          '</div>'+
          '<div style="margin:14px 0 10px;font-weight:800">أقر أنا ولي أمر الطفل بما يلي:</div>'+
          '<ol style="padding-inline-start:20px;margin:0 0 16px">'+CONSENT_STATEMENTS.map(function(t){return '<li style="margin-bottom:6px">'+escTxt(t)+'</li>'}).join('')+'</ol>'+
          (rec.withdrawn_at?'<div style="background:#FEF2F2;border:1px solid #FCA5A5;color:#991B1B;border-radius:10px;padding:10px;margin-bottom:12px"><strong>الموافقة مسحوبة</strong> بتاريخ '+escTxt(arDateFull(rec.withdrawn_at))+'</div>':'')+
          '<div style="display:flex;gap:24px;margin-top:28px">'+
            '<div style="flex:1"><div style="border-top:1px solid #94A3B8;padding-top:6px;font-size:.8rem;color:#475569">توقيع ولي الأمر</div></div>'+
            '<div style="flex:1"><div style="border-top:1px solid #94A3B8;padding-top:6px;font-size:.8rem;color:#475569">توقيع الأخصائي</div></div>'+
          '</div>'+
          '<div style="margin-top:18px;font-size:.72rem;color:#64748B;border-top:1px solid #E2E8F0;padding-top:8px">'+
            'اتسجلت الموافقة إلكترونياً على السيرفر في '+escTxt(signed)+'. المستند ده نسخة مطبوعة من السجل، ومش بيمسح ولا بيعدّل السجل الأصلي.'+
          '</div>';
        printDocOpen(html,'Rafeeq_Consent_'+String(kid.name||'child')+'.pdf','موافقة ولي الأمر');
    }catch(e){showToast('تعذر تجهيز الموافقة: '+(e.message||''),'error')}
}
// ✅ ملف الطفل: جلساته وتقاريره الموقعة بالترتيب، في مستند يتقرأ من غير التطبيق.
async function openChildFileExport(kidId){
    try{
        var kid=(typeof kids!=='undefined'&&Array.isArray(kids))?kids.find(function(k){return String(k.id)===String(kidId)}):null;
        if(!kid)return showToast('الطفل مش موجود في القائمة','error');
        var mine=((typeof sessions!=='undefined'&&Array.isArray(sessions))?sessions:[]).filter(function(x){return x&&String(x.child_id)===String(kidId)});
        mine.sort(function(a,b){return new Date(a.created_at||a.completed_at||0)-new Date(b.created_at||b.completed_at||0)});
        var reps=[],amends=[];
        if(typeof sb!=='undefined'&&sb){
            try{var rr=await sb.from('reports').select('*').eq('child_id',kidId).order('created_at');reps=(rr&&rr.data)||[]}catch(e){}
            if(reps.length){
                try{
                    var ids=reps.map(function(x){return x.id});
                    var aa=await sb.from('report_amendments').select('*').in('report_id',ids).order('created_at');
                    amends=(aa&&aa.data)||[];
                }catch(e){}
            }
        }
        if(!mine.length&&!reps.length)return showToast('مفيش جلسات ولا تقارير لهذا الطفل بعد','info');
        var h=docHeader('ملف الطفل — '+String(kid.name||''),'نسخة كاملة من جلسات الطفل وتقاريره — رفيق')+
          '<div style="margin-bottom:14px">'+
            docRow('اسم الطفل',kid.name||'—')+
            docRow('العمر',(kid.age||'—')+' سنة')+
            docRow('التشخيص',kid.diagnosis||'غير مسجّل')+
            docRow('هدف الخطة',kid.current_goal||'غير مسجّل')+
            docRow('الأخصائي',therapistDisplayName())+
            docRow('تاريخ إصدار الملف',arDateFull(new Date()))+
            docRow('عدد الجلسات',toArabicDigits(mine.length))+
            docRow('عدد التقارير المعتمدة',toArabicDigits(reps.filter(function(x){return x.status==='final'}).length))+
          '</div>';
        // الجلسات
        h+='<div style="font-weight:800;margin:16px 0 8px;color:#0F766E">الجلسات بالترتيب</div>';
        if(!mine.length){h+='<p style="color:#64748B">مفيش جلسات مسجلة.</p>'}
        else{
            h+='<table style="width:100%;border-collapse:collapse;font-size:.78rem"><thead><tr style="background:#F1F5F9">'+
               ['التاريخ','الهدف','المحاولات','صح مستقل','صح بمساعدة','خطأ','المدة'].map(function(t){return '<th style="padding:6px;border:1px solid #E2E8F0;text-align:right">'+t+'</th>'}).join('')+
               '</tr></thead><tbody>';
            mine.forEach(function(x){
                var sp=(typeof splitOfRow==='function')?splitOfRow(x):{total:Number(x.total_attempts)||0,ind:Number(x.independent_count)||0,assisted:null,error:null,notInd:0};
                var lvl=(typeof levelLabel==='function')?levelLabel(x.target_position||x.position||''):(x.target_position||'');
                var when='—';try{when=x.created_at?toArabicDigits(new Date(x.created_at).toLocaleDateString('ar-EG',{day:'numeric',month:'long',year:'numeric'})):'—'}catch(e){}
                var cells=[when,'/'+(x.target_sound||'—')+'/ — '+(lvl||'—'),toArabicDigits(sp.total),toArabicDigits(sp.ind),
                    sp.assisted==null?toArabicDigits(sp.notInd||0)+' (مجمّع)':toArabicDigits(sp.assisted),
                    sp.error==null?'—':toArabicDigits(sp.error),
                    (typeof durationAr==='function'?durationAr(x.actual_duration_sec||0):'—')];
                h+='<tr>'+cells.map(function(c){return '<td style="padding:6px;border:1px solid #E2E8F0">'+escTxt(String(c))+'</td>'}).join('')+'</tr>';
            });
            h+='</tbody></table>';
        }
        // التقارير
        h+='<div style="font-weight:800;margin:18px 0 8px;color:#0F766E">التقارير المعتمدة</div>';
        var finals=reps.filter(function(x){return x.status==='final'});
        if(!finals.length){h+='<p style="color:#64748B">مفيش تقارير معتمدة.</p>'}
        else{
            finals.forEach(function(rp,i){
                var c=rp.content||{};
                h+='<div style="border:1px solid #E2E8F0;border-radius:10px;padding:12px;margin-bottom:12px;page-break-inside:avoid">'+
                   '<div style="font-weight:800;margin-bottom:6px">تقرير '+(i+1)+' — '+escTxt(rp.signed_by||'—')+' — '+escTxt(arDateFull(rp.finalized_at||rp.created_at))+'</div>'+
                   [['S','الملاحظات',c.s],['O','البيانات',c.o],['A','التقييم',c.a],['P','الخطة',c.p]].map(function(kv){
                       return '<div style="margin-top:8px"><strong>'+kv[0]+' — '+kv[1]+'</strong><div style="white-space:pre-wrap;font-size:.82rem;color:#334155;margin-top:2px">'+escTxt(String(kv[2]||'—'))+'</div></div>';
                   }).join('');
                var myAm=amends.filter(function(a){return String(a.report_id)===String(rp.id)});
                if(myAm.length){
                    h+='<div style="margin-top:10px;background:#FFFBEB;border:1px solid #FCD34D;border-radius:8px;padding:8px">'+
                       '<div style="font-weight:800;color:#92400E;margin-bottom:4px">تعديلات على النسخة الموقعة</div>'+
                       myAm.map(function(a){
                           return '<div style="border-top:1px solid #FDE68A;padding-top:6px;margin-top:6px">'+
                             '<div style="font-weight:700;color:#92400E;font-size:.78rem">يعدّل النسخة الموقّعة رقم '+toArabicDigits(Number(a.amends_version_no||1))+' — '+escTxt(a.author_name||'—')+' — '+escTxt(arDateFull(a.created_at))+'</div>'+
                             '<div style="white-space:pre-wrap;font-size:.78rem;margin-top:2px">'+escTxt(String(a.body||''))+'</div></div>';
                       }).join('')+'</div>';
                }
                h+='</div>';
            });
        }
        h+='<div style="margin-top:16px;font-size:.72rem;color:#64748B;border-top:1px solid #E2E8F0;padding-top:8px">'+
           'الملف ده مستخرج من بيانات الطفل في رفيق بتاريخ '+escTxt(arDateFull(new Date()))+'. الأرقام بتقيس الأداء داخل تمارين التطبيق فقط، ومش تشخيص.'+
           '</div>';
        printDocOpen(h,'Rafeeq_ChildFile_'+String(kid.name||'child')+'.pdf','ملف الطفل');
    }catch(e){showToast('تعذر تجهيز ملف الطفل: '+(e.message||''),'error')}
}

function sendReportWhatsApp(){window.open(`https://wa.me/?text=${encodeURIComponent(document.getElementById('wa-textarea').value)}`,'_blank')}

// ============ VOICE ANALYSIS ============
function startVoiceAnalysis(){
    if(!('webkitSpeechRecognition'in window)&&!('SpeechRecognition'in window))return notifyVoiceUnsupported();
    const trial=currentSession.trials[currentSession.index];
    if(!trial)return;
    const target=trial.w;
    const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
    recognition=new SR();
    recognition.lang='ar-EG';
    showToast('🎤 استمع...','info');
    recognition.onresult=e=>{
        try{recognition.stop()}catch(err){}
        const r=e.results[0][0];
        const spoken=String(r.transcript||'').trim();
        const score=Math.round(calcSim(spoken,target)*100);
        // تقدير آلي غير معتمد: لا يمنح مستوى تلميح ولا يُسجّل كدرجة سريرية.
        trial.asr_raw=spoken.slice(0,200);
        trial.asr_estimate=score;
        trial.asr_confidence=typeof r.confidence==='number'?Math.round(r.confidence*100):null;
        showSpeechResult(spoken,score,target);
    };
    recognition.onerror=()=>showToast('تعذر','error');
    recognition.start();
}
function calcSim(a,b){const n=s=>s.replace(/[أإآ]/g,'ا').replace(/ة/g,'ه').replace(/ى/g,'ي').replace(/[\u064B-\u065F]/g,'').replace(/\s+/g,' ').trim();const A=n(a),B=n(b);if(A===B)return 1;if(!A.length||!B.length)return 0;const m=[];for(let i=0;i<=B.length;i++)m[i]=[i];for(let j=0;j<=A.length;j++)m[0][j]=j;for(let i=1;i<=B.length;i++)for(let j=1;j<=A.length;j++)m[i][j]=B[i-1]===A[j-1]?m[i-1][j-1]:Math.min(m[i-1][j-1]+1,m[i][j-1]+1,m[i-1][j]+1);return 1-m[B.length][A.length]/Math.max(A.length,B.length);}
function escTxt(s){return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#039;')}
function showSpeechResult(spoken,score,target){
    const o=document.getElementById('speech-result-modal');if(o)o.remove();
    const m=document.createElement('div');
    m.id='speech-result-modal';m.className='modal-overlay active';m.style.zIndex='200';
    m.innerHTML=`<div class="modal-content" style="text-align:center;max-width:400px">
        <div style="font-size:2.2rem;color:var(--primary)"><i class="fa-solid fa-microphone-lines"></i></div>
        <h3 style="margin:6px 0">مطابقة نص تقريبية</h3>
        <div style="font-size:.78rem;font-weight:800;color:#92400E;margin-bottom:4px">مش تقييم لنطق الطفل</div>
        <div style="background:#FEF9C3;padding:12px;border-radius:12px;margin:10px 0;text-align:right;font-size:0.85rem;line-height:1.7">
            <div>النص المسموع: <strong>${escTxt(spoken)||'—'}</strong></div>
            <div>الكلمة المستهدفة: <strong>${escTxt(target)}</strong></div>
            <div>نسبة تطابق النص: ${Number.isFinite(Number(score))?toArabicDigits(Math.round(Number(score))):'—'}% — <strong>مش درجة نطق ومش بتتحفظ في التقرير</strong></div>
        </div>
        <p style="font-size:0.78rem;color:var(--text-muted);margin:0 0 12px">ده مجرد مطابقة بين نص اتعرف عليه آلياً والكلمة المستهدفة. التعرف مش معاير للهجة ولا للضوضاء، ومش بيقيس مخارج الحروف. اسمع الطفل بنفسك وحدد التلميح اللي تشوفه صح — والقرار قرارك.</p>
        <div style="display:flex;gap:8px;flex-wrap:wrap">
            <button class="btn btn-secondary" data-onclick="confirmAsrPrompt('independent')">سجّل: مستقل</button>
            <button class="btn btn-outline" data-onclick="confirmAsrPrompt('visual')">بصري</button>
            <button class="btn btn-outline" data-onclick="confirmAsrPrompt('full')">كامل</button>
            <button class="btn btn-ghost" data-onclick="document.getElementById('speech-result-modal')?.remove()">إلغاء</button>
        </div>
    </div>`;
    document.body.appendChild(m);
}
function confirmAsrPrompt(p){document.getElementById('speech-result-modal')?.remove();handlePrompt(p)}

// ============ FOCUS / CLINIC ============
function toggleFocusMode(){isFocusMode=!isFocusMode;const h=document.querySelector('.app-header'),n=document.querySelector('.bottom-nav'),b=document.getElementById('focus-btn');if(isFocusMode){h.style.display='none';n.style.display='none';b.innerHTML='<i class="fa-solid fa-compress"></i> إلغاء';b.style.background='var(--primary)';b.style.color='#fff'}else{h.style.display='flex';n.style.display='flex';b.innerHTML='<i class="fa-solid fa-expand"></i> تركيز';b.style.background='#fff';b.style.color='var(--primary)'}}
function toggleClinicMode(){isClinicModeActive=!isClinicModeActive;const s=document.getElementById('clinic-mode-screen');if(isClinicModeActive){s.classList.remove('hidden');updateClinicDisplay()}else s.classList.add('hidden')}
function updateClinicDisplay(){if(!isClinicModeActive)return;const t=currentSession.trials[currentSession.index];if(!t)return;document.getElementById('clinic-image').innerHTML=`<img src="${(typeof wordImageSrc==='function'?wordImageSrc(t.w,t.e):getTwemojiUrl(t.e||'🔤'))}" style="width:60%;height:60%;object-fit:contain">`;document.getElementById('clinic-word').innerText=t.w;document.getElementById('clinic-progress').innerText=`${currentSession.index+1} / ${currentSession.trials.length}`}
function clinicPrompt(l){handlePrompt(l);setTimeout(()=>updateClinicDisplay(),100)}

// ============ VOICE COMMANDS ============
function toggleVoiceCommands(){
    const btn=document.getElementById('voice-cmd-btn'),status=document.getElementById('voice-cmd-status');
    if(isVoiceCmdActive){if(voiceCmdRecognition)voiceCmdRecognition.stop();isVoiceCmdActive=false;btn.innerHTML='<i class="fa-solid fa-microphone-lines"></i> تفعيل الأوامر الصوتية';btn.style.background='#f5f3ff';btn.style.color='var(--purple)';status.classList.add('hidden');showToast('تم الإيقاف','info');return}
    if(!('webkitSpeechRecognition'in window)&&!('SpeechRecognition'in window))return notifyVoiceUnsupported();
    const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
    voiceCmdRecognition=new SR();
    voiceCmdRecognition.lang='ar-EG';voiceCmdRecognition.continuous=true;voiceCmdRecognition.interimResults=false;
    voiceCmdRecognition.onresult=e=>{const last=e.results.length-1;const cmd=e.results[last][0].transcript.trim();if(cmd.includes('مستقل')||cmd.includes('لوحده'))handlePrompt('independent');else if(cmd.includes('بصري')||cmd.includes('تلميح')||cmd.includes('شاور'))handlePrompt('visual');else if(cmd.includes('لفظي')||cmd.includes('قول'))handlePrompt('verbal');else if(cmd.includes('لمسي')||cmd.includes('لمس'))handlePrompt('tactile');else if(cmd.includes('كامل')||cmd.includes('ساعد'))handlePrompt('full');else if(cmd.includes('غلط')||cmd.includes('حاول')||cmd.includes('تاني'))handlePrompt('wrong')};
    voiceCmdRecognition.onerror=e=>{if(e.error==='not-allowed'){showToast('اسمح بالمايك','error');toggleVoiceCommands()}};
    voiceCmdRecognition.onend=()=>{if(isVoiceCmdActive)try{voiceCmdRecognition.start()}catch(e){}};
    voiceCmdRecognition.start();
    isVoiceCmdActive=true;
    btn.innerHTML='<i class="fa-solid fa-stop-circle"></i> إيقاف الأوامر';
    btn.style.background='var(--purple)';btn.style.color='#fff';
    status.classList.remove('hidden');
    showToast('🎤 استمع: مستقل/بصري/لفظي/كامل','success');
}

// ============ KEYBOARD ============
document.addEventListener('keydown',e=>{
    const g=document.getElementById('session-game');
    if(!g||g.classList.contains('hidden'))return;
    if(['ArrowRight','ArrowLeft','ArrowUp','ArrowDown',' '].includes(e.key))e.preventDefault();
    switch(e.key){case 'ArrowRight':case ' ':case 'PageDown':handlePrompt('independent');break;case 'ArrowLeft':case 'PageUp':handlePrompt('visual');break;case 'ArrowUp':handlePrompt('verbal');break;case 'ArrowDown':handlePrompt('tactile');break;case 'Enter':handlePrompt('full');break;case 'Backspace':handlePrompt('wrong');break;}
});

// ============ FLUENCY ============
// عدّ وصفي محلي: نوع اللاتدفق + عدد المقاطع، عشان يبقى فيه نسبة وصفية بدل رقم خام.
var fluencyTypes={repeat:0,prolong:0,block:0,other:0},syllableCount=0;
function updateFluencyDisplay(){
    const c=document.getElementById('dysfluency-count');if(c)c.innerText=dysfluencyCount;
    const sc=document.getElementById('syllable-count');if(sc)sc.innerText=syllableCount;
    const p=document.getElementById('ss-percent');if(p)p.innerText=syllableCount>0?(Math.round(dysfluencyCount/syllableCount*1000)/10)+'%':'—';
    const t=document.getElementById('fluency-types');
    if(t){const labels={repeat:'تكرار',prolong:'إطالة',block:'توقف',other:'تاني'};
        t.innerHTML=Object.keys(fluencyTypes).filter(function(k){return fluencyTypes[k]>0}).map(function(k){return '<span style="background:#ede9fe;color:#5b21b6;padding:2px 8px;border-radius:8px;font-size:.72rem;font-weight:700">'+labels[k]+': '+fluencyTypes[k]+'</span>'}).join(' ')||'<span style="font-size:.75rem;color:var(--text-muted)">لسه مفيش أنواع مسجّلة</span>';}
}
function recordDysfluencyType(t){
    if(!(t in fluencyTypes))t='other';
    fluencyTypes[t]++;dysfluencyCount++;
    updateFluencyDisplay();playSound('fail');
}
function recordDysfluency(){recordDysfluencyType('other')}
function addSyllables(n){syllableCount+=Math.max(1,parseInt(n,10)||1);updateFluencyDisplay()}
function resetDysfluency(){dysfluencyCount=0;fluencyTypes={repeat:0,prolong:0,block:0,other:0};syllableCount=0;updateFluencyDisplay()}
function toggleSpeechTimer(){const b=document.getElementById('timer-start-btn');if(isSpeechTimerRunning){clearInterval(speechTimerInterval);isSpeechTimerRunning=false;b.innerText='استئناف'}else{speechTimerInterval=setInterval(()=>{speechTimerSeconds++;const m=String(Math.floor(speechTimerSeconds/60)).padStart(2,'0'),s=String(speechTimerSeconds%60).padStart(2,'0');document.getElementById('speech-timer').innerText=`${m}:${s}`},1000);isSpeechTimerRunning=true;b.innerText='إيقاف'}}
function resetSpeechTimer(){clearInterval(speechTimerInterval);isSpeechTimerRunning=false;speechTimerSeconds=0;document.getElementById('speech-timer').innerText='00:00';document.getElementById('timer-start-btn').innerText='بدء'}
// ✅ حفظ محلي لقياسات الطلاقة (آخر 30) — بدل ما الرقم يضيع مع إغلاق الصفحة.
// لسه عدّ وصفي مش درجة شدة، ومفيش رفع للسيرفر.
function fluencyLog(){try{return JSON.parse(localStorage.getItem('rafeeq_fluency_log')||'[]')}catch(e){return[]}}
function saveFluencyRecord(rec){
    try{
        const list=fluencyLog();list.unshift(rec);
        localStorage.setItem('rafeeq_fluency_log',JSON.stringify(list.slice(0,30)));
    }catch(e){}
    renderFluencyHistory();
}
function renderFluencyHistory(){
    const box=document.getElementById('fluency-history');if(!box)return;
    const list=fluencyLog();
    if(!list.length){box.innerHTML='<h4 style="margin:0 0 6px">قياسات محفوظة</h4><p style="font-size:.78rem;color:var(--text-muted);margin:0">مفيش قياس محفوظ لسه. سجّل وسيّب المؤقت شغال، وبعدها اضغط «حفظ».</p>';return}
    box.innerHTML='<h4 style="margin:0 0 6px">قياسات محفوظة (آخر '+list.length+')</h4>'+
        list.slice(0,8).map(r=>{
            const d=r.at?formatArDate(new Date(r.at)):'—';
            return '<div style="display:flex;justify-content:space-between;gap:8px;padding:5px 0;border-bottom:1px solid var(--border);font-size:.78rem">'+
                '<span>'+escapeHTML(d)+'</span>'+
                '<span>لاتدفق '+Number(r.count||0)+' • '+Number(r.seconds||0)+' ث'+
                (r.ssPct!=null?' • نسبة '+r.ssPct+'%':'')+
                (r.rate?' • '+r.rate+'/دقيقة':'')+'</span></div>';
        }).join('')+
        '<p style="font-size:.72rem;color:var(--text-muted);margin:6px 0 0">القياسات محفوظة على الجهاز. للمزامنة بين الأجهزة محتاجة جدول على السيرفر (ملف SQL في docs).</p>';
}
function clearFluencyLog(){
    if(!confirm('مسح كل قياسات الطلاقة المحفوظة؟'))return;
    try{localStorage.removeItem('rafeeq_fluency_log')}catch(e){}
    renderFluencyHistory();showToast('اتمسحت','info');
}
function finishFluencySession(){
    if(speechTimerSeconds===0&&dysfluencyCount===0)return showToast('لم تسجل','info');
    const rate=speechTimerSeconds>0?Math.round((dysfluencyCount/speechTimerSeconds)*60):0;
    const ss=syllableCount>0?Math.round(dysfluencyCount/syllableCount*1000)/10:null;
    const labels={repeat:'تكرار',prolong:'إطالة',block:'توقف',other:'تاني'};
    const types=Object.keys(fluencyTypes).filter(function(k){return fluencyTypes[k]>0}).map(function(k){return labels[k]+' '+fluencyTypes[k]}).join(' • ')||'غير مصنّفة';
    saveFluencyRecord({at:new Date().toISOString(),seconds:speechTimerSeconds,count:dysfluencyCount,types:Object.assign({},fluencyTypes),syllables:syllableCount,rate:rate,ssPct:ss});
    alert(`📊 تقرير الطلاقة (عدّ وصفي محلي، مش درجة شدة)\n⏱️ المدة: ${speechTimerSeconds} ث\n🔁 اللاتدفقات المسجلة: ${dysfluencyCount}\n🏷️ الأنواع: ${types}\n🗣️ المقاطع المحسوبة: ${syllableCount}\n📈 معدل خام: ${rate}/دقيقة\n📊 نسبة اللاتدفق من المقاطع: ${ss===null?'—':ss+'%'}\n\nالرقم ده وصف للي اتعَدّ في الجلسة، مش SSI ولا درجة معيارية. دوّن كمان أثر التلعثم على المشاركة والتجنّب والمشاعر وسياق الكلام، واستخدم أداة معيارية منفصلة عند الحاجة.`);
    resetDysfluency();resetSpeechTimer();
}

// ============ استرجاع الجلسة بعد إعادة التحميل ============
// المشكلة: الأخصائي لو عمل refresh أو التاب قفل، المحاولات المسجّلة تضيع والجلسة ترجع للصفر.
// الحل: نسخة محلية من الجلسة الشغّالة بتتحفظ مع كل محاولة، وبتترجع تلقائياً لما الصفحة تفتح.
var SESSION_DRAFT_KEY='rafeeq_active_session_v1';
// مسودة لكل طفل على مفتاحه — جلسة لطفل تاني مش بتمسح مسودة الطفل الأول
function _draftKey(kidId){return SESSION_DRAFT_KEY+':'+(kidId||'anon')}
function _draftKeys(){
    var out=[];
    try{for(var i=0;i<localStorage.length;i++){var k=localStorage.key(i);if(k&&k.indexOf(SESSION_DRAFT_KEY+':')===0)out.push(k)}}catch(e){}
    return out;
}
var _draftTimer=null;

function _draftOwnerId(){
    try{return (typeof currentUser!=='undefined'&&currentUser&&currentUser.id)?currentUser.id:'anon'}catch(e){return 'anon'}
}

function saveSessionDraft(){
    try{
        if(typeof currentSession==='undefined'||!currentSession||!currentSession.trials||!currentSession.trials.length)return;
        if(currentSession.index>=currentSession.trials.length)return; // خلصت — مفيش حاجة نسترجعها
        var kid=null;
        try{kid=(typeof kids!=='undefined'&&kids)?kids.find(function(k){return k.id==currentSession.kidId}):null}catch(e){}
        var payload={
            v:1,savedAt:Date.now(),owner:_draftOwnerId(),
            kidName:kid?kid.name:'',
            session:{
                startedAt:currentSession.startedAt,actual_duration_sec:currentSession.actual_duration_sec||0,
                source:currentSession.source||'session',is_estimate:!!currentSession.is_estimate,
                trials:currentSession.trials,trials_log:currentSession.trials_log||[],
                index:currentSession.index,total:currentSession.total,independent:currentSession.independent,prompted:currentSession.prompted,
                kidId:currentSession.kidId,sound:currentSession.sound,level:currentSession.level,protocol:currentSession.protocol,
                isScenario:!!currentSession.isScenario,isStory:!!currentSession.isStory,isMinimalPairs:!!currentSession.isMinimalPairs,
                scenarioName:currentSession.scenarioName||'',scenarioAsk:currentSession.scenarioAsk||'',
                storyTitle:currentSession.storyTitle||'',pairName:currentSession.pairName||'',pairTarget:currentSession.pairTarget||null,
                dynamic:currentSession.dynamic||null
            }
        };
        localStorage.setItem(_draftKey(currentSession.kidId),JSON.stringify(payload));
    }catch(e){}
}

function _parseDraft(raw){
    try{
        var d=JSON.parse(raw);if(!d||d.v!==1||!d.session||!d.session.trials||!d.session.trials.length)return null;
        if(d.owner!==_draftOwnerId())return null;
        if(d.session.index>=d.session.trials.length)return null;
        return d;
    }catch(e){return null}
}

// مسودة طفل معيّن
function loadSessionDraft(kidId){
    try{
        if(kidId!=null){return _parseDraft(localStorage.getItem(_draftKey(kidId)))}
        // من غير طفل محدد: أحدث مسودة محفوظة لأي طفل
        var best=null;
        _draftKeys().forEach(function(k){
            var d=_parseDraft(localStorage.getItem(k));
            if(d && (!best || (d.savedAt||0)>=(best.savedAt||0))) best=d;
        });
        return best;
    }catch(e){return null}
}

function clearSessionDraft(kidId){
    try{
        if(kidId!=null) return localStorage.removeItem(_draftKey(kidId));
        var kid=(typeof currentSession!=='undefined'&&currentSession)?currentSession.kidId:null;
        if(kid!=null) return localStorage.removeItem(_draftKey(kid));
        _draftKeys().forEach(function(k){try{localStorage.removeItem(k)}catch(e){}});
    }catch(e){}
}

function tryRestoreSessionDraft(){
    var d=loadSessionDraft();if(!d)return false;
    try{
        currentSession=d.session;
        if(typeof consecutiveSuccesses!=='undefined')consecutiveSuccesses=0;
        if(typeof consecutiveFailures!=='undefined')consecutiveFailures=0;
        navigateTo('session');
        document.getElementById('session-setup')?.classList.add('hidden');
        document.getElementById('session-game')?.classList.remove('hidden');
        showSessionRestoreBanner(d);
        if(currentSession.isMinimalPairs)renderMinimalPairsTrial();else renderTrial();
        return true;
    }catch(e){console.warn('restore failed',e);return false}
}

function showSessionRestoreBanner(d){
    // إشعار الاسترجاع بيظهر كرسالة واحدة فوق الشاشة (مش شريط بياكل مساحة من شاشة الجلسة)،
    // وبيفضل ظاهر 7 ثواني وفيه زر «ابدأ من جديد».
    try{
        var c=document.getElementById('toast-container');if(!c)return;
        [...c.querySelectorAll('.toast')].forEach(function(x){x.remove()});
        var n=(d.session.total||0),tot=(d.session.trials||[]).length;
        var el=document.createElement('div');
        el.className='toast success';el.id='session-restore-banner';el.setAttribute('role','status');
        el.style.cssText='background:#ECFDF5;border:1px solid #A7F3D0;color:#065F46;border-radius:12px;padding:10px 12px;font-size:.8rem;font-weight:800;line-height:1.6;display:flex;gap:10px;align-items:center;justify-content:space-between;max-width:360px;pointer-events:auto;box-shadow:0 10px 30px -18px rgba(16,33,46,.6)';
        var txt=document.createElement('span');
        txt.textContent='تم استرجاع جلستك: '+n+' من '+tot+' محاولة محفوظة'+(d.kidName?' — '+d.kidName:'');
        var btn=document.createElement('button');
        btn.type='button';btn.textContent='ابدأ من جديد';
        btn.style.cssText='background:#fff;color:#065F46;border:1px solid #A7F3D0;border-radius:8px;padding:5px 9px;font-family:inherit;font-weight:800;font-size:.74rem;cursor:pointer;white-space:nowrap';
        btn.addEventListener('click',function(){
            try{clearSessionDraft(d.session.kidId)}catch(e){try{clearSessionDraft()}catch(_){}}
            try{currentSession={trials:[],trials_log:[],index:0,total:0,independent:0}}catch(e){}
            el.remove();
            navigateTo('session');
        });
        el.appendChild(txt);el.appendChild(btn);
        c.appendChild(el);
        if(window.cspBridge)try{window.cspBridge.scan(el)}catch(e){}
        setTimeout(function(){if(el.parentElement){el.style.opacity='0';setTimeout(function(){el.remove()},300)}},7000);
    }catch(e){}
}

// حفظ إضافي عند إخفاء الصفحة أو قفل التاب — مش بس عند تسجيل محاولة.
document.addEventListener('visibilitychange',function(){if(document.visibilityState==='hidden')saveSessionDraft()});
window.addEventListener('pagehide',saveSessionDraft);
