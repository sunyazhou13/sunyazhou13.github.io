---
layout: page
title: GitHub 下载加速
icon: fas fa-download
tool_css: /assets/AISource/github-accelerator/app.css?v=202612075
---

<p class="hint">粘贴 GitHub Release、raw 文件、源码包或签名直链，一键列出全部国内加速线路并实测「能不能下载」，点一下就下载。地址替换规则取自本地 ghdl 工具的镜像池，浏览器直连镜像，本站不做中转、不记录流量。</p>

<div id="ga-app">

  <div class="ga-field">
    <label class="ga-label" for="ga-url">GitHub 下载链接</label>
    <input class="ga-input" id="ga-url" type="text" spellcheck="false" autocomplete="off" placeholder="https://github.com/owner/repo/releases/download/v1.0/file.dmg">
  </div>

  <div class="ga-actions">
    <button type="button" class="ga-btn ga-btn-primary" id="ga-generate">生成加速链接</button>
    <button type="button" class="ga-btn" id="ga-check">重新检测线路</button>
    <button type="button" class="ga-btn" id="ga-copy">复制全部链接</button>
    <button type="button" class="ga-btn" id="ga-clear">清空</button>
  </div>

  <p class="ga-status" id="ga-status" role="status" aria-live="polite"></p>
  <p class="ga-warning" id="ga-warn"></p>

  <section class="ga-result" id="ga-result" hidden>
    <p class="ga-meta" id="ga-meta"></p>
    <div class="ga-rows" id="ga-rows"></div>
  </section>

  <details class="ga-notes">
    <summary>关于「验证可下载」与使用说明</summary>
    <p><strong>验证怎么做的：</strong>对每条线路发一个带 Range 的小样本请求（只读 1KB），返回 200/206 就证明这条线路真的能下载，并从响应里读出文件真实大小。少数镜像不开放跨域读取，会标成「未验证」——这不代表不能用，仍可点击下载，用真实请求验证。结果只反映当前网络与时刻，镜像会失效，实际速度以下载为准。</p>
    <p><strong>线路：</strong>14 个前缀代理 + 签名直链的 host 镜像 + raw 文件的 jsDelivr CDN，生成后自动去重；检测后按实测响应耗时排序，最快排第一位。中文网络优先试 ghfast.top / gh-proxy.com；raw 文件可试 jsDelivr。</p>
    <p><strong>注意：</strong>「下载」由浏览器直接访问镜像，不经过本站中转；签名直链约 1 小时过期，过期后请回 Release 页重新复制；第三方镜像的内容与可用性不由本站保证，下载后请自行校验文件。</p>
  </details>

</div>

<script src="/assets/AISource/github-accelerator/app.js?v=202612075" defer></script>
