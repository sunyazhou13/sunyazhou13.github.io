/* ============================================================
   如何读论文 · 交互课件播放器
   数据/素材源自 Moonlight 原课程；本站为学习目的整理还原。
   ============================================================ */

const AV = new URL(import.meta.url).searchParams.get('v') || '';
const VS = (p) => p + (AV ? '?v=' + AV : '');
const ROOT = '/assets/AISource/reading-guide/';
const app = document.getElementById('rg-app');
const LANG = app.dataset.lang === 'en' ? 'en' : 'zh';

const T = LANG === 'en' ? {
  brand: 'How to Read Papers', subtitle: 'Interactive course',
  lesson: 'Lesson', choose: 'Choose a lesson', next: 'Next', prev: 'Previous',
  step: 'Step', guide: 'Guide', me: 'Me', hint: 'Click Next to follow along',
  nextLesson: 'Next lesson →', allDone: 'Course complete',
  optCorrect: 'Correct', optWrong: 'Not quite — try again',
  quizHint: 'Choose an answer', done: 'Done', terms: 'Key terms',
  source: 'Content adapted from Moonlight', videoHint: 'Demo video · subtitles follow the timeline',
  paperHint: 'Paper page', play: 'Play', pause: 'Pause',
  chapters: 'Sections',
} : {
  brand: '如何读论文', subtitle: '交互课件',
  lesson: '课程', choose: '选择课程', next: '下一步', prev: '上一步',
  step: '第', guide: '讲解', me: '我', hint: '点「下一步」跟着学',
  nextLesson: '下一讲 →', allDone: '全部完成',
  optCorrect: '答对了', optWrong: '再想想',
  quizHint: '选择一个答案', done: '完成', terms: '学到的术语',
  source: '内容整理自 Moonlight', videoHint: '演示视频 · 字幕跟随时间轴',
  paperHint: '论文页', play: '播放', pause: '暂停',
  chapters: '章节',
};

let course = null;          // { lang, lessons:[...] }
let lessonIdx = 0;
let stepIdx = 0;
let paperHTML = { zh: '', en: '' };
let videoEl = null;
let videoRaf = null;

/* ---------- 工具函数 ---------- */
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[c]));
// 解析 *强调* → <em>，其余转义。保留 <textHint>/<textBest> 类标记的含义为强调
function fmt(s) {
  if (s == null) return '';
  let out = esc(s);
  out = out.replace(/\*([^*]+)\*/g, '<em>$1</em>');
  out = out.replace(/<\/?textHint>|<textBest>|<\/textBest>/g, '<em>');
  // 上面把闭合也替成 <em> 不严谨；用二次修正
  out = out.replace(/<em>([^<]*)<em>/g, '<em>$1</em>');
  return out;
}
function chipIndex(step) {
  if (!step || !step.chip) return -1;
  return step.chip;
}

/* ---------- 加载 ---------- */
async function load() {
  const [cDoc, pZh, pEn] = await Promise.all([
    fetch(VS(ROOT + 'data/course-' + LANG + '.json')).then(r => r.json()),
    fetch(ROOT + 'data/paper-zh.html').then(r => r.text()),
    fetch(ROOT + 'data/paper-en.html').then(r => r.text()),
  ]);
  course = cDoc;
  paperHTML = { zh: pZh, en: pEn };
  renderShell();
  goLesson(0, 0);
}

