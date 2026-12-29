---
layout: post
title: "解决iOS26以后小组件旋转动画"
description: "从 _clockHandRotationEffect 到 ChronoArchiveKit：绕过 SwiftUI ViewGraph 直接构建 DisplayList 与 .chrono-timeline 归档，让 WidgetKit 小组件与实时活动重新拥有 60/120 fps 连续动画，并介绍配套调试工具 ChronoExplorer。"
date: 2026-12-29 02:55 +0000
categories: [iOS]
tags: [WidgetKit, SwiftUI, ChronoArchiveKit, ChronoExplorer, OpenSwiftUI, 小组件, 动画, 实时活动]
typora-root-url: ".."
math: false
mermaid: false
---

![iPhone 主屏幕上的 ChronoArchive 小组件：唱片与标签持续旋转的 60/120 fps 连续动画演示](/assets/images/20261229WidgetKitAnimatedAgain/chrono-archive-demo.avif)

# 前言

本文具有强烈的个人感情色彩,如有观看不适,请尽快关闭. 本文仅作为个人学习记录使用,也欢迎在许可协议范围内转载或分享,请尊重版权并且保留原文链接,谢谢您的理解合作. 如果您觉得本站对您能有帮助,您可以使用RSS方式订阅本站,感谢支持!

---

