const params = new URLSearchParams(location.search);
const code = (params.get('code') || '').trim().toUpperCase();
const content = document.getElementById('content');

async function init(){
  if(!code){
    content.innerHTML = '<div class="error">❌ اللينك غير صحيح — مفيش كود دعوة</div><p style="text-align:center;font-size:0.85rem;color:var(--muted);margin-top:12px">اطلب من مدير الجمعية لينك الدعوة</p>';
    return;
  }
  // قراءة آمنة للدعوة عبر RPC (الجدول نفسه محمي بـ RLS للأدمن فقط)
  const {data: result, error} = await sb.rpc('get_invitation_public', { p_code: code });
  const inv = Array.isArray(result) ? result[0] : result;

  if(error || !inv){
    content.innerHTML = '<div class="error">❌ الدعوة مش موجودة أو استُخدمت أو انتهت صلاحيتها</div><p style="text-align:center;font-size:0.85rem;color:var(--muted);margin-top:12px">اطلب من مدير الجمعية دعوة جديدة</p>';
    return;
  }
  
  const clinicName = inv.clinic_name || 'جمعية';
  const roleLabel = inv.role === 'clinic_admin' ? 'مدير الجمعية' : 'أخصائي';
  
  content.innerHTML = `
    <h1>أهلاً بيك 👋</h1>
    <p class="subtitle">هتنضم لـ رفيق</p>
    <div class="clinic-badge">
      <strong>${clinicName}</strong>
      <small>هتكون ${roleLabel}</small>
    </div>
    <div id="msg"></div>
    <div class="field"><label>الاسم</label><input type="text" id="name" placeholder="اسمك الكامل" required></div>
    <div class="field"><label>الإيميل</label><input type="email" id="email" placeholder="example@email.com" value="${inv.email || ''}" required></div>
    <div class="field"><label>كلمة المرور</label><input type="password" id="password" placeholder="8 أحرف على الأقل + رقم" required></div>
    <button id="submit-btn" data-onclick="completeSignup()">إنشاء الحساب والانضمام</button>
  `;
}

async function completeSignup(){
  const name = document.getElementById('name').value.trim();
  const email = document.getElementById('email').value.trim();
  const password = document.getElementById('password').value.trim();
  const btn = document.getElementById('submit-btn');
  const msg = document.getElementById('msg');
  
  if(!name){ msg.innerHTML = '<div class="error">اكتب اسمك</div>'; return; }
  var _emErr = (typeof emailShapeError === 'function') ? emailShapeError(email) : (!email || email.indexOf('@') < 0 ? 'إيميل غير صحيح' : '');
  if(_emErr){ msg.innerHTML = '<div class="error">' + _emErr + '</div>'; return; }
  if(!password || password.length < 8 || !/\d/.test(password)){ 
    msg.innerHTML = '<div class="error">كلمة المرور 8 أحرف على الأقل + رقم واحد</div>'; return;
  }
  
  btn.disabled = true;
  btn.innerHTML = 'جاري الإنشاء<span class="spinner"></span>';
  msg.innerHTML = '';
  
  try {
    // 1. إنشاء الحساب
    const {data: auth, error: authErr} = await sb.auth.signUp({
      email, password,
      options: { data: { name } }
    });
    if(authErr) throw new Error(authErr.message);
    if(!auth.user) throw new Error('لم يتم إنشاء الحساب');
    
    // 2. انتظر الجلسة (لو الإيميل بيحتاج تأكيد)
    if(!auth.session){
      msg.innerHTML = '<div class="success">✅ تم إنشاء الحساب. راجع إيميلك للتأكيد، وبعدها افتح اللينك تاني.</div>';
      btn.disabled = false;
      btn.textContent = 'إغلاق';
      btn.onclick = () => location.reload();
      return;
    }
    
    // 3. إنشاء صف therapist
    await sb.from('therapists').upsert({
      id: auth.user.id,
      email, name,
      subscription_status: 'trial',
      trial_start: new Date().toISOString(),
      trial_end: new Date(Date.now() + 14*24*60*60*1000).toISOString()
    });
    
    // 4. استرجاع الدعوة
    const {data: claim, error: claimErr} = await sb.rpc('claim_invitation', {p_code: code});
    if(claimErr) throw new Error('فشل الانضمام: ' + claimErr.message);
    if(!claim?.success) throw new Error('الدعوة غير صالحة: ' + (claim?.error || 'unknown'));
    
    msg.innerHTML = `<div class="success">✅ تم! أنت الآن ${claim.role === 'clinic_admin' ? 'مدير' : 'أخصائي في'} "${claim.clinic_name}". جاري التحويل...</div>`;
    setTimeout(() => location.href = './index.html', 1500);
    
  } catch(err){
    msg.innerHTML = '<div class="error">❌ ' + err.message + '</div>';
    btn.disabled = false;
    btn.textContent = 'إنشاء الحساب والانضمام';
  }
}

init();