/* ---------- 外壳 ---------- */
function renderShell() {
  app.innerHTML = `
    <div class="rg-top">
      <div class="rg-topbar">
        <span class="rg-brand">${T.brand}<small>${T.subtitle}</small></span>
        <select class="rg-lesson-select" id="rg-select" aria-label="${T.choose}"></select>
        <button class="rg-btn" id="rg-lang" title="Switch language">${LANG === 'zh' ? 'EN' : '中文'}</button>
      </div>
      <div class="rg-progress">
        <span id="rg-pos">1 / 1</span>
        <div class="rg-progress-track"><div class="rg-progress-fill" id="rg-fill"></div></div>
        <span id="rg-lesson-title"></span>
      </div>
      <div class="rg-chips" id="rg-chips"></div>
    </div>
    <div class="rg-stage">
      <div class="rg-viewer" id="rg-viewer"></div>
      <div class="rg-side">
        <div id="rg-bubbles" style="display:flex;flex-direction:column;gap:.8rem"></div>
        <div class="rg-side-spacer"></div>
        <div class="rg-nav">
          <button class="rg-btn" id="rg-prev">← ${T.prev}</button>
          <button class="rg-btn rg-btn-primary" id="rg-next">${T.next} →</button>
          <span class="rg-pos" id="rg-stepno"></span>
        </div>
      </div>
    </div>
    <p class="rg-foot">${T.source} · <a href="${LANG === 'zh' ? 'https://www.themoonlight.io/zh/reading-guide' : 'https://www.themoonlight.io/en/reading-guide'}" target="_blank" rel="noopener">themoonlight.io ↗</a></p>
  `;
  const sel = document.getElementById('rg-select');
  course.lessons.forEach((l, i) => {
    const o = document.createElement('option');
    o.value = i; o.textContent = `${l.no} · ${l.title}`;
    sel.appendChild(o);
  });
  sel.addEventListener('change', e => goLesson(+e.target.value, 0));
  document.getElementById('rg-lang').addEventListener('click', () => {
    location.href = LANG === 'zh' ? '/en/tools/reading-guide/' : '/tools/reading-guide/';
  });
  document.getElementById('rg-prev').addEventListener('click', () => step(-1));
  document.getElementById('rg-next').addEventListener('click', () => step(1));
  document.addEventListener('keydown', onKey);
}

function onKey(e) {
  if (e.target.tagName === 'SELECT' || e.target.tagName === 'INPUT') return;
  if (e.key === 'ArrowRight') { e.preventDefault(); step(1); }
  else if (e.key === 'ArrowLeft') { e.preventDefault(); step(-1); }
}

function goLesson(i, s) {
  stopVideo();
  lessonIdx = i; stepIdx = s;
  document.getElementById('rg-select').value = i;
  renderStep();
}
function step(d) {
  const steps = course.lessons[lessonIdx].steps;
  const n = stepIdx + d;
  if (n < 0) return;
  if (n >= steps.length) {
    if (lessonIdx < course.lessons.length - 1) { goLesson(lessonIdx + 1, 0); }
    return;
  }
  stopVideo();
  stepIdx = n;
  renderStep();
}

/* ---------- 渲染当前步 ---------- */
function renderStep() {
  const lesson = course.lessons[lessonIdx];
  const steps = lesson.steps;
  const s = steps[stepIdx];

  document.getElementById('rg-pos').textContent = `${stepIdx + 1} / ${steps.length}`;
  document.getElementById('rg-stepno').textContent = `${T.step} ${stepIdx + 1} / ${steps.length}`;
  document.getElementById('rg-lesson-title').textContent = `${lesson.no} · ${lesson.title}`;
  document.getElementById('rg-fill').style.width = ((stepIdx + 1) / steps.length * 100) + '%';
  document.getElementById('rg-prev').disabled = (stepIdx === 0);
  document.getElementById('rg-next').disabled = (stepIdx === steps.length - 1 && lessonIdx === course.lessons.length - 1);

  // 章节 chips：收集本课所有 chip（去重），点最近的匹配步
  renderChips(lesson, s);

  // 讲解气泡
  renderBubbles(s);

  // 主视图
  const viewer = document.getElementById('rg-viewer');
  viewer.innerHTML = '';
  switch (s.kind) {
    case 'cover': renderCover(viewer, s, lesson); break;
    case 'break': renderBreak(viewer, s); break;
    case 'paper': renderPaper(viewer, s); break;
    case 'board': renderBoard(viewer, steps); break;
    case 'study': renderStudy(viewer, s); break;
    case 'demo': renderDemo(viewer, s); break;
    case 'quiz': renderQuiz(viewer, s); break;
    case 'summary': renderSummary(viewer, s, lesson); break;
    default: renderCover(viewer, s, lesson);
  }
}

