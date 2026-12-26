---
layout: page
title: GitHub Download Accelerator
icon: fas fa-download
lang: en
permalink: /tools/github-accelerator/
tool_css: /assets/AISource/github-accelerator/app.css?v=202612075
---

<p class="hint">Paste a GitHub Release, raw file, source archive or signed URL — get every domestic accelerator line, check which ones actually download, and grab the file in one click. The URL rewrite rules come from the local ghdl tool's mirror pool. Your browser connects to the mirror directly; nothing is proxied or logged by this site.</p>

<div id="ga-app">

  <div class="ga-field">
    <label class="ga-label" for="ga-url">GitHub download URL</label>
    <input class="ga-input" id="ga-url" type="text" spellcheck="false" autocomplete="off" placeholder="https://github.com/owner/repo/releases/download/v1.0/file.dmg">
  </div>

  <div class="ga-actions">
    <button type="button" class="ga-btn ga-btn-primary" id="ga-generate">Generate links</button>
    <button type="button" class="ga-btn" id="ga-check">Re-check lines</button>
    <button type="button" class="ga-btn" id="ga-copy">Copy all links</button>
    <button type="button" class="ga-btn" id="ga-clear">Clear</button>
  </div>

  <p class="ga-status" id="ga-status" role="status" aria-live="polite"></p>
  <p class="ga-warning" id="ga-warn"></p>

  <section class="ga-result" id="ga-result" hidden>
    <p class="ga-meta" id="ga-meta"></p>
    <div class="ga-rows" id="ga-rows"></div>
  </section>

  <details class="ga-notes">
    <summary>About "verified downloadable" and usage notes</summary>
    <p><strong>How verification works:</strong> each line gets a small Range request (only 1 KB is read). A 200/206 response proves the line can really download and reveals the true file size from the response. A few mirrors disallow cross-origin reads and are marked "Unverified" — that does not mean broken; click Download and the real request will tell. Results reflect this network at this moment only; mirrors do expire and real speed depends on the actual download.</p>
    <p><strong>Lines:</strong> 14 prefix proxies + host mirrors for signed URLs + jsDelivr CDN for raw files, deduplicated after generation and re-sorted by measured latency — fastest first. From mainland China try ghfast.top / gh-proxy.com first; for raw files try jsDelivr.</p>
    <p><strong>Notes:</strong> "Download" opens the mirror directly in your browser — nothing is proxied through this site; signed URLs expire in about an hour, so copy a fresh one from the Release page; third-party mirrors are not operated by this site, so verify the downloaded file yourself.</p>
  </details>

</div>

<script src="/assets/AISource/github-accelerator/app.js?v=202612075" defer></script>
