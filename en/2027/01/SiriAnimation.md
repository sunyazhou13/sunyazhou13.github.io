---
layout: post
title: "How to Implement the Siri Animation"
description: "From a full-screen triangle to 56-step volume integration: a deep dive into how the open-source AIOrb library procedurally renders a Siri-style AI assistant orb with Metal — parameterized state machine, frame-rate-independent smoothing, Beer-Lambert volume compositing and the full math of three shading engines."
date: 2027-01-02 08:59 +0000
categories: [iOS]
tags: [Metal, SwiftUI, Shader, AIOrb, Animation, State Machine]
typora-root-url: ".."
math: true
mermaid: false
---

![Siri waking up on an iPhone Home Screen: the glowing cyan orb rises below the Search pill and covers the Dock icons (animated)](/assets/images/20270102SiriAnimation/siri-hero.avif)

# Preface

This post reflects strong personal opinions. If you feel uncomfortable while reading, please close it immediately. This article is for personal learning records only. You are welcome to repost or share it under the license terms — please respect the copyright and keep the original link. Thank you for your understanding and cooperation. If you find this site helpful, consider subscribing via RSS. Thanks for your support!

---

The fluid orb that appears when Siri wakes up is one of the most imitated UI elements of the past two years — Apple Intelligence, ChatGPT Voice Mode, and nearly every voice assistant ships with one. There are two common implementation paths: stacking SwiftUI layers (gradient circles + blur + rotation), or going straight to the GPU and computing the whole volume procedurally in a shader.