function renderChips(lesson, s) {
  const box = document.getElementById('rg-chips');
  const seen = [];
  lesson.steps.forEach((x, i) => {
    if (x.chip && !seen.find(y => y.text === x.chip)) seen.push({ text: x.chip, i });
  });
  box.innerHTML = seen.map(c =>
    `<span class="rg-chip${s.chip === c.text ? ' active' : ''}" data-i="${c.i}">${esc(c.text)}</span>`
  ).join('');
  box.querySelectorAll('.rg-chip').forEach(el => {
    el.addEventListener('click', () => { stepIdx = +el.dataset.i; renderStep(); });
  });
  const active = box.querySelector('.rg-chip.active');
  if (active) active.scrollIntoView({ block: 'nearest', inline: 'center' });
}

function renderBubbles(s) {
  const box = document.getElementById('rg-bubbles');
  let html = '';
  if (s.guide) {
    html += `<div class="rg-bubble guide"><span class="who">${T.guide} · Moonlight</span>${fmt(s.guide)}</div>`;
  }
  if (s.me) {
    const me = typeof s.me === 'string' ? { text: s.me } : s.me;
    if (me.text) html += `<div class="rg-bubble me"><span class="who">${T.me}${me.mood ? `<span class="mood">[${esc(me.mood)}]</span>` : ''}</span>${fmt(me.text)}</div>`;
  }
  if (!html) html = `<div class="rg-bubble me" style="opacity:.6">${T.hint}</div>`;
  box.innerHTML = html;
}

/* ---------- 论文页（paper） ---------- */
function renderPaper(viewer, s) {
  viewer.innerHTML = `
    <div class="rg-viewer-bar"><span class="dot"></span><span class="dot"></span><span class="dot"></span>
      <span class="fname">Attention Is All You Need.pdf</span></div>
    <div class="rg-viewport" id="rg-viewport">
      <div id="rg-paper">${paperHTML[LANG]}</div>
    </div>
    <div class="rg-vp-hint">${T.paperHint}${s.hidden ? ' · ' + (LANG === 'zh' ? '先遮住' : 'covered') : ''}</div>
  `;
  const paper = viewer.querySelector('#rg-paper');

  // 1) 激活 marks（高亮）
  const marks = s.marks || [];
  paper.querySelectorAll('[data-mark]').forEach(el => {
    const m = el.getAttribute('data-mark');
    // 只激活完全匹配或 Ko 后缀对应的 gloss
    if (marks.includes(m)) el.setAttribute('data-active', 'true');
    else el.setAttribute('data-active', 'false');
  });

  // 2) 标签（chip 对应的 data-tag）
  if (s.chip) {
    paper.querySelectorAll('[data-tag]').forEach(el => {
      const tag = el.getAttribute('data-tag');
      if (tag && String(s.chip).includes(tag)) {
        el.setAttribute('data-attached', 'true');
        el.classList.remove('invisible');
      }
    });
  }

  // 3) 圈注 circle
  paper.querySelectorAll('.rg-ring').forEach(el => el.classList.remove('rg-ring'));
  const circles = s.circle ? (Array.isArray(s.circle) ? s.circle : [s.circle]) : [];
  circles.forEach(c => {
    const el = paper.querySelector(`[data-region="${c}"]`);
    if (el) el.classList.add('rg-ring');
  });

  // 4) 聚焦 focus：对 PaperCamera 内部的变换层做平移缩放，把目标 region 移到视口中心
  const focusTarget = s.focus && s.focus !== 'page' && s.focus !== 'whole'
    ? paper.querySelector(`[data-region="${s.focus}"]`)
    : null;
  const cam = paper.querySelector('.lesson_camera__PmkKC') || paper.firstElementChild?.firstElementChild;
  const paperSheet = cam ? cam.firstElementChild : null;
  requestAnimationFrame(() => {
    const vp = viewer.querySelector('#rg-viewport');
    const vw = vp.clientWidth, vh = vp.clientHeight;
    if (!cam) return;
    // 先关掉过渡与变换，强制 reflow，读取纸张在"原始未缩放坐标系"里的坐标
    cam.style.transition = 'none';
    cam.style.transform = 'translate(0px, 0px) scale(1)';
    void cam.offsetWidth; // reflow
    const sr = paperSheet.getBoundingClientRect();
    const pw = paperSheet.offsetWidth;
    const put = (tf) => {
      requestAnimationFrame(() => {
        cam.style.transition = ''; // 恢复过渡，产生平滑聚焦动画
        cam.style.transform = tf;
      });
    };
    if (!focusTarget) {
      const scale = Math.min(1, (vw - 40) / pw);
      put(`translate(${(vw - pw * scale) / 2}px, 24px) scale(${scale})`);
      return;
    }
    const r = focusTarget.getBoundingClientRect();
    // region 相对纸张左上角的原始偏移（缩放前的真实坐标）
    const x = r.left - sr.left, y = r.top - sr.top;
    // 让聚焦区域宽度约占视口 88%，再夹在合理区间；宽句会缩小，短标记会放大
    const scale = Math.min(2.8, Math.max(0.75, (vw * 0.88) / Math.max(60, r.width)));
    const tx = vw / 2 - (x + r.width / 2) * scale;
    const ty = vh / 2 - (y + r.height / 2) * scale;
    put(`translate(${tx}px, ${ty}px) scale(${scale})`);
  });
  if (s.hidden) paper.style.opacity = '.25';
}

