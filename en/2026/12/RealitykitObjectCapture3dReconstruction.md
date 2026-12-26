---
layout: post
title: "RealityKit 3D Reconstruction: Object Capture from Photos to USDZ"
description: "Apple's multi-view modeling solution, RealityKit Object Capture. A complete walkthrough of ObjectCaptureSession and PhotogrammetrySession — properties, configuration, state machines, and async callbacks — plus hands-on notes on three official demos: iOS LiDAR scanning, macOS image reconstruction, and the command-line tool."
date: 2026-12-11 11:24 +0000
categories: [iOS]
tags: [iOS, RealityKit, Object Capture, 3D Reconstruction, Photogrammetry, USDZ, LiDAR]
typora-root-url: ".."
math: false
mermaid: false
---

![A scanned pen-shaped USDZ model rotating in Reality Composer Pro](/assets/images/20261211RealitykitObjectCapture3dReconstruction/ScanResultAnimation.avif)

> An animated AVIF converted from the demo recording (628×502, 164 frames): a pen scanned and reconstructed into USDZ, inspected from all angles in Reality Composer Pro. The metal highlights and silhouette hold up, including from the side. View it directly in the browser (animated AVIF is supported in Chrome 93+ / Firefox 113+ / Safari 16.4+).

# Preface

This post reflects strong personal opinions. If you feel uncomfortable while reading, please close it immediately. This article is for personal learning records only. You are welcome to repost or share it under the license terms — please respect the copyright and keep the original link. Thank you for your understanding and cooperation. If you find this site helpful, consider subscribing via RSS. Thanks for your support!

---

Recently I've been learning 3D reconstruction, and I assumed the field belonged to OpenCV + COLMAP. It turns out Apple has its own complete multi-view modeling stack — **RealityKit Object Capture**. It uses photogrammetry to generate a USDZ model from a set of photos: capture is guided on iPhone, reconstruction runs on macOS (iOS 17+ can also produce a simplified model on-device).

