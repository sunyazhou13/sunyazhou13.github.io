/**
 * GitHub 下载加速 — 纯前端链接生成 + 可下载验证
 *
 * 输入 GitHub release / raw / codeload / 签名直链，本地拼出各条镜像加速地址，
 * 用带 Range 的小样本请求实测线路状态（200/206 即证明可下载），点击即可下载。
 * 不做任何中转：所有下载请求由浏览器直接发往镜像站，本工具不代理、不记录流量。
 *
 * 镜像池与 URL 变换规则取自 github-accel-download 技能的 ghdl.py。
 * 类名前缀 ga-，页面见 tools/github-accelerator.md
 */
(function () {
  'use strict';

  var ROOT = document.getElementById('ga-app');
  if (!ROOT) return;

  var LANG = (document.documentElement.lang || '').toLowerCase() === 'en' ? 'en' : 'zh';
  var I18N = {
    zh: {
      'placeholder': 'https://github.com/owner/repo/releases/download/v1.0/file.dmg',
      'empty-url': '请先粘贴 GitHub 下载链接',
      'bad-url': '链接格式不正确，请检查后重试',
      'bad-host': '仅支持 github.com / raw.githubusercontent.com / codeload.github.com / release-assets.githubusercontent.com / objects.githubusercontent.com 的链接',
      'generated': '已生成 {n} 条加速链接，正在检测…',
      'checked': '{n} 条线路：{ok} 条可用 / {bad} 条失败 / {unknown} 条未验证。最快：{best}（{ms} ms）',
      'checked-no-best': '{n} 条线路：{ok} 条可用 / {bad} 条失败 / {unknown} 条未验证。暂无可用线路，仍可手动点击链接尝试',
      'rechecking': '正在重新检测…',
      'cleared': '已清空',
      'copied': '已复制 {n} 条加速链接到剪贴板',
      'copy-row': '已复制该链接',
      'copy-fail': '复制失败，请手动选择链接复制',
      'expired': '该签名直链已于 {t} 过期（有效期约 1 小时），所有线路都会 403，请回 Release 页面重新复制下载链接',
      'expiring': '该签名直链将在 {t} 过期（有效期约 1 小时）',
      'release-page': '这是 Release 页面地址，不是下载直链。请进入页面后右键具体资产复制链接，再粘贴到此处。',
      'th-line': '加速线路', 'th-status': '状态', 'th-detail': '响应 / 大小', 'th-link': '加速地址', 'th-act': '操作',
      'type': '链接类型', 'filename': '文件名', 'direct': '原始直链', 'raw': 'raw 文件',
      'release': 'Release 安装包', 'codeload': '源码包', 'signed': '签名直链', 'unknown-type': 'GitHub 文件',
      'st-ok': '可用', 'st-bad': '失败', 'st-unknown': '未验证', 'st-checking': '检测中',
      'download': '下载', 'copy': '复制', 'open': '打开', 'recheck': '重新检测', 'fastest': '最快',
      'ms': '{ms} ms', 'size': '{size} · {ms} ms', 'reason': 'HTTP {code}',
      'timeout': '超时 9s', 'cors-fail': '跨域受限 / 不可达',
      'notice-title': '关于「验证可下载」',
      'notice': '检测用的是浏览器 Range 小样本请求：返回 200/206 即证明这条线路真的能下载，并显示文件真实大小。少数镜像不开放跨域读取，会显示「未验证」——这不代表不能用，仍可点击下载用真实请求验证。检测完成后按实测响应耗时自动排序，最快的排第一位。结果只反映当前网络与时刻，镜像会失效，速度以实际下载为准。',
      'note-title': '使用说明',
      'note': '① 点击「下载」由浏览器直接访问镜像，不经过本站中转；② 检测后按实测响应自动排序，最快线路排第一；raw 文件可试 jsDelivr；③ 签名直链约 1 小时过期，过期后请回 Release 页重新复制；④ 本站不对第三方镜像的内容与可用性负责，下载后请自行校验文件。'
    },
    en: {
      'placeholder': 'https://github.com/owner/repo/releases/download/v1.0/file.dmg',
      'empty-url': 'Paste a GitHub download URL first',
      'bad-url': 'Malformed URL, please check and try again',
      'bad-host': 'Only github.com / raw.githubusercontent.com / codeload.github.com / release-assets.githubusercontent.com / objects.githubusercontent.com links are supported',
      'generated': 'Generated {n} accelerated links, checking now…',
      'checked': '{n} lines: {ok} OK / {bad} failed / {unknown} unverified. Fastest: {best} ({ms} ms)',
      'checked-no-best': '{n} lines: {ok} OK / {bad} failed / {unknown} unverified. No working line right now — you can still try the links manually',
      'rechecking': 'Re-checking…',
      'cleared': 'Cleared',
      'copied': 'Copied {n} accelerated links to clipboard',
      'copy-row': 'Link copied',
      'copy-fail': 'Copy failed, please select and copy manually',
      'expired': 'This signed URL expired at {t} (valid for about 1 hour); every line will return 403. Copy a fresh link from the Release page',
      'expiring': 'This signed URL expires at {t} (valid for about 1 hour)',
      'release-page': 'This is a Release page, not a direct download URL. Open the page, right-click the specific asset and copy its link, then paste it here.',
      'th-line': 'Line', 'th-status': 'Status', 'th-detail': 'Latency / Size', 'th-link': 'Accelerated URL', 'th-act': 'Action',
      'type': 'URL type', 'filename': 'Filename', 'direct': 'Original URL', 'raw': 'raw file',
      'release': 'Release asset', 'codeload': 'Source archive', 'signed': 'Signed URL', 'unknown-type': 'GitHub file',
      'st-ok': 'OK', 'st-bad': 'Failed', 'st-unknown': 'Unverified', 'st-checking': 'Checking',
      'download': 'Download', 'copy': 'Copy', 'open': 'Open', 'recheck': 'Re-check', 'fastest': 'Fastest',
      'ms': '{ms} ms', 'size': '{size} · {ms} ms', 'reason': 'HTTP {code}',
      'timeout': '9s timeout', 'cors-fail': 'CORS blocked / unreachable',
      'notice-title': 'About "verified downloadable"',
      'notice': 'The check sends a small Range request from your browser: a 200/206 response proves the line can really download and reveals the true file size. A few mirrors do not allow cross-origin reads and show "Unverified" — that does not mean broken; click to download and your real request will tell. Lines are re-sorted by measured latency after the check, fastest first. Results reflect this network at this moment only; mirrors do expire and real speed depends on the actual download.',
      'note-title': 'How to use',
      'note': '① "Download" opens the mirror directly in your browser — nothing is proxied through this site; ② lines are re-sorted by measured latency after the check, fastest first; try jsDelivr for raw files; ③ signed URLs expire in about an hour — copy a fresh one from the Release page; ④ third-party mirrors are not operated by this site; verify the downloaded file yourself.'
    }
  };
  function t(key, vars) {
    var s = I18N[LANG][key] != null ? I18N[LANG][key] : key;
    if (vars) Object.keys(vars).forEach(function (k) {
      s = s.split('{' + k + '}').join(String(vars[k]));
    });
    return s;
  }
  function $id(k) { return document.getElementById('ga-' + k); }
  var els = {
    url: $id('url'), generate: $id('generate'), check: $id('check'),
    copy: $id('copy'), clear: $id('clear'), status: $id('status'),
    result: $id('result'), meta: $id('meta'), rows: $id('rows'),
    warn: $id('warn')
  };

  // 进度条放在状态栏外部：note() 用 textContent 覆写状态文字时不会清掉它
  var progressWrap = document.createElement('div');
  progressWrap.className = 'ga-progress';
  var progressBar = document.createElement('i');
  progressWrap.appendChild(progressBar);
  els.status.parentNode.insertBefore(progressWrap, els.status.nextSibling);

  // 前缀代理：完整原始 URL 拼在域名后
  var PREFIX_MIRRORS = [
    ['ghfast.top', 'https://ghfast.top/'],
    ['gh-proxy.com', 'https://gh-proxy.com/'],
    ['gh-proxy.org', 'https://gh-proxy.org/'],
    ['ghproxy.net', 'https://ghproxy.net/'],
    ['gh.llkk.cc', 'https://gh.llkk.cc/'],
    ['hub.gitmirror.com', 'https://hub.gitmirror.com/'],
    ['github.moeyy.xyz', 'https://github.moeyy.xyz/'],
    ['ghps.cc', 'https://ghps.cc/'],
    ['ghp.ci', 'https://ghp.ci/'],
    ['ghproxy.cc', 'https://ghproxy.cc/'],
    ['gh.xxooo.cf', 'https://gh.xxooo.cf/'],
    ['ghfile.geekery.cn', 'https://ghfile.geekery.cn/'],
    ['gh-proxy.net', 'https://gh-proxy.net/'],
    ['ghproxy.cfd', 'https://ghproxy.cfd/']
  ];
  // 签名直链的 host 级镜像
  var HOST_SWAPS = [
    ['objects.ghproxy.net', 'objects.githubusercontent.com'],
    ['release-assets.ghproxy.net', 'release-assets.githubusercontent.com']
  ];
  var ALLOWED_HOSTS = [
    'github.com', 'www.github.com', 'raw.githubusercontent.com',
    'codeload.github.com', 'release-assets.githubusercontent.com',
    'objects.githubusercontent.com'
  ];

  var state = { candidates: [], checking: false, gen: 0 };

  function note(msg, warn) {
    els.status.textContent = msg || '';
    els.status.classList.toggle('ga-warn', !!warn);
  }

  function formatBytes(n) {
    if (!n || n < 0) return '';
    var u = ['B', 'KB', 'MB', 'GB'], i = 0;
    while (n >= 1024 && i < 3) { n /= 1024; i++; }
    return n.toFixed(i ? 1 : 0) + u[i];
  }

  function parseDisposition(v) {
    if (!v) return null;
    var m = /filename\*\s*=\s*(?:UTF-8'')?"?([^";]+)"?/i.exec(v)
      || /filename\s*=\s*"([^"]+)"/i.exec(v)
      || /filename\s*=\s*([^;]+)/i.exec(v);
    if (!m) return null;
    var name = m[1].trim().replace(/^"|"$/g, '');
    try { name = decodeURIComponent(name); } catch (e) { /* keep as-is */ }
    return name.split(/[\\/]/).pop() || null;
  }

  function guessFilename(u) {
    var p;
    try { p = new URL(u); } catch (e) { return 'download.bin'; }
    var v = p.searchParams.get('response-content-disposition') || p.searchParams.get('filename');
    if (v) {
      var name = parseDisposition(v);
      if (name) return name;
    }
    var seg = decodeURIComponent(p.pathname.replace(/\/$/, '').split('/').pop() || '');
    if (seg && seg.indexOf('.') !== -1) return seg;
    var m = /\b([^/?&]+\.(?:zip|tar\.gz|tgz|7z|dmg|exe|pkg|apk|AppImage))(?:\?|$|&)/i.exec(u);
    return m ? m[1] : 'download.bin';
  }

  function parseRepo(u) {
    var p = new URL(u);
    var parts = p.pathname.replace(/^\/+/, '').split('/').filter(Boolean);
    var info = { owner: null, repo: null, tag: null, path: null };
    if (p.hostname === 'github.com' || p.hostname === 'www.github.com') {
      if (parts.length < 2) return info;
      info.owner = parts[0]; info.repo = parts[1];
      if (parts.length >= 5 && parts[2] === 'releases' && (parts[3] === 'tag' || parts[3] === 'download')) {
        info.tag = parts[4];
      } else if (parts.length >= 4 && parts[2] === 'raw') {
        info.tag = parts[3]; info.path = parts.slice(4).join('/');
      } else if (parts.length >= 3 && parts[2] === 'archive') {
        info.tag = parts[parts.length - 1].replace(/\.(zip|tar\.gz|tgz)$/i, '');
      }
    } else if (p.hostname === 'raw.githubusercontent.com' && parts.length >= 4) {
      info.owner = parts[0]; info.repo = parts[1]; info.tag = parts[2];
      info.path = parts.slice(3).join('/');
    }
    return info;
  }

  function classify(u) {
    var host = new URL(u).hostname;
    if (host === 'release-assets.githubusercontent.com' || host === 'objects.githubusercontent.com') return 'signed';
    if (host === 'raw.githubusercontent.com') return 'raw';
    if (host === 'codeload.github.com') return 'codeload';
    if (/\/releases\/(?:download|tag)\//.test(new URL(u).pathname)) return 'release';
    var repo = parseRepo(u);
    if (repo.path) return 'raw';
    return 'unknown-type';
  }

  function checkExpiry(u) {
    var q = new URL(u).searchParams;
    var v = q.get('se') || q.get('Expires') || q.get('expires');
    if (!v) return null;
    var d = new Date(v);
    return isNaN(d.getTime()) ? null : d;
  }

  function buildCandidates(url) {
    var cands = []; // 只列加速线路，不显示原始直链
    PREFIX_MIRRORS.forEach(function (m) { cands.push([m[0], m[1] + url]); });
    var p = new URL(url);
    HOST_SWAPS.forEach(function (pair) {
      if (p.hostname === pair[1]) {
        cands.push([pair[0].split('.')[0], url.replace('//' + pair[1], '//' + pair[0])]);
      }
    });
    var info = parseRepo(url);
    if (info.path && info.owner) {
      var tail = info.owner + '/' + info.repo + '@' + info.tag + '/' + info.path;
      cands.push(['jsdelivr-cdn', 'https://cdn.jsdelivr.net/gh/' + tail]);
      cands.push(['jsdelivr-fastly', 'https://fastly.jsdelivr.net/gh/' + tail]);
    }
    var seen = Object.create(null), out = [];
    cands.forEach(function (c) {
      if (!seen[c[1]]) { seen[c[1]] = true; out.push({ name: c[0], url: c[1] }); }
    });
    return out;
  }

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }

  // 速度条宽度：可用线路按实测耗时归一化（最快满格、最慢仍有底宽），其余给短条
  function speedWidth(c, min, max) {
    if (c.state === 'ok') {
      if (max === min) return 100;
      return Math.round(38 + 62 * (1 - (c.ms - min) / (max - min)));
    }
    if (c.state === 'unknown') return 16;
    if (c.state === 'bad') return 10;
    return 0;
  }

  function render() {
    els.rows.textContent = '';
    var okMs = state.candidates.filter(function (c) { return c.state === 'ok' && c.ms != null; })
      .map(function (c) { return c.ms; });
    var min = okMs.length ? Math.min.apply(null, okMs) : 0;
    var max = okMs.length ? Math.max.apply(null, okMs) : 0;
    var grow = [];

    state.candidates.forEach(function (c, i) {
      var row = el('div', 'ga-row');
      row.dataset.index = String(i);
      row.dataset.key = c.url;           // FLIP 稳定身份：排序后靠它找回同一行
      row.dataset.state = c.state || 'idle';
      row.dataset.rank = i < 3 ? String(i + 1) : '0';
      row.style.setProperty('--ga-i', String(i));

      var top = el('div', 'ga-row-top');
      top.appendChild(el('span', 'ga-rank', i < 3 ? String(i + 1) : '·'));
      var line = el('span', 'ga-line');
      line.appendChild(document.createTextNode(c.name));
      top.appendChild(line);
      var st = el('span', 'ga-status-cell');
      st.appendChild(el('span', 'ga-badge', t('st-' + (c.state || 'checking'))));
      top.appendChild(st);
      top.appendChild(el('span', 'ga-detail', c.detail || '—'));
      top.appendChild(el('span', 'ga-spacer'));

      var a = el('a', 'ga-btn ga-btn-primary', t('download'));
      a.href = c.url; a.target = '_blank'; a.rel = 'noopener noreferrer';
      a.setAttribute('aria-label', c.name + ' ' + t('download'));
      top.appendChild(a);
      var cp = el('button', 'ga-btn ga-btn-copy', t('copy'));
      cp.type = 'button';
      cp.addEventListener('click', function () { copyText(c.url, t('copy-row')); });
      top.appendChild(cp);
      row.appendChild(top);

      var speed = el('div', 'ga-speed');
      var track = el('span', 'ga-speed-track');
      var fill = el('i');
      track.appendChild(fill);
      speed.appendChild(track);
      var num = el('span', 'ga-speed-num', c.state === 'ok' && c.ms != null
        ? c.ms + t('ms').replace('{ms}', '') : '—');
      speed.appendChild(num);
      speed.setAttribute('aria-hidden', 'true');
      row.appendChild(speed);
      grow.push([fill, speedWidth(c, min, max)]);

      var input = el('input', 'ga-link');
      input.type = 'text'; input.readOnly = true; input.value = c.url;
      input.setAttribute('aria-label', c.name + ' URL');
      input.addEventListener('focus', function () { input.select(); });
      row.appendChild(input);
      els.rows.appendChild(row);
    });

    // 下一帧再设宽度，让 CSS transition 从 0 生长出来（与 FLIP 落位同步）
    if (grow.length && !REDUCE) {
      requestAnimationFrame(function () {
        requestAnimationFrame(function () {
          grow.forEach(function (g) { g[0].style.width = g[1] + '%'; });
        });
      });
    } else {
      grow.forEach(function (g) { g[0].style.width = g[1] + '%'; });
    }
  }

  function updateRow(i) {
    var row = els.rows.querySelector('.ga-row[data-index="' + i + '"]');
    if (!row) return;
    var c = state.candidates[i];
    row.dataset.state = c.state || 'idle';
    var cell = row.querySelector('.ga-status-cell');
    cell.textContent = '';
    cell.appendChild(el('span', 'ga-badge', t('st-' + (c.state || 'checking'))));
    row.querySelector('.ga-detail').textContent = c.detail || '—';
  }

  function copyText(text, ok) {
    function fallback() {
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select();
      var done = false;
      try { done = document.execCommand('copy'); } catch (e) { /* ignore */ }
      document.body.removeChild(ta);
      note(done ? ok : t('copy-fail'), !done);
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () { note(ok, false); }, fallback);
    } else fallback();
  }

  function probe(c) {
    return new Promise(function (resolve) {
      var ctrl = new AbortController();
      var timer = setTimeout(function () { ctrl.abort(); }, 9000);
      var t0 = performance.now();
      fetch(c.url, {
        method: 'GET',
        headers: { Range: 'bytes=0-1023' },
        signal: ctrl.signal,
        cache: 'no-store',
        credentials: 'omit',
        redirect: 'follow'
      }).then(function (res) {
        clearTimeout(timer);
        var ms = Math.round(performance.now() - t0);
        var ok = res.status === 200 || res.status === 206;
        var total = null;
        var cr = res.headers.get('content-range');
        var cl = res.headers.get('content-length');
        if (cr) {
          var m = /\/(\d+)\s*$/.exec(cr);
          if (m) total = Number(m[1]);
        } else if (res.status === 200 && cl) total = Number(cl);
        var fname = parseDisposition(res.headers.get('content-disposition'));
        // 只读到 1KB 样本，立刻断开，避免把整个文件拉下来
        if (res.body && res.body.cancel) {
          try { res.body.cancel(); } catch (e) { /* ignore */ }
        }
        resolve({
          ok: ok, status: res.status, ms: ms, total: total,
          filename: fname, reason: ok ? '' : t('reason', { code: res.status })
        });
      }).catch(function (err) {
        clearTimeout(timer);
        var ms = Math.round(performance.now() - t0);
        var aborted = err && err.name === 'AbortError';
        resolve({
          ok: false, unknown: !aborted, status: 0, ms: ms,
          reason: aborted ? t('timeout') : t('cors-fail')
        });
      });
    });
  }

  function runPool(items, limit, worker) {
    var i = 0, active = 0, results = new Array(items.length);
    return new Promise(function (resolve) {
      function next() {
        while (active < limit && i < items.length) {
          (function (idx) {
            active++;
            worker(items[idx]).then(function (r) {
              results[idx] = r; active--; next();
            });
          })(i++);
        }
        if (active === 0 && i >= items.length) resolve(results);
      }
      next();
    });
  }

  var REDUCE = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // FLIP：先记旧位置，按新顺序重建，再把每行从旧位置推回新位置并放开过渡
  function reorderWithFlip() {
    var old = {};
    Array.prototype.forEach.call(els.rows.children, function (row) {
      old[row.dataset.key] = row.getBoundingClientRect().top;
    });
    els.rows.classList.remove('ga-enter'); // 重排时不再播入场动画
    render();
    if (REDUCE) return;
    var moved = [];
    Array.prototype.forEach.call(els.rows.children, function (row) {
      var prev = old[row.dataset.key];
      if (prev == null) return;
      var dy = prev - row.getBoundingClientRect().top;
      if (!dy) return;
      row.style.transition = 'none';
      row.style.transform = 'translateY(' + dy + 'px)';
      moved.push(row);
    });
    if (!moved.length) return;
    void els.rows.offsetHeight; // 强制 reflow，让起始位移生效
    requestAnimationFrame(function () {
      requestAnimationFrame(function () {
        moved.forEach(function (row) {
          row.style.transition = 'transform 520ms cubic-bezier(.22,1,.36,1)';
          row.style.transform = '';
        });
      });
    });
  }

  function checkAll() {
    if (state.checking || !state.candidates.length) return;
    state.checking = true;
    state.gen++;
    var gen = state.gen;
    els.check.disabled = true;
    els.check.textContent = t('recheck') + '…';
    progressBar.style.width = '0%';
    state.candidates.forEach(function (c, i) {
      c.state = 'checking'; c.detail = ''; updateRow(i);
    });
    note(t('rechecking'));

    var done = 0, total = state.candidates.length;
    runPool(state.candidates, 6, function (c) {
      return probe(c).then(function (r) {
        done++;
        progressBar.style.width = Math.round(done / total * 100) + '%';
        return r;
      });
    }).then(function (results) {
      if (gen !== state.gen) return;
      results.forEach(function (r, i) {
        var c = state.candidates[i];
        c.state = r.ok ? 'ok' : (r.unknown ? 'unknown' : 'bad');
        c.ms = r.ms;
        c.detail = r.ok
          ? (r.total ? t('size', { size: formatBytes(r.total), ms: r.ms }) : t('ms', { ms: r.ms }))
          : r.reason + ' · ' + t('ms', { ms: r.ms });
        if (r.filename && !els.meta.dataset.filename) {
          els.meta.dataset.filename = r.filename;
          updateMeta();
        }
        updateRow(i);
      });
      // 实测后重排：可用（按响应耗时升序）→ 未验证 → 失败，最快的一定排第一
      var rank = { ok: 0, unknown: 1, bad: 2 };
      state.candidates.sort(function (a, b) {
        var ra = rank[a.state] != null ? rank[a.state] : 3;
        var rb = rank[b.state] != null ? rank[b.state] : 3;
        return ra !== rb ? ra - rb : (a.ms || 0) - (b.ms || 0);
      });
      reorderWithFlip();
      var ok = results.filter(function (r) { return r.ok; });
      var bad = results.filter(function (r) { return !r.ok && !r.unknown; }).length;
      var unknown = results.filter(function (r) { return !r.ok && r.unknown; }).length;
      if (ok.length) {
        var best = state.candidates[0]; // 排序后第一位即实测最快
        var firstRow = els.rows.querySelector('.ga-row[data-index="0"]');
        if (firstRow) {
          firstRow.classList.add('ga-champion');
          var bestLine = firstRow.querySelector('.ga-line');
          if (bestLine) {
            var crown = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
            crown.setAttribute('class', 'ga-crown');
            crown.setAttribute('viewBox', '0 0 24 24');
            crown.setAttribute('fill', 'currentColor');
            crown.setAttribute('aria-hidden', 'true');
            var path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
            path.setAttribute('d', 'M3 7l4.5 4L12 4l4.5 7L21 7l-1.7 11H4.7L3 7zm2.9 13h12.2v2H5.9v-2z');
            crown.appendChild(path);
            bestLine.insertBefore(crown, bestLine.firstChild);
            bestLine.appendChild(el('span', 'ga-fast', ' ' + t('fastest')));
          }
        }
        note(t('checked', {
          n: results.length, ok: ok.length, bad: bad, unknown: unknown,
          best: best.name, ms: best.ms
        }), false);
      } else {
        note(t('checked-no-best', { n: results.length, ok: 0, bad: bad, unknown: unknown }), true);
      }
      state.checking = false;
      els.check.disabled = false;
      els.check.textContent = t('recheck');
    });
  }

  function updateMeta() {
    var sep = LANG === 'en' ? ': ' : '：';
    var bits = [];
    if (els.meta.dataset.filename) bits.push(t('filename') + sep + els.meta.dataset.filename);
    var kind = els.meta.dataset.kind;
    if (kind) bits.push(t('type') + sep + t(kind));
    els.meta.textContent = bits.join('　·　');
  }

  function generate() {
    var raw = els.url.value.trim();
    if (!raw) { note(t('empty-url'), true); els.url.focus(); return; }
    var u;
    try { u = new URL(raw); } catch (e) { note(t('bad-url'), true); return; }
    if (u.protocol !== 'http:' && u.protocol !== 'https:') { note(t('bad-url'), true); return; }
    if (ALLOWED_HOSTS.indexOf(u.hostname) === -1) { note(t('bad-host'), true); return; }

    var url = u.toString();
    state.gen++;
    state.candidates = buildCandidates(url);
    els.result.hidden = false;
    els.meta.dataset.filename = guessFilename(url);
    els.meta.dataset.kind = classify(url);
    els.warn.textContent = '';
    var exp = checkExpiry(url);
    if (exp) {
      var s = exp.toLocaleString(LANG === 'en' ? 'en-US' : 'zh-CN', { hour12: false });
      els.warn.textContent = exp.getTime() < Date.now()
        ? t('expired', { t: s }) : t('expiring', { t: s });
    } else if (/^https?:\/\/(?:www\.)?github\.com\/[^/]+\/[^/]+\/releases(?:\/tag\/[^/]+)?\/?$/i.test(url)) {
      els.warn.textContent = t('release-page');
    }
    updateMeta();
    els.rows.classList.add('ga-enter'); // 入场错峰动画（重排时会被移除）
    render();
    note(t('generated', { n: state.candidates.length }));
    checkAll();
  }

  function clearAll() {
    state.gen++;
    state.checking = false;
    state.candidates = [];
    els.url.value = '';
    els.rows.textContent = '';
    els.rows.classList.remove('ga-enter');
    els.result.hidden = true;
    els.warn.textContent = '';
    progressBar.style.width = '0%';
    els.check.disabled = false;
    els.check.textContent = t('recheck');
    note(t('cleared'));
  }

  els.generate.addEventListener('click', generate);
  els.check.addEventListener('click', checkAll);
  els.clear.addEventListener('click', clearAll);
  els.copy.addEventListener('click', function () {
    if (!state.candidates.length) { note(t('empty-url'), true); return; }
    copyText(state.candidates.map(function (c) { return c.url; }).join('\n'),
      t('copied', { n: state.candidates.length }));
  });
  els.url.addEventListener('keydown', function (e) {
    if (e.key === 'Enter') generate();
  });
})();