/* ---------- 封面 ---------- */
function renderCover(viewer, s, lesson) {
  viewer.innerHTML = `
    <div class="rg-center">
      <div class="rg-cover-mark">📖</div>
      <div class="eyebrow">AI · ${LANG === 'zh' ? '工学篇' : 'Engineering'}</div>
      <h2>${esc(s.title || lesson.title)}</h2>
      <p>${esc(lesson.no)} · ${esc(lesson.min)}</p>
      <button class="rg-btn rg-btn-primary" id="rg-cover-start">${T.next} →</button>
    </div>`;
  viewer.querySelector('#rg-cover-start').addEventListener('click', () => step(1));
}

/* ---------- 转场 ---------- */
function renderBreak(viewer, s) {
  viewer.innerHTML = `
    <div class="rg-center">
      <div class="eyebrow">${esc(s.eyebrow || '')}</div>
      <h2>${esc(s.title || '')}</h2>
      <p>${fmt(s.body || '')}</p>
      <button class="rg-btn rg-btn-primary" id="rg-break-btn">${esc(s.buttonLabel || T.next)} →</button>
    </div>`;
  viewer.querySelector('#rg-break-btn').addEventListener('click', () => step(1));
}

/* ---------- 测验 ---------- */
function renderQuiz(viewer, s) {
  viewer.innerHTML = `
    <div class="rg-center">
      ${s.eyebrow ? `<div class="eyebrow">${esc(s.eyebrow)}</div>` : ''}
      ${s.setup ? `<p>${fmt(s.setup)}</p>` : ''}
      ${s.quote ? `<p style="font-size:1.15rem">${fmt(s.quote)}</p>` : ''}
      <h2 style="font-size:1.2rem">${fmt(s.question || T.quizHint)}</h2>
      <div class="rg-quiz-opts">
        ${(s.options || []).map((o, i) => `<button class="rg-quiz-opt" data-i="${i}">${esc(String.fromCharCode(65+i))}. ${fmt(o)}</button>`).join('')}
      </div>
      <div class="rg-quiz-note" id="rg-quiz-note"></div>
    </div>`;
  viewer.querySelectorAll('.rg-quiz-opt').forEach(btn => {
    btn.addEventListener('click', () => {
      const i = +btn.dataset.i;
      const correct = i === s.answerIndex;
      viewer.querySelectorAll('.rg-quiz-opt').forEach(b => b.classList.remove('correct', 'wrong'));
      btn.classList.add(correct ? 'correct' : 'wrong');
      const note = viewer.querySelector('#rg-quiz-note');
      note.innerHTML = `<strong style="color:${correct ? '#16a34a' : '#dc2626'}">${correct ? T.optCorrect : T.optWrong}</strong><br>${fmt(correct ? (s.correctNote || s.wrongNote) : (s.wrongNote || s.correctNote))}`;
    });
  });
}