> **原文**：[ChronoArchiveKit：让小组件再次动起来](https://fatbobman.com/zh/weekly/issue-168/#chronoarchivekit%E8%AE%A9%E5%B0%8F%E7%BB%84%E4%BB%B6%E5%86%8D%E6%AC%A1%E5%8A%A8%E8%B5%B7%E6%9D%A5) — 肘子的 Swift 周报 #168（2026-12-28），作者东坡肘子。本文为个人学习整理。

在 WidgetKit 推出之初，一些开发者发现，可以利用 SwiftUI 中一个未公开的修饰器 `_clockHandRotationEffect`，借助系统为时钟指针提供的旋转机制，配合视图变换与遮罩，在小组件中实现各种连续动画效果。不过，苹果后来收紧了这一途径。尽管如今 WidgetKit 已正式支持动画，但其主要用于数据更新时的过渡，且动画时长被限制在两秒以内。

在研究 WidgetKit 的内部实现时，OpenSwiftUI 项目的作者 Kyle Ye 发现，尽管 SwiftUI 在小组件归档阶段对动画施加了诸多限制，但系统中负责渲染这些归档内容的宿主却拥有相当丰富的动画能力。基于这一发现，Kyle 创建了 ChronoArchiveKit。它绕过 SwiftUI 常规的视图图（ViewGraph）求值过程，直接按照系统内部的 Protobuf 编码格式构建显示列表（DisplayList），并生成 WidgetKit 所使用的 `.chrono-timeline` 归档文件。

通过这种方式，无需反复刷新 Timeline，便可以在主屏幕上实现 60/120 fps 的连续动画、液态融合、渐变模糊以及 3D 透视等效果。该项目同样支持实时活动，并提供了 Swift DSL 和 JSON 两种布局描述方式。

此外，Kyle 还开源了一款配套工具 ChronoExplorer。借助这款原生 macOS 应用，开发者可以直接查看小组件及实时活动的归档文件，分析其中的显示列表、资源及交互区域，并通过 OpenSwiftUI 重现其渲染效果。它还支持批量对比不同时间线条目及环境配置下的显示效果。即便你对连续动画没有需求，ChronoExplorer 也为小组件和实时活动的开发、调试与验证提供了一个相当不错的工具。

需要注意的是，尽管 ChronoArchiveKit 的核心模块仅依赖公开 API，但将自定义归档交付给系统的扩展模块涉及 WidgetKit 的内部机制。作者明确指出，该模块仅适用于研究、原型验证及非 App Store 分发场景。

## 把 Demo 跑起来

光看文档不过瘾，还是得自己动手跑一遍。我把带可运行示例的工程整理到了 [sunyazhou13/ChronoArchiveKit](https://github.com/sunyazhou13/ChronoArchiveKit)，下面的步骤以这份仓库为例。上游仓库里没有现成的 `.xcodeproj`，`Example` 目录是一个由 [Tuist](https://tuist.io) 生成的 iOS 示例工程，所以在动手之前得先把工程生成出来（我的 demo 仓库顺带把生成的 `.xcworkspace` 也提交了，可以直接打开）。

环境要求不复杂：

- Xcode 27.2（示例工程的部署目标是 iOS 18.0，实测在 iOS 27.2 模拟器上一切正常）
- Tuist（`Example/mise.toml` 里锁定了 `4.206.0-rc.1` 这个 RC 版本）
- 一台 Apple Silicon Mac

工具链就位之后，生成工程只需要一行：

```bash
cd Example
./setup.sh
```

脚本的逻辑很直白：`PATH` 里已经有 `tuist` 就直接 `tuist install && tuist generate --no-open`；没有的话，就借助 [mise](https://mise.jdx.dev) 按 `mise.toml` 里 pin 的版本装一个再生成。跑完之后目录下会出现 `ChronoArchiveKitExample.xcworkspace`，用 Xcode 打开它即可。

之后就是常规操作了：选中 `ChronoArchiveKitExample` scheme 和一台 iPhone 模拟器，`Cmd + R`。喜欢命令行的也可以：

```bash
xcodebuild -workspace Example/ChronoArchiveKitExample.xcworkspace \
  -scheme ChronoArchiveKitExample \
  -destination 'platform=iOS Simulator,name=iPhone 18 Pro' build
```

![iPhone 18 Pro 模拟器中运行的 ChronoArchive 示例应用：Widgets 列表自上而下展示了黑胶唱片、饮水计量和金色时刻等样例卡片](/assets/images/20261229WidgetKitAnimatedAgain/chrono-archive-gallery.avif)

应用起来之后是一列样例，点进去可以在 Small、Medium、Lock Screen、Island 四种预览面之间切换，接着有三个按钮可以验证：

1. **Use as Home Screen Widget** — 把当前文档写进 App Group，回到主屏幕长按添加小组件，从组件库里选 **Published Widget**。
2. **Start Live Activity** — Now Playing 样例是持续 60fps 旋转的黑胶，Push-Ups 则带了一个 `+10` 的 `LiveActivityIntent` 按钮；启动之后锁屏或者回到桌面，灵动岛里就动起来了。
3. **Edit JSON** — 直接改文档 JSON，改完点 **Update Live Activity**，已经跑起来的实时活动会原地更新，不用重启 App。

### 几个绕不开的坑

- **真机签名**：示例工程的 entitlements 里声明了 App Group `group.org.openswiftuiproject.openswiftui.chronoarchivekit.example`。模拟器用 ad-hoc 签名（`Sign to Run Locally`）就能跑起来，真机则需要自己的开发者账号，并在对应的 App Group 上勾选能力，否则签名直接失败。
- **离线可用**：默认配置下 SwiftPM 会把 `OpenSwiftUI-spm` 这个远程依赖剪掉（它只在启用 `OpenSwiftUI` trait 时才用得上），所以整个构建过程不需要去 GitHub 拉东西。
- **扩展模块的定位**：`ChronoArchiveExtension` 走的是 WidgetKit 内部的 XPC 文件句柄，作者已经写明，仅适用于本地开发、原型验证和非 App Store 分发场景。

## 相关链接

- [ChronoArchiveKit](https://github.com/OpenSwiftUIProject/ChronoArchiveKit)
- [ChronoArchiveKit Demo 示例仓库（含可运行 Example 工程）](https://github.com/sunyazhou13/ChronoArchiveKit)
- [ChronoExplorer](https://github.com/OpenSwiftUIProject/ChronoExplorer?utm_source=Fatbobman%20Blog&utm_medium=web)
- [肘子的 Swift 周报 #168：ChronoArchiveKit：让小组件再次动起来](https://fatbobman.com/zh/weekly/issue-168/#chronoarchivekit%E8%AE%A9%E5%B0%8F%E7%BB%84%E4%BB%B6%E5%86%8D%E6%AC%A1%E5%8A%A8%E8%B5%B7%E6%9D%A5)
- [酷我音乐 iOS 小组件适配开发实践（2023，腾讯云开发者社区）](https://cloud.tencent.com/developer/article/2371313)
