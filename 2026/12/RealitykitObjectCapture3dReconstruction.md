---
layout: post
title: "RealityKit 三维重建：Object Capture 从拍摄到 USDZ"
description: "Apple 平台的多视角建模方案 RealityKit Object Capture。完整梳理 ObjectCaptureSession 与 PhotogrammetrySession 的属性、配置、状态机与异步回调，并实测三份官方 Demo：iOS LiDAR 扫描、macOS 图片重建、命令行工具。"
date: 2026-12-11 11:24 +0000
categories: [iOS]
tags: [iOS, RealityKit, Object Capture, 三维重建, 摄影测量, USDZ, LiDAR]
typora-root-url: ".."
math: false
mermaid: false
---

![扫描得到的笔形 USDZ 模型在 Reality Composer Pro 中旋转检视](/assets/images/20261211RealitykitObjectCapture3dReconstruction/ScanResultAnimation.avif)

> 实测录屏转成的动画 AVIF（628×502，164 帧）：一支笔扫描重建后的 USDZ，在 Reality Composer Pro 里绕一圈检视。金属高光和轮廓都在，翻到侧面也能对上。动图用浏览器直接看即可（Chrome 93+ / Firefox 113+ / Safari 16.4+ 支持动画 AVIF）。

# 前言

本文具有强烈的个人感情色彩,如有观看不适,请尽快关闭. 本文仅作为个人学习记录使用,也欢迎在许可协议范围内转载或分享,请尊重版权并且保留原文链接,谢谢您的理解合作. 如果您觉得本站对您能有帮助,您可以使用RSS方式订阅本站,感谢支持!

---

最近在学习三维重建，本来以为这套东西是 OpenCV + COLMAP 的天下，翻了一圈才发现 Apple 平台自己就有一整套多视角建模方案——**RealityKit Object Capture**。它用摄影测量法（Photogrammetry）从一组照片生成 USDZ 模型：拍摄在 iPhone 上引导，重建在 macOS 上跑（iOS 17+ 也能在设备上直接出简化模型）。