/* ---------- 总结 ---------- */
function renderSummary(viewer, s, lesson) {
  const isLast = lessonIdx === course.lessons.length - 1;
  const terms = s.terms || (s.termGroups || []).flatMap(g => g.terms || []);
  viewer.innerHTML = `
    <div class="rg-center" style="align-items:stretch;text-align:left">
      <div class="rg-summary">
        ${s.completeImage ? `<img class="rg-done-img" src="${s.completeImage}" alt="${esc(s.shout || '')}">` : ''}
        <div class="rg-shout">${fmt(s.shout || '')}</div>
        <h2>${esc(s.title || T.allDone)}</h2>
        <ul>${(s.points || []).map(p => `<li>${fmt(p)}</li>`).join('')}</ul>
        ${terms.length ? `<div class="rg-terms"><strong>${esc(s.termsLabel || T.terms)}</strong><div>${terms.map(t => `<span class="rg-term">${fmt(t)}</span>`).join('')}</div></div>` : ''}
        ${s.achievement ? `<p style="margin-top:1rem;color:var(--rg-ink-mute)">${fmt(s.achievement)}</p>` : ''}
        <div style="margin-top:1.2rem;display:flex;gap:.6rem">
          ${isLast ? '' : `<button class="rg-btn rg-btn-primary" id="rg-sum-next">${T.nextLesson}</button>`}
          <button class="rg-btn" id="rg-sum-replay">${LANG === 'zh' ? '重学本课' : 'Replay lesson'}</button>
        </div>
      </div>
    </div>`;
  const nx = viewer.querySelector('#rg-sum-next');
  if (nx) nx.addEventListener('click', () => goLesson(lessonIdx + 1, 0));
  viewer.querySelector('#rg-sum-replay').addEventListener('click', () => goLesson(lessonIdx, 0));
}

/* ---------- 黑板（board）：累积展示前面所有 write ---------- */
function renderBoard(viewer, steps) {
  // 收集从本课开头到当前步连续的 board.write
  const writes = [];
  for (let i = 0; i <= stepIdx; i++) {
    const s = steps[i];
    if (s.kind === 'board' && s.write) {
      // fresh=true 表示清板重来
      if (s.fresh) writes.length = 0;
      writes.push(s.write);
    }
  }
  viewer.innerHTML = `
    <div class="rg-board">
      <div style="font-size:.8rem;opacity:.6;margin-bottom:.6rem">${LANG === 'zh' ? '黑板推演' : 'Board'}</div>
      ${writes.map(w => renderWrite(w)).join('') || `<div class="rg-write" style="opacity:.5">${T.hint}</div>`}
    </div>`;
}
function renderWrite(w) {
  if (w.kind === 'title') return `<h3>${fmt(w.text)}</h3>`;
  if (w.kind === 'stat') {
    return `<div class="rg-write rg-stat"><b>${esc(w.value)}</b><span>${fmt(w.label)}</span></div>
      ${w.note ? `<div class="rg-write" style="font-size:.82rem;opacity:.7">${fmt(w.note)}</div>` : ''}
      ${w.source ? `<div class="rg-write" style="font-size:.78rem"><a href="${w.source.url}" target="_blank" rel="noopener">${esc(w.source.label)} ↗</a></div>` : ''}`;
  }
  if (w.kind === 'line') return `<div class="rg-write${w.follows ? ' follows' : ''}">${fmt(w.text)}</div>`;
  if (w.kind === 'list') return `<div class="rg-write">${(w.items || []).map(x => `<div>· ${fmt(x)}</div>`).join('')}</div>`;
  return `<div class="rg-write">${fmt(w.text || '')}</div>`;
}

