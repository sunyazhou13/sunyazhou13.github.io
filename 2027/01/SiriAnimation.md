---
layout: post
title: "如何实现Siri动画"
description: "从全屏三角形到 56 步体积积分：拆解开源库 AIOrb 如何用 Metal 程序化渲染出 Siri 式的 AI 助手光球——状态机的参数化公式、帧率无关平滑的推导、Beer-Lambert 体积合成与三套着色引擎的完整数学。"
date: 2027-01-02 08:59 +0000
categories: [iOS]
tags: [Metal, SwiftUI, Shader, AIOrb, 动画, 状态机]
typora-root-url: ".."
math: true
mermaid: false
---

![iPhone 主屏幕上的 Siri 唤醒瞬间：青蓝色的光球从搜索栏下方浮现，盖住 Dock 上的图标（动图）](/assets/images/20270102SiriAnimation/siri-hero.avif)

# 前言

本文具有强烈的个人感情色彩,如有观看不适,请尽快关闭. 本文仅作为个人学习记录使用,也欢迎在许可协议范围内转载或分享,请尊重版权并且保留原文链接,谢谢您的理解合作. 如果您觉得本站对您能有帮助,您可以使用RSS方式订阅本站,感谢支持!

---

Siri 唤醒时那颗流动的光球，大概是近两年被模仿最多的 UI 元素之一——Apple Intelligence、ChatGPT Voice Mode、各家语音助手，几乎人手一颗「球」。这类效果的实现路径大体分两条：一条是用 SwiftUI 图层堆出来（渐变圆 + blur + 旋转动画），另一条是直接上 GPU，用 shader 程序化地「算」出整个体积。