I recently put both approaches side by side in the [sunyazhou13/SiriRingDemo](https://github.com/sunyazhou13/SiriRingDemo) demo project. After comparing them repeatedly, the Metal route taken by [Jazzik/AIOrb](https://github.com/Jazzik/AIOrb) clearly feels closer to the real Siri: its light is not pasted on top — it shines out of a volume. This post dissects the AIOrb source layer by layer and works out the math behind every visual: how the state machine is parameterized, how frame-rate-independent smoothing is derived, why the audio envelope is asymmetric, and the equations of each of the three shading engines.

The demo has three tabs: an AIOrb demo console, the pure-SwiftUI layered [metasidd/Orb](https://github.com/metasidd/Orb) for comparison, and leftovers from an early experiment of mine that mimicked Siri's frosted-glass orb. The star of this article is AIOrb — zero dependencies, MIT licensed, macOS 14+ / iOS 17+.

There are quite a few formulas, but none need to be read like a paper: every formula is followed by a **plain-English version** that translates it into one line of code or a concrete number. If you can write code, you can follow along — the formulas themselves are optional.

---

## Two Approaches

The trade-offs first, because everything later follows from them.

**2D layers (Orb's approach)**: a `ZStack` piles up a gradient background circle, several blurred "wavy blobs", particles and an outer glow, each animated by SwiftUI. It is easy to read, but every layer is flat — depth is faked with blur radii and opacity, and layers never truly occlude each other.

**Procedural GPU (AIOrb's approach)**: the orb contains no mesh and no texture. Every frame, the fragment shader asks each pixel: is there volume material here, and what color is it? Ribbon folds, interleaving color bands and front-to-back occlusion are all computed, so the result reads as one continuous body of light rather than a stack of cards.

Neither approach is inherently better — Orb runs on watchOS from a few dozen KB, while AIOrb buys volumetric depth and real occlusion. But if you want to know where Siri's "jelly of light" actually comes from, you have to go inside the second path.

---

## Architecture: One Chain

AIOrb's call chain is short:

```
AIOrbView (SwiftUI)
  └─ MacMetalOrbView / IOSMetalOrbView   // UIViewRepresentable around an MTKView
       └─ OrbRenderer                    // MTKViewDelegate, drives the state machine
            ├─ OrbParameters             // state → parameters (pure Swift, testable)
            └─ MTLRenderPipelineState    // runtime-compiled shader
```

Notable layering decisions:

- **The library is purely presentational.** The seven `AIOrbState` values (`inactive / ready / listening / thinking / working / speaking / needsInput`) are set by the host app. AIOrb never infers state, never touches the microphone, and never reaches the network. Audio enters as a single normalized `audioLevel: Float`.
- **The SwiftUI/Metal boundary is a thin shell.** `MTKView` is wrapped in a representable view; `updateUIView` only syncs the latest state/audioLevel/mood/configuration into the renderer.
- **The frame rate is capped at 30fps** (`preferredFramesPerSecond = 30`). A status orb is not a game; 30fps is plenty and halves the power draw.

## One Triangle Renders Everything

Like every full-screen shader effect, AIOrb has no vertex data. The vertex shader hard-codes one oversized triangle:

```metal
vertex float4 orbVertex(uint id [[vertex_id]]) {
    float2 positions[3] = {float2(-1,-1),float2(3,-1),float2(-1,3)};
    return float4(positions[id], 0, 1);
}
```

One oversized triangle instead of two for a quad means no diagonal seam and no vertex buffer. The fragment shader receives pixel coordinates and normalizes them into a plane centered on the orb with the rim at radius 1:

![Normalized coordinates: a unit circle inscribed in the square view, converting pixel coordinates into orb-centered units where the rim is 1](/assets/images/20270102SiriAnimation/diagram-coords.avif)

$$p=\frac{2}{\min(W,H)}\left(x-\frac{W}{2},\;y-\frac{H}{2}\right)$$

Everything after that — ribbons, core, ripples, state halos — is computed on this canvas with distance fields. The "3D look" never goes through a real 3D geometry pipeline: Fluid is a pseudo-volume sampling a line through z per pixel (below), the cubes engine does analytic intersections — no vertices, no projection matrix.

> **Plain-English version**: suppose the orb is drawn in a 300×300 square: center at (150,150), radius 150 pixels. The formula converts each pixel into "how many radii from the center": the center pixel (150,150) → (0,0), the right rim (300,150) → (1,0), the corners about (±1.41, ±1.41). After the conversion, screen size and scaling no longer matter — all the math below only needs to remember "length 1 = the orb's rim". One line of code does it: `let p = (pixel - center) / radius`. Remember one term too — **signed distance field (SDF)**: each point stores not a color but "how far to the nearest surface" (negative inside, positive outside); all three engines live on it.

---

## Uniforms: The Swift/Metal Contract

Each frame the CPU pushes a 144-byte `Uniforms` struct to the GPU; both sides must match byte for byte (`float2 + float + float` fills 16 bytes, followed by eight 16-byte `float4`s):

| Field | Packed meaning (per `SIMD4` component) |
|---|---|
| `shape` | fold strength / core expansion bias / overall size / breathing amplitude |
| `appearance` | opacity / ribbon density / core density / audio-driven scale |
| `dynamics` | extra activity ribbon / attention pulse / **audio level** / reserved |
| `cues` | listening inward waves / speaking waveform / working arcs / attention halo |
| `core/primary/secondary/rim` | four RGBA material colors (A fixed at 1) |

This design is the key to the whole library: **the state machine never describes pixels, it drives a dozen scalar parameters**; the shader knows parameters, not states. Switching states becomes parameter interpolation — continuous transitions between any pair of states, with no per-pair transition animations.

## The State Machine: Seven States, One Table of Numbers

Each state is a hard-coded set of numbers in `OrbParameters.preset` (excerpt):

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

A few details I find particularly clever:

- `listening` has `appearance.w = -0.24` while `speaking` has `+0.34`: when listening, louder audio makes the orb **contract** (leaving room for attention); when speaking, louder audio makes it **swell**. One sign bit separates the body language of hearing and talking.
- `thinking` pushes fold strength to 1.9 (ready is 0.55) and biases core expansion to -0.38 — ribbons churn at high speed while the core shrinks: the visual metaphor of thinking.
- `speed` runs from 0 (`inactive`) to 1.85 (`working`), multiplied directly into the phase advance, so there is no separate "busy animation".

`target(for:)` layers three corrections on top of the preset, all multiplicative:

$$v'=v\cdot\bigl(1+(m_x-1)\,m_I\bigr)\cdot s_{\text{motion}},\qquad b'=b\cdot\bigl(1+(m_y-1)\,m_I\bigr)$$

$$\alpha'=\alpha\cdot o,\qquad c'_{\text{cue}}=c_{\text{cue}}\cdot e$$

where $(m_x,m_y)$ are the mood tempo/breathing multipliers, $m_I$ the mood intensity, $s_{\text{motion}}$ motion speed, $o$ opacity and $e$ state emphasis. Audio appears last as an **assignment**, not a multiplication, and only in two states:

$$d_z=\ell_{\text{audio}}\cdot r_{\text{audio}}\quad (\text{listening / speaking only})$$

> **Plain-English version**: it is all "multiply by a factor": dragging motion speed to 2 makes every state twice as fast, to 0 freezes the picture, 1 leaves it untouched. Same for moods — each mood carries a tempo/breathing multiplier pair $(m_x,m_y)$; neutral is $(1,1)$, i.e. no change.

**Audio never changes state semantics** — the orb stays recognizable under any configuration.

![Official seven-state comparison on the Fluid engine: Inactive nearly dark, Listening with inward-collapsing rings, Working with segmented rotating arcs, Needs Input with a pulsing halo (animated)](/assets/images/20270102SiriAnimation/states-grid.avif)

---

## Time: Phase, Exponential Smoothing, and the Envelope

Continuity rests on two rules.

**First, the phase never resets.** Each frame advances

$$\phi_{n+1}=\phi_n+\Delta t\cdot v_{\text{speed}}$$

Switching states only changes how fast the phase advances, never where it starts. Moving from thinking to ready, ribbon rotation and hue flow continue seamlessly; nothing ever jumps back to the start.

> **Plain-English version**: `phase += dt * speed`. `speed` is a spin multiplier: thinking's 1.3 means that for every second of wall time, the orb's internal clock advances 1.3 seconds. Switching states swaps the multiplier but never touches the phase reading — like changing a record's speed while the needle stays put: the melody does not restart.

**Second, frame-rate-independent exponential smoothing.** Every parameter relaxes toward its target with the same first-order lag:

![Exponential smoothing: the blue curve is the response (95% at 0.45s); solid dots are 60fps samples and hollow dots 30fps samples on the very same curve](/assets/images/20270102SiriAnimation/diagram-smoothing.avif)

$$p_{n+1}=p_n+(T-p_n)\,a,\qquad a=1-e^{-3\Delta t/D}$$

The 3 is not arbitrary. It comes from the continuous first-order system $\dot p=\frac{3}{D}(T-p)$, whose solution is $p(t)=T-(T-p_0)e^{-3t/D}$; the session above is its exact discretization for step $\Delta t$. At $t=D$ the residual is $e^{-3}\approx 4.98\%$ — so $D$ means "seconds to complete 95% of the transition". Compared with a fixed-fraction lerp, the exponential form is **frame-rate independent**: 30fps and 60fps trace the same curve, and a dropped frame widens $\Delta t$ so the step compensates by itself. The default is $D=0.45$.

> **Plain-English version**: this is one line, `value += (target - value) * a`, eating a fraction of "the gap to the target" every frame. Plug in the default $D=0.45$: at 60fps $a\approx0.105$, so each frame eats 10.5% of the gap; at 30fps $a\approx0.199$, 20% per frame — halve the frame rate, double the step, and the residual after 0.45s is still the same 5%. In practice: flip a switch and within about half a second the parameters are essentially there.

The audio channel runs on an **asymmetric envelope** with two time constants:

![Asymmetric envelope: the gray line is a target level that jumps suddenly; the blue line rises fast (35ms time constant) and falls slowly (120ms time constant)](/assets/images/20270102SiriAnimation/diagram-envelope.avif)

$$a_{\text{att}}=1-e^{-\Delta t/\tau_{\text{att}}},\quad \tau_{\text{att}}=0.035\text{s};\qquad a_{\text{rel}}=1-e^{-\Delta t/\tau_{\text{rel}}},\quad \tau_{\text{rel}}=0.12\text{s}$$

$$z_{n+1}=z_n+(z^*-z_n)\cdot
\begin{cases}
a_{\text{att}}, & z^*>z_n\\
a_{\text{rel}}, & z^*\le z_n
\end{cases}$$

A 35ms attack and 120ms release. Fast attack so syllable onsets register instantly; slow release for a natural decay — matching how human hearing perceives speech envelopes. Feeding a raw level meter into the orb makes it tremble; this is the classic fix.

> **Plain-English version**: still `value += (target - value) * a`, only with two different time constants: at 60fps, the attack closes 38% of the gap per frame ($\tau=35\text{ms}$), the release only 13% ($\tau=120\text{ms}$). In human terms: **blowing up a balloon** — one breath fills it fast, and when you let go it deflates slowly. The moment the mouth closes the orb starts shrinking, but without rushing.

Finally, an energy-saving loop: when paused, under Reduce Motion, or when "speed ≈ 0 and every parameter has settled" (each component $\lvert p-T\rvert<0.001$), the renderer sets `MTKView.isPaused = true` and the GPU goes fully idle; any SwiftUI change wakes it in `updateUIView`. The `inactive` state ends up automatically frame-stopped — a dark orb should not burn power.

## Audio Reactivity: Deforming with a Single Number

`dynamics.z` (written $z$) drives two deformations in the shader. The first is an overall scale; the second is the interesting one — a **radial waveform displacement**, the source of the "voice petals" while speaking:

![Waveform displacement: the dashed circle is radius 1, the blue outline adds 5 main and 8 minor petals; w positive pushes out, w negative pulls in](/assets/images/20270102SiriAnimation/diagram-waveform.avif)

$$w(\theta,t)=\sin(5\theta-4t)+0.35\sin(8\theta+3t)$$

$$p\leftarrow\frac{p}{1+A\,w(\theta,t)},\qquad A=c_{\text{wave}}\bigl(0.012+0.045\min(z,1.5)\bigr)$$

The polar angle is split into five main lobes plus eight secondary lobes, two counter-rotating sine waves. Check the sign: the silhouette satisfies $\lvert p'\rvert=1$, i.e. $\lvert p\rvert=1+A\,w$ — where $w>0$ the boundary pushes outward, where $w<0$ it pulls in, so the rim grows an asymmetric ring of petals with loudness. The amplitude's toggle is `cues.y`: only the speaking state (`cues = [0,1,0,0]`) turns it on.

> **Plain-English version**: in `sin(5θ-4t)` the 5 is the lobe count and the 4 is how fast it spins; `0.35·sin(8θ+3t)` is a ring of small petals on top. Add the two sines and you get a wavy line around the circle — "5 big bumps + 8 little bumps, still turning" — and that line is a sketch of the orb's outline. `p / (1 + A·w)` simply stretches the radius where w is positive and shrinks it where w is negative; $A$ tops out around 0.08, so even at full blast the rim only bulges about 10%. With no audio (or not speaking) $A=0$ and the outline returns to a circle. The division is just shorthand: shrinking the coordinate equals swelling the shape.

Volume also linearly rewrites the overall size:

$$s=s_z\Bigl(1+b\sin(2.3t)+\alpha\,z\Bigr)$$

$\alpha$ is the same `appearance.w` from earlier — $+0.34$ for speaking, $-0.24$ for listening. One formula, one sign flip, and "talking" vs "listening" body language separates.

> **Plain-English version**: read it as "base size $s_z$, times (1 + a small breathing wobble $b\sin2.3t$ + the audio dial $\alpha\cdot z$)". $b$ is 0.025 or so (a subtle swim), while $\alpha$ is the one that matters: the same loudness either inflates or deflates the orb depending on the sign.

Then comes the safety valve. The maximum of $w$ is $1.35$, so the outermost petal can reach $s(1+1.35A)$; the shader clamps before scaling:

$$s\le\frac{1.08}{1+1.35A}$$

ensuring $s(1+1.35A)\le 1.08$ — in normalized coordinates 1.0 is the rim and 1.08 is headroom for the halo, so no loudness ever clips at the frame edge. Engineering habits like "compute the extreme first, then size the layout" say as much about the author as the main effect does.

> **Plain-English version**: settle the worst case first — petals can stretch the orb up to $(1+1.35A)$ times, so pre-shrink the base to $1.08/(1+1.35A)$, and the product just fits under 1.08. Plug in $A=0.08$: worst-case bulge 1.108×, pre-shrink to $1.08/1.108\approx0.975$. That is why, at loud volume, you can see the orb's resting radius quietly giving in — all so the petals never leave the frame.

![Official audio comparison animations: Ready with zero audio (0.00), Speaking during a quiet pause (0.05), Speaking loud (0.68–0.98) — louder audio means stronger petals and rings (animated)](/assets/images/20270102SiriAnimation/audio-grid.avif)

---

## Fluid: 56-Step Volume Integration

![56-step volume integration: each pixel's probe crosses 56 slices, each contributing 1−e^(−ρΔz) opacity front to back](/assets/images/20270102SiriAnimation/diagram-raymarch.avif)

Fluid is the default engine and the one with the strongest Siri flavor. The idea: **cast a line through z per pixel, sample 56 points, and composite each point's volume material front to back.** Sample positions are

$$z_i=-0.9+\Bigl(i+\tfrac12\Bigr)\Delta z,\qquad \Delta z=\frac{1.8}{56},\qquad i=0,\dots,55$$

> **Plain-English version**: every pixel is a small probe poking straight into the screen, drilling from 0.9 in front of the orb to 0.9 behind it, cut into 56 slices about 0.032 thick each. Every "density" below answers the same question — "how murky is this slice?" — and the 56 slices are stacked front to back into this pixel's color.

### The folded ribbon: a self-rotating SDF tube

![Ribbon SDF cross-section: left is the ring seen from above (ring radius R, tube radius r); right is the signed distance d across the tube section (negative inside, zero on the surface, positive outside)](/assets/images/20270102SiriAnimation/diagram-ribbon.avif)

The ribbon distance field is built in three layers. First apply three 2D rotations to $q$ (on $xz$, $yz$, $xy$ in turn):

$$\theta_1=t,\qquad \theta_2=0.48+0.33\sin(0.83t),\qquad \theta_3=-0.28+0.20\sin(0.7t)$$

Then use the azimuth $a=\operatorname{atan2}(y,x)$ to modulate three things — the major radius, tube thickness, and a twist of the axis along z:

$$R(a)=0.44+0.05\sin(2a+0.6t),\qquad r(a)=0.205+0.045\cos(a+t),\qquad \zeta=z+0.085\sin(2a+t)$$

$$d_{\text{ribbon}}=\sqrt{\bigl(\lVert p_{xy}\rVert-R(a)\bigr)^2+\zeta^2}-r(a)$$

It is a **parameterized twisting tube**: in the cross-section perpendicular to the axis, the field reduces to distance-to-circle minus tube thickness. The folding illusion comes from the three rotations overlapping in projection — at certain angles the front and back segments overlap on screen, exposing different bands and the central opening. A per-sample wobble is added as well: $q_{xy}\leftarrow q_{xy}+0.035\,s_x(\sin(4z+t+3q_y),\ \cos(3z-t+2q_x))$ — the organic breathing jitter.

> **Plain-English version**: $d_{\text{ribbon}}$ is "how far this point is from the ribbon's surface": negative inside the meat, zero on the surface, positive outside. `|p_xy| - R(a)` means "measure how far you are from the center, then subtract that direction's ring radius" — exactly zero on the ring; adding $\zeta^2$ before the square root upgrades the flat ring to a 3D tube ($\zeta$ is the offset along the tube axis); finally subtracting the tube radius $r$ gives distance to the tube surface. The three `turn`s make the three axes sway over time — the folding feel is just posture; the sin/cos in $R(a)$ and $r(a)$ merely let the ring breathe in and out instead of looking compass-drawn.

Density is two Gaussians:

$$\rho_{\text{band}}=e^{-(d/0.065)^2},\qquad \rho_{\text{halo}}=e^{-(d/0.18)^2}$$

The narrow one ($\sigma=0.065$) is the ribbon core; the wide one ($\sigma=0.18$) is its halo.

> **Plain-English version**: a Gaussian just means "dense up close, faint further out": density is 1 at $d=0$; at $d=\sigma$ it drops to $e^{-1}\approx37\%$; at $d=2\sigma$ only about 1.8% remains. The 0.065 layer is the solid ribbon, the 0.18 layer is its softer halo.

### Color: hue flowing along the tube

Color is computed, not stored. With azimuth $\phi=\operatorname{atan2}(y,x)$ in the rotated frame, hue flows in azimuth, time and depth together:

$$h=0.5+0.5\sin(\phi+0.45t+3z),\qquad c_{\text{band}}=\operatorname{mix}\bigl(c_{\text{cyan}},c_{\text{pink}},\operatorname{smoothstep}(0.18,0.82,h)\bigr)$$

The rear half ($z>0$) then mixes 76% toward deep blue: $c_{\text{band}}\leftarrow\operatorname{mix}\bigl(c_{\text{band}},c_{\text{blue}},\operatorname{smoothstep}(-0.10,0.35,z)\cdot0.76\bigr)$. That's why cyan and magenta are not flat fills but "flip into view from an angle and sink behind".

> **Plain-English version**: `h = 0.5 + 0.5·sin(…)` just rescales a sine from −1…1 into 0…1, so hue becomes a value that sweeps around with angle, time and depth. `smoothstep(0.18, 0.82, h)` turns h into a clean 0→1 blend dial (flat near the ends, smooth in between): h low = cyan, h high = magenta, in between = the mix. The same trick again with z>0 pushes the back side 76% toward blue.

### The core lobe and periodic swell

Beyond the ribbon sits an independent blue core lobe — not a tube field but an ellipsoid stretched in z:

$$\mathbf c=\frac{q_{xy}-\mu}{R_{\text{core}}},\quad c_x\leftarrow c_x+0.13\sin(2c_y+t)$$

$$\mu=\bigl(-0.27+0.25E,\;-0.08+0.04\sin t\bigr),\qquad R_{\text{core}}=\bigl(0.28+0.27E,\;0.41+0.14E\bigr)$$

$$d^2=\lVert\mathbf c\rVert^2+\Bigl(\frac{z-0.12}{0.42}\Bigr)^2,\qquad \rho_{\text{core}}=17\,e^{-1.45\,d^4}$$

Note $d^4$ in the exponent: the code is `exp(-coreDistance*coreDistance*1.45)`, a far steeper falloff than a plain Gaussian — which is why the core reads as solid. $E$ is a slow swell envelope:

$$E=\operatorname{clamp}\Bigl(\operatorname{smoothstep}\bigl(0.35,0.90,\;\tfrac12-\tfrac12\cos t\bigr)+s_y+0.12\,z\Bigr)$$

The $\tfrac12-\tfrac12\cos t$ term swings 0→1→0 per period, so the core periodically swells; $s_y$ is the state bias (thinking's $-0.38$ shrinks the core) and $z$ is loudness.

> **Plain-English version**: the core is a stretched ellipsoid: $\mu$ is its center, $R_{\text{core}}$ its three axis radii (both breathing slowly with $E$), and converting a point into normalized ellipsoid coordinates gives $d$ (surface = 1). Density uses the fourth power of $d$: at the center $d=0$ it is 17 (brightest), at the edge $d=1$ only $17\,e^{-1.45}\approx2.4$ remains, at $d=2$ it is gone — thick in the middle and cutting off very fast at the rim, which is why it reads as a solid glowing core rather than fog.

### Front-to-back compositing: why highlights never blow out

The crucial step. Each sample first fuses density and color:

$$\rho_i=\bigl(0.95\rho_{\text{band}}+0.30\rho_{\text{halo}}+\rho_{\text{act}}\bigr)\alpha_r+\rho_{\text{core}},\qquad c_i=\frac{\rho_{\text{band}}c_{\text{band}}+\rho_{\text{core}}c_{\text{core}}}{\rho}$$

Then Beer–Lambert converts optical depth into opacity, accumulated front to back:

$$a_i=1-e^{-\rho_i\,\Delta z}$$

$$C\leftarrow C+(1-A)\,c_i\,a_i,\qquad A\leftarrow A+(1-A)\,a_i$$

Two easy-to-miss properties. First, $a_i$ saturates **exponentially** in density ($e^{-\tau}$ is transmittance), so even huge density only approaches 1 rather than passing it — the bright regions never suffer additive white-out. Second, color is a **density-weighted average** rather than a sum: high-density areas converge to the dominant material, and the $(1-A)$ factor lets later material through only the gaps the earlier material left open — that is where **real occlusion** comes from, and it is the fundamental difference from slapping a glow on top.

> **Plain-English version**: in code it reads better than as formulas:
>
> ```swift
> for i in 0..<56 {
>     let stepAlpha = 1 - exp(-density * dz)      // how opaque this slice is
>     color += (1 - alpha) * layerColor * stepAlpha
>     alpha += (1 - alpha) * stepAlpha
> }
> ```
>
> `alpha` is "how much light earlier slices have already blocked"; `1 - alpha` is "how much gap is left". `stepAlpha` comes from density: a slice of density 1 and thickness 0.032 is about 3% opaque, and 56 stacked slices turn increasingly solid. Picture **56 panes of tinted glass lined up left to right**: the front panes block first, and later ones only peek through the gaps left open — that is all "real occlusion" means.

### State halos: four cue lines

`stateCue` uses one Gaussian line function

$$G(d,w)=e^{-(d/w)^2}$$

to draw four state signatures (with $r=\lVert p\rVert$, $\theta=\operatorname{atan2}(p_y,p_x)$):

- **listening**: two rings collapsing inward; phase $u=\operatorname{fract}(1.25t+i/2)$, radius $0.94-0.30u$, brightness envelope $\sin(\pi u)\,(0.16+0.35z)$ — brightest mid-flight, sweeping in like a breath;
- **speaking**: two outward voice rings, radius $0.70+0.27u$, weight $(1-u)\,z\cdot 0.55$ — vanishes completely at zero loudness;
- **working**: $G(r-0.90,0.014)\cdot0.52+G(r-0.90,0.04)\cdot0.12$ multiplied by a three-lobe rotating mask $\operatorname{smoothstep}\bigl(0.15,0.65,\cos(3\theta-3t)\bigr)$ — three gaps chasing around;
- **needsInput**: pulse $P=(0.5+0.5\sin 7t)^4$, ring radius $0.82+0.12P$, weight $0.12+0.42P$ — the fourth power sharpens the sine into a pulse, so the halo ticks.

Finally a fade $(1-\operatorname{smoothstep}(0.96,1,r))$ at the view boundary keeps strong-volume rings from being cut by the frame. A broken glass rim highlight is added too: edge radius $0.855+0.012\sin(3\theta+0.65t)$ masked by $\cos^6(\theta+2.25)$ to light one side only.

> **Plain-English version**: $G(d,w)$ reads as "a glowing hairline of width $w$": brightest (1) right on the line ($d=0$), down to 37% one $w$ away, gone beyond that. `fract(1.25t + i/2)` takes the fractional part, so $u$ cycles 0→1 — the radius $0.94-0.30u$ sweeps from the outer ring inward; $\sin(\pi u)$ fades the ring both at departure and arrival, brightest mid-flight. So listening is "two rings breathing inward", one sentence and done.

---

## KineticCubes: 27 Blocks via Analytic Slab Tests

![Slab intersection: the ray yields one entry/exit interval on each of the x, y, z axes; the intersection of the three is the hit interval [t_in, t_out]](/assets/images/20270102SiriAnimation/diagram-slab.avif)

The cubes engine takes a completely different route: **real ray casting**. Each pixel fires a parallel ray from the screen against 27 axis-aligned boxes (AABBs) using slab tests. The math: each axis gives an entry/exit interval along the ray, and the three are intersected:

$$\mathbf a=\frac{-h-\mathbf o}{\mathbf d},\qquad \mathbf b=\frac{h-\mathbf o}{\mathbf d}$$

$$t_{\text{in}}=\max_j\min(a_j,b_j),\qquad t_{\text{out}}=\min_j\max(a_j,b_j)$$

A hit exists iff $t_{\text{out}}\ge\max(t_{\text{in}},0)$, with $t=\max(t_{\text{in}},0)$ as the entry distance, and the nearest of the 27 hits wins.

> **Plain-English version**: don't think in 3D — think of the ray as a needle poking out of the screen. Look only at its shadow on the x, y and z axes: each axis gives the t-interval during which the needle is inside the box's extent on that axis — $\mathbf a$ and $\mathbf b$ are the entry and exit times, and min/max just put the two ends in order. Intersect the three intervals ($t_{\text{in}}$ takes the max, $t_{\text{out}}$ the min); non-empty means the needle really hit the box. $h$ is half-size, $\mathbf o$ the origin, $\mathbf d$ the direction — all `float3`, with the division done component-wise for all three axes at once.

**The camera is inverse-rotated**: ray origin $\mathbf o=(p_x,-p_y,-2.5)/s$, direction $(0,0,1)$, then yaw spins at $0.65+0.36t$ and pitch sways at $0.48+0.16\sin(0.7t)$. Rotating the ray instead of the blocks is equivalent to a turntable — and because the intersections are analytic, **occlusion is real**: front blocks genuinely hide the ones behind, unlike 2D transparent stacking.

Angles are recovered from the hit point: normalize $\mathbf q=(\mathbf o+t\mathbf d)/h$; the axis of the largest absolute component is the face normal:

$$\mathbf n=\operatorname{normalize}\bigl(\operatorname{sign}(\mathbf q)\odot \mathbf e_k\bigr),\qquad k=\arg\max_j\lvert q_j\rvert$$

> **Plain-English version**: $\mathbf q$ is the hit point re-expressed in "box center = 0, faces at ±1" coordinates. Whichever component has the largest absolute value is closest to ±1, i.e. that is the face you hit; `sign` tells which side, and normalize turns it into a unit vector.

![Lambert lighting: the angle between normal n and light direction l decides brightness, I = 0.42 + 0.58·cos θ](/assets/images/20270102SiriAnimation/diagram-light.avif)

Lighting is a plain Lambert term with a fixed light direction $\mathbf l=\operatorname{normalize}(-0.45,0.8,-0.65)$:

$$I=0.42+0.58\max(0,\mathbf n\cdot\mathbf l)$$

> **Plain-English version**: $\mathbf n\cdot\mathbf l$ is the dot product of two unit vectors — the cosine of the angle between them: facing the light = 1, sideways = 0, facing away = negative. `max(0,·)` treats back-facing as 0, and `0.42 + 0.58×` means "42% ambient floor + 58% direct light". Face the light a bit more, brighter; turn away, darker — that is the whole three-face 3D illusion.

The bevel highlight is a trick: compute $1-\lvert q_j\rvert$ per component; the minimum over the non-normal axes is the distance to the nearest edge, and the code's $+10\,\text{axis}$ skew simply pushes the normal axis out of the comparison — equivalent to a $\operatorname{smoothstep}$ highlight within 5% of every edge.

Every state maps to geometry: centers sit on a 3×3×3 grid $(g_x,g_y,g_z)\in\{-1,0,1\}^3$, spacing $0.34\,(1+0.42z)$ widens with loudness; half-size $h=0.104\,(1+0.28z)+0.012P$; working twists layer by layer by $\theta=0.85\,d_x\sin(1.8t+1.4g_y)$ (same layer rotates together, like a mechanical puzzle); thinking bobs the whole stack; speaking rocks each block's spin. Materials blend the three palette colors with a seed-driven ratio $m=0.5+0.5\sin(\text{seed}+g_y)$, brightened by the rim edge glow.

## Constellation: An SDF Line Constellation

![Orbits: three concentric rings with four satellites each; the middle ring runs backwards and louder audio widens all orbits](/assets/images/20270102SiriAnimation/diagram-orbit.avif)

The constellation engine is the flattest of the three, built entirely from 2D distance fields. Two primitives: point-to-segment distance

$$d(\mathbf p,\mathbf a,\mathbf b)=\Bigl\lVert\mathbf p-\mathbf a-\mathbf ab\cdot\operatorname{clamp}\Bigl(\frac{(\mathbf p-\mathbf a)\cdot\mathbf ab}{\lVert\mathbf{ab}\rVert^2},0,1\Bigr)\Bigr\rVert$$

and an isosceles triangle SDF (fold the plane into the first quadrant, then $-\lVert p\rVert\operatorname{sign}(p_y)$). Three orbits of four satellites each; satellite $k$ on ring $r$ follows

$$\theta_{r,k}=\frac{k\pi}{2}+t\,(0.40+0.16r)\,\sigma_r+0.45r,\qquad
\sigma_r=
\begin{cases}
-1, & r=1\\
+1, & \text{otherwise}
\end{cases}$$

$$\rho_r=(0.45+0.105r)\,(1+0.20z)$$

so the middle ring counter-rotates, and loudness widens all orbits by 20%. Each satellite tilts by $0.45+0.72r$ in $yz$ and $0.95r$ in $xy$, then gets a cheap perspective divide $\mathbf p_{xy}/(1+0.2\,p_z)$. Even satellites draw a diamond SDF ($\lvert x\rvert+\lvert y\rvert-r$), odd ones a triangle; the facing factor $0.70+0.30\operatorname{smoothstep}(-0.6,0.6,p_z)$ shades near from far.

> **Plain-English version**: $\theta=k\cdot\tfrac{\pi}{2}+t\cdot\omega$ reads "satellite $k$ starts at $k\times90^\circ$ and turns at constant angular velocity $\omega$" ($\tfrac{\pi}{2}$ is just 90°, so four satellites form a ring). $\omega=0.40+0.16r$: outer rings spin faster; $\sigma=-1$ makes the middle ring spin backwards. $\rho=(0.45+0.105r)(1+0.20z)$: higher ring, bigger circle, and loudness widens them all by 20%. It is all routine polar-coordinate bookkeeping, no mysticism.

> **Plain-English version** (segment distance above): to measure the distance from a point to a segment, project the point onto the segment's direction, clamp that projection to [0, 1] so it can't slip past either end, then measure from the point to that clamped spot. That is exactly what the formula computes.

The connecting threads are alive: each segment carries a chasing shimmer $\tfrac12+\tfrac12\sin(3t-1.5k-r)$, scaled by $c_z$ while working so the arcs run. At the center, a hollow diamond prism of radius $0.20+0.055z+0.025P$ breathes with loudness and pulse; the inner cross facets are two segment fields. Everything composites through `ink()` — a premultiplied over operation, $C\leftarrow C+(1-A)\,c\,a$, the very same formula as Fluid's compositing, just without volume and with a single layer.

![Official demo animations of the three engines: Fluid volumetric glass, Kinetic Cubes — 27 ray-traced blocks, Constellation — orbiting prism and luminous threads (animated)](/assets/images/20270102SiriAnimation/engines-grid.avif)

![Three engines × seven states matrix (official animations): all three engines share the same state semantics; each cell shows that engine in that state (animated)](/assets/images/20270102SiriAnimation/state-matrix.avif)

---

## Color: Four Roles and Moods

Every palette assigns four semantic roles: `core` (the deep body color), `primary` / `secondary` (the two mixing ends of the ribbon), and `rim` (the bright edge). The default iridescent is Siri's own quartet:

$$c_{\text{core}}=\texttt{0606FF},\quad c_{\text{primary}}=\texttt{08F5F5},\quad c_{\text{secondary}}=\texttt{D41AFA},\quad c_{\text{rim}}=\texttt{A6FFF7}$$

![Linear colour blend: t=0 is colour a, t=1 is colour b, evenly blended in between](/assets/images/20270102SiriAnimation/diagram-mix.avif)

Eight moods map to preset palettes (neutral→iridescent, calm→ocean, happy→sunrise, curious→aurora, focused→midnight, empathetic→rose, excited→ember, serious→monochrome), with per-mood overrides and custom hex support. Switching to a mood blends linearly by intensity:

$$c(m_I)=c_0+(c_{\text{mood}}-c_0)\,m_I$$

where $c_0$ is the neutral palette (overridable via `moodPalettes[.neutral]`). The neat part: **colors participate in the smoothing too** — all four vectors sit in `approach()`, so a mood change passes through two layers of interpolation, a configuration blend and a temporal exponential smoothing. No dedicated color transition animation is written anywhere.

> **Plain-English version**: `mix(a, b, t) = a + (b − a)·t`: $t=0$ is color a, $t=1$ is color b, $t=0.5$ is the midpoint. Set `moodIntensity` to 0.5 and the new mood only counts half. This is the same sentence shape as the smoothing `value += (target - value) * a` from earlier — which is why colors get to share the very same smoothing machinery.

![Official animations of nine palettes: eight mood palettes plus the Forest preset (animated)](/assets/images/20270102SiriAnimation/moods-grid.avif)

---

## Small Engineering Decisions Worth Stealing

- **Runtime shader compilation.** `device.makeLibrary(source:)` builds the shader from a string, no Metal toolchain required (the `.metalh` header is concatenated into the source). Compiled `MTLRenderPipelineState`s are cached per style, so revisited engines cost nothing.
- **Resource location.** Shader sources live in a dedicated `AIOrb_AIOrb.bundle`, and `OrbResources` explicitly handles the "SwiftPM executable signed as a macOS app must keep resources in `Contents/Resources`" pitfall — without it, the orb goes dark the moment you sign.
- **Regression checks built in.** The original repo ships `OrbChecks`, an executable target that runs real offscreen Metal renders to regression-test parameters, styles and rendering (no XCTest required), plus `verify.py` for light/dark comparison sheets — verify by reading pixels offscreen, never by guessing from screenshots.
- **Accessibility is complete.** Reduce Motion snaps parameters to targets, freezes the phase and zeroes audio deformation; VoiceOver exposes an "AI assistant" label with full state values.
- **Black-screen diagnostics.** The demo prints one line of `OrbDiagnostics` at the top: Metal device name + whether the shader resources made it into the bundle. When the screen is black, the missing piece is stated, not guessed.

One pitfall the demo hit first-hand: **inside a `ScrollView`, `aspectRatio` squeezes the `MTKView` to zero height** and the whole page looks empty. The fix is a fixed-size slot for the orb — never let SwiftUI's layout negotiation decide a Metal view's height.

---

## Performance and Trade-offs

Fluid costs 56 integration steps per pixel; KineticCubes 27 slab tests. Full-screen shader cost scales with resolution × steps: a 280pt orb on a 6.1" iPhone is easy, but full-screen on an iPad needs thought. AIOrb's answer is three engines ordered by cost — Constellation is nearly free and safe on low-end devices, Fluid is reserved for the orb's core job. Combined with the 30fps cap and automatic frame-stopping at rest, power stays controlled.

When not to use it: dozens of icon-sized orbs in a list, or any scene with a strict frame budget — that is layered-2D territory. **Volumetric depth has a per-pixel price; buy it where it shows.**

## How the Figures in This Post Were Made

Two kinds of figures.

The **six effect animations** (all animated AVIF): the hero at the top is a screen recording of Siri waking up on an iPhone Home Screen; the other five are taken directly from the official demo GIFs in the original repo's `docs/assets/`: each GIF is decoded frame by frame and resampled along its own timeline (about 14.3fps for states / moods / audio, 20fps for the engine demos); single images are upscaled 2×, while multi-panel grids (seven states, three engines, nine palettes, three audio levels, plus a 3×7 state matrix) are tiled with Pillow following the upstream captions, and everything is encoded to animated AVIF with ffmpeg (libsvtav1, CRF 34). No recoloring or retouching on the effect animations.

The **ten schematic diagrams** (`diagram-*.avif`) were drawn for this post: hand-drawn with Pillow on a 680-unit logical canvas, rendered at 3× supersampling and downscaled to 2×, then saved as AVIF (SVG sources kept alongside), in the same blue/green light palette used throughout. They only illustrate the geometry behind the formulas — they are not actual renders.

## Takeaways

Three things worth taking home from this dissection:

1. **States are expressed as parameters; pixels are rendered from parameters** — no if-else transition animations anywhere; every transition is interpolation.
2. **Never reset the phase + frame-rate-independent smoothing** — exact discretization like $1-e^{-3\Delta t/D}$ is the bedrock of the "premium" feel.
3. **The audio envelope is asymmetric** (fast attack, slow release) — a 35ms/120ms constant decides whether the orb feels alive or twitchy.

Thanks to Jazzik for shipping such a complete implementation under MIT. If you are building a voice-assistant UI, run [AIOrb](https://github.com/Jazzik/AIOrb) and read it against the shaders — you will get far more out of it than tuning glows by feel.

## References & Downloads

- **[sunyazhou13/SiriRingDemo](https://github.com/sunyazhou13/SiriRingDemo)** — the demo project behind this post: an interactive AIOrb console, a SwiftUI-layered Orb comparison tab, and the early Siri frosted-glass experiment. Clone the whole package and run it.
- **[Jazzik/AIOrb](https://github.com/Jazzik/AIOrb)** — the star of this post (MIT): full sources, `OrbDemo`, and the `OrbChecks` regression suite.
- **[metasidd/Orb](https://github.com/metasidd/Orb)** — the pure-SwiftUI layered orb (MIT), mentioned in the post as the 2D comparison.