/* ---------- 学习卡（study）：图 / 表 / 公式 ---------- */
function renderStudy(viewer, s) {
  const target = s.target || '';
  const lit = Array.isArray(s.lit) ? s.lit : (s.lit ? [s.lit] : []);
  let inner = '';

  if (target === 'figure') {
    // 论文 Figure 1 图片 + 解释文字
    inner = `
      <div class="rg-target-title">Figure 1 · The Transformer model architecture</div>
      <img class="rg-figure-img" src="${ROOT}images/attention-figure1.png" alt="Figure 1: The Transformer - model architecture.">
    `;
  } else if (target.startsWith('equation')) {
    inner = renderEquationStudy(target, lit, s);
  } else if (target.startsWith('legend') || target.includes('table')) {
    inner = renderTableStudy(target, lit, s);
  } else {
    inner = `<div class="rg-target-title">${esc(target)}</div><div class="rg-quiz-note">${fmt(s.guide || '')}</div>`;
  }
  viewer.innerHTML = `<div class="rg-study${s.dark ? ' dark' : ''}">${inner}</div>`;
}

function renderEquationStudy(target, lit, s) {
  if (target === 'equationFamiliar') {
    const on = (id) => lit.includes(id) ? 'rg-on' : (lit.length ? 'rg-dim' : '');
    return `
      <div class="rg-target-title">${LANG === 'zh' ? '把句子写成式子' : 'Turn a sentence into an equation'}</div>
      <div class="rg-lit ${on('famDistance')}" data-lit="famDistance" style="padding:.4rem 0">${LANG === 'zh' ? '距离 = 速度 × 时间' : 'distance = speed × time'}</div>
      <div class="rg-lit ${on('famTime')}" data-lit="famTime" style="padding:.4rem 0">d = v · t</div>
      <div class="rg-lit ${on('famDivide')}" data-lit="famDivide" style="padding:.4rem 0">${LANG === 'zh' ? '速度 = 距离 ÷ 时间' : 'speed = distance ÷ time'}</div>
      <div style="margin-top:1rem;font-family:serif;font-size:1.1rem">Attention(Q, K, V) = softmax(QK<sup>T</sup> / √d<sub>k</sub>) V</div>
    `;
  }
  if (target === 'equationPhrases') {
    const rows = LANG === 'zh' ? [
      ['距离', 'd'], ['时间', 't'], ['除以', '÷ 或 /'], ['对…求和', 'Σ'], ['平均', '1/n · Σ'],
    ] : [
      ['distance', 'd'], ['time', 't'], ['divided by', '÷ or /'], ['sum over', 'Σ'], ['average', '1/n · Σ'],
    ];
    return `<div class="rg-target-title">${LANG === 'zh' ? '文中表达 → 式子写法' : 'Phrases → equations'}</div>
      <table style="width:100%;border-collapse:collapse"><tbody>${rows.map(r =>
        `<tr><td style="padding:.45rem;border-bottom:1px solid rgba(128,128,128,.25)">${esc(r[0])}</td><td style="padding:.45rem;border-bottom:1px solid rgba(128,128,128,.25);font-family:serif">${esc(r[1])}</td></tr>`
      ).join('')}</tbody></table>`;
  }
  return `<div class="rg-target-title">${LANG === 'zh' ? '公式 (1)' : 'Equation (1)'}</div>
    <div style="font-family:serif;font-size:1.3rem;padding:1rem 0">Attention(Q, K, V) = softmax(QK<sup>T</sup> / √d<sub>k</sub>) V</div>`;
}

