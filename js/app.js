/* GE1013 Cram — UI layer. Uses GE.Scheduler, GE.Model, GE.Store, optional window.CONCEPTS / VIZ. */
(function () {
  const { Scheduler: SCH, Model: MD, Store: STO } = window.GE;
  const MIN = 60000, H = 60 * MIN;
  const $ = s => document.querySelector(s);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const LET = 'ABCDEFGH';
  const DATA = window.QUIZ_DATA || [];
  const CONCEPTS = window.CONCEPTS || [];
  const CBYID = new Map(CONCEPTS.map(c => [c.id, c]));
  const model = MD.buildModel(DATA, CONCEPTS, window.TRAPS, window.QMETA);
  const now = () => Date.now();
  let st = STO.load(localStorage, model, now());
  const save = () => STO.save(localStorage, st);
  const schedSettings = () => Object.assign({}, st.settings.intervals || {});
  let mode = 'cram';
  let vizHandle = null;
  let autoTimer = 0;
  let armedUnsure = false;
  let examState = null;

  const TOPIC_VI = { geophysics: 'Địa vật lý & kiến tạo', mineralogy: 'Khoáng vật & đá', surface: 'Quá trình bề mặt & lịch sử', atmosphere: 'Khí quyển & môi trường', other: 'Khác / môn học' };
  const STATE_VI = { NEW: 'Mới', WRONG: 'Sai', UNSURE: 'Chưa chắc', FAMILIAR: 'Quen', MASTERED: 'Đã thuộc (kiểm chứng)' };
  const fmtDur = ms => { if (ms <= 0) return '0:00'; const h = Math.floor(ms / H), m = Math.floor(ms % H / MIN); return h ? `${h}h${String(m).padStart(2, '0')}` : `${m} phút`; };
  const fmtClock = t => new Date(t).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });

  /* ---------------- session / deadline ---------------- */
  function ensureDeadline() { return st.session.deadline && st.session.deadline > now() - 12 * H; }
  function setDeadline(ms) {
    st.session.deadline = ms; st.session.startedAt = st.session.startedAt || now(); st.session.length = Math.max(30 * MIN, ms - now());
    save();
  }
  const deadline = () => st.session.deadline || (now() + 6 * H);

  /* ---------------- core actions ---------------- */
  function itemOf(id) { return model.byId.get(id); }
  function nextCard(filter) {
    clearTimeout(autoTimer);
    destroyViz();
    if (st.session.filterFn === 'examWrong' && !(st.session.examWrong || []).length) { st.session.filterFn = null; st.session.notice = 'Đã ôn xong các câu sai của bài thi thử ✓'; }
    const pick = SCH.pickNext(model, { items: st.items, recent: st.session.recent, pickHistory: st.session.pickHistory }, now(), deadline(), schedSettings(),
      { sessionLength: st.session.length || 6 * H, filter: filter || st.session.filterFn && FILTERS[st.session.filterFn] });
    if (!pick) { st.session.current = { phase: 'empty' }; save(); render(); return; }
    if (pick.reason === 'early' && pick.waitMs > 0 && !st.session.allowEarly && st.session.filterFn !== 'examWrong') {
      st.session.current = { phase: 'idle', nextAt: now() + pick.waitMs, candidate: pick.id }; save(); render(); return;
    }
    const item = itemOf(pick.id);
    const ist = st.items[item.id];
    // visual active-recall challenge for some due reviews
    if (st.settings.showViz && window.VIZ && pick.reason === 'due' && ist && ist.attempts && Math.random() < 0.2) {
      const v = vizFor(item, null, true);
      if (v) {
        st.session.current = { phase: 'viz', itemId: item.id, vizId: v.id, reason: pick.reason, shownAt: now() };
        pushRecent(item.id, pick.reason); save(); render(); return;
      }
    }
    const qid = SCH.pickVariant(item, ist, st.q);
    const q = model.qById.get(qid);
    st.session.current = { phase: 'question', itemId: item.id, qid, order: MD.optionOrder(q, st.settings.shuffle), reason: pick.reason,
      shownAt: st.settings.stemFirst ? 0 : now(), stemOnly: !!st.settings.stemFirst && q.options.length > 2 };
    pushRecent(item.id, pick.reason);
    save(); render();
  }
  function pushRecent(id, reason) {
    st.session.recent = (st.session.recent || []).concat(id).slice(-10);
    st.session.pickHistory = (st.session.pickHistory || []).concat(reason === 'new' ? 'new' : 'due').slice(-30);
  }

  function answer(optIdx, confident, skipped) {
    const cur = st.session.current;
    if (!cur || cur.phase !== 'question') return;
    if (cur.stemOnly) { revealOptions(); return; }
    const q = model.qById.get(cur.qid), item = itemOf(cur.itemId);
    const corr = MD.correctOf(q, st.ov);
    const picked = skipped ? null : q.options[optIdx].text;
    const ok = !skipped && corr.includes(picked);
    const t = now(), lat = cur.shownAt ? t - cur.shownAt : 0;
    const r = { correct: ok, confident: !!confident && !skipped, skipped: !!skipped, qid: q.id, latencyMs: lat,
      countsForMastery: item.kind !== 'trap' };
    const before = st.items[item.id];
    const delayed = before ? SCH.isDelayed(Object.assign(SCH.emptyItemState(), before), t, SCH.settings(schedSettings())) : false;
    st.items[item.id] = SCH.applyAnswer(before, r, t, deadline(), schedSettings());
    st.q[q.id] = SCH.applyQuestion(st.q[q.id], r, t);
    st.log.push({ t, item: item.id, qid: q.id, ok, conf: r.confident, skip: r.skipped, lat, delayed, mode: 'cram', first: !before || !before.attempts });
    if (ok && st.session.filterFn === 'examWrong') st.session.examWrong = (st.session.examWrong || []).filter(id => id !== item.id);
    cur.phase = 'feedback'; cur.picked = picked; cur.ok = ok; cur.confident = r.confident; cur.skipped = r.skipped; cur.lat = lat;
    armedUnsure = false;
    save(); render();
    if (ok && r.confident && st.settings.autoAdvance && !hasTrapInfo(q, item)) autoTimer = setTimeout(() => nextCard(), 900);
  }
  function revealOptions() { const cur = st.session.current; cur.stemOnly = false; cur.shownAt = now(); save(); render(); }

  function vizResult(res) {
    const cur = st.session.current;
    if (!cur || cur.phase !== 'viz' || cur.done) return;
    const item = itemOf(cur.itemId), t = now();
    // a visual may test a related (not identical) fact: it can demote, refresh familiarity, but never establish mastery by itself
    const r = { correct: !!res.correct, confident: true, skipped: false, qid: null, countsForMastery: false };
    const before = st.items[item.id];
    st.items[item.id] = SCH.applyAnswer(before, r, t, deadline(), schedSettings());
    st.log.push({ t, item: item.id, qid: null, viz: cur.vizId, ok: !!res.correct, conf: true, skip: false, lat: t - cur.shownAt, delayed: before ? SCH.isDelayed(before, t, SCH.settings(schedSettings())) : false, mode: 'viz' });
    cur.done = true; cur.ok = !!res.correct; save();
    const box = $('#vizFb'); if (box) { box.innerHTML = feedbackLine(cur.ok, true) + `<div class="actions"><button class="btn pri" data-act="next">Tiếp <kbd>Enter</kbd></button></div>`; }
  }

  /* ---------------- helpers for content ---------------- */
  function hasTrapInfo(q, item) { return item.kind === 'trap' || (q.diffAnswer && q.diffAnswer.length) || (window.TRAPS && window.TRAPS.conflicts[q.id]); }
  function vizFor(item, q, recall) {
    if (!window.VIZ) return null;
    let list = q ? VIZ.forQuestion(q.id) : [];
    if (!list.length) list = VIZ.forConcept(item.id);
    if (!list.length && item.questionIds) for (const id of item.questionIds) { list = VIZ.forQuestion(id); if (list.length) break; }
    if (recall) list = list.filter(v => v.supportsRecall);
    if (!list.length) return null;
    list.sort((a, b) => (a.estimatedStudySeconds || 15) - (b.estimatedStudySeconds || 15));
    return list[0];
  }
  function destroyViz() { if (vizHandle) { vizHandle.destroy(); vizHandle = null; } }
  function mountViz(el, id, m) { destroyViz(); if (!el || !window.VIZ) return; vizHandle = VIZ.mount(id, el, { mode: m, onRecall: vizResult }); }

  function diffHtml(a, b) {
    return MD.diffWords(a, b).map(w => w.diff ? `<mark>${esc(w.t)}</mark>` : esc(w.t)).join('').replace(MD.KEY_WORDS, m => `<b>${m}</b>`);
  }
  function feedbackLine(ok, confident, skipped) {
    if (skipped) return `<div class="fb bad">Không biết → đáp án được đưa ra bên dưới. Câu này sẽ quay lại sau ~5 phút.</div>`;
    if (ok && confident) return `<div class="fb ok">✓ Đúng & chắc chắn</div>`;
    if (ok) return `<div class="fb warn">✓ Đúng nhưng chưa chắc → sẽ ôn lại sau ~10 phút</div>`;
    return `<div class="fb bad">✗ Sai${confident ? ' (dù chắc chắn — chú ý!)' : ''} → ôn lại sau ~5 phút</div>`;
  }
  function conceptBlock(item) {
    const c = item.concept;
    if (!c) return '';
    return `<div class="concept"><div class="ct">${esc(c.title)}</div><div class="rule">${esc(c.rule)}</div><div class="vi">${esc(c.vi)}</div>
      ${c.misconceptions && c.misconceptions.length ? `<div class="mis">⚠ Hay nhầm: ${c.misconceptions.map(esc).join(' · ')}</div>` : ''}</div>`;
  }
  function conflictBlock(q, item) {
    const info = (window.TRAPS && TRAPS.conflicts[q.id]) || (item.kind === 'trap' ? { reason: 'Đáp án LMS khác với kiến thức khoa học của concept.' } : null);
    if (!info) return '';
    return `<div class="conflict"><div><b>📝 Đáp án LMS (đã ghi nhận khi làm bài):</b> ${esc(MD.correctOf(q, st.ov).join(' | '))}</div>
      <div><b>🔬 Khoa học:</b> ${esc(info.reason)}</div><div class="hint">Đi thi gặp <i>đúng câu chữ này</i> → chọn theo đáp án LMS. Câu này không được tính vào mức "thuộc" của concept khoa học.</div></div>`;
  }
  function contrastBlock(q) {
    const ids = (q.diffAnswer || []).filter(id => model.qById.has(id)).slice(0, 3);
    if (!ids.length) return '';
    const rows = ids.map(id => { const o = model.qById.get(id); return `<tr><td>${diffHtml(o.stem, q.stem)}</td><td class="ans">${esc(MD.correctOf(o, st.ov).join(' | '))}</td></tr>`; }).join('');
    return `<div class="contrast"><div class="ct">⚠ Câu gần giống – đáp án KHÁC</div><table><tr><td>${diffHtml(q.stem, (model.qById.get(ids[0]) || q).stem)}</td><td class="ans">${esc(MD.correctOf(q, st.ov).join(' | '))}</td></tr>${rows}</table>
      <div class="hint">Chữ được tô = khác biệt về câu chữ. Đọc kỹ NOT/ONLY/can/cannot và các con số.</div></div>`;
  }
  function detailsBlock(q, item) {
    const others = item.questionIds.filter(id => id !== q.id).slice(0, 6);
    const rel = (item.concept && item.concept.related || []).map(id => CBYID.get(id)).filter(Boolean).slice(0, 4);
    if (!others.length && !rel.length) return '';
    return `<details class="more"><summary>Chi tiết: ${others.length} biến thể khác${rel.length ? ` · ${rel.length} concept liên quan` : ''}</summary>
      ${others.map(id => { const o = model.qById.get(id); return `<div class="var"><div>${esc(o.stem)}</div><div class="ans">→ ${esc(MD.correctOf(o, st.ov).join(' | '))}</div></div>`; }).join('')}
      ${rel.map(c => `<div class="var"><b>${esc(c.title)}</b>: ${esc(c.rule)}</div>`).join('')}</details>`;
  }

  /* ---------------- views ---------------- */
  function header() {
    const rem = deadline() - now();
    const due = model.items.filter(it => { const x = st.items[it.id]; return x && x.attempts && x.next <= now() && !(x.leechUntil > now()); }).length;
    const enc = model.items.filter(it => st.items[it.id] && st.items[it.id].attempts).length;
    const mas = model.items.filter(it => st.items[it.id] && st.items[it.id].state === 'MASTERED').length;
    $('#top').innerHTML = `<div class="brand">GE1013 <span>Cram</span></div>
      <div class="clock ${rem < H ? 'low' : ''}" title="Thời gian còn lại tới hạn">⏳ ${fmtDur(rem)}</div>
      <div class="mini"><span title="Đã gặp / tổng đơn vị kiến thức">👁 ${enc}/${model.items.length}</span><span title="Đã thuộc (đã kiểm chứng bằng lần ôn cách quãng)">✅ ${mas}</span><span title="Đến hạn ôn">🔁 ${due}</span></div>
      <nav>${[['cram', 'Học'], ['dash', 'Tổng quan'], ['exam', 'Thi thử'], ['traps', 'Bẫy'], ['set', '⚙ Cài đặt']].map(([k, t]) => `<button class="${mode === k ? 'on' : ''}" data-mode="${k}">${t}</button>`).join('')}<a href="legacy.html">Thư viện</a></nav>`;
  }

  function renderSetup() {
    const def = new Date(now() + 6 * H);
    const v = `${String(def.getHours()).padStart(2, '0')}:${String(def.getMinutes()).padStart(2, '0')}`;
    return `<div class="card setup"><h2>Bạn còn bao lâu tới giờ thi?</h2>
      <p class="hint">Lịch ôn sẽ tự co giãn theo thời gian còn lại. Có thể đổi sau trong ⚙.</p>
      <div class="row">${[2, 4, 6, 8].map(h => `<button class="btn ${h === 6 ? 'pri' : ''}" data-hours="${h}">${h} giờ</button>`).join('')}</div>
      <div class="row"><label>Hoặc giờ thi cụ thể: <input type="time" id="examTime" value="${v}"></label><button class="btn" data-act="setTime">Đặt</button></div>
      ${st.migratedFrom ? `<p class="hint">Đã chuyển tiến độ cũ từ phiên bản trước (${Object.keys(st.q).length} câu đã làm) — các câu đó cần ôn lại cách quãng mới được tính là "thuộc".</p>` : ''}
      <div class="how"><b>Cách học:</b> chọn đáp án = <b>chắc chắn</b>. Giữ <kbd>Shift</kbd> khi chọn (hoặc bật nút "Chưa chắc") = <b>chưa chắc</b>. <kbd>0</kbd> = không biết.
      Hệ thống tự xếp câu mới & câu đến hạn; chỉ tính <b>đã thuộc</b> khi bạn trả lời đúng & chắc chắn ở lần ôn <i>cách quãng</i>.</div></div>`;
  }

  function renderCram() {
    if (!ensureDeadline()) return renderSetup();
    const cur = st.session.current;
    if (!cur || !cur.phase) { setTimeout(() => nextCard(), 0); return '<div class="card">Đang chuẩn bị…</div>'; }
    if (cur.phase === 'empty') return `<div class="card empty"><h2>🎉 Không còn gì để học trong phạm vi này</h2><button class="btn pri" data-act="exam">Làm bài thi thử</button></div>`;
    if (cur.phase === 'idle') return `<div class="card empty"><h2>Đã phủ hết câu mới, chưa có gì đến hạn</h2>
      <p>Lần ôn tiếp theo lúc <b>${fmtClock(cur.nextAt)}</b> (${fmtDur(cur.nextAt - now())} nữa). Ôn sớm hơn sẽ không được tính là ôn cách quãng.</p>
      <div class="row"><button class="btn pri" data-act="exam">Thi thử 40 câu</button><button class="btn" data-mode="traps">Ôn bẫy</button><button class="btn" data-act="early">Ôn sớm</button></div></div>`;
    const item = itemOf(cur.itemId);
    if (!item) { st.session.current = null; return renderCram(); }
    const fl = st.session.filterFn;
    const banner = fl ? `<div class="banner">${fl === 'traps' ? '🎯 Đang ôn tập trung: bẫy & câu chưa vững' : `🔁 Đang ôn lại câu sai của bài thi thử — còn ${(st.session.examWrong || []).length}`}<button class="btn sm" data-act="clearFilter">Thoát</button></div>`
      : st.session.notice ? `<div class="banner ok">${esc(st.session.notice)}</div>` : '';
    if (st.session.notice && cur.phase === 'question') st.session.notice = null;
    const ist = st.items[item.id];
    const badge = cur.reason === 'new' ? '<span class="tag new">Mới</span>' : `<span class="tag due">Ôn lại · ${STATE_VI[(ist || {}).state] || ''}</span>`;
    const topic = `<span class="tag">${esc(TOPIC_VI[item.topic] || item.topic)}</span>${item.kind === 'trap' ? '<span class="tag bad">Bẫy đáp án LMS</span>' : ''}`;
    if (cur.phase === 'viz') {
      return `<div class="card"><div class="meta">${badge}${topic}<span class="tag">Thử thách hình ảnh</span></div>
        <div id="vizHost" data-viz="${esc(cur.vizId)}" data-vizmode="recall"></div><div id="vizFb">${cur.done ? feedbackLine(cur.ok, true) + `<div class="actions"><button class="btn pri" data-act="next">Tiếp <kbd>Enter</kbd></button></div>` : `<div class="actions"><button class="btn" data-act="next">Bỏ qua <kbd>Esc</kbd></button><span class="hint">Chọn câu trả lời ngay trong hình. Kết quả hình ảnh chỉ giúp ôn, không tự tính là "đã thuộc".</span></div>`}</div></div>`;
    }
    const q = model.qById.get(cur.qid);
    const corr = MD.correctOf(q, st.ov);
    const fbk = cur.phase === 'feedback';
    let opts = '';
    if (!cur.stemOnly) {
      opts = `<div class="opts">${cur.order.map((oi, k) => {
        const o = q.options[oi];
        let cls = '';
        if (fbk) cls = corr.includes(o.text) ? 'right' : (o.text === cur.picked ? 'wrong' : 'dim');
        return `<button class="opt ${cls}" data-opt="${oi}" ${fbk ? 'tabindex="-1"' : ''}><span class="k">${LET[k]}</span><span>${esc(o.text)}</span></button>`;
      }).join('')}</div>`;
    } else {
      opts = `<div class="stemfirst"><p>Tự nhớ đáp án trong đầu trước…</p><button class="btn pri" data-act="reveal">Hiện lựa chọn <kbd>Space</kbd></button></div>`;
    }
    const controls = fbk ? '' : `<div class="actions"><button class="btn ${armedUnsure ? 'warnon' : ''}" data-act="arm" title="Bật rồi chọn đáp án = chưa chắc (hoặc giữ Shift)">🤔 Chưa chắc${armedUnsure ? ' (đang bật)' : ''}</button>
      <button class="btn" data-act="skip">Không biết <kbd>0</kbd></button><span class="sp"></span><span class="hint"><kbd>1</kbd>–<kbd>${q.options.length}</kbd> chắc · <kbd>Shift</kbd>+số chưa chắc</span></div>`;
    let fb = '';
    if (fbk) {
      const v = st.settings.showViz ? vizFor(item, q, false) : null;
      const showVizNow = v && !cur.ok;
      fb = `${feedbackLine(cur.ok, cur.confident, cur.skipped)}
        ${!cur.ok ? `<div class="answerbox">Đáp án: <b>${esc(corr.join(' | '))}</b></div>` : ''}
        ${conflictBlock(q, item)}${conceptBlock(item)}${q.note ? `<div class="note">💡 ${esc(q.note)}</div>` : ''}${contrastBlock(q)}
        ${v ? (showVizNow ? `<div class="vizwrap"><div class="ct">Hình minh hoạ: ${esc(v.titleVi || v.title)}</div><div id="vizHost" data-viz="${esc(v.id)}" data-vizmode="study"></div></div>`
          : `<div><button class="btn sm" data-act="showviz" data-viz="${esc(v.id)}">🖼 ${cur.ok && !cur.confident ? 'Xem so sánh nhanh' : 'Xem hình minh hoạ'}: ${esc(v.titleVi || v.title)}</button><div id="vizHost"></div></div>`) : ''}
        ${detailsBlock(q, item)}
        <div class="actions nextbar"><button class="btn pri" data-act="next" autofocus>Tiếp <kbd>Enter</kbd></button><span class="hint">${cur.lat ? (cur.lat / 1000).toFixed(1) + 's' : ''}</span></div>`;
    }
    return `${banner}<div class="card ${fbk ? 'done' : ''}"><div class="meta">${badge}${topic}${(q.diffAnswer || []).length && !fbk ? '<span class="tag warn">Đọc kỹ câu chữ</span>' : ''}</div>
      <p class="stem">${esc(q.stem)}</p>${opts}${controls}${fb}</div>`;
  }

  function stats() {
    const t = now();
    const items = model.items;
    const enc = items.filter(it => st.items[it.id] && st.items[it.id].attempts);
    const by = s => items.filter(it => st.items[it.id] && st.items[it.id].state === s).length;
    const due = enc.filter(it => st.items[it.id].next <= t && !(st.items[it.id].leechUntil > t)).length;
    const qTested = Object.keys(st.q).filter(id => model.qById.has(id)).length;
    const logC = st.log.filter(l => l.mode !== 'exam-legacy');
    const lat = logC.filter(l => l.lat > 0).slice(-100).map(l => Math.min(l.lat, 120000)).sort((a, b) => a - b);
    const firsts = enc.map(it => st.items[it.id].firstResult).filter(Boolean);
    const delayed = logC.filter(l => l.delayed);
    const sess0 = st.session.startedAt || t;
    const newInSession = logC.filter(l => l.first && l.t >= sess0).length;
    const hours = Math.max(0.1, (t - sess0) / H);
    const pace = newInSession / hours;
    const remainH = Math.max(0, (deadline() - t) / H);
    const valAll = items.reduce((s, i) => s + i.value, 0), valEnc = enc.reduce((s, i) => s + i.value, 0);
    return {
      total: items.length, enc: enc.length, mastered: by('MASTERED'), familiar: by('FAMILIAR'), unsure: by('UNSURE'), wrong: by('WRONG'),
      due, qTested, qTotal: DATA.length, wrongAns: logC.filter(l => !l.ok && !l.skip).length, unsureAns: logC.filter(l => l.ok && !l.conf).length, skips: logC.filter(l => l.skip).length,
      avgLat: lat.length ? lat[Math.floor(lat.length / 2)] : 0,
      firstAcc: firsts.length ? firsts.filter(f => f !== 'wrong').length / firsts.length : null,
      firstConf: firsts.length ? firsts.filter(f => f === 'confident').length / firsts.length : null,
      delayedAcc: delayed.length ? delayed.filter(l => l.ok).length / delayed.length : null, delayedN: delayed.length,
      pace, projected: Math.min(items.length, enc.length + pace * remainH), weighted: valAll ? valEnc / valAll : 0,
      leeches: items.filter(it => st.items[it.id] && st.items[it.id].leechUntil > t).length,
    };
  }
  const pct = x => x === null ? '—' : Math.round(x * 100) + '%';

  function renderDash() {
    const s = stats(), rem = deadline() - now();
    const topics = Object.keys(TOPIC_VI).map(tp => {
      const its = model.items.filter(i => i.topic === tp); if (!its.length) return '';
      const e = its.filter(i => st.items[i.id] && st.items[i.id].attempts).length, m = its.filter(i => st.items[i.id] && st.items[i.id].state === 'MASTERED').length;
      return `<tr><td>${TOPIC_VI[tp]}</td><td>${its.length}</td><td>${e}</td><td>${m}</td><td><div class="pbar"><i style="width:${its.length ? m / its.length * 100 : 0}%;background:var(--ok)"></i><i style="width:${its.length ? (e - m) / its.length * 100 : 0}%;background:var(--acc)"></i></div></td></tr>`;
    }).join('');
    const tile = (v, l, h) => `<div class="tile" title="${esc(h || '')}"><b>${v}</b><span>${l}</span></div>`;
    return `<div class="card"><h2>Tổng quan</h2>
      <div class="tiles">${tile(fmtDur(rem), 'Thời gian còn lại', 'tới ' + fmtClock(deadline()))}${tile(s.due, 'Đến hạn ôn')}${tile(`${s.enc}/${s.total}`, 'Đơn vị kiến thức đã gặp', 'Tiếp xúc (exposure)')}
      ${tile(s.familiar + s.unsure, 'Quen / chưa chắc', 'Familiarity — chưa kiểm chứng')}${tile(s.mastered, 'Đã thuộc (kiểm chứng)', 'Trả lời đúng & chắc ở lần ôn cách quãng')}${tile(s.wrong, 'Đang sai')}
      ${tile(`${s.qTotal - s.qTested}`, 'Câu hỏi chưa làm', `${s.qTested}/${s.qTotal} câu đã làm`)}${tile(s.wrongAns + ' / ' + s.unsureAns, 'Lượt sai / chưa chắc')}${tile(s.avgLat ? (s.avgLat / 1000).toFixed(1) + 's' : '—', 'Thời gian trả lời (trung vị)')}
      ${tile(pct(s.firstAcc), 'Đúng ngay lần đầu', 'Theo đơn vị kiến thức; chắc chắn: ' + pct(s.firstConf))}${tile(pct(s.delayedAcc), 'Đúng khi ôn cách quãng', s.delayedN + ' lượt')}${tile(s.leeches, 'Câu "cứng đầu" đang hoãn')}</div>
      <p class="hint"><b>Ước tính</b> (không phải điểm dự đoán): với tốc độ ${s.pace.toFixed(0)} đơn vị mới/giờ, đến hạn bạn sẽ gặp ~${Math.round(s.projected)}/${s.total} đơn vị (${pct(s.projected / s.total)}).
      Độ phủ có trọng số theo tần suất xuất hiện trong lịch sử: ${pct(s.weighted)} — tần suất là bằng chứng lịch sử, không phải xác suất ra đề.</p>
      <table class="tbl"><tr><th>Chủ đề</th><th>Tổng</th><th>Đã gặp</th><th>Thuộc</th><th></th></tr>${topics}</table>
      <div class="legend"><span><i style="background:var(--ok)"></i>Đã thuộc (kiểm chứng)</span><span><i style="background:var(--acc)"></i>Đã gặp (exposure/quen)</span></div></div>`;
  }

  /* ---------------- mock exam (delayed feedback) ---------------- */
  function buildExam(n) {
    // stratified by topic, weighted by historical frequency, one question per item
    const byTopic = {};
    for (const it of model.items) (byTopic[it.topic] = byTopic[it.topic] || []).push(it);
    const total = model.items.length, picks = [];
    for (const [tp, its] of Object.entries(byTopic)) {
      const k = Math.max(1, Math.round(n * its.length / total));
      const pool = its.slice().sort((a, b) => (b.value * Math.random()) - (a.value * Math.random()));
      pool.slice(0, k).forEach(it => picks.push(it));
    }
    const chosen = picks.sort(() => Math.random() - 0.5).slice(0, n);
    return { qs: chosen.map(it => { const qid = SCH.pickVariant(it, st.items[it.id], st.q); const q = model.qById.get(qid); return { itemId: it.id, qid, order: MD.optionOrder(q, st.settings.shuffle), ans: null, conf: true, lat: 0 }; }), i: 0, started: now(), shownAt: now(), done: false };
  }
  function renderExam() {
    const E = st.session.exam;
    if (!E) return `<div class="card"><h2>Thi thử trộn chủ đề</h2><p class="hint">Không báo đúng/sai cho tới khi nộp bài (phản hồi trễ). Kết quả được ghi vào lịch ôn. Giữ <kbd>Shift</kbd> khi chọn = chưa chắc.</p>
      <div class="row">${[20, 40, 50].map(n => `<button class="btn ${n === 40 ? 'pri' : ''}" data-exam="${n}">${n} câu</button>`).join('')}</div>
      ${st.exams.length ? `<h3>Lần trước</h3><table class="tbl">${st.exams.slice(-5).reverse().map(x => `<tr><td>${new Date(x.t).toLocaleString('vi-VN')}</td><td>${x.score}/${x.n}</td><td>${(x.score / x.n * 10).toFixed(1)} điểm</td></tr>`).join('')}</table>` : ''}</div>`;
    const grid = `<div class="grid">${E.qs.map((x, k) => { let c = ''; if (E.done) { const q = model.qById.get(x.qid); c = MD.correctOf(q, st.ov).includes(x.ans) ? 'r' : 'w'; } else if (x.ans !== null) c = 'a'; return `<button class="${c} ${k === E.i ? 'cur' : ''}" data-go="${k}">${k + 1}</button>`; }).join('')}</div>`;
    const x = E.qs[E.i], q = model.qById.get(x.qid), corr = MD.correctOf(q, st.ov);
    const opts = `<div class="opts">${x.order.map((oi, k) => { const o = q.options[oi]; let cls = ''; if (E.done) cls = corr.includes(o.text) ? 'right' : (o.text === x.ans ? 'wrong' : 'dim'); else if (o.text === x.ans) cls = 'picked'; return `<button class="opt ${cls}" data-eopt="${oi}"><span class="k">${LET[k]}</span><span>${esc(o.text)}</span>${E.done && o.text === x.ans ? '<span class="you">bạn chọn</span>' : ''}</button>`; }).join('')}</div>`;
    let head = '';
    if (E.done) {
      const sc = E.qs.filter(y => MD.correctOf(model.qById.get(y.qid), st.ov).includes(y.ans)).length;
      head = `<div class="card result"><b class="big">${sc}/${E.qs.length}</b> · ${(sc / E.qs.length * 10).toFixed(1)} điểm <span class="hint">(${E.qs.filter(y => y.ans !== null && !y.conf).length} câu chọn "chưa chắc")</span>
        <div class="row"><button class="btn pri" data-act="examReview">Ôn ngay các câu sai</button><button class="btn" data-act="examNew">Đề mới</button></div></div>`;
    }
    const answered = E.qs.filter(y => y.ans !== null).length;
    return `${head}${grid}<div class="card ${E.done ? 'done' : ''}"><div class="meta"><span class="tag">Câu ${E.i + 1}/${E.qs.length}</span>${!E.done && x.ans !== null ? `<span class="tag ${x.conf ? 'ok' : 'warn'}">${x.conf ? 'chắc' : 'chưa chắc'}</span>` : ''}</div>
      <p class="stem">${esc(q.stem)}</p>${opts}${E.done ? `${conflictBlock(q, itemOf(x.itemId))}${q.note ? `<div class="note">💡 ${esc(q.note)}</div>` : ''}` : ''}
      <div class="actions"><button class="btn" data-act="eprev">← </button><button class="btn" data-act="enext">→</button><span class="sp"></span>${E.done ? '' : `<span class="hint">${answered}/${E.qs.length}</span><button class="btn pri" data-act="esubmit">Nộp bài</button>`}</div></div>`;
  }
  function submitExam() {
    const E = st.session.exam; if (!E || E.done) return;
    const t = now(); let sc = 0;
    for (const x of E.qs) {
      const q = model.qById.get(x.qid), item = itemOf(x.itemId);
      const ok = x.ans !== null && MD.correctOf(q, st.ov).includes(x.ans);
      if (ok) sc++;
      const r = { correct: ok, confident: x.ans !== null && x.conf, skipped: x.ans === null, qid: q.id, latencyMs: x.lat, countsForMastery: item.kind !== 'trap' };
      const before = st.items[item.id];
      const delayed = before ? SCH.isDelayed(Object.assign(SCH.emptyItemState(), before), t, SCH.settings(schedSettings())) : false;
      st.items[item.id] = SCH.applyAnswer(before, r, t, deadline(), schedSettings());
      st.q[q.id] = SCH.applyQuestion(st.q[q.id], r, t);
      st.log.push({ t, item: item.id, qid: q.id, ok, conf: r.confident, skip: r.skipped, lat: x.lat, delayed, mode: 'exam', first: !before || !before.attempts });
    }
    E.done = true; E.i = 0; st.exams.push({ t, n: E.qs.length, score: sc }); save(); render();
  }

  /* ---------------- traps ---------------- */
  const FILTERS = {
    examWrong: it => (st.session.examWrong || []).includes(it.id),
    traps: it => it.kind === 'trap' || it.questionIds.some(id => (model.qById.get(id).diffAnswer || []).length) || (st.items[it.id] && (st.items[it.id].state === 'WRONG' || st.items[it.id].state === 'UNSURE')),
  };
  function renderTraps() {
    const conf = model.items.filter(i => i.kind === 'trap');
    const pairs = [];
    const seenPair = new Set();
    for (const q of DATA) for (const id of (q.diffAnswer || [])) { const k = [q.id, id].sort().join(); if (!seenPair.has(k) && model.qById.has(id)) { seenPair.add(k); pairs.push([q, model.qById.get(id)]); } }
    const unresolved = model.items.filter(i => st.items[i.id] && (st.items[i.id].state === 'WRONG' || st.items[i.id].state === 'UNSURE' || st.items[i.id].leechUntil > now()));
    return `<div class="card"><h2>Bẫy & câu chưa vững</h2>
      <div class="row"><button class="btn pri" data-act="trapCram">Ôn tập trung các bẫy (${model.items.filter(FILTERS.traps).length})</button>${st.session.filterFn ? '<button class="btn" data-act="clearFilter">Tắt chế độ ôn bẫy</button>' : ''}</div>
      <h3>1. Đáp án LMS khác kiến thức khoa học (${conf.length})</h3>
      ${conf.map(it => { const q = model.qById.get(it.questionIds[0]); return `<div class="trap"><div class="q">${esc(q.stem)}</div>${conflictBlock(q, it)}</div>`; }).join('') || '<p class="hint">Không có.</p>'}
      <h3>2. Câu gần giống nhưng đáp án khác (${pairs.length} cặp)</h3>
      ${pairs.map(([a, b]) => `<div class="trap"><table><tr><td>${diffHtml(a.stem, b.stem)}</td><td class="ans">${esc(MD.correctOf(a, st.ov).join(' | '))}</td></tr><tr><td>${diffHtml(b.stem, a.stem)}</td><td class="ans">${esc(MD.correctOf(b, st.ov).join(' | '))}</td></tr></table></div>`).join('')}
      <h3>3. Đang sai / chưa chắc / cứng đầu (${unresolved.length})</h3>
      ${unresolved.slice(0, 80).map(it => { const q = model.qById.get(it.questionIds[0]); const x = st.items[it.id]; return `<div class="trap"><div class="q">${esc(q.stem)}</div><div class="ans">→ ${esc(MD.correctOf(q, st.ov).join(' | '))}</div><div class="hint">${STATE_VI[x.state]} · sai ${x.wrong}/${x.attempts}${x.leechUntil > now() ? ' · tạm hoãn tới ' + fmtClock(x.leechUntil) : ''}</div></div>`; }).join('') || '<p class="hint">Chưa có.</p>'}</div>`;
  }

  /* ---------------- settings ---------------- */
  function renderSet() {
    const I = Object.assign({}, SCH.DEFAULTS, st.settings.intervals || {});
    const dl = new Date(deadline());
    const tv = `${String(dl.getHours()).padStart(2, '0')}:${String(dl.getMinutes()).padStart(2, '0')}`;
    const cb = (k, t) => `<label class="chk"><input type="checkbox" data-setting="${k}" ${st.settings[k] ? 'checked' : ''}> ${t}</label>`;
    return `<div class="card"><h2>Cài đặt</h2>
      <div class="row"><label>Giờ thi: <input type="time" id="examTime" value="${tv}"></label><button class="btn" data-act="setTime">Đặt</button>${[1, 2, 4, 6].map(h => `<button class="btn sm" data-hours="${h}">còn ${h}h</button>`).join('')}</div>
      ${cb('shuffle', 'Xáo thứ tự đáp án (không xáo câu có "Both B and C", "All of the above"…)')}${cb('autoAdvance', 'Tự qua câu khi đúng & chắc chắn')}${cb('stemFirst', 'Đọc đề trước, tự nhớ rồi mới hiện lựa chọn')}${cb('showViz', 'Hiện hình minh hoạ theo ngữ cảnh')}
      <h3>Khoảng ôn (heuristic, chỉnh được)</h3><div class="row">
      ${[['iWrong', 'Sai'], ['iUnsure', 'Đúng–chưa chắc'], ['iConfident', 'Đúng–chắc']].map(([k, t]) => `<label>${t}: <input type="number" min="1" max="240" data-interval="${k}" value="${Math.round(I[k] / MIN)}" style="width:4em"> phút</label>`).join('')}</div>
      <h3>Dữ liệu</h3><div class="row"><button class="btn" data-act="export">Xuất tiến độ</button><label class="btn">Nhập tiến độ<input type="file" id="importFile" accept=".json" hidden></label><button class="btn" data-act="reset">Xoá tiến độ</button></div>
      <p class="hint">Tiến độ chỉ lưu trên trình duyệt này (localStorage). ${DATA.length} câu · ${model.items.length} đơn vị (${model.items.filter(i => i.kind === 'concept').length} concept, ${model.items.filter(i => i.kind === 'group').length} nhóm chưa phân concept, ${model.items.filter(i => i.kind === 'trap').length} bẫy LMS).
      <a href="visualizations/preview.html">Xem tất cả hình minh hoạ</a></p></div>`;
  }

  /* ---------------- render & events ---------------- */
  function render() {
    header();
    const main = $('#main');
    destroyViz();
    main.innerHTML = ({ cram: renderCram, dash: renderDash, exam: renderExam, traps: renderTraps, set: renderSet })[mode]();
    const host = main.querySelector('#vizHost[data-viz]');
    if (host) mountViz(host, host.dataset.viz, host.dataset.vizmode);
    const nb = main.querySelector('[data-act="next"]'); if (nb && mode === 'cram') nb.focus({ preventScroll: true });
  }

  document.addEventListener('click', e => {
    const t = e.target.closest('button, [data-mode], [data-hours], [data-exam], [data-go]');
    if (!t) return;
    if (t.dataset.mode) { mode = t.dataset.mode; render(); return; }
    if (t.dataset.hours) { setDeadline(now() + (+t.dataset.hours) * H); mode = 'cram'; render(); return; }
    if (t.dataset.opt !== undefined) { answer(+t.dataset.opt, !(e.shiftKey || armedUnsure), false); return; }
    if (t.dataset.exam) { st.session.exam = buildExam(+t.dataset.exam); save(); render(); return; }
    if (t.dataset.go !== undefined) { st.session.exam.i = +t.dataset.go; st.session.exam.shownAt = now(); save(); render(); return; }
    if (t.dataset.eopt !== undefined) { const E = st.session.exam; if (E.done) return; const x = E.qs[E.i]; const q = model.qById.get(x.qid); x.ans = q.options[+t.dataset.eopt].text; x.conf = !e.shiftKey; x.lat = now() - (E.shownAt || now()); if (E.i < E.qs.length - 1) { E.i++; E.shownAt = now(); } save(); render(); return; }
    const a = t.dataset.act;
    if (!a) return;
    if (a === 'next') nextCard();
    else if (a === 'skip') answer(null, false, true);
    else if (a === 'arm') { armedUnsure = !armedUnsure; render(); }
    else if (a === 'reveal') revealOptions();
    else if (a === 'early') { st.session.allowEarly = true; nextCard(); st.session.allowEarly = false; }
    else if (a === 'exam') { mode = 'exam'; render(); }
    else if (a === 'showviz') { const h = $('#vizHost'); if (h) mountViz(h, t.dataset.viz, 'study'); t.remove(); }
    else if (a === 'setTime') { const v = $('#examTime').value; if (v) { const [hh, mm] = v.split(':').map(Number); const d = new Date(); d.setHours(hh, mm, 0, 0); if (d.getTime() < now()) d.setDate(d.getDate() + 1); setDeadline(d.getTime()); mode = 'cram'; render(); } }
    else if (a === 'eprev') { const E = st.session.exam; E.i = Math.max(0, E.i - 1); render(); }
    else if (a === 'enext') { const E = st.session.exam; E.i = Math.min(E.qs.length - 1, E.i + 1); E.shownAt = now(); render(); }
    else if (a === 'esubmit') submitExam();
    else if (a === 'examNew') { st.session.exam = null; save(); render(); }
    else if (a === 'examReview') {
      const E = st.session.exam;
      st.session.examWrong = [...new Set(E.qs.filter(y => !MD.correctOf(model.qById.get(y.qid), st.ov).includes(y.ans)).map(y => y.itemId))];
      st.session.filterFn = st.session.examWrong.length ? 'examWrong' : null;
      st.session.exam = null; mode = 'cram'; st.session.current = null; save(); nextCard();
    }
    else if (a === 'trapCram') { st.session.filterFn = 'traps'; st.session.current = null; mode = 'cram'; save(); nextCard(); }
    else if (a === 'clearFilter') { st.session.filterFn = null; st.session.examWrong = []; st.session.current = null; save(); mode === 'cram' ? nextCard() : render(); }
    else if (a === 'export') { const b = new Blob([STO.exportJSON(st)], { type: 'application/json' }); const u = URL.createObjectURL(b); const l = document.createElement('a'); l.href = u; l.download = 'ge1013-tien-do.json'; l.click(); setTimeout(() => URL.revokeObjectURL(u), 2000); }
    else if (a === 'reset') { if (confirm('Xoá toàn bộ tiến độ học trên trình duyệt này?')) { st = STO.blank(now()); save(); render(); } }
  });
  document.addEventListener('change', e => {
    const t = e.target;
    if (t.dataset.setting) { st.settings[t.dataset.setting] = t.checked; save(); }
    if (t.dataset.interval) { st.settings.intervals = Object.assign({}, st.settings.intervals, { [t.dataset.interval]: Math.max(1, +t.value) * MIN }); save(); }
    if (t.id === 'importFile' && t.files[0]) { t.files[0].text().then(txt => { try { st = STO.importJSON(st, txt, now()); save(); render(); alert('Đã nhập tiến độ.'); } catch (err) { alert('File không hợp lệ'); } }); }
  });
  document.addEventListener('keydown', e => {
    if (e.target.tagName === 'INPUT' || e.metaKey || e.ctrlKey || e.altKey) return;
    const code = e.code || '';
    let idx = -1;
    if (/^Digit[1-8]$/.test(code)) idx = +code.slice(5) - 1;
    else if (/^Numpad[1-8]$/.test(code)) idx = +code.slice(6) - 1;
    else if (/^Key[A-H]$/.test(code)) idx = code.charCodeAt(3) - 65;
    if (mode === 'cram') {
      const cur = st.session.current;
      if (!cur) return;
      if (cur.phase === 'question') {
        if (cur.stemOnly && (code === 'Space' || code === 'Enter')) { e.preventDefault(); revealOptions(); return; }
        if (code === 'Digit0' || code === 'Numpad0' || code === 'Minus') { e.preventDefault(); answer(null, false, true); return; }
        if (idx >= 0 && idx < cur.order.length) { e.preventDefault(); answer(cur.order[idx], !(e.shiftKey || armedUnsure), false); return; }
      } else if ((cur.phase === 'feedback' || (cur.phase === 'viz' && cur.done)) && (code === 'Enter' || code === 'Space')) { e.preventDefault(); nextCard(); }
      else if (cur.phase === 'viz' && !cur.done && (code === 'Escape' || code === 'Digit0')) { e.preventDefault(); nextCard(); }
    } else if (mode === 'exam' && st.session.exam) {
      const E = st.session.exam;
      if (code === 'ArrowRight') { E.i = Math.min(E.qs.length - 1, E.i + 1); E.shownAt = now(); render(); }
      else if (code === 'ArrowLeft') { E.i = Math.max(0, E.i - 1); render(); }
      else if (idx >= 0 && !E.done && idx < E.qs[E.i].order.length) { const x = E.qs[E.i]; const q = model.qById.get(x.qid); x.ans = q.options[x.order[idx]].text; x.conf = !e.shiftKey; x.lat = now() - (E.shownAt || now()); if (E.i < E.qs.length - 1) { E.i++; E.shownAt = now(); } save(); render(); }
    }
  });
  setInterval(() => { if (document.visibilityState === 'visible') header(); }, 30000);
  window.addEventListener('pagehide', save);
  render();
  window.__ge = { model, get st() { return st; }, nextCard, answer, stats };
})();