I pulled down all three of Apple's official sample projects, ran them, and collected them along with Apple's Reality Composer Pro in a GitHub repo: **[sunyazhou13/RealityKitDemo](https://github.com/sunyazhou13/RealityKitDemo)**. The three demos are:

1. **ScanningObjectsUsingObjectCapture** — guided capture with iPhone + LiDAR, reconstructed on-device right after shooting;
2. **BuildingAnObjectReconstructionApp** — pick a folder of images on macOS, generate USDZ at multiple detail levels;
3. **CreatingAPhotogrammetryCommandLineApp** — the command-line version, one command to a model (I haven't fully gotten this one running yet; more on that honestly below).

This article records the properties, configuration, states, and callbacks of the two core sessions — `ObjectCaptureSession` and `PhotogrammetrySession` — in full, then covers how the three demos actually behave. Every API was checked against Apple's official documentation, with links at the end.

## 1. What 3D reconstruction looks like on Apple's platform

### 1.1 It's photogrammetry, plain and simple

Object Capture takes a set of photos of the same object from **different angles** and outputs a textured 3D mesh (USDZ). The principle matches a traditional photogrammetry pipeline:

- Match the same feature points across multiple images;
- Back-solve each photo's camera pose (SFM, Structure from Motion);
- Generate a point cloud with multi-view stereo matching;
- Convert the point cloud to a mesh, apply textures, and emit models at different detail levels.

Apple wraps the whole thing in RealityKit and exposes only two sessions. You only have two jobs: **take enough photos** and **feed the photos in**.

### 1.2 The division of labor between the two sessions

This is the single most important thing to understand about the framework, and Apple deliberately splits it into two phases:

| Phase | Core class | Where it runs | Responsibility |
|---|---|---|---|
| Capture | `ObjectCaptureSession` | iPhone / iPad (iOS 17+) | Guides the user around the object, checks tracking quality, auto-shutter, verifies a full orbit was covered |
| Reconstruct | `PhotogrammetrySession` | macOS 12+ / iOS 17+ | Reads the image folder, runs the photogrammetry algorithm, produces USDZ / ModelEntity / point cloud / poses |

`ObjectCaptureSession` **does not build the model**. It only captures, then hands off the image folder; reconstruction is a separate affair handled by `PhotogrammetrySession`. The official sample follows exactly this split in its state machine: as soon as the capture session reaches `.completed`, it's set to nil to release GPU/memory, then a reconstruction session is created.

Availability is checked with two static properties, one per phase:

```swift
ObjectCaptureSession.isSupported   // capture side: can the device guide capture?
PhotogrammetrySession.isSupported  // reconstruction side: can the hardware run Object Capture?
```

### 1.3 Device and OS requirements

| Capability | Requirement |
|---|---|
| `PhotogrammetrySession` (command line / macOS) | macOS 12+, Xcode 13+; Apple Silicon or a reasonably recent Intel Mac |
| `ObjectCaptureSession` (guided capture) | iOS / iPadOS 17+ |
| Official ScanningObjects demo (incl. area mode) | iPhone/iPad with **LiDAR**, **A14 or later**, iOS/iPadOS **18+**; physical device only, won't build for Simulator |

Note the discrepancy: `ObjectCaptureSession` exists from iOS 17 in the docs, but the newer demo with area mode raises the bar to iOS 18 + LiDAR. If you just want to shoot photos on an older iPhone and reconstruct on a Mac, that's a different path — shoot manually, then process with `PhotogrammetrySession`; you don't need `ObjectCaptureSession`.

## 2. Capture side: ObjectCaptureSession in full

### 2.1 Create and start

```swift
import RealityKit
import SwiftUI

// 1. Check whether the device is supported
guard ObjectCaptureSession.isSupported else {
    preconditionFailure("ObjectCaptureSession is not supported on this device!")
}

// 2. Create the session (@MainActor)
let session = ObjectCaptureSession()

// 3. Configure it
var configuration = ObjectCaptureSession.Configuration()
configuration.isOverCaptureEnabled = true
configuration.checkpointDirectory = captureFolderManager.checkpointFolder

// 4. Specify the image output directory and start
session.start(imagesDirectory: captureFolderManager.imagesFolder,
              configuration: configuration)
```

`start(imagesDirectory:configuration:)` opens the first segment and sets the output locations. Check `session.state` immediately after starting — if the directory isn't empty or storage is insufficient, the state becomes `.failed(Error)`.

`ObjectCaptureSession.Configuration` has only two properties:

| Property | Type | Description |
|---|---|---|
| `checkpointDirectory` | `URL?` | Directory for scan progress, which can speed up on-device reconstruction. **Must be empty and writable**, otherwise the session goes straight to `.failed`. |
| `isOverCaptureEnabled` | `Bool` | Whether to keep capturing after `maximumNumberOfInputImages` is exceeded. Enable when transferring to a Mac for reconstruction; irrelevant for on-device reconstruction. |

### 2.2 The state machine: CaptureState

Capture is an explicit state machine with 7 cases:

| Case | Meaning |
|---|---|
| `.initializing` | Session and camera feed initializing |
| `.ready` | Ready for capture-related calls |
| `.detecting` | Detecting/adjusting the object selection box; `startCapturing()` here moves to `.capturing` |
| `.capturing` | Auto-capture in progress |
| `.finishing` | Saving outstanding data, wrapping up |
| `.completed` | Data saved; safe to tear down the session and reconstruct from the image folder |
| `.failed(any Error)` | Unrecoverable error; session is invalid and must be torn down |

Apple notes that `.failed` equality **only looks at the case**, not the associated error — two different errors are both `.failed` and compare equal. Keep that in mind when writing `if state == .failed(...)`.

The transition chain is roughly:

```
initializing → ready → detecting → capturing → finishing → completed
                                      ↓
                                   failed(Error)
```

During `.capturing`, each complete orbit around the object flips `userCompletedScanPass` from false to true; calling `beginNewScanPass()` resets that flag for a new orbit, while `beginNewScanPassAfterFlip()` is used for a new side after flipping the object.

### 2.3 Observable properties

`ObjectCaptureSession` conforms to `Observable`, and every observable property has a corresponding `Updates<T>` async sequence you can `for await` directly — no manual KVO required.

| Property | Type | Description |
|---|---|---|
| `state` | `CaptureState` | Current capture state |
| `feedback` | `Set<Feedback>` | Set of currently active issue hints |
| `cameraTracking` | `Tracking` | ARKit camera tracking state |
| `isPaused` | `Bool` | Whether paused |
| `configuration` | `Configuration` | Configuration passed at start, read-only and immutable |
| `numberOfShotsTaken` | `Int` | Shots taken so far, auto + manual |
| `maximumNumberOfInputImages` | `Int` | Max images usable for on-device reconstruction |
| `userCompletedScanPass` | `Bool` | Whether a full orbit was completed |
| `isAutoCaptureEnabled` | `Bool` | Auto-shutter toggle; turn off for manual-only capture |
| `canRequestImageCapture` | `Bool` | Whether a manual capture would succeed right now; briefly false if requested too quickly |
| `shouldPlayHaptics` | `Bool` | Whether to play haptics |
| `id` | — | `Identifiable`, used as `.id(session.id)` in SwiftUI to force a view rebuild |

The corresponding async sequences (`Updates` is an `AsyncSequence`):

| Sequence | Observed property |
|---|---|
| `stateUpdates` | `state` |
| `feedbackUpdates` | `feedback` |
| `cameraTrackingUpdates` | `cameraTracking` |
| `isPausedUpdates` | `isPaused` |
| `numberOfShotsTakenUpdates` | `numberOfShotsTaken` |
| `userCompletedScanPassUpdates` | `userCompletedScanPass` |
| `canRequestImageCaptureUpdates` | `canRequestImageCapture` |

The official demo's listener pattern (note the tasks must be retained and cancelled, or old listeners linger after the session is replaced):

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

### 2.4 Control methods

| Method | Purpose |
|---|---|
| `start(imagesDirectory:configuration:)` | Start the session with the given directory |
| `startDetecting() -> Bool` | Start detecting the object at the center of the frame |
| `startCapturing()` | Call in `.detecting` to begin capturing the current selection |
| `requestImageCapture()` | Request a manual shot; check `canRequestImageCapture` first |
| `beginNewScanPass()` | Reset the orbit flag and start a new orbit |
| `beginNewScanPassAfterFlip()` | Start capturing a new side after the object is flipped |
| `resetDetection() -> Bool` | Go from `.detecting` back to `.ready` to reselect the box |
| `pause()` | Pause auto-capture and resource-intensive algorithms |
| `resume()` | Resume after `pause()` |
| `finish()` | Stop capture and save all data, entering `.finishing → .completed` |
| `cancel()` | Cancel, entering `.failed(.cancelled)` |

One easy trap: `ObjectCaptureView` **auto-pauses when hidden**. If you cover it with a sheet without removing it (exactly what the official demo does), the session won't pause on its own — you must call `pause()` / `resume()` yourself:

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

### 2.5 Feedback: capture-quality hints

`feedback` is a `Set`, and several can be active at once. Apple lists 9:

| Case | Meaning |
|---|---|
| `.environmentLowLight` | Dim lighting degrades quality, but auto-capture continues; add light |
| `.environmentTooDark` | Too dark — auto-capture **stops**; you must add light to continue |
| `.movingTooFast` | Moving too quickly for clear images; capture may pause |
| `.objectNotDetected` | Automatic detection failed, a manual box is shown; the user must select the scan volume |
| `.objectNotFlippable` | Flipping isn't recommended (usually a low-texture object); the algorithm can't stitch the flipped orientation — do multiple orbits at different heights instead |
| `.objectTooClose` | Camera too close to track well |
| `.objectTooFar` | Camera too far to capture well |
| `.outOfFieldOfView` | Object box outside the camera's field of view; auto-capture won't operate |
| `.overCapturing` | Shots exceed `maximumNumberOfInputImages`; extras won't help on-device reconstruction |

The demo uses set differences to compute added/removed feedback before updating the UI, so the same hint doesn't spam:

```swift
let persistent = currentFeedback.intersection(feedback)
let removed = currentFeedback.subtracting(persistent)   // disappeared
let added = feedback.subtracting(persistent)            // newly added
currentFeedback = feedback
```

### 2.6 Tracking and Error

`cameraTracking` describes ARKit tracking quality:

| Case | Meaning |
|---|---|
| `.normal` | Normal |
| `.limited(reason:)` | Available but degraded; the ARKit coaching overlay appears automatically — the app should step aside |
| `.notAvailable` | Tracking not yet available |

`ObjectCaptureSession.Error` has 5 cases:

| Case | Meaning |
|---|---|
| `.cancelled` | User cancelled; a new session may be created |
| `.directoryNotEmpty(URL)` | Output directory already exists and isn't empty; can't continue a prior capture |
| `.insufficientStorage(requiredBytes:)` | Not enough storage |
| `.sensorFailed` | An ARKit sensor failure |
| `.trackingFailed` | Unrecoverable tracking error |

### 2.7 The SwiftUI view

The capture UI comes from `ObjectCaptureView(session:)`, which guides the user by itself. The demo adds a custom overlay and a modifier:

```swift
ObjectCaptureView(session: session,
                  cameraFeedOverlay: { GradientBackground() })
    .hideObjectReticle(appModel.captureMode == .area)  // hide center reticle in area mode
    .blur(radius: appModel.showOverlaySheets ? 45 : 0)
    .id(session.id)   // force a rebuild when the session changes
```

## 3. Reconstruction side: PhotogrammetrySession in full

### 3.1 Create and start

Two initializers: from an image folder, or from a sequence of `PhotogrammetrySample`s.

```swift
// From a folder
let session = try PhotogrammetrySession(
    input: imageFolderURL,
    configuration: configuration
)

// From a sequence of samples
let session = try PhotogrammetrySession(
    input: samples,
    configuration: configuration
)
```

Start processing:

```swift
let request = PhotogrammetrySession.Request.modelFile(
    url: outputURL,
    detail: .medium
)
try session.process(requests: [request])
```

`process(requests:)` accepts multiple requests at once — for example a `.preview` and a `.full` together, sharing the same feature-matching work.

### 3.2 Properties and methods

| Member | Type | Description |
|---|---|---|
| `static var isSupported` | `Bool` | Whether the current hardware supports it |
| `static let limits` | `Limits` | Device-specific reconstruction hardware limits (read-only, for observation) |
| `configuration` | `Configuration` | Passed at construction, read-only |
| `activeRequests` | `[Request]` | Requests currently processing |
| `isProcessing` | `Bool` | Whether processing is active |
| `outputs` | `Outputs` | Status message stream, an `AsyncSequence` |
| `process(requests:)` | `throws` | Start processing; messages begin flowing to `outputs` |
| `cancel()` | — | Cancel all running requests |

### 3.3 Configuration in full

| Property | Type | Description |
|---|---|---|
| `isObjectMaskingEnabled` | `Bool` | Whether to use object masks (cut out the background). Turn off when shooting a **scene** (area mode) |
| `sampleOrdering` | `SampleOrdering` | `.unordered` / `.sequential`. Use sequential when images are already ordered spatially; may speed things up |
| `featureSensitivity` | `FeatureSensitivity` | `.normal` / `.high`. Use high when the object lacks texture/edges |
| `checkpointDirectory` | `URL?` | Reconstruction checkpoint directory; pointing it at the same location as the capture session's `checkpointDirectory` speeds things up |
| `ignoreBoundingBox` | `Bool` | Ignore embedded bounding boxes and return all estimable geometry — the mesh usually needs post-processing. To recover the whole scene too, also set `isObjectMaskingEnabled` to false |
| `meshPrimitive` | `MeshPrimitive` | On macOS, change the output mesh primitive (triangles by default); affects OBJ/USD output |
| `customDetailSpecification` | `CustomDetailSpecification` | Custom mesh and texture parameters for `.custom` detail |

`CustomDetailSpecification` also lets you fine-tune things like texture format (`.png` / `.jpeg(compressionQuality:)`); that's advanced territory.

### 3.4 Request and detail levels

The 5 cases of `PhotogrammetrySession.Request`:

| Case | Output |
|---|---|
| `.modelFile(url:detail:geometry:)` | A USDZ file (or an OBJ folder) |
| `.modelEntity(detail:geometry:)` | An in-memory `ModelEntity`, ready to display |
| `.bounds` | A `BoundingBox` the size of the model |
| `.pointCloud` | Raw detected points with no connecting polygons |
| `.poses` | The 6DOF pose of the camera in each shot, in the shared coordinate system |

`Detail` has 6 levels. Apple's published size numbers are handy when choosing:

| Level | Triangles | Est. size | Texture size | Uncompressed texture memory |
|---|---|---|---|---|
| `.preview` | < 25k | ≈ 5 MB | 1024×1024 | ≈ 10.7 MB |
| `.reduced` | < 50k | ≈ 10 MB | 2048×2048 | ≈ 42.7 MB |
| `.medium` | < 100k | ≈ 30 MB | 4096×4096 | ≈ 170.7 MB |
| `.full` | < 250k | ≈ 100 MB | 8192×8192 | ≈ 853.3 MB |
| `.raw` | < 30M | varies | multiple 8192×8192 | varies |
| `.custom` | custom | custom | custom | custom |

A few easy-to-miss limits:

- **On iOS only `.reduced` is currently supported**, optimized for on-device generation and viewing. Want `.full`? You need macOS.
- Texture channels vary by level: `.full` produces 5 maps (diffuse / normal / AO / roughness / displacement), while `.preview`, `.reduced`, and `.medium` produce only diffuse / normal / AO.
- `.raw` produces only diffuse maps, but may split into up to 16; it's not suited to AR scenes and is mainly for export to 3D software.

### 3.5 Output: the full callback list

`outputs` is an `AsyncSequence`; the standard pattern is a `for await` inside a `Task`, switching over every case:

```swift
let waiter = Task {
    do {
        for try await output in session.outputs {
            switch output {
            case .processingComplete:
                // All requests processed
            case .requestError(let request, let error):
                // A request errored
            case .requestComplete(let request, let result):
                // A request finished; result matches the request type
            case .requestProgress(let request, let fractionComplete):
                // Progress in 0...1
            case .requestProgressInfo(let request, let progressInfo):
                // Remaining time + current stage
            case .inputComplete:
                // Image ingestion complete, processing begins
            case .invalidSample(let id, let reason):
                // Image invalid, not used
            case .skippedSample(let id):
                // Image skipped
            case .automaticDownsampling:
                // Downsampled due to memory pressure
            case .processingCancelled:
                // Cancelled
            case .stitchingIncomplete:
                // Images couldn't be fully stitched
            @unknown default:
                break
            }
        }
    } catch {
        // The stream itself errored
    }
}
```

All 12 cases:

| Case | Associated values | When |
|---|---|---|
| `.inputComplete` | — | Image ingestion finished, computation starts |
| `.processingComplete` | — | All processing finished |
| `.processingCancelled` | — | Cancelled |
| `.requestProgress` | `Request`, `Double` | Periodic progress |
| `.requestComplete` | `Request`, `Result` | A single request completed |
| `.requestError` | `Request`, `Error` | A single request failed |
| `.requestProgressInfo` | `Request`, `ProgressInfo` | Remaining time + stage |
| `.invalidSample` | `id: Int`, `reason: String` | Invalid sample |
| `.skippedSample` | `id: Int` | Skipped sample |
| `.automaticDownsampling` | — | Automatic downsampling |
| `.stitchingIncomplete` | — | Stitching incomplete |
| `localizedDescription` | `String` | Extra info (not a case, a property) |

`ProgressInfo.estimatedRemainingTime` and `processingStage` let you build a thorough progress UI. `ProcessingStage` has 6 stages on macOS 14+: `.preProcessing`, `.imageAlignment`, `.pointCloudGeneration`, `.meshGeneration`, `.textureMapping`, `.optimization`.

`Result` maps one-to-one to requests: `.modelFile(URL)`, `.modelEntity(ModelEntity)`, `.bounds(BoundingBox)`, `.pointCloud(PointCloud)`, `.poses(Poses)`.

The command-line demo only handles `.modelFile` in its `switch result` and logs a warning for the rest — narrow by request type in your own code.

### 3.6 A lifecycle gotcha

Both the `outputs` consuming task and the session must stay **alive** during processing. The command-line demo uses `withExtendedLifetime` + `RunLoop.main.run()` to pin the main loop:

```swift
withExtendedLifetime((session, waiter)) {
    try session.process(requests: [request])
    RunLoop.main.run()   // runs until exit(0) inside .processingComplete
}
```

In SwiftUI, retain the `Task` so it isn't cancelled when it leaves scope. The official macOS demo stores the session in an `@Observable` model and attaches the `Task` to a `.task` modifier.

## 4. Hands-on with the three official demos

### 4.1 Demo 1: iPhone + LiDAR scan (ScanningObjectsUsingObjectCapture)

This corresponds to WWDC24's **Discover area mode for Object Capture**. I scanned a pen on a real device and opened the reconstruction in Reality Composer Pro — the metal reflections and highlights line up, and the silhouette is complete:

![Scan result: the pen model from different angles](/assets/images/20261211RealitykitObjectCapture3dReconstruction/ModelPreview2.avif)

![Scan detail: metal body and button](/assets/images/20261211RealitykitObjectCapture3dReconstruction/ModelPreview3.avif)

![Scan result: the model's silhouette in dim light](/assets/images/20261211RealitykitObjectCapture3dReconstruction/ModelPreview4.avif)

These three stills are frames from the animation at the top of the post, kept as text so you can zoom into the details. The demo's architecture is worth copying: one `AppDataModel` holds both sessions and drives the whole flow with a state machine.

```swift
@MainActor @Observable
class AppDataModel: Identifiable {
    var objectCaptureSession: ObjectCaptureSession? { /* listener hooks */ }
    private(set) var photogrammetrySession: PhotogrammetrySession?
    private(set) var captureFolderManager: CaptureFolderManager?

    enum ModelState {
        case notSet, ready, capturing, prepareToReconstruct,
             reconstructing, viewing, completed, restart, failed
    }
}
```

Key transitions:

- `.ready` → `startNewCapture()`: check `isSupported`, create the image folder, create an `ObjectCaptureSession`, call `start(imagesDirectory:configuration:)`;
- capture session reaches `.completed` → `.prepareToReconstruct`: set `objectCaptureSession = nil` first to free resources, then create a `PhotogrammetrySession`;
- `.viewing` → set `photogrammetrySession = nil` and delete the checkpoint folder to save space.

It also supports two **object / area modes**. In area mode you must disable object masking, or the background gets cut out:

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

Capture guidance is a separate `OnboardingStateMachine` (18 states) handling branches like "first orbit wasn't good / flip the object / add another orbit at a different height / finish now". The flippability check reads the session's feedback directly:

```swift
var isObjectFlippable: Bool {
    guard let session = objectCaptureSession else { return true }
    return !session.feedback.contains(.objectNotFlippable)
}
```

It sets its own minimum-shot threshold `minNumImages = 10`, and combines `numberOfShotsTaken` with `userCompletedScanPass` to decide which guidance step to show.

### 4.2 Demo 2: macOS image reconstruction (BuildingAnObjectReconstructionApp)

This is the "give it a bunch of images, get USDZ" one. Flow: pick the image folder → choose a model name/output folder → tick detail levels (one in the Quality menu, multiple under Advanced) → hit process.

The core is `createReconstructionRequests()`, which builds one request per selected detail level:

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

All are submitted in one `process(requests:)`, then `for await output in session.outputs` updates each level's progress; the first finished model is shown directly in `ModelView`. The settings panel exposes exactly the items from §3.3: `ignoreBoundingBox`, object masking, `meshPrimitive`, texture format/resolution, polygon count, and so on.

### 4.3 Demo 3: the command-line tool (CreatingAPhotogrammetryCommandLineApp)

This corresponds to WWDC21's **Create 3D Models with Object Capture**. The project uses `swift-argument-parser` and builds into a `HelloPhotogrammetry` executable. Arguments:

```
HelloPhotogrammetry <image-folder> <output.usdz> \
    [-d detail]             # preview / reduced / medium / full / raw
    [-o sampleOrdering]     # unordered / sequential
    [-f featureSensitivity] # normal / high
```

The code itself is thin: build `Configuration` → create session → spawn a `Task` to consume `outputs` → `process(requests:)` → `RunLoop.main.run()`.

**I haven't gotten this one running yet**, and I haven't finished diagnosing why, so I'm recording it honestly: the demo depends on the `ArgumentParser` package, so you need Xcode to resolve that Swift Package dependency first; the behavior of relative output paths together with `RunLoop` also needs empirical confirmation. I'll fill this section in once it actually runs — no inventing results just to look complete.

## 5. Companion tools and the demo repo

### 5.1 Reality Composer Pro: Apple's official Reality content workbench

What do you open a reconstructed USDZ with, and how do you inspect it? Apple ships a dedicated app — **Reality Composer Pro**. It's Apple's Mac tool specifically for Reality / 3D content, distributed alongside Xcode, for rapidly iterating, previewing, and preparing 3D content for visionOS, iOS, and other apps: import USDZ, adjust materials and lighting, add animation, build interactions with visual scripting, and preview live on a Mac or Apple Vision Pro. The pen inspection animation above was rotated in it.

For the 3D reconstruction pipeline, its role is the **acceptance checkpoint for reconstruction output** — once `PhotogrammetrySession` emits a USDZ, drop it into Reality Composer Pro to inspect mesh holes, texture stretching, and orientation from every angle, far more reliable than squinting at a Finder thumbnail.

- Official overview: [Reality Composer Pro](https://developer.apple.com/reality-composer-pro/)
- Official docs: [Reality Composer Pro Documentation](https://developer.apple.com/documentation/realitycomposerpro)
- **Official download**: [Apple Developer Downloads](https://developer.apple.com/download/) (find Reality Composer Pro on that page; Apple Account sign-in required). Note the version requirement: **Reality Composer Pro 3 requires macOS 26.5 or later**; live preview with Apple Vision Pro also needs [Reality Composer Pro Preview](https://apps.apple.com/app/reality-composer-pro-preview/id6751296229) on the Vision Pro (visionOS 27+). Older systems can't run 3.x and need an earlier version. The `Reality_Composer_Pro_3.1.dmg` in the repo is only a backup — use the official link for downloads.

Worth distinguishing two similarly named things: **Reality Composer Pro** is a 3D content editing workbench for developers/designers (a Mac dmg), while this article's subject, **Object Capture**, is a photogrammetry reconstruction API. The former views and edits results; the latter generates results from photos.

### 5.2 The demo repo: [sunyazhou13/RealityKitDemo](https://github.com/sunyazhou13/RealityKitDemo)

I collected the three official samples, their zips, and the dmg above in this repo, with directories matching §4 one-to-one:

| Directory | Matches § | Description |
|---|---|---|
| `ScanningObjectsUsingObjectCapture/` | 4.1 | iPhone + LiDAR guided capture + on-device reconstruction |
| `BuildingAnObjectReconstructionApp/` | 4.2 | macOS batch image reconstruction into multi-level USDZ |
| `CreatingAPhotogrammetryCommandLineApp/` | 4.3 | Command-line reconstruction tool (sample images and generated USDZ included) |
| `Reality_Composer_Pro_3.1.dmg` | 5.1 | Local backup of the installer (use the official link in §5.1 to download) |
| `*.zip` | — | Original zip backups of two Xcode projects |

Clone or download whichever you need; all the sample projects mentioned in the suggested path in §1 are in there.

## 6. Practical notes on capture and engineering

A few genuinely useful capture tips can be inferred from Apple's Feedback definitions and the demo state machine:

- **Bright but not direct light**: too dark stops capture outright (`.environmentTooDark`); dim continues but with poor quality;
- **Orbit at a steady speed**: `.movingTooFast` pauses capture;
- **Keep the right distance**: too close loses tracking, too far is blurry;
- **The object needs texture**: a plain, featureless object triggers `.objectNotFlippable`; flipping won't stitch, so do more orbits at different heights instead;
- **Shot limit**: on-device reconstruction is capped by `maximumNumberOfInputImages`; enable `isOverCaptureEnabled` if you'll reconstruct on a Mac;
- **Keep directories clean**: both the capture and reconstruction checkpoint directories must be empty and writable, or the session fails immediately.

On the engineering side:

- `ObjectCaptureSession` is `@MainActor`; state updates and UI are on the main thread;
- Manage both sessions' lifetimes by hand: release the capture session before reconstructing, and after entering viewing release the reconstruction session and delete the checkpoint;
- The `Task` consuming `outputs` must be retained until processing ends;
- When the app backgrounds or is killed, the official demo deletes the unfinished image folder based on the current state, so a fresh launch doesn't hit the "directory not empty" error.

The real barrier in 3D reconstruction isn't calling the APIs — they're cleanly wrapped — it's **data-capture quality**. If the photos are bad, no amount of tuning `featureSensitivity` will save them.

## Reference links

**Companion resources**

- [Demo repo for this post: sunyazhou13/RealityKitDemo](https://github.com/sunyazhou13/RealityKitDemo) (three official sample projects + Reality Composer Pro dmg)
- [Reality Composer Pro overview](https://developer.apple.com/reality-composer-pro/) · [Documentation](https://developer.apple.com/documentation/realitycomposerpro) · [Official downloads](https://developer.apple.com/download/)

**Getting started**

- [Object Capture overview](https://developer.apple.com/documentation/realitykit/realitykit-object-capture)
- [WWDC21 Create 3D Models with Object Capture](https://developer.apple.com/videos/play/wwdc2021/10076/)
- [Creating 3D objects from photographs](https://developer.apple.com/documentation/realitykit/creating-3d-objects-from-photographs)

**Session API docs**

- [PhotogrammetrySession](https://developer.apple.com/documentation/realitykit/photogrammetrysession)
- [PhotogrammetrySession.Configuration](https://developer.apple.com/documentation/realitykit/photogrammetrysession/configuration-swift.struct)
- [PhotogrammetrySession.Request](https://developer.apple.com/documentation/realitykit/photogrammetrysession/request) · [Detail levels](https://developer.apple.com/documentation/realitykit/photogrammetrysession/request/detail)
- [PhotogrammetrySession.Output](https://developer.apple.com/documentation/realitykit/photogrammetrysession/output) · [ProcessingStage](https://developer.apple.com/documentation/realitykit/photogrammetrysession/output/processingstage)
- [PhotogrammetrySession.Result](https://developer.apple.com/documentation/realitykit/photogrammetrysession/result)
- [ObjectCaptureSession](https://developer.apple.com/documentation/realitykit/objectcapturesession)
- [ObjectCaptureSession.Configuration](https://developer.apple.com/documentation/realitykit/objectcapturesession/configuration-swift.struct)
- [ObjectCaptureSession.CaptureState](https://developer.apple.com/documentation/realitykit/objectcapturesession/capturestate) · [Feedback](https://developer.apple.com/documentation/realitykit/objectcapturesession/feedback-swift.enum) · [Tracking](https://developer.apple.com/documentation/realitykit/objectcapturesession/tracking) · [Error](https://developer.apple.com/documentation/realitykit/objectcapturesession/error)
- [ObjectCaptureView](https://developer.apple.com/documentation/realitykit/objectcaptureview)

**Sample projects**

- [Scanning objects using Object Capture](https://developer.apple.com/documentation/realitykit/scanning-objects-using-object-capture)
- [Building an object reconstruction app](https://developer.apple.com/documentation/realitykit/building-an-object-reconstruction-app)
- [Creating a photogrammetry command-line app](https://developer.apple.com/documentation/realitykit/creating-a-photogrammetry-command-line-app)
- [WWDC23 Discover Object Capture on iOS](https://developer.apple.com/videos/play/wwdc2023/10191/)
- [WWDC24 Discover area mode for Object Capture](https://developer.apple.com/wwdc24/10107/)
