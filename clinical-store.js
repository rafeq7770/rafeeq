/* clinical-store.js — تخزين الملاحظات والخطط والتعميم على السيرفر
 * الجداول: child_notes / child_plans / child_generalization
 * القاعدة: السيرفر هو المصدر. لو الإدخال فشل (شبكة/صلاحية) بنحفظ نسخة محلية
 * في outbox ونعلّم المستخدم إنها محفوظة على الجهاز، وبنعيد المحاولة تلقائياً.
 */
(function () {
  var OUTBOX_KEY = 'rafeeq_clinical_outbox_v1';
  var MIGRATED_KEY = 'rafeeq_clinical_migrated_v1';

  function db() { try { return (typeof sb !== 'undefined' && sb) ? sb : window.sb; } catch (e) { return window.sb; } }
  function uid() {
    try {
      return (typeof currentUser !== 'undefined' && currentUser && currentUser.id && currentUser.id !== 'demo-user') ? currentUser.id : null;
    } catch (e) { return null; }
  }
  function kidsArr() { try { return (typeof kids !== 'undefined' && kids) ? kids : []; } catch (e) { return []; } }
  function readOutbox() { try { return JSON.parse(localStorage.getItem(OUTBOX_KEY) || '[]') || []; } catch (e) { return []; } }
  function writeOutbox(list) { try { localStorage.setItem(OUTBOX_KEY, JSON.stringify(list.slice(-200))); } catch (e) {} renderSyncBadge(); }

  function renderSyncBadge() {
    try {
      var n = readOutbox().length;
      var el = document.getElementById('clinical-sync-badge');
      if (!el) return;
      if (!n) { el.classList.add('hidden'); el.textContent = ''; return; }
      el.classList.remove('hidden');
      el.textContent = n === 1 ? 'ملاحظة واحدة محفوظة على الجهاز — هتترفع لما الشبكة ترجع'
                              : (n + ' عناصر محفوظة على الجهاز — هتترفع لما الشبكة ترجع');
    } catch (e) {}
  }

  function queue(kind, payload) {
    var list = readOutbox();
    list.push({ kind: kind, payload: payload, at: Date.now() });
    writeOutbox(list);
  }

  function tableFor(kind) {
    return kind === 'note' ? 'child_notes' : kind === 'plan' ? 'child_plans' : 'child_generalization';
  }

  async function insertOne(kind, payload) {
    if (kind === 'generalization') {
      var g = await db().from('child_generalization')
        .upsert(payload, { onConflict: 'child_id,environment' })
        .select().single();
      if (g.error) throw g.error;
      return g.data;
    }
    var r = await db().from(tableFor(kind)).insert(payload).select().single();
    if (r.error) throw r.error;
    return r.data;
  }

  async function flush() {
    if (!uid()) return { flushed: 0 };
    var list = readOutbox();
    if (!list.length) { renderSyncBadge(); return { flushed: 0 }; }
    var keep = [], ok = 0;
    for (var i = 0; i < list.length; i++) {
      try { await insertOne(list[i].kind, list[i].payload); ok++; }
      catch (e) { keep.push(list[i]); }
    }
    writeOutbox(keep);
    if (ok) showToast(ok === 1 ? 'تم رفع العنصر المحفوظ على الجهاز' : ('تم رفع ' + ok + ' عناصر محفوظة على الجهاز'), 'success');
    return { flushed: ok };
  }

  /* ---------- notes ---------- */
  async function addNote(childId, body) {
    if (!childId) return { ok: false, reason: 'no_child' };
    var payload = { therapist_id: uid(), child_id: childId, body: String(body || '').slice(0, 2000) };
    if (!uid()) { queue('note', payload); return { ok: true, local: true }; }
    try { return { ok: true, row: await insertOne('note', payload) }; }
    catch (e) { queue('note', payload); return { ok: true, local: true, error: String(e && e.message || e) }; }
  }
  async function listNotes(childId) {
    if (!uid() || !childId) return { rows: [], local: true };
    var r = await db().from('child_notes').select('id,child_id,body,created_at')
      .eq('child_id', childId).order('created_at', { ascending: false }).limit(200);
    if (r.error) return { rows: [], error: r.error.message };
    return { rows: r.data || [] };
  }
  async function deleteNote(id) {
    if (!uid() || !id) return { ok: false };
    var r = await db().from('child_notes').delete().eq('id', id);
    return { ok: !r.error, error: r.error && r.error.message };
  }

  /* ---------- plans ---------- */
  async function addPlan(childId, goal, activities, hint) {
    if (!childId) return { ok: false, reason: 'no_child' };
    var payload = { therapist_id: uid(), child_id: childId, goal: String(goal || '').slice(0, 300), activities: String(activities || '').slice(0, 2000), hint_level: hint || null };
    if (!uid()) { queue('plan', payload); return { ok: true, local: true }; }
    try { return { ok: true, row: await insertOne('plan', payload) }; }
    catch (e) { queue('plan', payload); return { ok: true, local: true, error: String(e && e.message || e) }; }
  }
  async function listPlans(childId) {
    if (!uid() || !childId) return { rows: [], local: true };
    var r = await db().from('child_plans').select('id,child_id,goal,activities,hint_level,created_at')
      .eq('child_id', childId).order('created_at', { ascending: false }).limit(200);
    if (r.error) return { rows: [], error: r.error.message };
    return { rows: r.data || [] };
  }
  async function deletePlan(id) {
    if (!uid() || !id) return { ok: false };
    var r = await db().from('child_plans').delete().eq('id', id);
    return { ok: !r.error, error: r.error && r.error.message };
  }

  /* ---------- generalization ---------- */
  async function setGeneralization(childId, env, status) {
    if (!childId) return { ok: false, reason: 'no_child' };
    var payload = { therapist_id: uid(), child_id: childId, environment: env, status: status };
    if (!uid()) { queue('generalization', payload); return { ok: true, local: true }; }
    try { return { ok: true, row: await insertOne('generalization', payload) }; }
    catch (e) { queue('generalization', payload); return { ok: true, local: true, error: String(e && e.message || e) }; }
  }
  async function getGeneralization(childId) {
    if (!uid() || !childId) return {};
    var r = await db().from('child_generalization').select('environment,status').eq('child_id', childId);
    if (r.error) return {};
    var out = {};
    (r.data || []).forEach(function (x) { out[x.environment] = x.status; });
    return out;
  }

  /* ---------- migration from localStorage (once) ---------- */
  async function migrateOnce() {
    if (!uid()) return { skipped: 'not_signed_in' };
    if (localStorage.getItem(MIGRATED_KEY)) return { skipped: 'already' };
    var notes = [], plans = [], gen = {};
    try { notes = JSON.parse(localStorage.getItem('rafeeq_notes') || '[]') || []; } catch (e) {}
    try { plans = JSON.parse(localStorage.getItem('rafeeq_plans') || '[]') || []; } catch (e) {}
    try { gen = JSON.parse(localStorage.getItem('rafeeq_generalization') || '{}') || {}; } catch (e) {}
    var ks = kidsArr();
    var pendingNotes = Array.isArray(notes) ? notes.length : 0;
    var pendingPlans = Array.isArray(plans) ? plans.length : 0;
    var pendingGen = Object.keys(gen || {}).length;
    if (!pendingNotes && !pendingPlans && !pendingGen) { localStorage.setItem(MIGRATED_KEY, '1'); return { empty: true }; }

    var moved = { notes: 0, plans: 0, gen: 0, needsChild: false };
    // التعميم أصلاً متخزّن بمفتاح الطفل، فبيترفع مباشرة لو الطفل موجود
    for (var kidId in gen) {
      if (!ks.some(function (k) { return String(k.id) === String(kidId); })) continue;
      var envs = gen[kidId] || {};
      for (var env in envs) {
        if (!envs[env]) continue;
        try { await insertOne('generalization', { therapist_id: uid(), child_id: kidId, environment: env, status: envs[env] }); moved.gen++; } catch (e) {}
      }
    }
    // الملاحظات والخطط القديمة عامة: تترفع لو فيه طفل واحد واضح، وإلا نسأل الأخصائي
    if ((pendingNotes || pendingPlans)) {
      if (ks.length === 1) {
        var only = ks[0].id;
        for (var i = 0; i < notes.length; i++) {
          try { await insertOne('note', { therapist_id: uid(), child_id: only, body: String(notes[i].text || '').slice(0, 2000) }); moved.notes++; } catch (e) { break; }
        }
        for (var j = 0; j < plans.length; j++) {
          try { await insertOne('plan', { therapist_id: uid(), child_id: only, goal: String(plans[j].goal || '').slice(0, 300), activities: String(plans[j].activities || '').slice(0, 2000), hint_level: plans[j].hints || null }); moved.plans++; } catch (e) { break; }
        }
      } else {
        moved.needsChild = true; // الأخصائي هيختار الطفل من شاشة الملاحظات
      }
    }
    if (!moved.needsChild) {
      localStorage.setItem(MIGRATED_KEY, '1');
      try { localStorage.removeItem('rafeeq_notes'); localStorage.removeItem('rafeeq_plans'); localStorage.removeItem('rafeeq_generalization'); } catch (e) {}
    }
    renderSyncBadge();
    return moved;
  }

  function localItems(kind, childId) {
    return readOutbox().filter(function (x) { return x.kind === kind && String(x.payload.child_id) === String(childId); })
      .map(function (x, i) {
        return { id: 'local-' + i, child_id: x.payload.child_id, body: x.payload.body, goal: x.payload.goal,
                 activities: x.payload.activities, environment: x.payload.environment, status: x.payload.status,
                 created_at: new Date(x.at).toISOString(), local: true };
      });
  }

  window.CS = {
    localItems: localItems,
    addNote: addNote, listNotes: listNotes, deleteNote: deleteNote,
    addPlan: addPlan, listPlans: listPlans, deletePlan: deletePlan,
    setGeneralization: setGeneralization, getGeneralization: getGeneralization,
    migrateOnce: migrateOnce, flush: flush, renderSyncBadge: renderSyncBadge,
    signedIn: function () { return !!uid(); }
  };

  window.addEventListener('online', function () { flush(); });
  document.addEventListener('DOMContentLoaded', function () {
    renderSyncBadge();
    setTimeout(function () { try { if (window.CS && window.CS.signedIn()) { window.CS.migrateOnce(); window.CS.flush(); } } catch (e) {} }, 2500);
  });
})();
