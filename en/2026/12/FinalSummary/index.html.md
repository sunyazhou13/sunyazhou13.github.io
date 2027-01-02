---
layout: post
title: 2026 Year-End Summary
description: "A tenth-anniversary and 2026 year-end summary: AI tooling and job changes, moving into a new home, building desktop and blog tools, and a turn toward 3D modeling."
date: 2026-12-31 10:00 +0000
categories: [生活纪实]
tags: [年终总结]
typora-root-url: ..
math: false
mermaid: false

---

![The cornfield south of my residential compound, where the village guardian stands watch](/assets/images/20261231FinalSummary/banner.avif)

# Preface

This post carries strong personal opinions. If reading it makes you uncomfortable, please close it as soon as possible. This article is for my personal study records only; you are also welcome to repost or share it within the scope of the license. Please respect the copyright and keep the original link. Thank you for your understanding and cooperation. If you find this site helpful, you can subscribe via RSS. Thanks for your support!

> Previous year-end summaries:
>
> * [2025 Year-End Summary](https://www.sunyazhou.com/en/2025/12/Finalsummary/)
> * [2024 Year-End Summary](https://www.sunyazhou.com/en/2024/12/FinalSummary/)
> * [2023 Year-End Summary](https://www.sunyazhou.com/en/2023/12/FinalSummary/)
> * [2022 Year-End Summary](https://www.sunyazhou.com/en/2022/12/FinalSummary/)
> * [2021 Year-End Summary](https://www.sunyazhou.com/en/2021/12/FinalSummary/)
> * [2020 Year-End Summary](https://www.sunyazhou.com/en/2020/12/FinalSummary/)
> * [2019 Year-End Summary](https://www.sunyazhou.com/en/2019/12/FinalSummary/)
> * [2018 Year-End Summary](https://www.sunyazhou.com/en/2018/12/FinalSummary/)
> * [2017 Year-End Summary](https://www.sunyazhou.com/en/2017/12/FinalSummary/)

Ten years since I started this blog — thank you to everyone who has followed along. The "Yazhou" of old has now spent ten-plus years grinding in the IT industry. The lucky part is that I still love the work; the unlucky part is that the work I love has now reached its end. Looking back ten years, I was a wide-eyed young man groping my way down a track with no guide. Along the way I met plenty of outstanding colleagues, many of them from Baidu. Out of a hunger for a bit of vanity, I started building this blog step by step, writing down technical details. There were too many jibes and challenges along the way, but chasing long-tail value and insisting on seeking truth from facts kept me going. Even now, with AI running amok, I insist on writing this year's summary by hand — "the old-fashioned way of coding" — so you can feel that the iOS developer and captain of the Magotan brigade, who has held the pen for ten years, is still walking this road with you.

# 2026 in Review

* AI
* Work
* Life
* Learning
* Blog
* Gear
* Looking Ahead

---

## AI

AI evolved this year far faster than I imagined. From ChatGPT's arrival in 2022 to today's swarm of AI Agent apps, from DeepSeek's lightning-fast rampage to Anthropic's absurdly good coding tools Claude Opus 5.6 and Sonnet 5.6 dropping out of the sky, the field of large language models puts on a fresh contest for attention every single day.

From the standpoint of an AI user, I have to accept that it really can operate smart devices for us. But behind the scenes, we still need to do the math: it genuinely plays an outstanding role in every corner of work and life, yet its compute cost is terrifyingly high. Take the US-dollar camp — ChatGPT and Claude. Burning tokens by the minute, measured in dollars, starts at single digits, doesn't it? On the RMB side, DeepSeek's Harness burns through a 100-yuan credit balance in just tens of minutes.

The situation everyone faces is this: we know AI Agents like WorkBuddy give us a kind of cheat code, letting us finish tasks that were previously impossible. But when it comes time to actually pay out of our own pockets, our wallets have already given the answer.

So we need to find the optimal — or at least the maximally frugal — solution. In the second half of the year I put together a list of [free AI Agents available in China](https://www.sunyazhou.com/2026/08/Aiagenttools/); feel free to take a look. The ones I found sustainable for daily use are just a few:

1. WorkBuddy

2. MiniMax Code

3. Dumate

4. Marvis

The other "lobster" Agents are mostly temporary paid agent apps, so I won't recommend them here. All of the above require daily credit check-ins, small tasks for meager points, plus whatever free model quota is available — together that's enough for a day's work. If it isn't, I suggest registering a couple more accounts with extra phone numbers: most agents grant compute credits per phone number (credits == compute).

##### Three takeaways on AI in 2026

###### 1. Model capabilities are converging

- The gap between domestic and international models has narrowed noticeably: Kimi K3.1 Pro, Tencent Hy4, Qwen3.8 Max, and DeepSeek V4.1 Flash have all entered the first tier
- The main reference points: GPT-6 Astra, Claude Opus 5.5, Gemini 3.8 Flash
- Million-token context has become close to standard

###### 2. AI Agents went from "chatting" to "doing the work"

- Agents were the theme of the year; Computer Use and long-horizon end-to-end execution became the battleground for everyone's affections

###### 3. A shift in the industry's meaning

- AI is moving from a knowledge tool to a new kind of productivity infrastructure
- Scientific discovery and drug R&D have entered the stage of real deployment
- Long-standing problems in mathematics are being solved
- **RAG** (Retrieval-Augmented Generation): everyone learned how to build their own knowledge base so AI can better build tools in the fields they care about.

Looking back, at the start of the year we used Rules to make AI generation follow certain constraints; mid-year we used MCP to extend capabilities in specific domains; by the end we had abstracted that into skills.

Gradually we got familiar with three patterns of using AI Agents:

1. Chat mode — open a certain app, or the web version of DeepSeek, and prompt-and-response
2. Plan mode — nail down the details first, then sign off on the plan and get to work
3. Agent mode — one sentence and it just starts doing the work

Those were the early ways to play with AI Agents.

Now the game is:

1. Multi-agent mode — talk to the AI Agent and create a sub-agent to do this or that
2. Direct a fleet of agents to work in parallel, then assemble something like an "expert panel" or a composite agent team

> **Friendly warning: multi-agent setups will very likely burn tokens faster; they don't really save much.**

In the future AI will enter every home like gas, water, electricity, personal computers, and cars, becoming a standard fixture of daily life. For now we're up against real constraints: tight GPU supply, chip sanctions. If you love tinkering and want to train a small model in your own field, try the NPU on an edge-computing device — one of those cheap Linux single-board computers. Speech recognition, face recognition, pose recognition, small-scale inference: an NPU can handle those simple needs just fine.

> When the optimal solution is out of reach, the second-best solution is worth considering.

The era of token freedom is almost upon us.

## Work

The thing I had been dreading no longer needs to be dreaded — I got my pink slip.

![Marking the day I got the box lunch from TME, July 21, 2026](/assets/images/20261231FinalSummary/laidoff.avif)

Until July, my main thread was studying Kuikly (a new cross-platform approach based on Kotlin KMP). I call that the first half of 2026.

After leaving, in the second half of 2026 I built a few tools:

1. Paste Pro, a clipboard manager (cross-platform — it runs on Linux and Windows too, though the macOS version is written natively)

   ![PastePro clipboard manager interface with history entries and search box](/assets/images/projects/pastepro.avif)

2. My go-to AI dictionary (I bundled a 4 GB local language model right into it — fully offline, no more putting up with certain dictionary app's ads, absolute token freedom)

   ![Maiteng AI Dictionary interface: offline English-Chinese dictionary and local translation](/assets/images/projects/mtaidict.avif)

3. AVIFBrewery3, a tool for turning video into GIF and AVIF (there used to be a paid app called GIFBrewery3; I reverse-engineered it with AI, and development felt like cheating)

   ![AVIFBrewery3 interface: video clip preview and AVIF export settings](/assets/images/projects/avifbrewery3.avif)

4. MTHeyBallPen, a screen pen. Why that name? Because its core function is drawing on screen, and its main users are livestream commentators who mark up the action — billiards, for example. I tried a fairly mature tool and found it wasn't professional or deep enough in that vertical, so I went deeper myself. After continuous iteration, it now does far more than draw: it also has a cue-ball contact-point diagram.

   ![MTHeyBallPen screen pen interface: ball-path annotation over a livestream](/assets/images/projects/mtheyballpen.avif)

   ![Cue-ball contact-point diagram: high center hit, contact point at the upper left of the cue ball](/assets/images/20261231FinalSummary/MTHeyBallPen.avif)

All of these tools are over in [my Projects page](https://www.sunyazhou.com/tabs/projects/) — give them a try, they're all free.

The second half of 2026 was mostly spent battling the company over severance. Along the way I essentially did a lawyer's entire job myself. In the end I used 100 yuan of WorkBuddy credits against a team of professional lawyers; looking at the outcome, I'd say I got about 80% of what I wanted, while genuinely saving over ten thousand yuan in legal fees. If GPT-6 Astra had been around in August, the result might have been even better.

I have a feeling that when HR kicked off the layoff procedure, it felt like a computer power-on self-test, checking my file item by item:

```text
HR BIOS v2026.07  |  Power-On Self-Test (POST)
========================================================
[ OK ] 考勤 ....................................... PASS
[ OK ] 绩效 ....................................... PASS
[ OK ] 平时工作表现和业务能力 ..................... PASS
[ OK ] 学历 ....................................... PASS
========================================================
POST completed successfully.  All checks passed.
```

In the end they ended my four-plus-year career on the flimsy pretext of "major changes within the company." I imagine HR must have been agonizing, unable to find a single flaw.

A few months after I left, when I got an offer from another big company and background checks started, my former HR deliberately stirred the pot and cost me the offer. Sigh, what a cursed year. What did I ever do to make them so bitter? Being laid off was painful enough — why come after me again?

After all that, I feel compelled to give this company my assessment:

> I've seen bad companies, and I thought I'd seen the worst — then I landed here. Management is coercive from top to bottom, and whatever talent they have rarely shows up in the actual business; the posturing is displayed with ostentatious flair, and it is anything but flat (even though they claim it is). So let me warn you: this company will blow up sooner or later. Cash out your stock and get out before you're trapped. Don't believe me? Just wait and see.

In case that's hard to follow, here's an example from the Battle of Guandu (near present-day Zhongmu, Henan) in the Three Kingdoms era. Cao Cao said, "Follow me into battle." Yuan Shao said, "Go fight for me."

This company belongs to the latter camp......

-----

After a long process, the case has now entered compulsory enforcement. What wore me down most was running back and forth between government offices, plus doing a full round of a lawyer's work myself. To save a few bucks, I used 100 yuan of WorkBuddy credits to break straight through a body of legal work.

![My chat log with HR: they couldn't find a single dirt on me, not even a flaw to criticize](/assets/images/20261231FinalSummary/ChatContent.avif)

During that stretch I went all in on the speech-to-text work above. I used Whisper to transcribe audio, then proofread the speaker roles,

![Canon multifunction printer printing out the transcribed transcript](/assets/images/20261231FinalSummary/print.avif)

and printed it out. The printer went through a lot of supplies — I changed the ink/toner once and printed two bundles of A4 paper.

I'm not actually bitter about being laid off, because this isn't aimed at me alone. I see it as the helpless flailing of enterprises responding to the AI shock: they poured too much into AI, only to discover AI is more expensive than people, so news like a 40% cut in a certain Tencent LLM department comes as no surprise. When the people upstairs want to make money, they spend it all at point A, so point B has to absorb the cost as the scapegoat. At that moment, who cares whether you're a double-first-class 985 graduate, a master's, or a PhD? None of it matters — cutting costs and making money is what counts. That may be why there are so few PhDs at big companies, why master's degrees are still coveted, and why undergraduates long ago saw the writing on the wall and keep grinding away at the big firms under financial pressure.

So to everyone still on the path: either don't take this road at all, go quietly to a government office and be a contented civil-servant workhorse without envying those eye-popping salaries; or, once you're in, don't fear getting the box lunch, and don't envy the workhorses sitting comfortably up front. Don't want it both ways. High pay ≠ stability. If you insist on having both, take a hard look at whether your ability can match the tier of the top N in your field.

I wonder whether I'm some kind of bellwether for this layer of society — if even someone like me gets treated this way, just imagine how rough the economy actually is.

## Life

![Interior of the new apartment's kitchen: gray-white tiles, sink, and greenery outside the window](/assets/images/20261231FinalSummary/kitchen.avif)

In July I officially moved into the new apartment. No more worrying about drafts through the windows in winter, no more weighing whether a big purchase is worth taking along when you move. On the flip side, with months of no income after leaving my job, life has gradually become "if it can be repaired, I'm definitely not replacing it."

![Disassembled Bose QC35 II headphones showing internal ribbon cable and connector](/assets/images/20261231FinalSummary/qc35II.avif)

The headphones above were bought when I joined Kuaishou in 2018 — over eight years ago. Apart from replacing the ear pads and headband when necessary, basically nothing has broken. Since it's an old model, after some hands-on surgery I made USB-C standard on it. Sure, if I had an ultrasonic cutter the cut would look cleaner. It's a bit rough right now, so please don't laugh too hard.

![Repaired WD external hard drive with patch marks around the port](/assets/images/20261231FinalSummary/disk.avif)

The external hard drive above was bought back in university; by any estimate it's been at least ten-plus years. Since it didn't use a standard SATA connector inside, I used a multimeter and the flying-wire method to run four jumper wires and solder them onto a dirt-cheap USB-C female socket — a few yuan for a handful.

![Built-in kitchen appliance cabinet: Siemens steam oven and Canbo sterilizer](/assets/images/20261231FinalSummary/CookingCabinet.avif)

This steam oven was bought in 2019 for the old family house and never used. Over the May Day holiday, taking advantage of free highway tolls, I drove back and fetched it. It still works, so I had the carpenter leave a spot in the new custom kitchen — it fit like a glove.

![Refurbished old monitor with document text reflected on the screen](/assets/images/20261231FinalSummary/display.avif)

This is a monitor built from a discarded iPad 4 display using a conversion kit I bought for under 200 yuan. It's for hooking up to development boards.

![Repaired AirPods Pro with engraved charging case](/assets/images/20261231FinalSummary/AirPodsPro.avif)

These AirPods Pro were a 2019 Kuaishou anniversary gift. They're not broken — the right earbud just couldn't hold up anymore, so I swapped in a new one for around 100 yuan.

A life of refurbishing old things and sewing patches. That's where we are — mostly because I'm broke. Don't laugh, okay?

## Learning

I read two books this year: *This Is MCP* and *Illustrated DeepSeek Technology*.

![WeRead completion card for "Illustrated DeepSeek Technology," book 1](/assets/images/20261231FinalSummary/deepseekR1.avif)

![WeRead completion card for "This Is MCP," book 2](/assets/images/20261231FinalSummary/mcp.avif)

Reading them gave me a basic picture of how LLMs work internally. Claude is so strong because of brute force — dense feed-forward networks all the way — whereas DeepSeek uses dense plus sparse layers, routing tokens to MoE experts so each question naturally lands with the specialist best suited to it.

As for courses, I took a few:

1. [CMU 15-462 — Computer Graphics (2020, complete) — Carnegie Mellon University](https://www.bilibili.com/video/BV1Pf4y1E7GJ/?spm_id_from=333.337.search-card.all.click&vd_source=9309f71afe97e633abeadc8407870e76)

   ![Course illustration for CMU 15-462 Computer Graphics](/assets/images/20260820CMU15/CMU15_2.avif)

2. [TUM — 3D Computer Vision, SLAM & 3D Reconstruction (Cremers, 2026) — Technical University of Munich](https://www.bilibili.com/video/BV1scsC6ZE2P/?spm_id_from=333.337.search-card.all.click&vd_source=9309f71afe97e633abeadc8407870e76)

   ![Course cover for TUM 3D Computer Vision, SLAM and 3D Reconstruction](/assets/images/20261231FinalSummary/ComputerVision.avif)

3. [TUM — Multiple View Geometry (Summer 2025) — Technical University of Munich](https://www.bilibili.com/video/BV1A2Hs6eE5C/?spm_id_from=333.337.search-card.all.click&vd_source=9309f71afe97e633abeadc8407870e76)

   ![Course cover for TUM Multiple View Geometry](/assets/images/20261231FinalSummary/MultipleViewGeometry.avif)

4. Tsinghua University's Visual SLAM course

   ![Tsinghua Visual SLAM tutorial cover: mapping, navigation, localization](/assets/images/20261231FinalSummary/VisionSLAM.avif)

There was one more course called SfM 3D Reconstruction that I can't find on Bilibili anymore.

I haven't read many papers properly yet, so I won't list them — but I do strongly recommend this [guide on how to read papers](https://www.themoonlight.io/zh/reading-guide).

![Moonlight Reading Guide course page and progress: "Learn to Read Papers with Ease"](/assets/images/20261231FinalSummary/paper.avif)

You can see where my research interests have turned: 3D modeling. Mobile development has long since hit its ceiling. Especially in this silicon-based era dominated by AI, we really do end up as the scapegoats carrying the blame for it, exactly as Cat God (onevcat) put it — and we wear that blame clearly.

Among these courses, I'd recommend TUM's 3D reconstruction sequence the most. However you search for or study computer vision, these courses lay the foundations. I can say I dug out my linear algebra textbook and studied it yet again. Without that, you simply can't read the equations: nonlinear least squares, Bundle Adjustment, Gauss-Newton, Levenberg-Marquardt, matrix inversion, rank, conjugate matrices — a whole pile of linear algebra names plus a lot of genuinely useful formulas.

Most of the second half of 2026, aside from dealing with my former company, was spent holed up in these courses. I didn't take two months off to travel the way others do; to me that would be meaningless. Shutting myself in the room, I had three main tasks:

1. Job hunting: writing and polishing my résumé
2. Studying new directions
3. Watching and learning how AI evolves, and reverse-engineering dev tools with AI

Along the way I also discovered Apple has something similar for 3D work called RealityKit, and ran the demos to see how to do 3D modeling with a phone.

On this path of learning, I can say I haven't let the blog's slogan down — I kept going, even at the cost of my hobbies.

## Blog

With AI's help, the blog improved a lot this year. Above all I added two new tabs — [Tools](https://www.sunyazhou.com/tabs/tools/) and [Projects](https://www.sunyazhou.com/tabs/projects/) — and finally fixed the image lightbox issue that had lingered for years. The site now supports both Chinese and English, with translations for articles, tools, projects, and the About page.

The Tools tab rolled out starting in August: 38 tools in total, all pure front-end running locally with no file uploads, synchronized in Chinese and English:

| Category | Count | Tools |
|:---------|:-----:|:------|
| Images & Graphics | 10 | Image to AVIF, Dominant Color Extractor, Color Format Converter, Image Format Converter, Image Metadata Viewer, QR Code Generator/Reader, Image Privacy Redactor, 3×3 Grid Splitter, Lottie Animation Previewer, PAG Animation Previewer |
| Encoding & Conversion | 9 | Base64, Radix Converter, String Hash, JSON ↔ Swift Converter, Timestamp Converter, URL Encode/Decode, JWT Parser, UUID/ULID Generator, Regex Tester |
| Everyday Tools | 6 | Smart English-Chinese Dictionary, Multilingual Translator, Markdown Chinese-to-English, Bookmarks, GitHub Download Accelerator, How to Read Papers (external link) |
| Audio & Video | 3 | Media Info Viewer, Audio Metadata Viewer, Local Music Player |
| Data Processing | 3 | JSON Tool, XML Tool, SQLite Database Manager |
| Life Helpers | 3 | Labor Arbitration Assistant, Beijing Hospital Recommender, Engineer's Recipes |
| Developer Helpers | 2 | Geocoding Lookup, CocoaPods Cheat Sheet |
| Bookmarks | 1 | App Recommendations |
| 3D Models | 1 | Multi-Viewport 3D Model Analyzer |

The Projects tab holds four macOS desktop tools I wrote myself — free, local-only, no accounts, no telemetry:

| Project | Version | What it does |
|:--------|:--------|:-------------|
| PastePro | v1.0.3 | Menu-bar clipboard manager; records text, images, files, and colors, encrypted with SQLCipher; an experimental Electron build also covers Windows and Linux |
| AVIFBrewery3 | v1.0.0 | Trim, color-grade, and subtitle video or GIF clips, exporting animated AVIF or GIF; all encoding happens locally |
| Maiteng AI Dictionary & Translator | v1.0.3 | 3.39-million-entry offline English-Chinese dictionary with a bundled local translation model and offline Whisper speech recognition, plus a "Developer Naming" page |
| MTHeyBallPen | v1.4.0 | Screen annotation pen for livestream commentary; an iPad acts as a wireless writing tablet, with a cue-ball contact-point overlay and tapered arrows — iterated from v1.0.0 to v1.4.0 in November alone |

The blog itself wasn't idle either:

| Improvement | What was done |
|:------------|:--------------|
| Image lightbox | Self-hosted GLightbox; click any article image to enlarge, with Markdown `alt` automatically promoted to a visible caption; added `data-nopopup` to the page layout to avoid broken nested links, and fixed Chrome's `aria-hidden` focus warning |
| Bilingual site | Site-wide Chinese/English support for articles, tools, projects, and the About page, with language switching kept in sync |
| Ruby & others | Upgraded Ruby to the latest; switched comments from utterances to giscus (auto-follows dark mode); added copy buttons and language headers to code blocks; completed mermaid and MathJax self-hosting; tidied callout and task-list styles |

The tools have no grand ambition — they're just small pages for things I use repeatedly, with the details nobody else bothers to polish done properly: Image to AVIF preserves animated frames one by one, the music spectrum is calibrated to real dBFS, and GitHub accelerator mirrors are dynamically ranked by measured speed.

In the end I also pruned a pile of old posts from years ago, folded them into a single collection to gather the scattered pieces. Simplified the site's article lineup; outright deleted the ones I wrote that were, frankly, nonsense. What excited me most about the blog this year was bilingual support. I originally planned full multilingual, then realized it's an exponential problem — every added language balloons the repo by 100 MB+, and the blog lives on GitHub Pages with a 1 GB limit. So I compromised and kept Chinese and English.

I also made one experiment with AI: migrated the blog to Tencent Cloud, set up nginx, and even completed ICP filing. It was remarkably straightforward. Then I migrated back. The few free months of cloud hosting ran out.

Everyone knows my blog is modeled on [Cat God's](https://onevcat.com/), the senior figure I admire most in this industry, so I kept the same shape. With AI's help this year I put my Chirpy-based site side by side with [OneV's Den](https://onevcat.com) to see what I've built on top of the same foundation:

| Feature | OneV's Den | This site |
|:--------|:-----------|:----------|
| Tools tab | None | 38 pure front-end local tools in 9 categories, no uploads |
| Projects tab | None | 4 free local macOS desktop tools + 2 open-source iOS components |
| Image lightbox | No lightbox zoom | Self-hosted GLightbox, click to enlarge, `alt` becomes caption |
| Bilingual | Single language | Articles, tools, projects, and About all bilingual, language switch kept in sync |
| Comments | utterances | giscus, auto-follows dark mode |
| Code blocks & diagrams | Copy-link only | Copy button + language header + tab switching, self-hosted mermaid and MathJax |
| Scaffolding & dependencies | CDN-first | Latest Ruby, one-click bilingual post scaffold, self-hosted lightbox and chart assets |

Overall Cat God would probably find my blog a bit visually busy — the form is unchanged, but I've always had strong demands on the previous layout, and AI solved every one of them.

This year the blog went from "a place to publish articles" to "a place where I can actually get things done."

## Gear

A few interesting things I bought this year:

1. Insta360 Link 2 Pro webcam — bought for interviews, with a built-in microphone

   ![Insta360 Link 2 Pro webcam and accessories](/assets/images/20261231FinalSummary/camera.avif)

   Official site: [Insta360 Link 2 Pro](https://www.insta360.cn/product/insta360-link2-pro)

2. Shanling Q2 music player — well worth it for music freedom

   ![Orange Shanling Q2 portable music player, front and back, with circular scroll wheel](/assets/images/20261231FinalSummary/player.avif)

   Official site: [Shanling Q2 Lossless Portable Player](https://shanling.com/product/4759)

3. DJI Action 6 action camera — the most expensive gift the company gave me this year, one per employee

   ![DJI Action 6 action camera front view, screen showing a skiing scene](/assets/images/20261231FinalSummary/DJIAction6.avif)

   Official site: [DJI Osmo Action 6](https://www.dji.com/cn/osmo-action-6)

4. CUKTECH No. 10 Desktop Charging Station — genuinely useful for taming the cable spaghetti on my desk

   ![CUKTECH No. 10 Desktop Charging Station, with display and rotary knob](/assets/images/20261231FinalSummary/cuktech10.avif)

   Official site: [CUKTECH No. 10 Desktop Charging Station](https://cuktech.com.cn/products/ta1208.html)

5. Radxa Cubie A7S single-board computer

   ![Three views of the Radxa A7S development board: front, back, and angled](/assets/images/20261231FinalSummary/RadxaA7S.avif)

   A great board. Studying SLAM means configuring a lot of Linux environments, and this was the best value single-board computer I could buy.

   Official site: [Radxa Cubie A7S](https://www.radxa.com/products/cubie/a7s/)

6. ALIENTEK DM40C multimeter — my old Victor multimeter had sat unused for years and looked like an antique, so I bought a practical one for repairing electronics

   ![ALIENTEK DM40C digital multimeter with orange trim, screen reading 6.0061](/assets/images/20261231FinalSummary/dm40c.avif)

   Official site: [ALIENTEK DM40 Multimeter](https://www.alientek.com/Product_Details/126.html)

7. Loctek standing desk — I really needed one, so I bought a solid-wood sit-stand study desk for just over 1,000 yuan and assembled it myself in an afternoon. A genuinely useful study essential.

   ![Loctek standing desk with monitor, keyboard, and mouse arranged on top](/assets/images/20261231FinalSummary/LOCTEKE5N.avif)

   Official site: [Loctek Official Site](https://www.loctek.com/)

8. Mac mini M6

   ![Silver Mac mini M6 front view against a light background](/assets/images/20261231FinalSummary/MacMiniM6.avif)

   I sold my old M4 this year — almost two years of use for nothing, bought at full price and sold second-hand at the same price. Switched to the latest M6 with a 2nm chip, and eventually upgraded it to 2 TB.

   ![JD self-operated order screenshot for buying the Mac mini M4: ¥4,499 list price, ¥3,599.20 paid](/assets/images/20261231FinalSummary/SaleBefore.avif)

   ![Xianyu pickup shipping receipt for selling the Mac mini M4: estimated payout ¥3,587.35](/assets/images/20261231FinalSummary/SaleAfter.avif)

   Here are the before-and-after screenshots — the Xianyu in-person pickup price was essentially the same as what I paid.

9. AutoFull M6 Pro gaming chair — the worst chair I bought in 2026. I watched all kinds of reviews on Bilibili and thought it would do the job, but most of them never tested whether the seat sags after a few months of use.

   ![Black and gold AutoFull M6 Pro gaming chair with a footrest](/assets/images/20261231FinalSummary/chairsAutoFull.avif)

   I've already had the seat cushion replaced twice, and I figure it won't be long before I return this thing. What a ridiculous, overpriced impulse buy. Still, I'm fairly sure I'll be returning it soon — the quality is just too poor.

That wraps up the gear section. Aside from essentials, some of these were pricey — a bit of a splurge, honestly — but every single one was bought for practical reasons. All together I'd say it came to under 5K. Call it a modest reward for a year of work.

## Looking Ahead

1. Accelerate lithography R&D to catch up with international standards

   This year I've been tormented by high-end chips the whole time, leaving us stuck in the second tier. I hope we can build lithography machines for high-end chips and close the gap.

2. A reckoning with the countries that once signed unequal treaties

   I casually had AI generate a statistical chart of the unequal treaties signed since the Opium War, ranking the Western powers by the resources and wealth they plundered from us.

   ![Chart of Qing-dynasty unequal treaty indemnities in hundreds of millions of taels of silver: Japan 2.66, Russia 1.35, Germany 0.90, France 0.72, Britain 0.66, the US 0.33, Italy 0.27, Belgium 0.09, Austria-Hungary 0.04](/assets/images/20261231FinalSummary/UnequalTreaties.avif)

   A reckoning with those powers has already quietly begun.

3. The economy is in rough shape right now, and losing a job has become an utterly ordinary thing. I hope we can show one another some understanding and not look at the unemployed as somehow different. Behind most of us stands far more than a single person — there are children, and there are parents who need care.

   When I hear people mocking others for being out of work, my mindset is this: my profession faces the test of the market economy in real time, and the pressure of survival in real time — that is what keeps me sharpening myself. Even though most of the time everything revolves around economic building. "Sentiment may well laugh at me for growing gray hair so early" — the monitor radiation has already turned my temples nearly white, and I really don't wish that on you too.

4. Personal hobbies

   I hope to pick up billiards again in the future. I believe **billiards is an art that speaks through skill alone**. With no bad habits to speak of, I hope to regain my touch in 2027.

# Summary

In 2026 the apartment was handed over and I moved in, so no more worrying about winter drafts; I patched and mended old things, turned spare time into four desktop tools, added 38 local tools plus bilingual support and image zoom to the blog, never stopped learning, and gradually shifted my direction toward 3D modeling.

AI runs fast — it can do our work now, and maybe in 2027 it can earn our money too. This year was exhausting, but I certainly wasn't idle: I kept learning new things and directed AI to write code. I hope 2027 lets me stay on the road and break through on the new path.