最近我把两边的代表实现整理进了 [sunyazhou13/SiriRingDemo](https://github.com/sunyazhou13/SiriRingDemo) 这个演示工程，反复对比之后，[Jazzik/AIOrb](https://github.com/Jazzik/AIOrb) 这条 Metal 路线的观感明显更接近 Siri 本尊：它的光不是「贴」上去的，而是从体积里透出来的。这篇文章把 AIOrb 的源码逐层拆开，把每一处视觉背后的数学算清楚——状态机如何参数化、帧率无关的平滑怎么推、音频包络为什么要非对称、三套着色引擎各自的方程。

demo 工程里放了三个 tab：AIOrb 的演示控制台、纯 SwiftUI 分层的 [metasidd/Orb](https://github.com/metasidd/Orb)（作对照），以及我早期仿 Siri 磨砂玻璃球的实验遗留。本文的主角是 AIOrb，零依赖、MIT 协议，支持 macOS 14+ / iOS 17+。

公式不少，但都不用当论文读：每段公式后面都跟一段「**人话版**」，把它翻译成一行代码或一个数字例子。会写代码就能看懂，公式本身可以跳过。

---

## 两种做法

先把两条路线的差异摆出来，后面的设计选择才好理解。

**2D 分层（Orb 的做法）**：一个 `ZStack` 摞上渐变背景圆、几团 `blur` 过的「波浪色块」、粒子、外发光，各自用 SwiftUI 动画转起来。优点是纯 SwiftUI、一眼能看懂；代价是所有层次都是平面的，「深度」靠模糊半径和透明度伪装，层与层之间没有真实遮挡。

**程序化 GPU（AIOrb 的做法）**：整个球没有一个网格、一张贴图，每一帧是片元着色器对着全屏每个像素问一句：这个像素里有没有体积物质、是什么颜色。丝带的折叠、色带的穿插、前后遮挡，都是数学算出来的，所以观感是连续的一团光，而不是几张卡片。

两种做法没有高下之分——Orb 十几 KB 就能跑在 watchOS 上，AIOrb 换来的是体积感和真实遮挡。但如果你想知道 Siri 那种「光的果冻感」到底从哪来，就得进到第二条路线的内部。

---

## 整体架构：一条链

AIOrb 的调用链非常短：

```
AIOrbView (SwiftUI)
  └─ MacMetalOrbView / IOSMetalOrbView   // UIViewRepresentable 包一层 MTKView
       └─ OrbRenderer                    // MTKViewDelegate，驱动状态机
            ├─ OrbParameters             // 状态 → 参数（纯 Swift，可单测）
            └─ MTLRenderPipelineState    // 运行时编译的 shader
```

几个值得注意的分层决策：

- **库是纯展示的**。`AIOrbState` 的七个状态（`inactive / ready / listening / thinking / working / speaking / needsInput`）由宿主 App 设置，AIOrb 自己不推断状态、不碰麦克风、不联网。音频也只是喂进一个 0…1 的 `audioLevel` 浮点值。
- **SwiftUI 与 Metal 的边界是一层薄壳**。`MTKView` 被 `UIViewRepresentable` 包住，`updateUIView` 里只做一件事：把最新的 state/audioLevel/mood/configuration 同步给 renderer。声明式的 SwiftUI 和命令式的 Metal 各管各的。
- **帧率压在 30fps**（`preferredFramesPerSecond = 30`）。状态球不是游戏，30fps 足够丝滑，功耗减半。

## 一个三角形画一切

和所有全屏 shader 特效一样，AIOrb 没有顶点数据。顶点着色器硬编码了一个超出屏幕的大三角形：

```metal
vertex float4 orbVertex(uint id [[vertex_id]]) {
    float2 positions[3] = {float2(-1,-1),float2(3,-1),float2(-1,3)};
    return float4(positions[id], 0, 1);
}
```

用一个大三角形而不是两个拼成的矩形，图元装配时没有对角线接缝，也没有顶点缓冲。片元着色器拿到的 `position` 是像素坐标，先归一化成以球心为原点、球缘为半径 1 的平面：

![归一化坐标示意：方形视口内切单位圆，像素坐标换算成以球心为原点、球缘为 1 的坐标](/assets/images/20270102SiriAnimation/diagram-coords.avif)

$$p=\frac{2}{\min(W,H)}\left(x-\frac{W}{2},\;y-\frac{H}{2}\right)$$

之后的一切——丝带、核心、涟漪、状态光环——都是在这张归一化画布上用距离场算出来的。**「3D 观感」没有真的走 3D 几何管线**：Fluid 引擎是「每个像素沿 z 轴采样一条线段」的伪体积（下文细讲），立方体引擎是解析求交，没有顶点、没有投影矩阵。

> **人话版**：假设球画在 300×300 的方块里，球心在 (150,150)、半径 150 像素。公式把这枚像素换算成「球心为原点、半径为单位」的坐标：中心 (150,150) → (0,0)，右缘 (300,150) → (1,0)，四角约 (±1.41, ±1.41)。换算完就跟屏幕尺寸和缩放脱钩了，后面的算式只需要记住「长度 1 = 球边缘」。一行代码就够：`let p = (pixel - center) / radius`。顺便先记住一个词——**距离场（SDF）**：每个点存的不是颜色，而是「离最近的表面多远」（负 = 里面，正 = 外面），后面三套引擎都靠它吃饭。

---

## Uniforms：Swift 与 Metal 的契约

CPU 每帧往 GPU 塞一个 144 字节的 `Uniforms` 结构，Swift 和 Metal 两侧的字段必须逐字节对齐（`float2 + float + float` 凑满 16 字节，后面八个 `float4` 各 16 字节）：

| 字段 | 打包语义（`SIMD4` 每个分量的含义） |
|---|---|
| `shape` | 折叠强度 / 核心膨胀偏置 / 整体尺寸 / 呼吸幅度 |
| `appearance` | 不透明度 / 丝带密度 / 核心密度 / 音频缩放 |
| `dynamics` | 额外活动丝带 / 注意脉冲 / **音频电平** / 保留 |
| `cues` | 聆听内收波 / 说话波形 / 工作弧线 / 注意光环 |
| `core/primary/secondary/rim` | 四个 RGBA 材质色（A 恒为 1） |

这套设计是全文的钥匙：**状态机不直接描述画面，而是驱动十几个标量参数**；shader 只认识参数，不认识状态。于是「切状态」就变成了参数插值，任意两个状态之间都是连续过渡，不需要为每对状态写转场动画。这也是它只用一个 shader 函数就能表达七种状态的原因。

## 状态机：七个状态，一组数字

每个状态在 `OrbParameters.preset` 里就是一组硬编码数字（节选）：

```swift
case .ready:
    Self(speed: 0.28, shape: [0.55, 0, 0.72, 0.025],
         appearance: [1, 1, 1, 0], dynamics: .zero)
case .listening:
    Self(speed: 0.70, shape: [0.35, 0.10, 0.80, 0.02],
         appearance: [1, 1.1, 0.85, -0.24], dynamics: .zero,
         cues: [1, 0, 0, 0])
case .speaking:
    Self(speed: 0.95, shape: [1.15, 0.24, 0.93, 0.025],
         appearance: [1, 1.35, 1.15, 0.34], dynamics: .zero,
         cues: [0, 1, 0, 0])
```

对着 shader 读这些数字会非常有意思，几个我在意的细节：

- `listening` 的 `appearance.w` 是 **-0.24**，`speaking` 是 **+0.34**：聆听时声音越大球越**收拢**（留出注意的空间），说话时声音越大球越**胀**。一个符号位就把「听」和「说」的体态语义分开了。
- `thinking` 的折叠强度 `shape.x` 拉到 1.9（ready 只有 0.55），且核心膨胀偏置为 -0.38——丝带高速绞缠、核心收缩，就是「思考」的视觉隐喻。
- `speed` 从 `inactive` 的 0 到 `working` 的 1.85，直接乘在相位推进上，不需要另外的「忙碌动画」。

`target(for:)` 在 preset 之上再叠三层修正，全是乘法，写成公式是：

$$v'=v\cdot\bigl(1+(m_x-1)\,m_I\bigr)\cdot s_{\text{motion}},\qquad b'=b\cdot\bigl(1+(m_y-1)\,m_I\bigr)$$

$$\alpha'=\alpha\cdot o,\qquad c'_{\text{cue}}=c_{\text{cue}}\cdot e$$

其中 $(m_x,m_y)$ 是 mood 的速度/呼吸倍率，$m_I$ 是 mood 强度，$s_{\text{motion}}$ 是动效速度滑杆，$o$ 是不透明度，$e$ 是状态强调。最后音频只在两个状态里以**赋值**而非乘法出现：

$$d_z=\ell_{\text{audio}}\cdot r_{\text{audio}}\quad (\text{仅 listening / speaking})$$

> **人话版**：全是「倍率乘上去」：动效速度滑杆拉到 2，所有状态整体快一倍；拉到 0，画面完全静止；默认 1 保持不动。mood 同理——每个 mood 自带一对速度/呼吸倍率 $(m_x,m_y)$，neutral 就是 $(1,1)$、等于不变。

**音频不改变状态语义，只在这两个状态里参与形变**——这个约束让球在任何配置下都保持可识别。

![Fluid 引擎七个状态的官方动图对照：Inactive 几乎熄灭、Listening 有内收双环、Working 是分段旋转弧、Needs Input 是脉冲光环（动图）](/assets/images/20270102SiriAnimation/states-grid.avif)

---

## 时间：相位、指数平滑与包络

动画的连续性靠两件事保证。

**其一，相位不重置**。每帧推进的是

$$\phi_{n+1}=\phi_n+\Delta t\cdot v_{\text{speed}}$$

切状态只改变相位的推进速度，相位本身从不归零。所以从 thinking 切到 ready，丝带的旋转角度、色相的流动位置都是无缝续上的，绝不会「跳一下回到起点」。做状态类动效这条纪律值回票价。

> **人话版**：`phase += dt * speed`。speed 是转速倍率：thinking 的 1.3 表示每过 1 秒，球的内部时钟走 1.3 秒。切状态只换倍率、不动 phase 的读数——像唱片换了转速，唱针还在原地，旋律不会重头放。

**其二，帧率无关的指数平滑**。所有参数都按同一个一阶滞后趋近目标：

![指数平滑示意：蓝线是参数响应（0.45 秒走到 95%），实心点是 60fps 采样、空心圈是 30fps 采样，走的是同一条曲线](/assets/images/20270102SiriAnimation/diagram-smoothing.avif)

$$p_{n+1}=p_n+(T-p_n)\,a,\qquad a=1-e^{-3\Delta t/D}$$

这个 $3$ 不是拍脑袋的系数。它来自连续形式的一阶系统 $\dot p=\frac{3}{D}(T-p)$，其解是 $p(t)=T-(T-p_0)e^{-3t/D}$；对步长 $\Delta t$ 精确离散化就是上式。当 $t=D$ 时残余误差 $e^{-3}\approx 4.98\%$——所以 $D$ 的语义是「完成 95% 过渡所需秒数」。和固定比例的 lerp 相比，指数形式的好处是**帧率无关**：30fps、60fps 走出的轨迹相同，掉帧时 $\Delta t$ 变大，单步逼近幅度会自动补偿。代码里默认 $D=0.45$。

> **人话版**：这就是一行 `value += (target - value) * a`，每帧把「和目标的差距」吃掉一部分。代入默认 $D=0.45$：60fps 时 $a\approx0.105$，每帧吃掉差距的 10.5%；30fps 时 $a\approx0.199$，每帧吃 20%——帧率砍半、单步翻倍，0.45 秒后剩下的还是那 5%。观感上就是：拨一下开关，大约半秒内参数就基本到位。

音频通道走的是**独立的非对称包络**，两个时间常数：

![非对称包络示意：灰色是突变的目标电平，蓝线上升快（35ms 时间常数）、回落慢（120ms 时间常数）](/assets/images/20270102SiriAnimation/diagram-envelope.avif)

$$a_{\text{att}}=1-e^{-\Delta t/\tau_{\text{att}}},\quad \tau_{\text{att}}=0.035\text{s};\qquad a_{\text{rel}}=1-e^{-\Delta t/\tau_{\text{rel}}},\quad \tau_{\text{rel}}=0.12\text{s}$$

$$z_{n+1}=z_n+(z^*-z_n)\cdot
\begin{cases}
a_{\text{att}}, & z^*>z_n\\
a_{\text{rel}}, & z^*\le z_n
\end{cases}$$

音量上升用 35ms 时间常数，下降用 120ms。上升快，音节起音立刻有反应；释放慢，拖尾自然——和人耳对语音包络的感知一致。这也是「不要直接把音量表画上去」的经典处理，直接喂原始电平的球会像帕金森一样抖。

> **人话版**：还是 `value += (target - value) * a`，只是 $a$ 的两个时间常数不一样：60fps 下，上升每帧追 38% 差距（$\tau=35\text{ms}$），下降每帧只追 13%（$\tau=120\text{ms}$）。翻译成人话就是**吹气球**——一口气就胀起来，松嘴慢慢泄；嘴一闭球立刻开始瘪，但瘪得不慌不忙。

最后是节能闭环：当 `paused`、Reduce Motion，或者「速度趋零且所有参数已经收敛」（每分量 $\lvert p-T\rvert<0.001$）时，renderer 把 `MTKView.isPaused` 置真，GPU 完全休息；SwiftUI 侧任何属性变化会在 `updateUIView` 里唤醒它。`inactive` 状态最终会自动停帧——熄灭的球不该还在烧电。

## 音频反应：一个数字的形变

`dynamics.z`（即 $z$）在 shader 里驱动两层形变。第一层是整体的缩放，第二层更有意思——**径向波形扰动**，也就是说话时球面上「语音花瓣」的来源：

![波形扰动示意：虚线是半径 1 的正圆，蓝线是叠加 5 大瓣 + 8 小瓣之后的轮廓，w 为正处向外推、为负处向内收](/assets/images/20270102SiriAnimation/diagram-waveform.avif)

$$w(\theta,t)=\sin(5\theta-4t)+0.35\sin(8\theta+3t)$$

$$p\leftarrow\frac{p}{1+A\,w(\theta,t)},\qquad A=c_{\text{wave}}\bigl(0.012+0.045\min(z,1.5)\bigr)$$

把极角分成 5 瓣主波 + 8 瓣次波，两列反向旋转的正弦叠加。系的符号值得推一下：轮廓满足 $\lvert p'\rvert=1$，即 $\lvert p\rvert=1+A\,w$——$w>0$ 的方向边界向外顶出，$w<0$ 的方向向内收缩，于是球缘随音量长出一圈不对称的花瓣。$A$ 的上限开关在 `cues.y` 上：只有 speaking 状态（`cues = [0,1,0,0]`）才打开。

> **人话版**：`sin(5θ-4t)` 里 5 是瓣数、4 是转多快，`0.35·sin(8θ+3t)` 是叠在上面的一圈小碎瓣。两条正弦加起来，就是一条绕圆周一圈「5 个大鼓包 + 8 个小鼓包、而且还在转」的波浪线——它就是球轮廓的素描。`p / (1 + A·w)` 只是在 w 为正的方向把半径撑大一点、为负的方向收一点；$A$ 最大约 0.08，所以最夸张也就撑大 10% 出头。没声音（或不在 speaking）时 $A=0$，轮廓回到正圆。写成除法只是顺手：坐标缩了，等于图形胀了。

音量还会线性改写整体尺寸：

$$s=s_z\Bigl(1+b\sin(2.3t)+\alpha\,z\Bigr)$$

$\alpha$ 就是前文那个 `appearance.w`——speaking 是 $+0.34$，listening 是 $-0.24$，同一根公式，一正一负就是「说」与「听」的体态差。

> **人话版**：读作「基础尺寸 $s_z$，乘以（1 + 一点点呼吸摆动 $b\sin2.3t$ + 音量那一档 $\alpha\cdot z$）」。$b$ 是 0.025 左右的小晃动，真正要紧的是 $\alpha$：同一份音量，符号不同就是胀或缩。

接下来是安全阀。$w$ 的最大值是 $1.35$，所以最外层花瓣的半径可达 $s(1+1.35A)$；代码在缩放前先做了钳制：

$$s\le\frac{1.08}{1+1.35A}$$

保证 $s(1+1.35A)\le 1.08$——归一化坐标里 1.0 是球缘、1.08 给光晕留的余量，再大的音量也裁不出画框。工程上这种「先算极值再定尺寸」的小细节，比主效果本身更能看出实现者的经验。

> **人话版**：先替最坏情况算账——花瓣最多把球撑到 $(1+1.35A)$ 倍，那就把球的底先缩成 $1.08/(1+1.35A)$ 倍，一乘刚好不超过 1.08。代入 $A=0.08$：最坏撑胖 1.108 倍，预缩到 $1.08/1.108\approx0.975$。所以大声说话时能看出球的静息半径悄悄收了一点——都是为了花瓣不出框。

![原仓库的音频对照动图：Ready 零音频（0.00）、Speaking 轻声停顿（0.05）、Speaking 大声说话（0.68–0.98），音量越大花瓣与光环越明显（动图）](/assets/images/20270102SiriAnimation/audio-grid.avif)

---

## Fluid：56 步体积积分

![56 步体积积分示意：每个像素一根探测针穿过 56 片薄片，每片按 1−e^(−ρΔz) 贡献不透明度，前面的挡住后面的](/assets/images/20270102SiriAnimation/diagram-raymarch.avif)

Fluid 是默认引擎，也是最有 Siri 味的一个。核心思想：**每个像素沿 z 轴打一条线，线上采样 56 个点，把每个点的「体积物质」按从前往后的顺序合成**。采样位置是

$$z_i=-0.9+\Bigl(i+\tfrac12\Bigr)\Delta z,\qquad \Delta z=\frac{1.8}{56},\qquad i=0,\dots,55$$

> **人话版**：每个像素都是一根垂直屏幕的「探测针」，从球前 0.9 钻到球后 0.9，被切成 56 层、每层厚约 0.032。下面所有「密度」回答的都是同一个问题——「这一薄片有多浑」，最后把 56 片从前到后叠成这个像素的颜色。

### 折叠丝带：一根会自转的 SDF 管

![丝带 SDF 截面示意：左为俯视的圆环（环半径 R、管半径 r），右为管子横截面上的有符号距离 d（内负、表面 0、外正）](/assets/images/20270102SiriAnimation/diagram-ribbon.avif)

丝带在采样空间里的距离场由三层构成。先对点 $q$ 施加三次 2D 旋转（依次作用于 $xz$、$yz$、$xy$ 平面）：

$$\theta_1=t,\qquad \theta_2=0.48+0.33\sin(0.83t),\qquad \theta_3=-0.28+0.20\sin(0.7t)$$

再用方位角 $a=\operatorname{atan2}(y,x)$ 调制三样东西——主半径、管径、以及管轴在 $z$ 向的扭动：

$$R(a)=0.44+0.05\sin(2a+0.6t),\qquad r(a)=0.205+0.045\cos(a+t),\qquad \zeta=z+0.085\sin(2a+t)$$

$$d_{\text{ribbon}}=\sqrt{\bigl(\lVert p_{xy}\rVert-R(a)\bigr)^2+\zeta^2}-r(a)$$

这正是一根**参数化的扭管**：垂直于管轴的截面上，距离场退化成到圆 $(\lVert p_{xy}\rVert=R(a))$ 的距离减去管径。所谓折叠感，来自三次旋转在投影上的自遮挡——管子转到特定角度时，前后段在屏幕空间重叠，露出不同的色带和中央的开口。采样时再加一层随 $z$ 摆动的小扰动：$q_{xy}\leftarrow q_{xy}+0.035\,s_x(\sin(4z+t+3q_y),\ \cos(3z-t+2q_x))$，那点有机的「呼吸抖动」就是这么来的。

> **人话版**：$d_{\text{ribbon}}$ 是「这个点到丝带表面的距离」：负数在丝带肉里，0 在表面，正数在外面。`|p_xy| - R(a)` 就是「先量你离圆心多远，再减掉这个方向的环半径」——恰好落在圆环上得 0；加上 $\zeta^2$ 开根号是把它从平面圆环升级成三维圆管（$\zeta$ 是沿管轴的偏差）；最后减管半径 $r$ 就是到管表面的距离。三次 `turn` 让三条轴各自随时间摆动——折叠感就是姿势扭出来的；$R(a)$、$r(a)$ 里的 sin/cos 只是让圈「时胖时瘦」，不那么像拿圆规画的。

密度函数是两个高斯：

$$\rho_{\text{band}}=e^{-(d/0.065)^2},\qquad \rho_{\text{halo}}=e^{-(d/0.18)^2}$$

窄高斯（$\sigma=0.065$）是丝带芯，宽高斯（$\sigma=0.18$）是它的光晕。

> **人话版**：高斯函数就是「离得近就浓、离得远就淡」：$d=0$ 时密度 1；$d=\sigma$ 时掉到 $e^{-1}\approx37\%$；$d=2\sigma$ 只剩约 1.8%。0.065 那一层是丝带实体，0.18 那一层是外面一圈更淡的光晕。

### 颜色：色相沿管长流动

颜色不预存，也是算出来的。先在旋转后的坐标里取方位角 $\phi=\operatorname{atan2}(y,x)$，让色相沿方位角、时间和深度三者流动：

$$h=0.5+0.5\sin(\phi+0.45t+3z),\qquad c_{\text{band}}=\operatorname{mix}\bigl(c_{\text{cyan}},c_{\text{pink}},\operatorname{smoothstep}(0.18,0.82,h)\bigr)$$

后半段（$z>0$）再向深蓝混 $76\%$：$c_{\text{band}}\leftarrow\operatorname{mix}\bigl(c_{\text{band}},c_{\text{blue}},\operatorname{smoothstep}(-0.10,0.35,z)\cdot0.76\bigr)$。这就是青色和品红不是平涂、而是「从某个角度翻出来、转到背后沉下去」的原因。

> **人话版**：`h = 0.5 + 0.5·sin(…)` 只是把正弦从 −1…1 扳到 0…1，于是「色相」变成一个随角度、时间和深度扫动的数值。`smoothstep(0.18, 0.82, h)` 再把 h 扳成一个干净的 0→1 混合旋钮（两头平、中间平滑过渡）：h 小 = 青，h 大 = 品红，中间是混色。后面用同样的招数对 $z>0$ 的部分向深蓝混 76%。

### 核心瓣与周期膨胀

丝带之外还有一个独立的蓝色核心瓣，它不走管状距离场，而是一个被 $z$ 拉长的椭球：

$$\mathbf c=\frac{q_{xy}-\mu}{R_{\text{core}}},\quad c_x\leftarrow c_x+0.13\sin(2c_y+t)$$

$$\mu=\bigl(-0.27+0.25E,\;-0.08+0.04\sin t\bigr),\qquad R_{\text{core}}=\bigl(0.28+0.27E,\;0.41+0.14E\bigr)$$

$$d^2=\lVert\mathbf c\rVert^2+\Bigl(\frac{z-0.12}{0.42}\Bigr)^2,\qquad \rho_{\text{core}}=17\,e^{-1.45\,d^4}$$

注意指数上的 $d^4$：代码里是 `exp(-coreDistance*coreDistance*1.45)`，密度因此比普通高斯陡峭得多，核心才显得「实」。$E$ 是一个随时间缓慢充放的包络：

$$E=\operatorname{clamp}\Bigl(\operatorname{smoothstep}\bigl(0.35,0.90,\;\tfrac12-\tfrac12\cos t\bigr)+s_y+0.12\,z\Bigr)$$

$\tfrac12-\tfrac12\cos t$ 每周期 0→1→0，核心因此周期性胀缩；$s_y$ 是状态来的偏置（thinking 为 $-0.38$ 让核心收缩），$z$ 是音量。

> **人话版**：核心是一个被拉长的椭球：$\mu$ 是它的中心、$R_{\text{core}}$ 是三个方向的半径（都随 $E$ 缓慢呼吸）；把点换算成椭球坐标里的归一化距离 $d$（椭球表面 = 1）。密度用 $d$ 的四次方：$d=0$ 正中密度 17（最亮），$d=1$ 边缘只剩 $17\,e^{-1.45}\approx2.4$，$d=2$ 几乎清零——中间很厚、边界收得极快，所以它看起来是「实心的一颗」，而不是「一团雾」。

### 从前到后合成：为什么高光不炸白

关键的一步。每个采样点先合成总密度与加权颜色：

$$\rho_i=\bigl(0.95\rho_{\text{band}}+0.30\rho_{\text{halo}}+\rho_{\text{act}}\bigr)\alpha_r+\rho_{\text{core}},\qquad c_i=\frac{\rho_{\text{band}}c_{\text{band}}+\rho_{\text{core}}c_{\text{core}}}{\rho}$$

然后按 Beer–Lambert 定律把光学厚度转成不透明度，从前向后累加：

$$a_i=1-e^{-\rho_i\,\Delta z}$$

$$C\leftarrow C+(1-A)\,c_i\,a_i,\qquad A\leftarrow A+(1-A)\,a_i$$

这里有两个容易忽略的性质。第一，$a_i$ 对密度是**指数饱和**的（$e^{-\tau}$ 是透射率），所以密度再大也只是趋向 $1$ 而不是越过 $1$，高亮区不会出现加色叠加那种「白斑」。第二，颜色是**密度加权平均**而不是相加，高密度区色相收敛到主导物质，且 $(1-A)$ 让后面的物质只能通过前面没挡住的缝隙，**真实的遮挡关系**是这么出来的——这就是它和「糊一层 glow」的本质区别。从后往前累加也能算，但从前向后可以在 $A\approx1$ 时提前停步，省下后面的采样。

> **人话版**：翻成代码其实比公式好读：
>
> ```swift
> for i in 0..<56 {
>     let stepAlpha = 1 - exp(-density * dz)      // 这一片有多不透明
>     color += (1 - alpha) * layerColor * stepAlpha
>     alpha += (1 - alpha) * stepAlpha
> }
> ```
>
> `alpha` 是「前面已经挡掉了多少光」，`1 - alpha` 就是「还剩多少缝」。`stepAlpha` 由密度决定：密度 1、厚 0.032 的薄片大约 3% 不透明，56 片叠起来就越来越实。可以把它想成 **56 片有色玻璃从左到右排成一串**：越靠前越先挡光，后面的只能从前面漏光的缝里钻出来——「真实遮挡」四个字就是这个意思。

### 状态光环：四根 cue 线条

`stateCue` 用同一个高斯线函数

$$G(d,w)=e^{-(d/w)^2}$$

画四种状态签名（$r=\lVert p\rVert$，$\theta=\operatorname{atan2}(p_y,p_x)$）：

- **listening**：两圈从外向内收缩的环，相位 $u=\operatorname{fract}(1.25t+i/2)$，半径 $0.94-0.30u$，亮度包络 $\sin(\pi u)\,(0.16+0.35z)$——环在行程中点最亮，像呼吸一样扫进来；
- **speaking**：两圈向外扩张的声波，半径 $0.70+0.27u$，权重 $(1-u)\,z\cdot 0.55$——没有音量（$z=0$）就完全消失；
- **working**：$G(r-0.90,0.014)\cdot0.52+G(r-0.90,0.04)\cdot0.12$，再乘一个三叶旋转遮罩 $\operatorname{smoothstep}\bigl(0.15,0.65,\cos(3\theta-3t)\bigr)$——三段缺口不停追着跑的弧；
- **needsInput**：脉冲 $P=(0.5+0.5\sin 7t)^4$，环半径 $0.82+0.12P$，权重 $0.12+0.42P$——四次方把正弦削成尖脉冲，光环一跳一跳。

最后乘 $(1-\operatorname{smoothstep}(0.96,1,r))$ 在视口边缘淡出，别让强音量下的环被画框切断。边缘另有一道破碎的玻璃反光：轮廓按角度微扰 $0.855+0.012\sin(3\theta+0.65t)$，再用 $\cos^6(\theta+2.25)$ 遮出单侧亮弧。

> **人话版**：$G(d,w)$ 读作「一条宽 $w$ 的发光细线」：贴着线（$d=0$）最亮为 1，偏出去一个 $w$ 剩 37%，再远就没有了。`fract(1.25t + i/2)` 是取小数部分，让 $u$ 从 0 到 1 循环——半径 $0.94-0.30u$ 于是从外圈扫到内圈；$\sin(\pi u)$ 让环在出发和到达时都淡、路中间最亮。所以 listening 就是「两圈呼吸着收进来的光环」，一句话完事。

---

## KineticCubes：解析 slab 求交的 27 块积木

![slab 求交示意：射线在 x、y、z 三轴各得到一个进入/离开区间，三者取交集就是命中区间 [t_in, t_out]](/assets/images/20270102SiriAnimation/diagram-slab.avif)

立方体引擎换了一条完全不同的路：**真正的射线求交**。每像素发一条从屏幕射进来的平行射线，与 27 个轴对齐方块（AABB）做 slab 测试。slab 法的数学是：把射线逐轴穿过长方体，各轴给出一个进入/离开区间，三者求交：

$$\mathbf a=\frac{-h-\mathbf o}{\mathbf d},\qquad \mathbf b=\frac{h-\mathbf o}{\mathbf d}$$

$$t_{\text{in}}=\max_j\min(a_j,b_j),\qquad t_{\text{out}}=\min_j\max(a_j,b_j)$$

命中当且仅当 $t_{\text{out}}\ge\max(t_{\text{in}},0)$，取 $t=\max(t_{\text{in}},0)$ 为入射距离。27 块取最近命中的那块。

> **人话版**：别在三维里想，把射线当成从屏幕伸出去的一根针。只看它在 x、y、z 三根轴上的影子：每个方向都能算出「针落在盒子这一维范围内」的 $t$ 区间——$\mathbf a$、$\mathbf b$ 就是进入和离开的时刻，min/max 只是把两头排好序。三条区间求交集（$t_{\text{in}}$ 取最大、$t_{\text{out}}$ 取最小），交集不空 = 针真的扎到了盒子。$h$ 是方块半径、$\mathbf o$ 是起点、$\mathbf d$ 是方向，都是 `float3`，除法逐分量一次算完三个方向。

**相机是逆向旋转的**：射线原点 $\mathbf o=(p_x,-p_y,-2.5)/s$，方向 $(0,0,1)$，然后 yaw 以 $0.65+0.36t$ 自转、pitch 以 $0.48+0.16\sin(0.7t)$ 俯仰。旋转的是射线而不是方块——等价于把整组方块放在转台上，因为求交是解析的，**遮挡是真实的**：前面的方块真的挡住后面的，不像 2D 那样靠透明叠。

角度信息从命中点反推：把命中点按半边长归一化 $\mathbf q=(\mathbf o+t\mathbf d)/h$，绝对值最大那个分量所在的轴就是面法线：

$$\mathbf n=\operatorname{normalize}\bigl(\operatorname{sign}(\mathbf q)\odot \mathbf e_k\bigr),\qquad k=\arg\max_j\lvert q_j\rvert$$

> **人话版**：$\mathbf q$ 是把命中点换算到「方块中心为 0、面在 ±1」的坐标。哪个分量绝对值最大，就说明它最贴近 ±1，也就是落在了哪个面上；`sign` 判断正反，最后 normalize 成单位向量。

![朗伯光照示意：法线 n 与光源方向 l 的夹角决定亮度，I = 0.42 + 0.58·cos θ](/assets/images/20270102SiriAnimation/diagram-light.avif)

光照是简单的朗伯项，光源方向固定为 $\mathbf l=\operatorname{normalize}(-0.45,0.8,-0.65)$：

$$I=0.42+0.58\max(0,\mathbf n\cdot\mathbf l)$$

> **人话版**：$\mathbf n\cdot\mathbf l$ 是两个单位向量的点积，也就是夹角的余弦：正对光 = 1，侧对 = 0，背光 = 负数。`max(0,·)` 把背光当 0 处理，`0.42 + 0.58×` 就是「42% 环境光保底 + 58% 直射光」。面朝上多一点就亮、转过去就暗——三面立体感就这点东西。

棱边高光则用一个巧劲：对每个分量算 $1-\lvert q_j\rvert$，非法线轴上的最小值就是「到最近一条棱的距离」，代码里用 $+10\,\text{axis}$ 把法线轴那一项顶出比较，等价于在边上 5% 宽度内做 $\operatorname{smoothstep}$ 高光勾边。

状态在几何上全部有对应项：物体的中心按 3×3×3 网格 $(g_x,g_y,g_z)\in\{-1,0,1\}^3$ 摆放，间距 $0.34\,(1+0.42z)$ 随音量撑开；方块半边长 $h=0.104\,(1+0.28z)+0.012P$；working 时按 $y$ 层做扭转 $\theta=0.85\,d_x\sin(1.8t+1.4g_y)$（同一层的方块一起转，像机械谜题）；thinking 时整体上下浮沉；speaking 时每块自旋摇摆。材质由 `seed` 决定的混合比例把三个材质色混起来，$m=0.5+0.5\sin(\text{seed}+g_y)$，亮部有边缘光。

## Constellation：2D SDF 线条星座

![轨道示意：三层同心轨道、每层 4 颗卫星，中间一圈反向旋转，音量把轨道整体撑大](/assets/images/20270102SiriAnimation/diagram-orbit.avif)

星座引擎是三套里最「平面」的，全部用 2D 距离场组合。先备两个基本件：点 $p$ 到线段 $ab$ 的距离

$$d(\mathbf p,\mathbf a,\mathbf b)=\Bigl\lVert\mathbf p-\mathbf a-\mathbf{ab}\cdot\operatorname{clamp}\Bigl(\frac{(\mathbf p-\mathbf a)\cdot\mathbf ab}{\lVert\mathbf{ab}\rVert^2},0,1\Bigr)\Bigr\rVert$$

> **人话版**：量「点到线段的距离」的标准做法就三步：把点投影到线段的走向上，把投影位置 clamp 到 0…1（防止滑出两端），再量点与落点之间的距离——公式就是把这三步写下来了。菱形 SDF $\lvert x\rvert+\lvert y\rvert-r$ 更直白：曼哈顿距离减半径，就是转 45° 的方块。

和等腰三角形 SDF（把平面反复折叠到第一象限，再 $-\lVert p\rVert\operatorname{sign}(p_y)$）。三层轨道、每层四颗卫星，第 $r$ 层第 $k$ 颗的轨道方程是

$$\theta_{r,k}=\frac{k\pi}{2}+t\,(0.40+0.16r)\,\sigma_r+0.45r,\qquad
\sigma_r=
\begin{cases}
-1, & r=1\\
+1, & \text{其他}
\end{cases}$$

$$\rho_r=(0.45+0.105r)\,(1+0.20z)$$

所以内环外环反向绕行，音量把轨道整体撑开两成。每颗卫星先按 $0.45+0.72r$ 与 $0.95r$ 在 $yz$、$xy$ 平面倾斜，再做一个廉价的近大远小投影 $\mathbf p_{xy}/(1+0.2\,p_z)$。卫星本体在偶数位画菱形 SDF（$\lvert x\rvert+\lvert y\rvert-r$）、奇数位画三角形；受光面用 $0.70+0.30\operatorname{smoothstep}(-0.6,0.6,p_z)$ 调明暗，做出前后层次。

连线不是死线：折线段的亮度带一个追逐流光 $\tfrac12+\tfrac12\sin(3t-1.5k-r)$，working 时再乘 $c_z$ 让弧线跑起来。中央是一颗空心菱形棱镜，半径 $0.20+0.055z+0.025P$ 随音量与脉冲呼吸，内部十字刻面用两条线段距离场画出来。所有元素最后经由 `ink()` 做一次预乘 over 合成——本质上是 $C\leftarrow C+(1-A)\,c\,a$，和 Fluid 的合成公式一模一样，只是没有体积、只有一层。

> **人话版**：$\theta=k\cdot\tfrac{\pi}{2}+t\cdot\omega$ 读作「第 $k$ 颗卫星从 $k\times90^\circ$ 出发、以角速度 $\omega$ 匀速转」（$\tfrac{\pi}{2}$ 就是 90°，4 颗正好围一圈）。$\omega=0.40+0.16r$：越外圈转得越快；$\sigma=-1$ 让中间那圈倒着转。$\rho=(0.45+0.105r)(1+0.20z)$：层号越大圈越大，音量再把它们整体撑大 20%。全是极坐标画圆的标准流水账，没有玄学。

![三引擎官方演示动图：Fluid 体积玻璃、Kinetic Cubes 27 块光追立方、Constellation 轨道棱镜与发光丝线（动图）](/assets/images/20270102SiriAnimation/engines-grid.avif)

![三引擎 × 七状态矩阵（官方动图）：三套引擎共用同一套状态语义，矩阵每一格分别是该引擎在该状态下的形态（动图）](/assets/images/20270102SiriAnimation/state-matrix.avif)

---

## 颜色：四色语义与 mood

每套配色是四个有语义的角色：`core`（深处的体色）、`primary` / `secondary`（丝带两侧的混色端）、`rim`（边缘亮色）。默认 iridescent 就是 Siri 同款的四色：

$$c_{\text{core}}=\texttt{0606FF},\quad c_{\text{primary}}=\texttt{08F5F5},\quad c_{\text{secondary}}=\texttt{D41AFA},\quad c_{\text{rim}}=\texttt{A6FFF7}$$

![配色线性混合示意：t=0 是 a 色，t=1 是 b 色，中间是均匀过渡](/assets/images/20270102SiriAnimation/diagram-mix.avif)

8 种 mood 各自映射一套预设配色（neutral→iridescent, calm→ocean, happy→sunrise, curious→aurora, focused→midnight, empathetic→rose, excited→ember, serious→monochrome），还支持逐 mood 覆盖和自定义 hex。具体切到某个 mood 时，配色按强度做线性混合：

$$c(m_I)=c_0+(c_{\text{mood}}-c_0)\,m_I$$

其中 $c_0$ 是 neutral 配色（可被 `moodPalettes[.neutral]` 覆盖）。有意思的是**配色也参与平滑**：`core/primary/secondary/rim` 四个向量就在 `approach()` 的列表里——于是切 mood 时颜色经过两层插值，一层是配置混合，一层是时间指数平滑，不需要单独写任何颜色转场动画。

> **人话版**：`mix(a, b, t) = a + (b − a)·t`：$t=0$ 是 a 色，$t=1$ 是 b 色，$t=0.5$ 就是两色的中点。`moodIntensity` 填 0.5，新 mood 就只生效一半。这跟前面平滑的 `value += (target - value) * a` 是同一个句式——所以它天生就能和参数共享同一套平滑机制。

![九套配色的官方动图：8 种 mood 对应 8 套预设配色，外加一套 Forest preset（动图）](/assets/images/20270102SiriAnimation/moods-grid.avif)

---

## 工程细节里的小心思

几处不为显眼却值得抄的工程决策：

- **shader 运行时编译**。`device.makeLibrary(source:)` 直接从字符串编 shader，不依赖 Xcode 的 Metal 工具链（`.metalh` 头文件用拼接进源码字符串的方式复用）。代价是首次使用有一次性编译开销，AIOrb 把编好的 `MTLRenderPipelineState` 按 style 缓存进字典，切换过的引擎再切回来是零成本。
- **资源定位**。shader 源码放在独立的 `AIOrb_AIOrb.bundle` 里，`OrbResources` 特意处理了「SwiftPM 可执行文件被签名成 macOS app 后资源必须进 `Contents/Resources`」这个坑——没有这行，app 一签名就黑屏。
- **自带回归测试**。原仓库的 `OrbChecks` 是个可执行目标，跑真实离屏 Metal 渲染做参数、样式与渲染回归（不依赖 XCTest），`verify.py` 生成深浅底对比图——离屏读像素验证而不是靠截图猜，这个工程习惯贯穿了整个库。
- **无障碍是完整的**。Reduce Motion 下参数直接跳到目标值、相位冻结、音频形变归零；VoiceOver 有「AI assistant」标签和完整状态值；球本体对辅助功能隐藏，只暴露文字状态。
- **黑屏自检**。演示工程顶部有一行 `OrbDiagnostics`：Metal 设备名 + shader 资源是否在包里。「黑屏时到底缺什么」直接写在界面上，不用猜——这是集成 Metal 库时最值得养成的习惯。

另一个演示工程亲身踩过的坑值得单独记一笔：**`MTKView` 在 `ScrollView` 里被 `aspectRatio` 压成 0 高**，整页看起来就是空的。修法是给球坑一个固定 `frame`（演示工程用了 280pt），别让 SwiftUI 的布局协商决定 Metal 视图的高度。

---

## 性能与取舍

Fluid 每像素 56 步积分，KineticCubes 每像素 27 次 slab 求交——这类全屏 shader 的成本正比于「分辨率 × 步数」。在 6.1 寸 iPhone 上渲染一块 280pt 的球是轻松的，但放到 iPad 全屏就要掂量。AIOrb 的应对是三套引擎按成本排座次：Constellation 几乎免费，可以常驻低端设备；Fluid 留给状态球的本职场景。加上 30fps 上限、静止自动停帧，整体功耗是受控的。

什么时候不该用它：列表页里几十个小图标级的「球」、或者需要严格固定帧预算的场景——那还是 2D 分层方案的地盘。**体积感是有像素成本的，买不买看场景。**

## 本文配图是怎么生成的

文章里的图分两类。

**六张效果动图**（全部动画 AVIF）：顶部主图是 iPhone 主屏幕上 Siri 唤醒过程的录屏动图；其余五张直接取自原仓库 `docs/assets/` 的官方演示 GIF：逐帧解码后按各自的时间轴重采样（状态 / mood / 音频约 14.3fps，引擎 demo 20fps），单图放大 2×，多图用 Pillow 按官方语义拼成同框网格（七状态、三引擎、九配色、三档音量，以及一张 3×7 的状态矩阵），再用 ffmpeg（libsvtav1, CRF 34）编成动画 AVIF。效果动图的画面没有改色或修图。

**十张原理示意图**（`diagram-*.avif`）是为本文画的：按 680 逻辑宽的画布用 Pillow 以 3× 超采样手绘、再降采样到 2×，转 AVIF，矢量源 SVG 一并保留；配色沿用统一的蓝/绿浅色主题。它们只负责把公式的几何含义画出来，不代表真实渲染结果。

## 小结

把 AIOrb 拆完，我记下三条最值得带走的东西：

1. **状态用参数表达，画面用参数渲染**——中间没有 if-else 的转场动画，一切过渡都是插值；
2. **相位永不重置 + 帧率无关平滑**——$1-e^{-3\Delta t/D}$ 这种精确离散化是「高级感」的底层来源；
3. **音频包络非对称**（快攻慢释）——一个 35ms/120ms 的小数，决定球是「活」还是「抖」。

感谢 Jazzik 把这么完整的一份实现放在 MIT 协议下。如果你也在做语音助手的界面，把 [AIOrb](https://github.com/Jazzik/AIOrb) 跑起来对着 shader 读一遍，比自己凭感觉调 glow 收获大得多。

## 参考与下载

- **[sunyazhou13/SiriRingDemo](https://github.com/sunyazhou13/SiriRingDemo)** —— 本文使用的演示工程：AIOrb 交互控制台、SwiftUI 分层的 Orb 对照页，以及早期的 Siri 磨砂实验，整包可下载运行。
- **[Jazzik/AIOrb](https://github.com/Jazzik/AIOrb)** —— 本文主角的原仓库（MIT）：完整源码、`OrbDemo` 与 `OrbChecks` 回归测试。
- **[metasidd/Orb](https://github.com/metasidd/Orb)** —— 纯 SwiftUI 分层的发光球实现（MIT），文中作为 2D 对照提到。