我把 Apple 官方的三份示例工程都拉下来跑了一遍，连同官方的 Reality Composer Pro 一起整理到了 GitHub 仓库 **[sunyazhou13/RealityKitDemo](https://github.com/sunyazhou13/RealityKitDemo)**，三份 demo 分别是：

1. **ScanningObjectsUsingObjectCapture**——iPhone + LiDAR 引导拍摄，拍完直接在设备上重建；
2. **BuildingAnObjectReconstructionApp**——macOS 上选一堆图片，生成不同精度的 USDZ；
3. **CreatingAPhotogrammetryCommandLineApp**——命令行版本，一条命令出模型（这份我还没跑明白，后面如实说）。

这篇文章把两个核心 Session——`ObjectCaptureSession` 和 `PhotogrammetrySession`——的属性、配置、状态与回调完整记录一遍，再讲三个 demo 的实际表现。所有 API 都对着官方文档核过，链接放在最后。

## 一、Apple 平台上的三维重建长什么样

### 1.1 它就是摄影测量法

Object Capture 的输入是一组从**不同角度**拍摄同一物体的照片，输出是带纹理的 3D 网格（USDZ）。原理和传统的摄影测量流水线一致：

- 在多张图里匹配同名特征点；
- 反推每张照片的相机位姿（SFM，Structure from Motion）；
- 用多视图立体匹配生成点云；
- 点云转网格、贴纹理、出不同精度等级的模型。

Apple 把这一整套封装进了 RealityKit，对外只暴露两个 Session。你要做的只有两件事：**拍够照片**和**把照片喂进去**。

### 1.2 两个 Session 的分工

这是理解整个框架最关键的一点，官方刻意把它们拆成两个阶段：

| 阶段 | 核心类 | 运行位置 | 职责 |
|---|---|---|---|
| 拍摄（Capture） | `ObjectCaptureSession` | iPhone / iPad（iOS 17+） | 引导用户绕物体拍摄，检测追踪质量、自动快门、检查一圈是否拍全 |
| 重建（Reconstruct） | `PhotogrammetrySession` | macOS 12+ / iOS 17+ | 读图片目录，跑摄影测量算法，产出 USDZ / ModelEntity / 点云 / 位姿 |

`ObjectCaptureSession` **不负责建模**。它只管拍，拍完把图片目录交出去；重建是另一回事，由 `PhotogrammetrySession` 完成。官方 sample 在状态机里也是这么切的：拍摄 session 一进 `.completed` 就置 nil 释放 GPU/内存，再创建重建 session。

前置检查用两个静态属性，分别对应两个阶段：

```swift
ObjectCaptureSession.isSupported   // 拍摄端：设备能不能引导拍
PhotogrammetrySession.isSupported  // 重建端：硬件能不能跑 Object Capture
```

### 1.3 设备与系统要求

| 能力 | 要求 |
|---|---|
| `PhotogrammetrySession`（命令行 / macOS） | macOS 12+，Xcode 13+；需要 Apple Silicon 或较新的 Intel Mac |
| `ObjectCaptureSession`（引导拍摄） | iOS / iPadOS 17+ |
| 官方 ScanningObjects demo（含 area mode） | iPhone/iPad 带 **LiDAR**、**A14 及以上**、iOS/iPadOS **18+**，且只支持真机，模拟器编不过 |

注意这个差异：文档里 `ObjectCaptureSession` 从 iOS 17 就有，但带 area mode 的那份新 demo 把门槛抬到了 iOS 18 + LiDAR。如果只是想用旧款 iPhone 拍照片再传到 Mac 重建，走的是另一条路——自己拍，然后用 `PhotogrammetrySession` 处理即可，不需要 `ObjectCaptureSession`。

## 二、拍摄端：ObjectCaptureSession 全解析

### 2.1 创建与启动

```swift
import RealityKit
import SwiftUI

// 1. 先看设备支持不支持
guard ObjectCaptureSession.isSupported else {
    preconditionFailure("ObjectCaptureSession is not supported on this device!")
}

// 2. 创建 session（@MainActor）
let session = ObjectCaptureSession()

// 3. 配置
var configuration = ObjectCaptureSession.Configuration()
configuration.isOverCaptureEnabled = true
configuration.checkpointDirectory = captureFolderManager.checkpointFolder

// 4. 指定图片输出目录并启动
session.start(imagesDirectory: captureFolderManager.imagesFolder,
              configuration: configuration)
```

`start(imagesDirectory:configuration:)` 会开启第一个 segment 并设定输出位置。启动后立即检查 `session.state`——如果目录不为空或空间不足，状态会变成 `.failed(Error)`。

`ObjectCaptureSession.Configuration` 只有两个属性：

| 属性 | 类型 | 说明 |
|---|---|---|
| `checkpointDirectory` | `URL?` | 存扫描进度的目录，可以让设备端重建更快。**必须是空且可写**的目录，否则 session 直接进入 `.failed`。 |
| `isOverCaptureEnabled` | `Bool` | 超过 `maximumNumberOfInputImages` 后是否继续拍。要传 Mac 重建时打开；设备端重建用不上。 |

### 2.2 状态机：CaptureState

拍摄过程是一个明确的状态机，7 个 case：

| case | 含义 |
|---|---|
| `.initializing` | session 和相机画面初始化中 |
| `.ready` | 已就绪，可以调用拍摄相关方法 |
| `.detecting` | 正在检测/调整物体选择框，此时 `startCapturing()` 会切到 `.capturing` |
| `.capturing` | 自动拍摄进行中 |
| `.finishing` | 保存数据、收尾中 |
| `.completed` | 数据已存好，可以安全销毁 session 并用图片目录重建 |
| `.failed(any Error)` | 不可恢复错误，session 作废，需重建 |

官方特别说明：`.failed` 状态的相等性**只看 case**，不看关联的错误对象——两个不同的错误也都是 `.failed` 且彼此相等。写 `if state == .failed(...)` 判断时要留心这一点。

状态迁移链路大致是：

```
initializing → ready → detecting → capturing → finishing → completed
                                      ↓
                                   failed(Error)
```

在 `.capturing` 期间，每绕物体完整转一圈，`userCompletedScanPass` 会从 false 变 true；调用 `beginNewScanPass()` 可以把这个标记复位，开始新的一圈；`beginNewScanPassAfterFlip()` 则用于物体翻面之后的新一侧。

### 2.3 可观察属性

`ObjectCaptureSession` 遵循 `Observable`，所有可观察属性都有对应的 `Updates<T>` 异步序列，可以直接 `for await` 监听，不用自己 KVO。

| 属性 | 类型 | 说明 |
|---|---|---|
| `state` | `CaptureState` | 当前拍摄状态 |
| `feedback` | `Set<Feedback>` | 当前生效的问题提示集合 |
| `cameraTracking` | `Tracking` | ARKit 相机追踪状态 |
| `isPaused` | `Bool` | 是否暂停 |
| `configuration` | `Configuration` | 启动时传入的配置，只读且不可变 |
| `numberOfShotsTaken` | `Int` | 已拍张数，含自动+手动 |
| `maximumNumberOfInputImages` | `Int` | 设备端重建可用的最大图片数 |
| `userCompletedScanPass` | `Bool` | 是否完整绕过一圈 |
| `isAutoCaptureEnabled` | `Bool` | 自动快门开关，关掉就只能手动拍 |
| `canRequestImageCapture` | `Bool` | 此刻调用手动拍照是否能成功；太快连按会短暂为 false |
| `shouldPlayHaptics` | `Bool` | 是否播触感反馈 |
| `id` | — | `Identifiable`，SwiftUI 里用作 `.id(session.id)` 强制重建视图 |

对应的异步序列（`Updates` 是 `AsyncSequence`）：

| 序列 | 监听的属性 |
|---|---|
| `stateUpdates` | `state` |
| `feedbackUpdates` | `feedback` |
| `cameraTrackingUpdates` | `cameraTracking` |
| `isPausedUpdates` | `isPaused` |
| `numberOfShotsTakenUpdates` | `numberOfShotsTaken` |
| `userCompletedScanPassUpdates` | `userCompletedScanPass` |
| `canRequestImageCaptureUpdates` | `canRequestImageCapture` |

官方 demo 的监听写法（注意 task 要持有并 cancel，否则 session 换了会留着旧监听）：

```swift
private var tasks: [Task<Void, Never>] = []

private func attachListeners() {
    guard let model = objectCaptureSession else { return }

    tasks.append(Task { [weak self] in
        for await newFeedback in model.feedbackUpdates {
            self?.updateFeedbackMessages(for: newFeedback)
        }
    })

    tasks.append(Task { [weak self] in
        for await newState in model.stateUpdates {
            self?.onStateChanged(newState: newState)
        }
    })
}

private func detachListeners() {
    for task in tasks { task.cancel() }
    tasks.removeAll()
}
```

### 2.4 控制方法

| 方法 | 作用 |
|---|---|
| `start(imagesDirectory:configuration:)` | 用指定目录启动 session |
| `startDetecting() -> Bool` | 开始检测画面中央的物体 |
| `startCapturing()` | 在 `.detecting` 状态下调用，按当前框选开始拍 |
| `requestImageCapture()` | 请求手动拍一张；先查 `canRequestImageCapture` |
| `beginNewScanPass()` | 重置扫描圈标记，开始新的一圈 |
| `beginNewScanPassAfterFlip()` | 物体翻面后开始新一侧的拍摄 |
| `resetDetection() -> Bool` | 从 `.detecting` 退回 `.ready`，重新选框 |
| `pause()` | 暂停自动拍摄和高开销算法 |
| `resume()` | 从暂停恢复 |
| `finish()` | 停止拍摄并保存所有数据，进入 `.finishing → .completed` |
| `cancel()` | 取消，进入 `.failed(.cancelled)` |

有个容易踩的点：`ObjectCaptureView` 被隐藏时会**自动 pause**。如果你用 sheet 盖住它而不移除（官方 demo 就是这么做的），session 不会自动暂停，得自己调 `pause()` / `resume()` 维护状态：

```swift
func setShowOverlaySheets(to shown: Bool) {
    guard shown != showOverlaySheets else { return }
    if shown {
        showOverlaySheets = true
        objectCaptureSession?.pause()
    } else {
        objectCaptureSession?.resume()
        showOverlaySheets = false
    }
}
```

### 2.5 Feedback：拍摄质量反馈

`feedback` 是一个 `Set`，同时可能有多条 active。官方列了 9 种：

| case | 含义 |
|---|---|
| `.environmentLowLight` | 光线偏暗，质量会下降，但自动拍摄继续；建议补光 |
| `.environmentTooDark` | 太暗，自动拍摄**停止**，必须补光才能继续 |
| `.movingTooFast` | 移动太快，画面不清，可能暂停拍摄 |
| `.objectNotDetected` | 自动检测失败，展示手动框，需要用户自己选扫描范围 |
| `.objectNotFlippable` | 不建议翻面（多半是低纹理物体），算法拼不上；建议不翻面、改高度多绕几圈 |
| `.objectTooClose` | 太近，追踪不好 |
| `.objectTooFar` | 太远，拍不清 |
| `.outOfFieldOfView` | 物体框不在视野里，自动拍摄不工作 |
| `.overCapturing` | 张数已超过 `maximumNumberOfInputImages`，多拍的设备端重建用不上 |

demo 里用 `Set` 的差集算出「新增/消失」的反馈再更新 UI，避免同一个提示刷屏：

```swift
let persistent = currentFeedback.intersection(feedback)
let removed = currentFeedback.subtracting(persistent)   // 消失的
let added = feedback.subtracting(persistent)            // 新增的
currentFeedback = feedback
```

### 2.6 Tracking 与 Error

`cameraTracking` 描述 ARKit 追踪质量：

| case | 含义 |
|---|---|
| `.normal` | 正常 |
| `.limited(reason:)` | 可用但质量下降，ARKit 引导浮层会自动出现；App 此时最好让出界面 |
| `.notAvailable` | 追踪尚不可用 |

`ObjectCaptureSession.Error` 有 5 种：

| case | 含义 |
|---|---|
| `.cancelled` | 用户取消，可创建新 session |
| `.directoryNotEmpty(URL)` | 输出目录已存在且非空，无法继续已有拍摄 |
| `.insufficientStorage(requiredBytes:)` | 空间不足 |
| `.sensorFailed` | ARKit 传感器故障 |
| `.trackingFailed` | 不可恢复的追踪错误 |

### 2.7 SwiftUI 视图

拍摄界面由 `ObjectCaptureView(session:)` 提供，它本身就会引导用户。demo 里加了自定义遮罩和一个 modifier：

```swift
ObjectCaptureView(session: session,
                  cameraFeedOverlay: { GradientBackground() })
    .hideObjectReticle(appModel.captureMode == .area)  // area mode 关掉中心准星
    .blur(radius: appModel.showOverlaySheets ? 45 : 0)
    .id(session.id)   // session 换了强制重建
```

## 三、重建端：PhotogrammetrySession 全解析

### 3.1 创建与启动

两种初始化：从图片目录，或从 `PhotogrammetrySample` 序列。

```swift
// 目录
let session = try PhotogrammetrySession(
    input: imageFolderURL,
    configuration: configuration
)

// 一组 sample
let session = try PhotogrammetrySession(
    input: samples,
    configuration: configuration
)
```

启动处理：

```swift
let request = PhotogrammetrySession.Request.modelFile(
    url: outputURL,
    detail: .medium
)
try session.process(requests: [request])
```

`process(requests:)` 可以一次传多个 request——比如同时出 `.preview` 和 `.full` 两档，各部分共享同一次特征匹配计算。

### 3.2 属性与方法

| 成员 | 类型 | 说明 |
|---|---|---|
| `static var isSupported` | `Bool` | 当前硬件是否支持 |
| `static let limits` | `Limits` | 设备相关的重建硬件上限（只读观察用） |
| `configuration` | `Configuration` | 构造时传入，只读 |
| `activeRequests` | `[Request]` | 正在处理的 request |
| `isProcessing` | `Bool` | 是否正在处理 |
| `outputs` | `Outputs` | 状态消息流，`AsyncSequence` |
| `process(requests:)` | `throws` | 开始处理，消息开始发到 `outputs` |
| `cancel()` | — | 取消所有运行中的 request |

### 3.3 Configuration 全属性

| 属性 | 类型 | 说明 |
|---|---|---|
| `isObjectMaskingEnabled` | `Bool` | 是否用物体遮罩（把背景抠掉）。拍**场景**（area mode）时要关掉 |
| `sampleOrdering` | `SampleOrdering` | `.unordered` / `.sequential`。图片本身按空间顺序排列时用 sequential 可能更快 |
| `featureSensitivity` | `FeatureSensitivity` | `.normal` / `.high`。物体缺少纹理/边缘时用 high |
| `checkpointDirectory` | `URL?` | 重建检查点目录，和拍摄端 `ObjectCaptureSession.Configuration` 的同名目录指向同一个位置，可加速 |
| `ignoreBoundingBox` | `Bool` | 忽略图片里嵌的框，返回所有能估算出的几何——网格通常要后处理。想连整个场景都恢复，还要同时把 `isObjectMaskingEnabled` 设为 false |
| `meshPrimitive` | `MeshPrimitive` | macOS 上改输出网格图元，默认三角形；对 OBJ/USD 输出生效 |
| `customDetailSpecification` | `CustomDetailSpecification` | `.custom` 精度下自定义网格与贴图参数 |

`CustomDetailSpecification` 里还能细分贴图格式（`.png` / `.jpeg(compressionQuality:)`）等参数，属于高级玩法。

### 3.4 Request 与精度等级

`PhotogrammetrySession.Request` 的 5 个 case：

| case | 输出 |
|---|---|
| `.modelFile(url:detail:geometry:)` | USDZ 文件（或 OBJ 文件夹） |
| `.modelEntity(detail:geometry:)` | 内存中的 `ModelEntity`，可直接显示 |
| `.bounds` | 与模型等尺寸的 `BoundingBox` |
| `.pointCloud` | 未连成面的原始点云 |
| `.poses` | 每张照片相机在世界坐标里的 6DOF 位姿 |

`Detail` 有 6 档。官方给的规模数字很实用，选精度时可以直接对照：

| 等级 | 三角面 | 预估大小 | 贴图尺寸 | 未压缩贴图内存 |
|---|---|---|---|---|
| `.preview` | < 25k | ≈ 5 MB | 1024×1024 | ≈ 10.7 MB |
| `.reduced` | < 50k | ≈ 10 MB | 2048×2048 | ≈ 42.7 MB |
| `.medium` | < 100k | ≈ 30 MB | 4096×4096 | ≈ 170.7 MB |
| `.full` | < 250k | ≈ 100 MB | 8192×8192 | ≈ 853.3 MB |
| `.raw` | < 30M | 不定 | 多张 8192×8192 | 不定 |
| `.custom` | 自定义 | 自定义 | 自定义 | 自定义 |

几个容易忽略的限制：

- **iOS 上目前只支持 `.reduced`**，它是为移动端生成+查看优化的。想出 `.full` 必须上 macOS。
- 贴图通道数随精度变化：`.full` 出 5 张图（diffuse / normal / AO / roughness / displacement），`.preview`、`.reduced`、`.medium` 只出 diffuse / normal / AO。
- `.raw` 只出 diffuse，但可能拆成最多 16 张；它不适合直接放进 AR 场景，主要给 3D 软件导出用。

### 3.5 Output：异步回调全清单

`outputs` 是 `AsyncSequence`，标准写法是在 `Task` 里 `for await`，`switch` 所有 case：

```swift
let waiter = Task {
    do {
        for try await output in session.outputs {
            switch output {
            case .processingComplete:
                // 所有 request 处理完
            case .requestError(let request, let error):
                // 某个 request 出错
            case .requestComplete(let request, let result):
                // 某个 request 完成，result 对应 request 类型
            case .requestProgress(let request, let fractionComplete):
                // 0...1 的进度
            case .requestProgressInfo(let request, let progressInfo):
                // 剩余时间 + 当前阶段
            case .inputComplete:
                // 图片摄入完成，开始处理
            case .invalidSample(let id, let reason):
                // 图片无效，未参与重建
            case .skippedSample(let id):
                // 图片被跳过
            case .automaticDownsampling:
                // 内存不足，自动降采样
            case .processingCancelled:
                // 已取消
            case .stitchingIncomplete:
                // 图片没能完全拼起来
            @unknown default:
                break
            }
        }
    } catch {
        // 流本身出错
    }
}
```

全部 12 个 case：

| case | 关联值 | 时机 |
|---|---|---|
| `.inputComplete` | — | 图片摄入结束，开始计算 |
| `.processingComplete` | — | 全部处理结束 |
| `.processingCancelled` | — | 已取消 |
| `.requestProgress` | `Request`, `Double` | 周期性进度 |
| `.requestComplete` | `Request`, `Result` | 单个 request 完成 |
| `.requestError` | `Request`, `Error` | 单个 request 失败 |
| `.requestProgressInfo` | `Request`, `ProgressInfo` | 剩余时间 + 阶段 |
| `.invalidSample` | `id: Int`, `reason: String` | 无效样图 |
| `.skippedSample` | `id: Int` | 跳过的样图 |
| `.automaticDownsampling` | — | 自动降采样 |
| `.stitchingIncomplete` | — | 拼接不完整 |
| `localizedDescription` | `String` | 附加说明（非 case，是属性） |

`ProgressInfo.estimatedRemainingTime` 和 `processingStage` 可以做很完整的进度 UI。`ProcessingStage` 在 macOS 14+ 有 6 个阶段：`.preProcessing`、`.imageAlignment`、`.pointCloudGeneration`、`.meshGeneration`、`.textureMapping`、`.optimization`。

`Result` 与 request 一一对应：`.modelFile(URL)`、`.modelEntity(ModelEntity)`、`.bounds(BoundingBox)`、`.pointCloud(PointCloud)`、`.poses(Poses)`。

命令行 demo 里 `switch result` 只处理 `.modelFile`，其他打 warning——自己写的时候按 request 类型收窄即可。

### 3.6 生命周期的一个坑

`outputs` 消费任务和 session 都必须在处理期间**活着**。命令行 demo 用了 `withExtendedLifetime` + `RunLoop.main.run()` 卡住主循环：

```swift
withExtendedLifetime((session, waiter)) {
    try session.process(requests: [request])
    RunLoop.main.run()   // 一直跑到 .processingComplete 里 exit(0)
}
```

SwiftUI 里则要把 `Task` 存起来，别让它出了作用域就被取消。官方 macOS demo 把 session 存在 `@Observable` 的 model 里，`Task` 挂在 `.task` modifier 上。

## 四、三份官方 Demo 实测

### 4.1 Demo 1：iPhone + LiDAR 扫描（ScanningObjectsUsingObjectCapture）

对应 WWDC24 的 **Discover area mode for Object Capture**。我在真机上扫了一支笔，重建后用 Reality Composer Pro 打开，效果如下——金属表面的反光和高光位置都对得上，外形轮廓完整：

![扫描结果：笔形模型的不同角度](/assets/images/20261211RealitykitObjectCapture3dReconstruction/ModelPreview2.avif)

![扫描结果细节：金属笔身与按钮](/assets/images/20261211RealitykitObjectCapture3dReconstruction/ModelPreview3.avif)

![扫描结果：暗光下的模型轮廓](/assets/images/20261211RealitykitObjectCapture3dReconstruction/ModelPreview4.avif)

这三张静帧就是文首那支笔动画里的不同角度，文本形式便于放大看细节。这份 demo 的架构值得抄：一个 `AppDataModel` 同时持有两个 session，用状态机串起全流程。

```swift
@MainActor @Observable
class AppDataModel: Identifiable {
    var objectCaptureSession: ObjectCaptureSession? { /* 监听钩子 */ }
    private(set) var photogrammetrySession: PhotogrammetrySession?
    private(set) var captureFolderManager: CaptureFolderManager?

    enum ModelState {
        case notSet, ready, capturing, prepareToReconstruct,
             reconstructing, viewing, completed, restart, failed
    }
}
```

关键状态切换：

- `.ready` → `startNewCapture()`：检查 `isSupported`，建图片目录，创建 `ObjectCaptureSession`，`start(imagesDirectory:configuration:)`；
- 拍摄 session 进 `.completed` → `.prepareToReconstruct`：先把 `objectCaptureSession = nil` 释放资源，再创建 `PhotogrammetrySession`；
- `.viewing` → 把 `photogrammetrySession = nil`，清掉 checkpoint 目录省空间。

它还支持 **object / area 两种模式**。area mode 下要关掉物体遮罩，否则背景会被抠掉：

```swift
var configuration = PhotogrammetrySession.Configuration()
if captureMode == .area {
    configuration.isObjectMaskingEnabled = false
}
configuration.checkpointDirectory = captureFolderManager.checkpointFolder
photogrammetrySession = try PhotogrammetrySession(
    input: captureFolderManager.imagesFolder,
    configuration: configuration)
```

拍摄引导是一套独立的 `OnboardingStateMachine`（18 个状态），处理「第一圈没拍好 / 翻面 / 换高度再补一圈 / 要不要直接结束」这些分支。翻面判断直接读 session 的反馈：

```swift
var isObjectFlippable: Bool {
    guard let session = objectCaptureSession else { return true }
    return !session.feedback.contains(.objectNotFlippable)
}
```

最少张数它自己定了个阈值 `minNumImages = 10`，配合 `numberOfShotsTaken` 和 `userCompletedScanPass` 决定引导到哪一步。

### 4.2 Demo 2：macOS 图片重建（BuildingAnObjectReconstructionApp）

这份就是「给一堆图片，出 USDZ」。流程是：选图片目录 → 选模型名/输出目录 → 勾精度（Quality 菜单一个档，Advanced 里可多选多档）→ 点处理。

核心是 `createReconstructionRequests()`，按勾选的精度生成对应数量的 request：

```swift
var detailLevelList: Set<PhotogrammetrySession.Request.Detail> = [detailLevelOptionUnderQualityMenu]
if detailLevelOptionsUnderAdvancedMenu.isSelected {
    if detailLevelOptionsUnderAdvancedMenu.preview { detailLevelList.insert(.preview) }
    if detailLevelOptionsUnderAdvancedMenu.reduced { detailLevelList.insert(.reduced) }
    // ... medium / full / raw
}
for detailLevel in detailLevelList {
    let url = modelFolder!.appending(path: (modelName!) + "-\(detailLevel)" + ".usdz")
    requests.append(PhotogrammetrySession.Request.modelFile(url: url, detail: detailLevel))
}
```

一次 `process(requests:)` 提交全部，然后 `for await output in session.outputs` 更新每个档位的进度；第一个完成的模型直接显示在 `ModelView` 里。设置面板里能调的正是 3.3 节那几项：`ignoreBoundingBox`、object masking、`meshPrimitive`、贴图格式/分辨率、多边形数量等。

### 4.3 Demo 3：命令行工具（CreatingAPhotogrammetryCommandLineApp）

对应 WWDC21 的 **Create 3D Models with Object Capture**。工程用 `swift-argument-parser`，编译出来是一个 `HelloPhotogrammetry` 可执行文件。参数：

```
HelloPhotogrammetry <图片目录> <输出.usdz> \
    [-d detail]          # preview / reduced / medium / full / raw
    [-o sampleOrdering]  # unordered / sequential
    [-f featureSensitivity] # normal / high
```

代码本身很薄：构造 `Configuration` → 建 session → 起 `Task` 消费 `outputs` → `process(requests:)` → `RunLoop.main.run()`。

**这份我还没跑通**，实际卡在哪还没查完，先如实记着：命令行 demo 依赖 `ArgumentParser` 包，Xcode 里要先把这个 Swift Package 依赖解析下来；另外输出路径写相对路径时和 `RunLoop` 的行为也需要实测确认。等跑通了再来补这一段，不为了「看起来完整」就编一个结果。

## 五、配套工具与 Demo 仓库

### 5.1 Reality Composer Pro：官方的 Reality 内容工作台

重建出的 USDZ 拿什么打开、怎么检视？Apple 官方给了一个专门的 App——**Reality Composer Pro**。它是 Apple 推出的、专门处理 Reality / 3D 内容的 Mac 工具，随 Xcode 一起分发，用于为 visionOS、iOS 等 App 快速迭代、预览和准备 3D 内容：导入 USDZ、调材质和光照、加动画、用可视化脚本搭交互，并能在 Mac 或 Apple Vision Pro 上实时预览。我们上面那支笔的检视动画，就是在它里面转的。

对三维重建这条链路来说，它的定位是**重建产物的验收入口**——`PhotogrammetrySession` 吐出 USDZ 之后，直接拖进 Reality Composer Pro 就能从各角度检查网格破面、贴图拉伸、朝向对不对，比在 Finder 里看缩略图靠谱得多。

- 官方介绍：[Reality Composer Pro](https://developer.apple.com/cn/reality-composer-pro/)
- 官方文档：[Reality Composer Pro Documentation](https://developer.apple.com/cn/documentation/realitycomposerpro)
- **官方下载**：[Apple Developer 下载页](https://developer.apple.com/download/)（在页面里找到 Reality Composer Pro，需登录 Apple 账号）。注意版本要求：**Reality Composer Pro 3 需要 macOS 26.5 或更高版本**；如果要连 Apple Vision Pro 实时预览，还需在 Vision Pro 上装 [Reality Composer Pro Preview](https://apps.apple.com/cn/app/reality-composer-pro-preview/id6751296229)（需 visionOS 27+）。老系统用不了 3.x，得装旧版。仓库里附的 `Reality_Composer_Pro_3.1.dmg` 只是备份，下载请以官方链接为准。

顺带区分两个名字相近的东西：**Reality Composer Pro** 是给开发者/设计师的 3D 内容编辑工作台（Mac 上的 dmg），而本文主角 **Object Capture** 是一套摄影测量重建 API。前者用来看和改结果，后者用来从照片生成结果。

### 5.2 Demo 仓库：[sunyazhou13/RealityKitDemo](https://github.com/sunyazhou13/RealityKitDemo)

三份官方示例、配套 zip 和上面的 dmg 我都整理到了这个仓库，目录一一对应本文第四节：

| 目录 | 对应本文 | 说明 |
|---|---|---|
| `ScanningObjectsUsingObjectCapture/` | 4.1 | iPhone + LiDAR 引导拍摄 + 设备端重建 |
| `BuildingAnObjectReconstructionApp/` | 4.2 | macOS 图片批量重建多档 USDZ |
| `CreatingAPhotogrammetryCommandLineApp/` | 4.3 | 命令行重建工具（含示例图片与已生成的 USDZ） |
| `Reality_Composer_Pro_3.1.dmg` | 5.1 | 安装包本地备份（下载请用 5.1 的官方链接） |
| `*.zip` | — | 两份 Xcode 工程的原始压缩包备份 |

需要哪份直接 clone 或下载即可，第一章「建议路径」里提到的示例工程都在里面。

## 六、拍摄与工程上的注意点

从官方 Feedback 定义和 demo 状态机里能倒推出几条很实在的拍摄建议：

- **光照充足但不直射**：太暗会直接停拍（`.environmentTooDark`），偏暗虽然继续但质量差；
- **匀速绕圈**：`.movingTooFast` 会暂停拍摄；
- **距离合适**：太近追踪丢，太远拍不清；
- **物体要有纹理**：纯色无特征物体会触发 `.objectNotFlippable`，翻面后算法拼不上，改用不同高度多绕几圈；
- **张数上限**：设备端重建有 `maximumNumberOfInputImages` 限制，要传 Mac 重建就开 `isOverCaptureEnabled`；
- **目录要干净**：拍摄和重建两边的 checkpoint 目录都要求是空且可写，否则 session 直接 failed。

工程侧：

- `ObjectCaptureSession` 是 `@MainActor`，状态更新和 UI 都在主线程；
- 两个 session 的生命周期要手动管理，重建前释放拍摄 session，进 viewing 后释放重建 session 并删 checkpoint；
- `outputs` 的 `Task` 必须持有到处理结束；
- App 进后台/被杀时，官方 demo 会根据当前状态删掉未完成的图片目录，避免下次启动撞上「目录非空」错误。

三维重建这块的门槛其实不在算法调用——API 已经封装得相当干净——而在**数据采集质量**。拍得不好，后面怎么调 `featureSensitivity` 都救不回来。

## 参考链接

**配套资源**

- [本文 Demo 仓库 sunyazhou13/RealityKitDemo](https://github.com/sunyazhou13/RealityKitDemo)（三份官方示例工程 + Reality Composer Pro dmg）
- [Reality Composer Pro 官方介绍（中文）](https://developer.apple.com/cn/reality-composer-pro/) · [文档](https://developer.apple.com/cn/documentation/realitycomposerpro) · [官方下载页](https://developer.apple.com/download/)

**入门总览**

- [Object Capture 官方总览（中文）](https://developer.apple.com/cn/documentation/realitykit/realitykit-object-capture)
- [WWDC21《Create 3D Models with Object Capture》](https://developer.apple.com/videos/play/wwdc2021/10076/)
- [Creating 3D objects from photographs](https://developer.apple.com/documentation/realitykit/creating-3d-objects-from-photographs)

**Session API 文档**

- [PhotogrammetrySession](https://developer.apple.com/documentation/realitykit/photogrammetrysession)（[中文](https://developer.apple.com/cn/documentation/realitykit/photogrammetrysession)）
- [PhotogrammetrySession.Configuration](https://developer.apple.com/documentation/realitykit/photogrammetrysession/configuration-swift.struct)
- [PhotogrammetrySession.Request](https://developer.apple.com/documentation/realitykit/photogrammetrysession/request) · [Detail 等级](https://developer.apple.com/documentation/realitykit/photogrammetrysession/request/detail)
- [PhotogrammetrySession.Output](https://developer.apple.com/documentation/realitykit/photogrammetrysession/output) · [ProcessingStage](https://developer.apple.com/documentation/realitykit/photogrammetrysession/output/processingstage)
- [PhotogrammetrySession.Result](https://developer.apple.com/documentation/realitykit/photogrammetrysession/result)
- [ObjectCaptureSession](https://developer.apple.com/documentation/realitykit/objectcapturesession)
- [ObjectCaptureSession.Configuration](https://developer.apple.com/documentation/realitykit/objectcapturesession/configuration-swift.struct)
- [ObjectCaptureSession.CaptureState](https://developer.apple.com/documentation/realitykit/objectcapturesession/capturestate) · [Feedback](https://developer.apple.com/documentation/realitykit/objectcapturesession/feedback-swift.enum) · [Tracking](https://developer.apple.com/documentation/realitykit/objectcapturesession/tracking) · [Error](https://developer.apple.com/documentation/realitykit/objectcapturesession/error)
- [ObjectCaptureView](https://developer.apple.com/documentation/realitykit/objectcaptureview)

**示例工程**

- [Scanning objects using Object Capture](https://developer.apple.com/documentation/realitykit/scanning-objects-using-object-capture)
- [Building an object reconstruction app](https://developer.apple.com/documentation/realitykit/building-an-object-reconstruction-app)
- [Creating a photogrammetry command-line app](https://developer.apple.com/documentation/realitykit/creating-a-photogrammetry-command-line-app)
- [WWDC23《认识 iOS 上的 Object Capture》（中文）](https://developer.apple.com/cn/videos/play/wwdc2023/10191/)
- [WWDC24《Discover area mode for Object Capture》](https://developer.apple.com/wwdc24/10107/)