function renderTableStudy(target, lit, s) {
  const on = (id) => lit.includes(id) ? 'rg-on' : (lit.length ? 'rg-dim' : '');
  if (target.startsWith('legend')) {
    return `<div class="rg-target-title">${LANG === 'zh' ? '图例与注释' : 'Legend and note'}</div>
      <div class="rg-lit ${on('legendBox')}" style="border:1px solid rgba(128,128,128,.4);padding:1rem;border-radius:8px">
        <div>— 模型 A　　● 模型 B　　▲ 模型 C <span style="opacity:.6">(${LANG === 'zh' ? '图例' : 'legend'})</span></div>
      </div>
      <div style="margin-top:.8rem;opacity:.75;font-size:.9rem">Note: ${LANG === 'zh' ? '表格下方的小字，补充读表所需信息。' : 'The note below a table adds info needed to read it.'}</div>`;
  }
  // Table 2 简化还原
  const rows = [
    ['ByteNet', '23.75', '—'], ['ConvS2S [9]', '25.16', '40.46'],
    ['GNMT + RL Ensemble [38]', '26.30', '41.16'],
    ['Transformer (base)', '27.3', '38.1'], ['Transformer (big)', '28.4', '41.8'],
  ];
  return `<div class="rg-target-title">Table 2 · BLEU (EN-DE / EN-FR)</div>
    <table style="width:100%;border-collapse:collapse;font-size:.92rem"><tbody>
      ${rows.map(r => `<tr><td style="padding:.4rem;border-bottom:1px solid rgba(128,128,128,.25)">${esc(r[0])}</td><td style="padding:.4rem;border-bottom:1px solid rgba(128,128,128,.25)">${r[1]}</td><td style="padding:.4rem;border-bottom:1px solid rgba(128,128,128,.25)">${r[2]}</td></tr>`).join('')}
    </tbody></table>`;
}

/* ---------- 视频演示（demo）：时间轴字幕 + 高亮热区 ---------- */
function renderDemo(viewer, s) {
  const v = s.video || {};
  const actions = s.actions || [];
  stopVideo();
  viewer.innerHTML = `
    <div class="rg-demo-wrap">
      <div class="rg-demo-rel">
        <video class="rg-demo-video" id="rg-video" src="${v.src || ''}" poster="${v.poster || ''}" playsinline controls preload="metadata"></video>
        <div class="rg-demo-spot" id="rg-spot" hidden></div>
      </div>
      <div style="font-size:.78rem;color:var(--rg-ink-mute)">${T.videoHint}</div>
      <div class="rg-demo-actions" id="rg-actions">
        ${actions.map((a, i) => `<div class="rg-demo-action" data-i="${i}"><span class="t">${fmtTime(a.at)}</span>${fmt(a.text)}</div>`).join('')}
      </div>
    </div>`;
  videoEl = viewer.querySelector('#rg-video');
  const spot = viewer.querySelector('#rg-spot');
  const acts = viewer.querySelectorAll('.rg-demo-action');
  const rel = viewer.querySelector('.rg-demo-rel');
  acts.forEach(el => el.addEventListener('click', () => {
    if (!videoEl) return;
    videoEl.currentTime = actions[+el.dataset.i].at;
    videoEl.play().catch(() => {});
  }));
  const update = () => {
    if (!videoEl) return;
    const t = videoEl.currentTime;
    let active = -1;
    actions.forEach((a, i) => { if (t >= a.at) active = i; });
    acts.forEach((el, i) => el.classList.toggle('active', i === active));
    // 热区
    const a = actions[active];
    if (a && a.spot && videoEl.videoWidth) {
      const vw = videoEl.clientWidth, vh = videoEl.clientHeight;
      const topOff = videoEl.offsetTop;
      spot.hidden = false;
      spot.style.left = (vw * a.spot.x) + 'px';
      spot.style.top = (topOff + vh * a.spot.y) + 'px';
      spot.style.width = (vw * a.spot.width) + 'px';
      spot.style.height = (vh * a.spot.height) + 'px';
    } else spot.hidden = true;
    videoRaf = requestAnimationFrame(update);
  };
  videoEl.addEventListener('play', () => { if (videoRaf) cancelAnimationFrame(videoRaf); update(); });
  videoEl.addEventListener('pause', () => { if (videoRaf) cancelAnimationFrame(videoRaf); });
}
function fmtTime(sec) {
  sec = sec || 0;
  const m = Math.floor(sec / 60), s = Math.floor(sec % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}
function stopVideo() {
  if (videoRaf) { cancelAnimationFrame(videoRaf); videoRaf = null; }
  if (videoEl) { try { videoEl.pause(); } catch (e) {} videoEl = null; }
}

/* ---------- 启动 ---------- */
load().catch(err => {
  app.innerHTML = `<p style="color:#c00">加载课件失败：${esc(err.message)}</p>`;
  console.error(err);
});
