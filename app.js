/* ================= Forward Checker – App logic ================= */
(function () {
  'use strict';

  const $ = s => document.querySelector(s);
  const $$ = s => Array.from(document.querySelectorAll(s));

  // ---------- Safe localStorage ----------
  const store = {
    get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* ignore */ } }
  };

  const prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
  const state = {
    lang: store.get('fc_lang', 'en'),
    elder: store.get('fc_elder', false),
    dark: store.get('fc_dark', prefersDark),
    history: store.get('fc_history', []),
    quizBest: store.get('fc_quizbest', 0),
    last: null,        // { text, result, id }
    speaking: false
  };

  const t = k => (I18N[state.lang] && I18N[state.lang][k] !== undefined) ? I18N[state.lang][k] : (I18N.en[k] !== undefined ? I18N.en[k] : k);
  const L = obj => obj[state.lang] || obj.en;
  const speechLang = () => ({ en: 'en-IN', hi: 'hi-IN', ta: 'ta-IN' }[state.lang]);

  // ---------- Toast ----------
  let toastTimer;
  function toast(msg) {
    const el = $('#toast');
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), 2600);
  }

  // ---------- Language ----------
  function applyLang() {
    document.documentElement.lang = state.lang;
    $$('[data-i18n]').forEach(el => { el.textContent = t(el.dataset.i18n); });
    $$('[data-i18n-ph]').forEach(el => { el.placeholder = t(el.dataset.i18nPh); });
    $('#langSelect').value = state.lang;
    if (state.last) renderResult(state.last.text, state.last.result, false);
    renderStats(); renderHistory(); renderDash(); renderQuizIntroIfIdle();
  }

  // ---------- Theme / elder ----------
  function applyTheme() {
    document.body.classList.toggle('dark', state.dark);
    $('#themeBtn').textContent = state.dark ? '☀️' : '🌙';
  }
  function applyElder() {
    document.body.classList.toggle('elder', state.elder);
    $('#elderBtn').setAttribute('aria-pressed', String(state.elder));
  }

  // ---------- Tabs ----------
  function moveIndicator() {
    const active = $('.tab-btn.active'), ind = $('.tab-indicator');
    if (!active) return;
    ind.style.width = active.offsetWidth + 'px';
    ind.style.left = active.offsetLeft + 'px';
  }
  function showTab(name) {
    $$('.tab-btn').forEach(b => b.classList.toggle('active', b.dataset.tab === name));
    $$('.tab-panel').forEach(p => p.classList.toggle('active', p.id === 'tab-' + name));
    moveIndicator();
    if (name === 'learn') renderDash();
    if (name === 'history') renderHistory();
  }

  // ---------- Examples ----------
  function renderExamples() {
    const box = $('#exampleChips');
    box.innerHTML = '';
    EXAMPLES.forEach(ex => {
      const b = document.createElement('button');
      b.className = 'chip';
      b.textContent = ex.icon + ' ' + ex.name;
      b.onclick = () => { $('#msgInput').value = ex.text; updateCount(); runCheck(); };
      box.appendChild(b);
    });
  }

  function updateCount() { $('#charCount').textContent = $('#msgInput').value.length; }

  // ---------- Check ----------
  function runCheck() {
    const text = $('#msgInput').value.trim();
    if (!text) { toast(t('empty')); $('#msgInput').focus(); return; }
    const result = FC.analyze(text);
    const id = Date.now();
    state.last = { text, result, id };
    state.history.unshift({ id, text, score: result.score, level: result.level, date: new Date().toISOString(), helpful: null });
    state.history = state.history.slice(0, 50);
    store.set('fc_history', state.history);
    renderResult(text, result, true);
    renderStats();
    if (state.elder) setTimeout(readAloud, 900);
  }

  function renderResult(text, r, animate) {
    const box = $('#result');
    box.classList.remove('hidden', 'safe', 'susp', 'fake');
    void box.offsetWidth; // restart animation
    box.classList.add(r.level);

    const titles = { safe: t('safeTitle'), susp: t('suspTitle'), fake: t('fakeTitle') };
    const msgs = { safe: t('safeMsg'), susp: t('suspMsg'), fake: t('fakeMsg') };
    const badges = { safe: '✅ SAFE', susp: '⚠️ SUSPICIOUS', fake: '⛔ FAKE' };
    $('#verdictBadge').textContent = badges[r.level];
    $('#verdictTitle').textContent = titles[r.level];
    $('#verdictMsg').textContent = msgs[r.level];

    // gauge + meter
    const C = 326.7;
    const arc = $('#gaugeArc');
    arc.style.strokeDashoffset = C;
    $('#meterFill').style.left = '0%';
    requestAnimationFrame(() => requestAnimationFrame(() => {
      arc.style.strokeDashoffset = C * (1 - r.score / 100);
      $('#meterFill').style.left = r.score + '%';
    }));
    countUp($('#scoreNum'), r.score, animate ? 1100 : 0);

    // reasons
    const ul = $('#reasonList');
    ul.innerHTML = '';
    if (!r.findings.length) {
      ul.innerHTML = `<li style="animation-delay:0s"><span class="r-icon">🎉</span><div class="r-body"><div class="r-title">${t('noReasons')}</div></div></li>`;
    }
    r.findings.forEach((f, i) => {
      const li = document.createElement('li');
      li.style.animationDelay = (i * 0.08) + 's';
      const ex = f.examples && f.examples.length ? `<div class="r-ex">“${f.examples.map(FC.escapeHTML).join('”, “')}”</div>` : '';
      const pts = f.points < 0 ? `<span class="pts good">${f.points}</span>` : `<span class="pts">+${f.points}</span>`;
      li.innerHTML = `<span class="r-icon">${f.icon}</span><div class="r-body"><div class="r-title">${FC.escapeHTML(L(f.label))}</div><div class="r-tip">${FC.escapeHTML(L(f.tip))}</div>${ex}</div>${pts}`;
      ul.appendChild(li);
    });

    // highlighted bubble
    $('#highlighted').innerHTML = FC.highlight(text, r.marks, id => FC.labelOf(id, state.lang));

    // todo
    $('#todoList').innerHTML = t('todo')[r.level].map(s => `<li>${FC.escapeHTML(s)}</li>`).join('');

    // reply / share
    $('#shareReplyBtn').href = 'https://wa.me/?text=' + encodeURIComponent(replyText());
    buildVerifyLinks(text);
    $('#verifyLinks').classList.add('hidden');

    // feedback state
    const h = state.history.find(x => x.id === state.last.id);
    $$('.fb-btn').forEach(b => b.classList.toggle('chosen', !!h && h.helpful === b.dataset.fb));

    if (animate) box.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function countUp(el, target, ms) {
    if (!ms) { el.textContent = target; return; }
    const start = performance.now();
    const step = now => {
      const p = Math.min(1, (now - start) / ms);
      el.textContent = Math.round(target * (1 - Math.pow(1 - p, 3)));
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  function replyText() {
    if (!state.last) return '';
    const r = state.last.result;
    const reasons = r.findings.filter(f => f.points > 0).slice(0, 3).map(f => L(f.label)).join('; ');
    const key = r.level === 'fake' ? 'replyFake' : r.level === 'susp' ? 'replySusp' : 'replySafe';
    return t(key).replace('{reasons}', reasons);
  }

  function buildVerifyLinks(text) {
    const words = text.replace(/https?:\/\/\S+/g, '').replace(/[^\p{L}\p{N}\s]/gu, ' ').split(/\s+/).filter(w => w.length > 3).slice(0, 8).join(' ');
    const q = encodeURIComponent(words);
    const links = [
      { name: '🔎 Google Fact Check', sub: 'toolbox.google.com', url: `https://toolbox.google.com/factcheck/explorer/search/${q};hl=en` },
      { name: '🌐 Google Search', sub: 'search "fact check"', url: `https://www.google.com/search?q=${q}%20fact%20check` },
      { name: '🏛️ PIB Fact Check', sub: 'Govt. of India', url: 'https://factcheck.pib.gov.in/' },
      { name: '📰 Alt News', sub: 'altnews.in', url: `https://www.altnews.in/?s=${q}` }
    ];
    $('#verifyLinks').innerHTML = links.map(l => `<a href="${l.url}" target="_blank" rel="noopener">${l.name}<small>${l.sub}</small></a>`).join('');
  }

  // ---------- Read aloud ----------
  function readAloud() {
    if (!('speechSynthesis' in window)) { toast(t('noTTS')); return; }
    if (state.speaking) { speechSynthesis.cancel(); return; }
    if (!state.last) return;
    const r = state.last.result;
    const titles = { safe: t('safeTitle'), susp: t('suspTitle'), fake: t('fakeTitle') };
    const msgs = { safe: t('safeMsg'), susp: t('suspMsg'), fake: t('fakeMsg') };
    const reasons = r.findings.filter(f => f.points > 0).slice(0, 4).map(f => L(f.label)).join('. ');
    const u = new SpeechSynthesisUtterance(`${titles[r.level]}. ${msgs[r.level]} ${reasons ? t('reasons') + ': ' + reasons + '.' : ''}`);
    u.lang = speechLang();
    u.rate = state.elder ? 0.85 : 0.95;
    const voice = speechSynthesis.getVoices().find(v => v.lang && v.lang.toLowerCase().startsWith(state.lang));
    if (voice) u.voice = voice;
    const btn = $('#speakBtn');
    u.onstart = () => { state.speaking = true; btn.querySelector('span').textContent = t('stop'); btn.firstChild.textContent = '⏹️ '; };
    u.onend = u.onerror = () => { state.speaking = false; btn.querySelector('span').textContent = t('readAloud'); btn.firstChild.textContent = '🔊 '; };
    speechSynthesis.cancel();
    speechSynthesis.speak(u);
  }

  // ---------- Voice input ----------
  let recog = null;
  function toggleMic() {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) { toast(t('noSpeech')); return; }
    const btn = $('#micBtn');
    if (recog) { recog.stop(); return; }
    recog = new SR();
    recog.lang = speechLang();
    recog.interimResults = false;
    recog.continuous = false;
    const base = $('#msgInput').value;
    recog.onresult = e => {
      const said = Array.from(e.results).map(r => r[0].transcript).join(' ');
      $('#msgInput').value = (base ? base + ' ' : '') + said;
      updateCount();
    };
    recog.onerror = () => toast(t('noSpeech'));
    recog.onend = () => { recog = null; btn.classList.remove('recording'); btn.querySelector('span').textContent = t('speak'); };
    btn.classList.add('recording');
    btn.querySelector('span').textContent = t('listening');
    recog.start();
  }

  // ---------- Stats / history ----------
  function renderStats() {
    const h = state.history;
    $('#statChecked').textContent = h.length;
    $('#statCaught').textContent = h.filter(x => x.level === 'fake').length;
    const rated = h.filter(x => x.helpful);
    $('#statHelpful').textContent = rated.length ? Math.round(100 * rated.filter(x => x.helpful === 'yes').length / rated.length) + '%' : '–';
  }

  function timeAgo(iso) {
    const d = new Date(iso);
    return d.toLocaleDateString(undefined, { day: 'numeric', month: 'short' }) + ' · ' + d.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' });
  }

  function renderHistory() {
    const ul = $('#historyList');
    if (!state.history.length) { ul.innerHTML = `<div class="empty">🗂️<br>${t('historyEmpty')}</div>`; return; }
    const titles = { safe: t('safeTitle'), susp: t('suspTitle'), fake: t('fakeTitle') };
    ul.innerHTML = state.history.map(h => `
      <li class="${h.level}" data-id="${h.id}">
        <span class="h-score">${h.score}</span>
        <div class="h-body"><div class="h-text">${FC.escapeHTML(h.text)}</div>
        <div class="h-meta">${titles[h.level]} · ${timeAgo(h.date)}${h.helpful ? ' · ' + (h.helpful === 'yes' ? '👍' : '👎') : ''}</div></div>
      </li>`).join('');
    $$('#historyList li').forEach(li => li.onclick = () => {
      const h = state.history.find(x => String(x.id) === li.dataset.id);
      if (!h) return;
      $('#msgInput').value = h.text; updateCount();
      state.last = { text: h.text, result: FC.analyze(h.text), id: h.id };
      showTab('check');
      renderResult(h.text, state.last.result, true);
    });
  }

  // ---------- Feedback ----------
  function giveFeedback(val) {
    if (!state.last) return;
    const h = state.history.find(x => x.id === state.last.id);
    if (h) { h.helpful = val; store.set('fc_history', state.history); }
    $$('.fb-btn').forEach(b => b.classList.toggle('chosen', b.dataset.fb === val));
    toast(t('thanks'));
    renderStats();
  }

  // ---------- Testing dashboard ----------
  function renderDash() {
    const h = state.history;
    const avg = h.length ? Math.round(h.reduce((s, x) => s + x.score, 0) / h.length) : 0;
    const yes = h.filter(x => x.helpful === 'yes').length, no = h.filter(x => x.helpful === 'no').length;
    const items = [
      [h.length, t('statChecked'), ''], [h.filter(x => x.level === 'fake').length, t('statCaught'), 'red'],
      [avg, t('avgRisk'), ''], [yes, t('helpfulYes'), 'green'], [no, t('helpfulNo'), 'red'],
      [state.quizBest + '/' + QUIZ_LEN, t('quizBest'), '']
    ];
    $('#dash').innerHTML = items.map(([n, l, c]) => `<div class="stat"><span class="stat-num ${c}">${n}</span><span>${l}</span></div>`).join('');
  }

  function exportCSV() {
    const rows = [['date', 'risk_score', 'verdict', 'helpful', 'message']];
    state.history.forEach(h => rows.push([h.date, h.score, h.level, h.helpful || '', h.text.replace(/\s+/g, ' ')]));
    const csv = rows.map(r => r.map(v => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n');
    const blob = new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'forward-checker-test-data.csv';
    document.body.appendChild(a); a.click(); a.remove();
  }

  // ---------- Quiz ----------
  const QUIZ_LEN = 8;
  const quiz = { items: [], i: 0, score: 0, answered: false, running: false };

  function shuffle(a) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

  function renderQuizIntroIfIdle() {
    if (quiz.running) { renderQuestion(); return; }
    $('#quizBody').innerHTML = `
      <p>${t('quizIntro')}</p>
      <div style="font-size:3.5em;margin:10px 0">🕵️</div>
      <p class="h-meta">${t('best')}: ${state.quizBest}/${QUIZ_LEN}</p>
      <button class="btn primary big" id="quizStart">${t('start')}</button>`;
    $('#quizStart').onclick = startQuiz;
  }

  function startQuiz() {
    quiz.items = shuffle(QUIZ).slice(0, QUIZ_LEN);
    quiz.i = 0; quiz.score = 0; quiz.running = true;
    renderQuestion();
  }

  function renderQuestion() {
    if (quiz.i >= quiz.items.length) { endQuiz(); return; }
    quiz.answered = false;
    const q = quiz.items[quiz.i];
    $('#quizBody').innerHTML = `
      <div class="quiz-meta"><span>${t('question')} ${quiz.i + 1} ${t('of')} ${quiz.items.length}</span><span>⭐ ${quiz.score}</span></div>
      <div class="quiz-progress"><div style="width:${(quiz.i / quiz.items.length) * 100}%"></div></div>
      <div class="phone"><div class="phone-head"><span class="avatar">👨‍👩‍👧</span> Family Group</div>
      <div class="bubble">${FC.escapeHTML(q.text)}</div></div>
      <div class="quiz-btns">
        <button class="btn fake" data-ans="fake">⛔ ${t('fake')}</button>
        <button class="btn real" data-ans="real">✅ ${t('real')}</button>
      </div>
      <div id="quizFb"></div>`;
    $$('.quiz-btns .btn').forEach(b => b.onclick = () => answer(b.dataset.ans === 'fake'));
  }

  function answer(saidFake) {
    if (quiz.answered) return;
    quiz.answered = true;
    const q = quiz.items[quiz.i];
    const ok = saidFake === q.fake;
    if (ok) quiz.score++;
    const r = FC.analyze(q.text);
    $$('.quiz-btns .btn').forEach(b => { b.disabled = true; b.style.opacity = (b.dataset.ans === (q.fake ? 'fake' : 'real')) ? '1' : '.35'; });
    $('#quizFb').innerHTML = `
      <div class="quiz-feedback ${ok ? 'ok' : 'no'}">
        <b>${ok ? t('correct') : t('wrong')}</b> — ${q.fake ? '⛔ ' + t('fake') : '✅ ' + t('real')}<br>
        ${FC.escapeHTML(q.why)}<br>
        <small class="h-meta">${t('ourScore')}: <b>${r.score}</b>/100</small>
      </div>
      <button class="btn primary" id="quizNext" style="margin-top:14px">${t('next')} ➜</button>`;
    $('#quizNext').onclick = () => { quiz.i++; renderQuestion(); };
  }

  function endQuiz() {
    quiz.running = false;
    if (quiz.score > state.quizBest) { state.quizBest = quiz.score; store.set('fc_quizbest', quiz.score); }
    const pct = quiz.score / quiz.items.length;
    const msg = pct >= 0.85 ? t('quizGreat') : pct >= 0.5 ? t('quizGood') : t('quizLow');
    const emoji = pct >= 0.85 ? '🏆' : pct >= 0.5 ? '🥈' : '📘';
    $('#quizBody').innerHTML = `
      <div class="quiz-end">
        <div class="big-emoji">${emoji}</div>
        <p>${t('yourScore')}</p>
        <div class="final">${quiz.score} / ${quiz.items.length}</div>
        <p><b>${msg}</b></p>
        <p class="h-meta">${t('best')}: ${state.quizBest}/${QUIZ_LEN}</p>
        <button class="btn primary big" id="quizAgain">🔁 ${t('playAgain')}</button>
      </div>`;
    $('#quizAgain').onclick = startQuiz;
    if (pct >= 0.85) confetti();
  }

  // little confetti celebration
  function confetti() {
    const colors = ['#6d28d9', '#2563eb', '#16a34a', '#f59e0b', '#ef4444'];
    for (let i = 0; i < 60; i++) {
      const s = document.createElement('span');
      s.style.cssText = `position:fixed;top:-10px;left:${Math.random() * 100}vw;width:8px;height:12px;background:${colors[i % 5]};z-index:200;border-radius:2px;pointer-events:none;transition:transform ${1.5 + Math.random()}s ease-in, opacity 2s;`;
      document.body.appendChild(s);
      requestAnimationFrame(() => { s.style.transform = `translate(${(Math.random() - .5) * 200}px, ${window.innerHeight + 40}px) rotate(${Math.random() * 720}deg)`; s.style.opacity = '0.6'; });
      setTimeout(() => s.remove(), 3000);
    }
  }

  // ---------- Events ----------
  function bind() {
    $$('.tab-btn').forEach(b => b.onclick = () => showTab(b.dataset.tab));
    window.addEventListener('resize', moveIndicator);

    $('#langSelect').onchange = e => { state.lang = e.target.value; store.set('fc_lang', state.lang); applyLang(); };
    $('#themeBtn').onclick = () => { state.dark = !state.dark; store.set('fc_dark', state.dark); applyTheme(); };
    $('#elderBtn').onclick = () => {
      state.elder = !state.elder; store.set('fc_elder', state.elder); applyElder();
      toast(state.elder ? t('elderOn') : t('elderOff')); setTimeout(moveIndicator, 50);
    };

    $('#msgInput').addEventListener('input', updateCount);
    $('#msgInput').addEventListener('keydown', e => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) runCheck(); });
    $('#checkBtn').onclick = runCheck;
    $('#clearBtn').onclick = () => { $('#msgInput').value = ''; updateCount(); $('#result').classList.add('hidden'); state.last = null; $('#msgInput').focus(); };
    $('#pasteBtn').onclick = async () => {
      try { const txt = await navigator.clipboard.readText(); $('#msgInput').value = txt; updateCount(); if (txt.trim()) runCheck(); }
      catch (e) { toast(t('pasteFail')); $('#msgInput').focus(); }
    };
    $('#micBtn').onclick = toggleMic;

    $('#speakBtn').onclick = readAloud;
    $('#copyReplyBtn').onclick = async () => {
      const txt = replyText();
      try { await navigator.clipboard.writeText(txt); toast(t('copied')); }
      catch (e) {
        const ta = document.createElement('textarea'); ta.value = txt; document.body.appendChild(ta); ta.select();
        try { document.execCommand('copy'); toast(t('copied')); } catch (_) { /* ignore */ }
        ta.remove();
      }
    };
    $('#verifyBtn').onclick = () => $('#verifyLinks').classList.toggle('hidden');
    $$('.fb-btn').forEach(b => b.onclick = () => giveFeedback(b.dataset.fb));

    $('#clearHistoryBtn').onclick = () => { state.history = []; store.set('fc_history', []); renderHistory(); renderStats(); toast(t('cleared')); };
    $('#exportBtn').onclick = exportCSV;

    $('#welcomeBtn').onclick = () => { $('#welcome').classList.add('hidden'); store.set('fc_welcomed', true); $('#msgInput').focus(); };
    if ('speechSynthesis' in window) speechSynthesis.getVoices(); // preload voices
  }

  // ---------- Init ----------
  function init() {
    applyTheme(); applyElder(); renderExamples(); bind(); applyLang(); updateCount();
    setTimeout(moveIndicator, 60);
    if (!store.get('fc_welcomed', false)) $('#welcome').classList.remove('hidden');
  }
  document.addEventListener('DOMContentLoaded', init);
})();
