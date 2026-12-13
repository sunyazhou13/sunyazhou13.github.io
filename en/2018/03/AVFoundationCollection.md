---
layout: post
title: "AV Foundation Learning Notes Collection"
description: "Notes on learning AV Foundation, covering audio, video and metadata."
date: 2018-03-04 10:03 +0800
categories: [iOS]
tags: [iOS, AVFoundation, 音视频]
typora-root-url: ..
math: false
mermaid: false
redirect_from:
  - /en/2017/03/LearningAVFoundationAVSpeechSynthesizer/
  - /en/2017/03/LearningAVFoundationAVAudioPlayer/
  - /en/2017/03/LearningAVFoundationAVAudioRecorder/
  - /en/2017/06/LearningAVFoundationAVAssetBasic/
  - /en/2017/08/LearningAVFoundationAVAssetSenior/
  - /en/2018/03/LearningAVFoundationPlayingVideo/
---

> This article carries a strong personal flavor. If it makes you uncomfortable, please close it as soon as possible. This note is for personal study only; you are welcome to share it within the bounds of the license agreement — please respect the copyright and keep the original link.

### 1. Chinese Speech Synthesis

![Book cover of Learning AV Foundation](/assets/images/20180304AVFoundationCollection/20170311LearningAVFoundationAVSpeechSynthesizer_Cover.avif)

Preface

> I've been studying the `AV Foundation` framework recently and found a book called
[AV Foundation开发秘籍：实践掌握iOS & OS X 应用的视听处理技术](http://item.jd.com/11742630.html)
Then I Googled and found the English version is called
[Learning AV Foundation: A Hands-on Guide to Mastering the AV Foundation Framework](http://www.informit.com/store/learning-av-foundation-a-hands-on-guide-to-mastering-9780321961808)
Reading the Chinese translation, I couldn't help but sigh: why not just write a book yourself instead of going through all the trouble of translating it, turning something originally full of technical substance into something that, through literal translation, loses all its technical value. Seeing the title "开发秘籍" (Development Secrets), I can't help but think of those books from my college days — from "Development for Beginners" to "Learn xxx in 21 Days" to "Development Guide" to "Development Secrets"... I read `fake books` in college.

Today I'm sharing how to convert Chinese characters into speech on iOS. There's not much technical content to this (experts can skip it).

AVFoundation Overall Architecture
--

Before diving into this feature, let me introduce the overall architecture of `AV Foundation`.

![Layered architecture diagram of iOS audio/video frameworks](/assets/images/20180304AVFoundationCollection/20170311LearningAVFoundationAVSpeechSynthesizer_frameworksBlockDiagram.avif)
This is the architecture design on iOS (above).

![Layered architecture diagram of macOS audio/video frameworks](/assets/images/20180304AVFoundationCollection/20170311LearningAVFoundationAVSpeechSynthesizer_frameworksBlockDiagramOSX.avif)
This is the architecture design on macOS (above).

Now let's implement this demo with code.
First, import `<AVFoundation/AVFoundation.h>`

Here I need to use `AVSpeechSynthesizer` on iOS, which is called `NSSpeechSynthesizer` on macOS.

``` objc
@property (strong, nonatomic) AVSpeechSynthesizer *synthesizer;
```

`AVSpeechSynthesizer` — its functionality:

* __Add text to speech, i.e., play a piece of text as speech__

Initialization

``` objc
- (void)awakeFromNib {
    [super awakeFromNib];
    // Create speech synthesizer
    self.synthesizer = [[AVSpeechSynthesizer alloc] init];
    self.synthesizer.delegate = self;
    // Languages for playback
    self.voices = @[[AVSpeechSynthesisVoice voiceWithLanguage:@"zh-CN"],[AVSpeechSynthesisVoice voiceWithLanguage:@"en-US"]
                    ];
    self.speechStrings = [[NSMutableArray alloc] init];
    
}
```

Here, `[AVSpeechSynthesisVoice voiceWithLanguage:@"zh-CN"]`
sets up Simplified Chinese speech. A full list of supported speech voices will be provided at the end of the article, so don't worry about getting it wrong.

The delegate methods of `AVSpeechSynthesizer` are listed below — they mainly monitor speech playback status:

``` objc
@protocol AVSpeechSynthesizerDelegate <NSObject>
// Delegate methods
@optional
// Did start speech utterance
- (void)speechSynthesizer:(AVSpeechSynthesizer *)synthesizer didStartSpeechUtterance:(AVSpeechUtterance *)utterance;
// Did finish speech utterance
- (void)speechSynthesizer:(AVSpeechSynthesizer *)synthesizer didFinishSpeechUtterance:(AVSpeechUtterance *)utterance;
// Did pause speech utterance
- (void)speechSynthesizer:(AVSpeechSynthesizer *)synthesizer didPauseSpeechUtterance:(AVSpeechUtterance *)utterance;
// Did continue speech utterance
- (void)speechSynthesizer:(AVSpeechSynthesizer *)synthesizer didContinueSpeechUtterance:(AVSpeechUtterance *)utterance;
// Did cancel speech utterance
- (void)speechSynthesizer:(AVSpeechSynthesizer *)synthesizer didCancelSpeechUtterance:(AVSpeechUtterance *)utterance;
// Used to monitor the character range being spoken
- (void)speechSynthesizer:(AVSpeechSynthesizer *)synthesizer willSpeakRangeOfSpeechString:(NSRange)characterRange utterance:(AVSpeechUtterance *)utterance;
@end
```

__The main methods of `AVSpeechSynthesizer` are:__

``` objc
/* Add a speech utterance to the speech queue. You can control playback by setting the utterance's properties. */
- (void)speakUtterance:(AVSpeechUtterance *)utterance;

// For stopSpeakingAtBoundary: operations on speech utterances, if interrupted, the queue will be cleared
// Interrupt
- (BOOL)stopSpeakingAtBoundary:(AVSpeechBoundary)boundary;
// Pause
- (BOOL)pauseSpeakingAtBoundary:(AVSpeechBoundary)boundary;
// Resume
- (BOOL)continueSpeaking;  
```

> Here we use the `speakUtterance` method to play text.
speakUtterance:(AVSpeechUtterance *)utterance
1. `AVSpeechUtterance` is an encapsulation of text for speech playback
2. The speech text to be played, which can be understood as a piece of text that needs to be played
Here we set the `AVSpeechUtterance` playback information:

``` objc  
	// Play speech
	NSArray *speechStringsArray = [self buildSpeechStrings]; // buildSpeechStrings returns an array of speech strings
    for (NSUInteger i = 0; i < speechStringsArray.count; i++) {
        // Create AVSpeechUtterance object for the speech text to be played
        AVSpeechUtterance *utterance = [[AVSpeechUtterance alloc] initWithString:speechStringsArray[i]];
        // Set which language to use for playback
        utterance.voice = self.voices[0];
        // The speech rate for this text, should be between AVSpeechUtteranceMinimumSpeechRate and AVSpeechUtteranceMaximumSpeechRate
        utterance.rate = 0.5;
        // Change the pitch when playing specific sentences, typically between 0.5 (low pitch) ~ 2.0 (high pitch)
        utterance.pitchMultiplier = 0.8f;
        // Volume, between 0.0 ~ 1.0
        utterance.volume = 1.0f;
        // Delay after playback, i.e., the pause time after this text finishes playing, default is 0
        utterance.preUtteranceDelay = 0;
        // Delay before playback, i.e., the pause time before this text starts playing, default is 0
        utterance.postUtteranceDelay = 0.1f;
        [self.synthesizer speakUtterance:utterance];
    }
```

Properties of `AVSpeechUtterance`:

``` objc
// Set which language to use for playback
@property(nonatomic, retain, nullable) AVSpeechSynthesisVoice *voice;
// Get the text to be played, read-only property
@property(nonatomic, readonly) NSString *speechString;
// Get the text to be played as attributed string, read-only, available from iOS 10
@property(nonatomic, readonly) NSAttributedString *attributedSpeechString;
// The speech rate for this text, should be between AVSpeechUtteranceMinimumSpeechRate and AVSpeechUtteranceMaximumSpeechRate
@property(nonatomic) float rate;           
// Change the pitch when playing specific sentences, typically between 0.5 (low pitch) ~ 2.0 (high pitch)
@property(nonatomic) float pitchMultiplier; 
// Volume, between 0.0 ~ 1.0
@property(nonatomic) float volume;
// Delay after playback, i.e., the pause time after this text finishes playing, default is 0
@property(nonatomic) NSTimeInterval preUtteranceDelay; 
// Delay before playback, i.e., the pause time before this text starts playing, default is 0
@property(nonatomic) NSTimeInterval postUtteranceDelay;
```

Methods of `AVSpeechUtterance`:

The following are all initialization methods, divided into class methods and instance methods. The attributed string initialization method is only available from iOS 10:

``` objc
+ (instancetype)speechUtteranceWithString:(NSString *)string;
+ (instancetype)speechUtteranceWithAttributedString:(NSAttributedString *)string NS_AVAILABLE_IOS(10_0);
- (instancetype)initWithString:(NSString *)string;
- (instancetype)initWithAttributedString:(NSAttributedString *)string  

```

You can use __`[AVSpeechSynthesisVoice speechVoices]`__ to print out all supported speech languages:

```
ar-SA  沙特阿拉伯（阿拉伯文）

en-ZA, 南非（英文）

nl-BE, 比利时（荷兰文）

en-AU, 澳大利亚（英文）

th-TH, 泰国（泰文）

de-DE, 德国（德文）

en-US, 美国（英文）

pt-BR, 巴西（葡萄牙文）

pl-PL, 波兰（波兰文）

en-IE, 爱尔兰（英文）

el-GR, 希腊（希腊文）

id-ID, 印度尼西亚（印度尼西亚文）

sv-SE, 瑞典（瑞典文）

tr-TR, 土耳其（土耳其文）

pt-PT, 葡萄牙（葡萄牙文）

ja-JP, 日本（日文）

ko-KR, 南朝鲜（朝鲜文）

hu-HU, 匈牙利（匈牙利文）

cs-CZ, 捷克共和国（捷克文）

da-DK, 丹麦（丹麦文）

es-MX, 墨西哥（西班牙文）

fr-CA, 加拿大（法文）

nl-NL, 荷兰（荷兰文）

fi-FI, 芬兰（芬兰文）

es-ES, 西班牙（西班牙文）

it-IT, 意大利（意大利文）

he-IL, 以色列（希伯莱文，阿拉伯文）

no-NO, 挪威（挪威文）

ro-RO, 罗马尼亚（罗马尼亚文）

zh-HK, 香港（中文）

zh-TW, 台湾（中文）

sk-SK, 斯洛伐克（斯洛伐克文）

zh-CN, 中国（中文）

ru-RU, 俄罗斯（俄文）

en-GB, 英国（英文）

fr-FR, 法国（法文）

hi-IN  印度（印度文）
```

> Summary
To learn __`AVFoundation`__, I started with a simple concept. The only regret is that I'm not sure whether this synthesizer supports custom speech playback. I'll research this further and fill in the related learning content.

__Final demo supporting both iOS and macOS: [Learning-AV-Foundation (Part 1) Chinese Text-to-Speech](https://github.com/sunyazhou13/AVSpeechSynthesizerDemo)__

References:
[AV Foundation Apple Official Documentation](https://developer.apple.com/library/content/documentation/AudioVideo/Conceptual/AVFoundationPG/Articles/00_Introduction.html#//apple_ref/doc/uid/TP40010188)
[AVSpeechSynthesizer and AVSpeechUtterance](http://www.jianshu.com/p/acd57725ba4d)
[AVSpeechSynthesizer详解](http://www.jianshu.com/p/a41cb018f0b5)
[AVFoundation](http://www.jianshu.com/p/cc79c45b4ccf)

### 2. AVAudioPlayer

![A vinyl turntable on a wooden base](/assets/images/20180304AVFoundationCollection/20170317LearningAVFoundationAVAudioPlayer_cover.avif)

Introduction
--
Recently I've been learning `AV Foundation`. I want to record what I've learned and also refer to some blog posts.
The topic of this issue is `AVAudioPlayer`.

Audio Basics
--

> The process of generating an audio file is to __sample__, __quantize__ and __encode__ sound information into a digital signal. __The sounds that the human ear can hear range from a minimum frequency of 20Hz up to a maximum frequency of 20KHz__, so the maximum bandwidth of an audio file format is 20KHz. According to the [Nyquist](https://zh.wikipedia.org/wiki/%E5%A5%88%E5%A5%8E%E6%96%AF%E7%89%B9%E9%A2%91%E7%8E%87) theory, only when the sampling frequency is higher than twice the highest frequency of the sound signal can the sound represented by a digital signal be restored to the original sound, so the sampling rate of audio files is generally __40~50KHz__, for example the most common CD-quality sampling rate is __44.1KHz__. (That's why people generally think CD quality is the best.) The process of sampling and quantizing sound is called [Pulse Code Modulation](https://zh.wikipedia.org/wiki/%E8%84%88%E8%A1%9D%E7%B7%A8%E8%99%9F%E8%AA%BF%E8%AE%8A), or PCM for short. PCM data is the most original audio data and is completely lossless, so although PCM data has excellent sound quality, its size is huge. To solve this problem, a series of audio formats were born one after another. These audio formats compress audio data using different methods, including lossless compression (ALAC, APE, FLAC) and lossy compression (MP3, AAC, OGG, WMA). Source: [iOS Audio Playback (1): Overview](http://msching.github.io/blog/2014/07/07/audio-in-ios/) by [码农人生](http://msching.github.io/)

--

I think the way Cheng Yin handles audio is very clear
He laid out a classic audio playback flow (using MP3 as an example)

1. Read the MP3 file
2. Parse information such as the sampling rate, bitrate and duration, and separate the audio frames in the MP3
3. Decode the separated audio frames to obtain PCM data
4. Apply audio effects to the PCM data (equalizer, reverb, etc., optional)
5. Decode the PCM data into an audio signal
6. Hand the audio signal to the hardware for playback
7. Repeat steps 1-6 until playback completes

In the iOS system, Apple encapsulated the above process and provided interfaces at different levels
![core audio layers](https://developer.apple.com/library/content/documentation/MusicAudio/Conceptual/CoreAudioOverview/Art/core_audio_layers_2x.png)  
> This is the interface hierarchy of CoreAudio  

Below is a functional description of the mid- and high-level interfaces:

* Audio File Services: reads and writes audio data, which can complete step 2 of the playback flow;
* Audio File Stream Services: decodes audio, which can complete step 2 of the playback flow;
* Audio Converter services: converts audio data, which can complete step 3 of the playback flow;
* Audio Processing Graph Services: the audio effects module, which can complete step 4 of the playback flow;
* Audio Unit Services: plays audio data, which can complete steps 5 and 6 of the playback flow;
* Extended Audio File Services: a combination of Audio File Services and Audio   
* Converter services;
* AVAudioPlayer/AVPlayer(AVFoundation): high-level interfaces that can complete the entire audio playback process (including local files and network streams, except step 4);
* Audio Queue Services: high-level interfaces that can record and play, which can complete steps 3, 5 and 6 of the playback flow;
* OpenAL: used for game audio playback, not discussed here

As you can see, Apple provides a very rich set of interfaces that can satisfy all kinds of requirements:  

* If you just want to implement audio playback without any other requirements, AVFoundation will satisfy you well. Its interfaces are simple to use and you don't need to care about the details;

* If your app needs to stream audio and store it at the same time, then AudioFileStreamer plus AudioQueue can help you. You can first download the audio data to the local disk, then while downloading, read the local audio file using interfaces like NSFileHandler and hand it to AudioFileStreamer or AudioFile to parse and separate the audio frames. The separated audio frames can then be sent to AudioQueue for decoding and playback. If it's a local file, you can simply read and parse the file directly. (Both of these are fairly straightforward approaches. This kind of requirement can also be implemented using AVFoundation plus a local server. AVAudioPlayer sends the request to the local server, the local server forwards it, obtains the data, stores it, and passes it on to AVAudioPlayer. Another trickier approach is to first download the audio into a file, and once a certain amount of data has been downloaded, give the file path to AVAudioPlayer for playback. Of course, this approach will have problems after seeking in the audio.)
* If you are developing a professional music player and need to apply audio effects (equalizer, reverb) to the audio, then in addition to reading and parsing data, you also need to use AudioConverter to convert the audio data into PCM data, and then use AudioUnit + AUGraph for audio effects processing and playback (but currently most apps with audio effects develop their own effects modules to process PCM data, because developing this part yourself gives stronger customization and extensibility. After PCM data is processed by the effects processor, it can be played using AudioUnit. Of course, AudioQueue also supports playing PCM data directly.). The diagram below describes the flow of audio playback using AudioFile + AudioConverter + AudioUnit

All of the above content is reproduced from [码农人生](http://msching.github.io/blog/2014/07/07/audio-in-ios/). I hope he doesn't mind. If there are any problems, I'll remove it immediately.

   

A brief introduction to AudioSession before using `AVAudioPlayer`
--
> `AVAudioSession` is responsible for managing the audio session. It is a singleton that acts as an intermediary between the application and the operating system. [AudioSession reference](http://msching.github.io/blog/2014/07/08/audio-in-ios-2/) 

The main functions of `AVAudioSession` include the following:

* How the app uses audio services, such as playback or recording
* Controls and coordinates the app's input/output devices (for example, microphone, headphones, phone speaker, Bluetooth connected external speakers, or AirPlay)
* Coordinates your app's audio playback with the system and the behavior of other apps (for example, it needs to be interrupted when there's a phone call, resumed when the call ends, and whether the song should also be muted when the mute button is pressed, etc.)

![aspg intro](https://developer.apple.com/library/content/documentation/Audio/Conceptual/AudioSessionProgrammingGuide/Art/aspg_intro_2x.png)

How to use `AVAudioPlayer`
--

In my blog I try to use code rather than a thousand words
Before using `AVAudioPlayer`, you need to import `#import <AVFoundation/AVFoundation.h>` in the `AppDelegate`  
and start the audio session

``` objc  

- (BOOL)application:(UIApplication *)application didFinishLaunchingWithOptions:(NSDictionary *)launchOptions {
    
    AVAudioSession *session = [AVAudioSession sharedInstance];
    NSError *error;
    if (![session setCategory:AVAudioSessionCategoryPlayback error:&error]) {
        NSLog(@"Category Error: %@", [error localizedDescription]);
    }
    
    if (![session setActive:YES error:&error]) {
        NSLog(@"Activation Error: %@", [error localizedDescription]);
    }
    
    return YES;
}
```

`AVAudioSession` has been introduced above  

Here let me talk about `AVAudioSessionCategoryPlayback` in `[session setCategory:AVAudioSessionCategoryPlayback error:&error]`

![Audio session categories](/assets/images/20180304AVFoundationCollection/20170317LearningAVFoundationAVAudioPlayer_AVAudioPlayerCategory.avif)

This is a list of the categories; you can take a look

Remember to enable background playback
![Backgounrd Play](/assets/images/20180304AVFoundationCollection/20170317LearningAVFoundationAVAudioPlayer_BackgounrdPlay.avif)  
or modify it in the plist
![Plist Modify](/assets/images/20180304AVFoundationCollection/20170317LearningAVFoundationAVAudioPlayer_PlistModify.avif)  

The code below creates the audio player

``` objc

#import "ViewController.h"
#import <Masonry/Masonry.h>

#import "THControlKnob.h"
#import "THPlayButton.h"
#import <AVFoundation/AVFoundation.h>

@interface ViewController ()

// Three control faders
@property (weak, nonatomic) IBOutlet THOrangeControlKnob *panKnob;
@property (weak, nonatomic) IBOutlet THOrangeControlKnob *volumnKnob;
@property (weak, nonatomic) IBOutlet THGreenControlKnob *rateKnob;
@property (weak, nonatomic) IBOutlet THPlayButton *playButton;

// Music player
@property (nonatomic, strong) AVAudioPlayer *musicPlayer;
@property (nonatomic, getter = isPlaying) BOOL playing; //播放状态

// Unrelated code
@property (weak, nonatomic) IBOutlet UILabel *LeftRightRoundDec;
@property (weak, nonatomic) IBOutlet UILabel *voiceDec;
@property (weak, nonatomic) IBOutlet UILabel *rateDec;
@property (weak, nonatomic) IBOutlet UILabel *trackDescrption;

@end  

```

> Import the classes of several third-party controls for music playback

![Buttons](/assets/images/20180304AVFoundationCollection/20170317LearningAVFoundationAVAudioPlayer_Buttons.avif)

The three knobs above are from the imported open-source library

Next, create the player `AVAudioPlayer`  
Creating it requires an `NSURL` representing the path of the file to be played. Here I simply dragged a song into the bundle from a demo

 
  
``` objc

#pragma mark -
#pragma mark - Creating AVAudioPlayer and controlling playback state
/**
 Creates a music player
 
 @param fileName File name
 @param fileExtension File extension
 @return Player instance
 */
- (AVAudioPlayer *)createPlayForFile:(NSString *)fileName
                       withExtension:(NSString *)fileExtension{
    NSURL *url = [[NSBundle mainBundle] URLForResource:fileName withExtension:fileExtension];
    NSError *error = nil;
    AVAudioPlayer *audioPlayer = [[AVAudioPlayer alloc] initWithContentsOfURL:url error:&error];
    if (audioPlayer) {
        audioPlayer.numberOfLoops = -1; //-1无限循环
        audioPlayer.enableRate = YES; //启动倍速控制
        [audioPlayer prepareToPlay];
    } else {
        NSLog(@"Error creating player: %@",[error localizedDescription]);
    }
    return audioPlayer;
}

```

`numberOfLoops` = -1; means the song loops infinitely. Other constants represent the number of loops.     
`enableRate` indicates whether speed control is enabled, such as 0.5x, 1.0x, or 2.0x. 1.0 means normal speed

Here let me talk about `[audioPlayer prepareToPlay]`
__Calling this function is to obtain the required audio hardware and preload the buffer of the `Audio Queue`.__ Of course, you can skip this method and call `[audioPlayer play]` directly, but __calling the `play` method also implicitly activates it__. Calling `prepareToPlay` is to reduce the latency between the preset loading when creating the player and hearing the sound output.

``` objc

@implementation ViewController

- (instancetype)initWithNibName:(NSString *)nibNameOrNil bundle:(NSBundle *)nibBundleOrNil {
    self = [super initWithNibName:nibNameOrNil bundle:nibBundleOrNil];
    if (self) {
        if (self.musicPlayer == nil) {
            self.musicPlayer = [self createPlayForFile:@"384551_1438267683" withExtension:@"mp3"];
        }
        [self setupNotifications];
    }
    return self;
}

- (void)awakeFromNib{
    [super awakeFromNib];
    if (self.musicPlayer == nil) {
        self.musicPlayer = [self createPlayForFile:@"384551_1438267683" withExtension:@"mp3"];
    }
    [self setupNotifications];
    
}

```

> Call the code that creates the player in `initWithNibName` or `awakeFromNib`  
I'll explain `[self setupNotifications];` later  

First, let me add some common method wrappers, such as __play, pause, stop__
``` objc 

- (void)play {
    if (self.musicPlayer == nil) { return; }
    
    if (!self.playing) {
        NSTimeInterval delayTime = [self.musicPlayer deviceCurrentTime] + 0.01;
        [self.musicPlayer playAtTime:delayTime];
        self.playing = YES;
    }
    
    self.trackDescrption.text = [self.musicPlayer.url absoluteString];
    [self configNowPlayingInfoCenter]; //配置后台播放的页面信息
}
- (void)stop {
    if (self.musicPlayer == nil) { return; }
    if (self.playing) {
        [self.musicPlayer stop];
        self.musicPlayer.currentTime = 0.0f;
        self.playing = NO;
    }
}

- (void)pause {
    if (self.musicPlayer == nil) { return; }
    if (self.playing) {
        [self.musicPlayer pause];
        self.playing = NO;
    }
}

```
Here you can see `[self.musicPlayer deviceCurrentTime] + 0.01` adds a 0.01 delay. This is so that when you build a player later, you might need to stitch clips forward or backward when pausing or switching songs; it's also for using `playAtTime` to play music at a specified position for unexpected pauses or to restore the last playback configuration. Here you can see I wrote a  
`[self configNowPlayingInfoCenter];` to configure the page info for background playback
This is mainly used to show the info on the lock screen when music is playing in the background. See the code below

``` objc
// Sets the song info shown on the lock screen
-(void)configNowPlayingInfoCenter{
    if (NSClassFromString(@"MPNowPlayingInfoCenter")) {
        NSMutableDictionary *dict = [[NSMutableDictionary alloc] init];
        
        // Song title
        [dict setObject:@"歌曲名称" forKey:MPMediaItemPropertyTitle];
        
        // Artist
        [dict setObject:@"演唱者" forKey:MPMediaItemPropertyArtist];
        
        // Album name
        [dict setObject:@"专辑名" forKey:MPMediaItemPropertyAlbumTitle];
        
        // Album artwork
        UIImage *image = [UIImage imageNamed:@"sunyazhou"];
        MPMediaItemArtwork *artwork = [[MPMediaItemArtwork alloc] initWithImage:image];
        [dict setObject:artwork forKey:MPMediaItemPropertyArtwork];
        
        // Music duration
        [dict setObject:@20 forKey:MPMediaItemPropertyPlaybackDuration];
        
        // Current playback time, updated in the timer
       // [dict setObject:[NSNumber numberWithDouble:100.0] forKey:MPNowPlayingInfoPropertyElapsedPlaybackTime];
        
        // Set the music info shown on the lock screen
        [[MPNowPlayingInfoCenter defaultCenter] setNowPlayingInfo:dict];
    }
}

```

If you need to continuously refresh the playback progress bar on the lock screen in a timer, write the following code

``` objc 
// Timer updates progress
- (void)changeProgress:(NSTimer *)sender{
    if(self.player){
        // Current playback time
        NSMutableDictionary *dict = [NSMutableDictionary dictionaryWithDictionary:[[MPNowPlayingInfoCenter defaultCenter] nowPlayingInfo]];
        [dict setObject:[NSNumber numberWithDouble:self.player.currentTime] forKey:MPNowPlayingInfoPropertyElapsedPlaybackTime]; //音乐当前已经过时间
        [[MPNowPlayingInfoCenter defaultCenter] setNowPlayingInfo:dict];
 
    }
}
```

> Reference iOS background running - background music playback 

Below we'll introduce  
`[self setupNotifications];` which registers observers to pause music playback when the audio is unexpectedly interrupted or the headphones are unplugged
Here's the implementation code:

``` objc 
/**
 Notification handling for playback
 */
- (void)setupNotifications {
    NSNotificationCenter *nsnc = [NSNotificationCenter defaultCenter];
    
    // Add notification for unexpected audio interruption
    [nsnc addObserver:self
             selector:@selector(handleInterruption:)
                 name:AVAudioSessionInterruptionNotification
               object:[AVAudioSession sharedInstance]];
    
    // Add route change notification
    [nsnc addObserver:self
             selector:@selector(hanldeRouteChange:)
                 name:AVAudioSessionRouteChangeNotification
               object:[AVAudioSession sharedInstance]];
}

```

*Note: remember to add `[[NSNotificationCenter defaultCenter] removeObserver:self]` in dealloc*

Scenarios where the audio is unexpectedly interrupted include receiving a phone call while listening to music, or holding down the Home button to use Siri

Below is the specific method implementation

``` objc 
/**
 Handles unexpected audio interruption

 @param notification Notification info
 */
- (void)handleInterruption:(NSNotification *)notification {
    NSDictionary *info = notification.userInfo;
    AVAudioSessionInterruptionType type = [info[AVAudioSessionInterruptionTypeKey] unsignedIntegerValue];
    if (type == AVAudioSessionInterruptionTypeBegan) {
        //Handle AVAudioSessionInterruptionTypeBegan
        [self pause];
    } else {
        //Handle AVAudioSessionInterruptionTypeEnded
        AVAudioSessionInterruptionOptions options = [info[AVAudioSessionInterruptionTypeKey] unsignedIntegerValue];
        NSError *error = nil;
        // Activate the audio session and allow external speakers
        [[AVAudioSession sharedInstance] setCategory:AVAudioSessionCategoryPlayback
                                         withOptions:AVAudioSessionCategoryOptionAllowBluetooth error:nil];
        [[AVAudioSession sharedInstance] setActive:YES withOptions:AVAudioSessionSetActiveOptionNotifyOthersOnDeactivation error:&error];
        if (options == AVAudioSessionInterruptionOptionShouldResume) {
            [self play];
        } else {
            [self play];
        }
        
        
        self.playButton.selected = YES;
        
        if (error) {
            NSLog(@"AVAudioSessionInterruptionOptionShouldResume失败:%@",[error localizedDescription]);
        }
    }
}

```

First, about `handleInterruption`: in unexpected interruption cases, such as when I hold down the Home button to use Siri,  
I receive the unexpected interruption notification. When type == `AVAudioSessionInterruptionTypeBegan`, we stop or pause the music playback.
When type != `AVAudioSessionInterruptionTypeBegan`, it must be `AVAudioSessionInterruptionTypeEnded`. At this point, `notification.userInfo` contains an `AVAudioSessionInterruptionOptions` value that indicates whether the audio session has been reactivated and whether playback can resume.

__*Note: I ran into a pitfall here*__ Sometimes when the interruption happens, the audio session can become unresponsive. Later I found that in this case the session needs to be reactivated, as in the following code:
  
``` objc
[[AVAudioSession sharedInstance] setActive:YES withOptions:AVAudioSessionSetActiveOptionNotifyOthersOnDeactivation error:&error];
```
Here `AVAudioSessionSetActiveOptionNotifyOthersOnDeactivation` is used to notify other apps that my session has been activated. Many player developers are not considerate; they never use this method, so every time others finish playing audio, they can't receive the notification that audio can be played again. I suggest everyone be more cooperative and write good code.

Because my external Xiaomi Bluetooth speaker still didn't work well, I finally added `AVAudioSessionCategoryOptionAllowBluetooth` as well  
  
__Activate the audio session and allow external speakers__

``` objc
[[AVAudioSession sharedInstance] setCategory:AVAudioSessionCategoryPlayback withOptions:AVAudioSessionCategoryOptionAllowBluetooth error:nil];

```

Then it worked

Next, let me talk about headphone plugging/unplugging or USB microphone disconnection. Apple has some definitions related to the `Human Interface Guidelines (HIG)`, which suggest that when a hardware headphone is unplugged, you should pause the music, or when the microphone is disconnected, it should be muted. This is to keep the playback content from being heard by others. No matter what Apple's rules are, we have to follow them, otherwise our app will be rejected.

``` objc
- (void)hanldeRouteChange:(NSNotification *)notification {
    NSDictionary *info = notification.userInfo;
    AVAudioSessionRouteChangeReason reason = [info[AVAudioSessionRouteChangeReasonKey] unsignedIntegerValue];
    // The old device is unavailable
    if (reason == AVAudioSessionRouteChangeReasonOldDeviceUnavailable) {
        AVAudioSessionRouteDescription *previousRoute = info[AVAudioSessionRouteChangePreviousRouteKey];
        AVAudioSessionPortDescription *previousOutput = previousRoute.outputs[0];
        NSString *portType = previousOutput.portType;
        if ([portType isEqualToString:AVAudioSessionPortHeadphones]) {
            [self stop];
            self.playButton.selected = NO;
        }
        
    }
    
}
```

This requires using `AVAudioSessionRouteChangeReasonKey` to get the reason for the route change, `AVAudioSessionRouteChangeReason`. There are many reasons

``` objc 
typedef NS_ENUM(NSUInteger, AVAudioSessionRouteChangeReason)
{
	AVAudioSessionRouteChangeReasonUnknown = 0,
	AVAudioSessionRouteChangeReasonNewDeviceAvailable = 1,
	AVAudioSessionRouteChangeReasonOldDeviceUnavailable = 2,
	AVAudioSessionRouteChangeReasonCategoryChange = 3,
	AVAudioSessionRouteChangeReasonOverride = 4,
	AVAudioSessionRouteChangeReasonWakeFromSleep = 6,
	AVAudioSessionRouteChangeReasonNoSuitableRouteForCategory = 7,
	AVAudioSessionRouteChangeReasonRouteConfigurationChange NS_ENUM_AVAILABLE_IOS(7_0) = 8
} NS_AVAILABLE_IOS(6_0);

```
We need `AVAudioSessionRouteChangeReasonOldDeviceUnavailable` to determine whether the old device is unavailable
Get the `AVAudioSessionRouteDescription` description info via `AVAudioSessionRouteChangePreviousRouteKey`  
`previousRoute` then via  
`previousRoute.outputs[0]` to get `AVAudioSessionPortDescription`

Get `NSString *portType = previousOutput.portType`

If `[portType isEqualToString:AVAudioSessionPortHeadphones]`

If it's headphones `AVAudioSessionPortHeadphones`, then pause playback

That's all the code logic for interruption and route changes

Below I'll introduce something fun

![Screenshot of an iPhone music player app](/assets/images/20180304AVFoundationCollection/20170317LearningAVFoundationAVAudioPlayer_demo.avif)

The background info displayed earlier is exactly what's shown in the image above, displayed on the lock screen

But you must be wondering how to implement receiving __previous track, play/pause, next track__ taps on the lock screen

You need to write this in the AppDelegate

``` objc
- (BOOL)application:(UIApplication *)application didFinishLaunchingWithOptions:(NSDictionary *)launchOptions {
    
    AVAudioSession *session = [AVAudioSession sharedInstance];
    NSError *error;
    if (![session setCategory:AVAudioSessionCategoryPlayback error:&error]) {
        NSLog(@"Category Error: %@", [error localizedDescription]);
    }
    
    if (![session setActive:YES error:&error]) {
        NSLog(@"Activation Error: %@", [error localizedDescription]);
    }
    
    [[UIApplication sharedApplication] beginReceivingRemoteControlEvents];
    [self becomeFirstResponder];
    return YES;
}

```

This line of code `[[UIApplication sharedApplication] beginReceivingRemoteControlEvents];`  
as well as calling `[self becomeFirstResponder];` to make the app the first responder. This is written so that the app responds more sensitively to audio playback, background switching, or interruptions.

``` objc 
- (BOOL)canBecomeFirstResponder {
    return YES;
}
```

Then write the following code to handle __previous track, play/pause, next track__ taps on the lock screen

``` objc
- (void)remoteControlReceivedWithEvent:(UIEvent *)event {
    if (event.type == UIEventTypeRemoteControl) {
        switch (event.subtype) {
            case UIEventSubtypeRemoteControlPlay:
                NSLog(@"暂停播放");
                break;
            case UIEventSubtypeRemoteControlPause:
                
                NSLog(@"继续播放");
                break;
            case UIEventSubtypeRemoteControlNextTrack:
                NSLog(@"下一曲");
                break;
            case UIEventSubtypeRemoteControlPreviousTrack:
                NSLog(@"上一曲");
                break;
            default:
                break;
        }
    }
}

```

I'll leave the rest of the logic for you to fill in; I won't cover it here. 

Well, that's all for AVAudioPlayer! If you have any questions, feel free to leave a comment; I can see them all and can also correct my mistakes. I'll fix them promptly.

End

__The final [demo](https://github.com/sunyazhou13/AVAudioPlayerDemo) of the article__

### 3. AVAudioRecorder

![Close-up of a studio condenser microphone](/assets/images/20180304AVFoundationCollection/20170328LearningAVFoundationAVAudioRecorder_cover.avif)

Preface
--

In `AV Foundation`, using the `AVAudioRecorder` class to add audio recording is just as simple as using `AVAudioPlayer`. Both are built on top of the `Audio Queue Server`, and both support the `macOS` and `iOS` platforms. You can record from the built-in microphone, as well as from a digital audio interface or an external USB microphone.

Main topics of this post:
--
    How to create AVAudioRecorder
        1. Audio format
        2. Sample rate
        3. Number of channels
    Create a demo
        1. Configure the audio session
        2. Implement recording
        3. Visualize the sound wave with Audio Metering

Before creating an `AVAudioRecorder`, let's first take a look at its methods and member variables.

``` objc
@property (readonly, getter=isRecording) BOOL recording;//是否正在录音
@property (readonly) NSDictionary<NSString *, id> *settings;//录音配置：采样率、音频格式、通道数...
@property (readonly) NSURL *url;//录音文件存放URL
@property (readonly) NSTimeInterval currentTime;//录音时长
@property (getter=isMeteringEnabled) BOOL meteringEnabled;//是否监控声波
```

Instance methods of `AVAudioRecorder`:

``` objc
- (BOOL)prepareToRecord;//为录音准备缓冲区
- (BOOL)record;//录音开始，暂停后调用会恢复录音
- (BOOL)recordAtTime:(NSTimeInterval)time;//在指定时间后开始录音
- (BOOL)recordForDuration:(NSTimeInterval) duration;//按指定时长录音
- (BOOL)recordAtTime:(NSTimeInterval)time 
         forDuration:(NSTimeInterval)duration;//上面2个的合体
- (void)pause; //暂停录音
- (void)stop; //停止录音
- (BOOL)deleteRecording;//删除录音，必须先停止录音再删除
```

Delegate methods of `AVAudioRecorder`:

``` objc
//Called when recording finishes
- (void)audioRecorderDidFinishRecording:(AVAudioRecorder *)recorder 
                           successfully:(BOOL)flag;
//Called when a recording encoding error occurs
- (void)audioRecorderEncodeErrorDidOccur:(AVAudioRecorder *)recorder 
                                   error:(NSError *)error;
```

How to create an `AVAudioRecorder`
--

Here are the parameters required to create an `AVAudioRecorder` object:

* The path URL on the local disk where the audio stream is written during recording
* `settings` recording configuration: a dictionary of key-value parameters such as sample rate, audio format, number of channels, etc.
* An `NSError` pointer for error reporting

Like this:

``` objc
/**
 Create a recorder
 */
- (void)createRecorder {
    NSString *directory = NSTemporaryDirectory();
    NSString *filePath = [directory stringByAppendingPathComponent:@"voice1.m4a"];
    NSURL *url = [NSURL fileURLWithPath:filePath];
    
    NSDictionary *setting = @{AVFormatIDKey : @(kAudioFormatMPEG4AAC),
                              AVSampleRateKey: @22050.0f,
                              AVNumberOfChannelsKey: @1};
    NSError *error;
    self.recorder = [[AVAudioRecorder alloc] initWithURL:url
                                                settings:setting
                                                   error:&error];
    if (self.recorder) {
        [self.recorder prepareToRecord];
    } else {
        NSLog(@"Recorder Create Error: %@", [error localizedDescription]);
    }
}
```

Here it is recommended to call the `[self.recorder prepareToRecord]` method to pre-configure the recording instance, similar to creating an `AVAudioPlayer` in the [previous chapter](https://www.sunyazhou.com/2017/03/LearningAVFoundationAVAudioPlayer/). Both are necessary steps to run the low-level `Audio Queue` initialization. This `prepareToRecord` method also creates a file at the location specified by the given URL parameter, which reduces the latency when recording starts.

Audio Format
--
The `AVFormatIDKey` key specifies the recording format. Besides `kAudioFormatMPEG4AAC`, the following formats are also available:

``` objc
CF_ENUM(AudioFormatID)
{
    kAudioFormatLinearPCM               = 'lpcm',
    kAudioFormatAC3                     = 'ac-3',
    kAudioFormat60958AC3                = 'cac3',
    kAudioFormatAppleIMA4               = 'ima4',
    kAudioFormatMPEG4AAC                = 'aac ',
    kAudioFormatMPEG4CELP               = 'celp',
    kAudioFormatMPEG4HVXC               = 'hvxc',
    kAudioFormatMPEG4TwinVQ             = 'twvq',
    kAudioFormatMACE3                   = 'MAC3',
    kAudioFormatMACE6                   = 'MAC6',
    kAudioFormatULaw                    = 'ulaw',
    kAudioFormatALaw                    = 'alaw',
    kAudioFormatQDesign                 = 'QDMC',
    kAudioFormatQDesign2                = 'QDM2',
    kAudioFormatQUALCOMM                = 'Qclp',
    kAudioFormatMPEGLayer1              = '.mp1',
    kAudioFormatMPEGLayer2              = '.mp2',
    kAudioFormatMPEGLayer3              = '.mp3',
    kAudioFormatTimeCode                = 'time',
    kAudioFormatMIDIStream              = 'midi',
    kAudioFormatParameterValueStream    = 'apvs',
    kAudioFormatAppleLossless           = 'alac',
    kAudioFormatMPEG4AAC_HE             = 'aach',
    kAudioFormatMPEG4AAC_LD             = 'aacl',
    kAudioFormatMPEG4AAC_ELD            = 'aace',
    kAudioFormatMPEG4AAC_ELD_SBR        = 'aacf',
    kAudioFormatMPEG4AAC_ELD_V2         = 'aacg',    
    kAudioFormatMPEG4AAC_HE_V2          = 'aacp',
    kAudioFormatMPEG4AAC_Spatial        = 'aacs',
    kAudioFormatAMR                     = 'samr',
    kAudioFormatAMR_WB                  = 'sawb',
    kAudioFormatAudible                 = 'AUDB',
    kAudioFormatiLBC                    = 'ilbc',
    kAudioFormatDVIIntelIMA             = 0x6D730011,
    kAudioFormatMicrosoftGSM            = 0x6D730031,
    kAudioFormatAES3                    = 'aes3',
    kAudioFormatEnhancedAC3             = 'ec-3'
};

```
Here `kAudioFormatLinearPCM` writes the uncompressed audio stream to the file. This is the raw data, offering the highest fidelity but also the largest file size. Choosing formats like ACC`kAudioFormatMPEG4AAC` or AppleIMA4`kAudioFormatAppleLossless` will significantly reduce the file size while still maintaining audio quality.
> *Note:*
> *The specified audio format must match the file type of the URL you write to. If you record a xxx.wav file, it must follow the Waveform Audio File Format (WAVE) requirements, i.e., little-endian LinearPCM. If the value specified for `AVFormatIDKey` is not `kAudioFormatLinearPCM`, an error will occur. NSError will return an error like the following:*
> *The operation couldn't be completed. (OSStatus error 1718449215.)*

Sample Rate
--

In the code above, `AVSampleRateKey` is used to define the sample rate of the recorder. **The sample rate defines the number of samples taken per second of the input analog audio signal.** Using a **low sample rate**, such as 8kHz, results in a coarse, AM radio-like recording quality, though the file size is smaller; using a **44.1kHz sample rate (CD-quality sample rate)** yields very high quality content, but the file is larger. There are no strict rules about which sample rate to use, but developers should try to stick to **standard sample rates, such as 8000Hz, 16000Hz (16kHz), 22050Hz (22.05kHz), or 44100Hz (44.1kHz), and of course 48000Hz and 96000Hz** (kHz stands for kilohertz). Sample rates above 48000 or 96000 are meaningless to the human ear. Ultimately, it's our ears that do the judging. (The [previous chapter](https://www.sunyazhou.com/2017/03/LearningAVFoundationAVAudioPlayer/) mentioned that **the audible frequency range of the human ear starts from a low of 20Hz up to a high of 20kHz**, so recording is best done at 2x that frequency.)

Number of Channels
--

`AVNumberOfChannelsKey` is used to define the number of channels for the recorded audio content. **Setting the default value 1 means recording in mono**, **while setting 2 means recording in stereo**. Unless you are recording with external hardware, you should generally create mono recordings. The number of channels here refers to the number of inputs on the recording device, which can be understood as the built-in microphone or an external microphone, such as the one on an Apple headset.

> The above covers the basic concepts of `AVAudioRecorder`. `AVAudioRecorder` supports **unlimited recording duration**, and you can also start recording **from a specific point in the future** or **record for a specified duration**.

Network Streaming
--

The `AVAudioPlayer` audio player can only play local files and loads all audio data at once. But what if we sometimes need to download while listening?
`AVAudioPlayer` does not support playing network streaming audio in this form. To play such network streams, we need to use the audio queue service `Audio Queue Services` from the `AudioToolbox` framework.

__The audio queue service consists of 3 parts:__
> * 3 buffers
> * 1 buffer queue
> * 1 callback1. Below is how the audio queue service works for recording:**

![Queue Service Record](/assets/images/20180304AVFoundationCollection/20170328LearningAVFoundationAVAudioRecorder_QueueServiceRecord.avif)

**2. Below is how the audio queue service works for playback:**

![Audio Queue Services architecture diagram](/assets/images/20180304AVFoundationCollection/20170328LearningAVFoundationAVAudioRecorder_QueueServicePlay.avif)

Of course, we don't need to implement this ourselves in C functions. There's an open-source library [FreeStreamer](https://github.com/sunyazhou13/FreeStreamer).

Using FreeStreamer

``` objc 
#import <FreeStreamer/FreeStreamer.h>

- (void)viewDidLoad {
    [super viewDidLoad];
    [self initAudioStream];
    //Play network streaming audio
    [self.audioStream play];
}
/* Initialize the network streaming object */
- (void)initAudioStream{
    NSString *urlStr = @"http://sc1.111ttt.com/2016/1/02/24/195242042236.mp3";
    NSURL *url = [NSURL URLWithString:urlStr];
    //Create an FSAudioStream object
    self.audioStream = [[FSAudioStream alloc] initWithUrl:url];
    //Set the playback error callback block
    self.audioStream.onFailure = ^(FSAudioStreamError error, NSString *description){
          NSLog(@"播放过程中发生错误，错误信息：%@",description);
    };
    //Set the completion callback block
    self.audioStream.onCompletion = ^(){
          NSLog(@"播放完成!");
    };
    [self.audioStream setVolume:0.5];//Set the volume
}
```
That's drifting a bit off topic. Let's get back to the main subject. This chapter won't include this in the demo, I hope you'll understand.

Now let's write an `AVAudioRecorder` demo to implement the above features
==

Configuring the Audio Session
--

First, create an AVAudioRecorderDemo project for the iOS platform — I'm sure everyone is very familiar with this.

In `AppDelegate`, import `#import <AVFoundation/AVFoundation.h>` and add the following configuration code:

``` objc
- (BOOL)application:(UIApplication *)application didFinishLaunchingWithOptions:(NSDictionary *)launchOptions {
    
    AVAudioSession *session = [AVAudioSession sharedInstance];
    NSError *error;
    if (![session setCategory:AVAudioSessionCategoryPlayAndRecord error:&error]) {
        NSLog(@"Category Error: %@",[error localizedDescription]);
    }
    
    //Activate the session
    if (![session setActive:YES error:&error]) {
        NSLog(@"Activation Error: %@",[error localizedDescription]);
    }
    
    return YES;
}
```

This `AVAudioSessionCategoryPlayAndRecord` is one of those categories described in the [previous chapter](https://www.sunyazhou.com/2017/03/LearningAVFoundationAVAudioPlayer/). We need the **record + play** functionality.

Next, configure the permission information in the plist file. You can refer to the article [Access privacy-sensitive data](https://www.sunyazhou.com/2017/03/AccessPrivacySensitive/) and fill in the required access permission information.

![Adding a user-defined build setting in Xcode](/assets/images/20180304AVFoundationCollection/20170328LearningAVFoundationAVAudioRecorder_FillInfo.avif)

Then choose SourceCode
![Code snippet setting the audio file path](/assets/images/20180304AVFoundationCollection/20170328LearningAVFoundationAVAudioRecorder_SourceCode.avif)

And fill in:

``` xml
<!-- 🎤 Microphone -->
<key>NSMicrophoneUsageDescription</key>
<string>$(PRODUCT_NAME) microphone use</string>
```
All the above is for local authorization access. Remember that if the authorization is denied on the first attempt, the user must manually go to General - Settings to configure it, otherwise it will never work. If you don't add this local authorization, the app will crash.

Recording Implementation
--

First, let's wrap a class called `BDRecoder`. This class is responsible for all audio recording, pausing, saving recorded files, etc., and exposes callbacks via blocks. `BDRecoder.h` looks like this. In the future, when refining it, we could add a delegate to handle logic such as unexpected interruptions during recording or route switching.

``` objc
//
//  BDRecorder.h
//  AVAudioRecorderDemo
//
//  Created by sunyazhou on 2017/3/29.
//  Copyright © 2017 Baidu, Inc. All rights reserved.
//

#import <Foundation/Foundation.h>
#import <AVFoundation/AVFoundation.h>

@class MemoModel;
//Callback when recording stops
typedef void (^BDRecordingStopCompletionHanlder)(BOOL);
//Callback when saving the recording finishes
typedef void (^BDRecordingSaveCompletionHanlder)(BOOL, id);

@interface BDRecorder : NSObject

/**
 * Get the current recording time externally
 * hours:minutes:seconds  Of course, microseconds and milliseconds can be added later, just a format string like 00:03:02
 */
@property (nonatomic, readonly) NSString *formattedCurrentTime;

- (BOOL)record; //开始录音

- (void)pause;  //暂停录音

- (void)stopWithCompletionHandler:(BDRecordingStopCompletionHanlder)handler;

- (void)saveRecordingWithName:(NSString *)name
            completionHandler:(BDRecordingSaveCompletionHanlder)handler;

/**
 Playback of the recorded file
 
 @param memo the memo model of the file currently being played
 @return whether playback started successfully
 */
- (BOOL)playbackURL:(MemoModel *)memo;
@end

```

`BDRecoder.m`

``` objc
//
//  BDRecorder.m
//  AVAudioRecorderDemo
//
//  Created by sunyazhou on 2017/3/29.
//  Copyright © 2017 Baidu, Inc. All rights reserved.
//

#import "BDRecorder.h"

#import "MemoModel.h"

@interface BDRecorder () <AVAudioRecorderDelegate>

@property (nonatomic, strong) AVAudioPlayer *player;
@property (nonatomic, strong) AVAudioRecorder *recorder;
@property (nonatomic, strong) BDRecordingStopCompletionHanlder completionHandler;

@end

@implementation BDRecorder

- (instancetype)init {
    self = [super init];
    if (self) {
        NSString *temDir = NSTemporaryDirectory();
        NSString *filePath = [temDir stringByAppendingPathComponent:@"test1.caf"];
        NSURL *fileURL = [NSURL fileURLWithPath:filePath];
        
        NSDictionary *setting = @{AVFormatIDKey: @(kAudioFormatAppleIMA4),
                                  AVSampleRateKey: @44100.0f,
                                  AVNumberOfChannelsKey: @1,
                                  AVEncoderBitDepthHintKey: @16,
                                  AVEncoderAudioQualityKey: @(AVAudioQualityMedium)
                                  };
        NSError *error;
        self.recorder = [[AVAudioRecorder alloc] initWithURL:fileURL settings:setting error:&error];
        if (self.recorder) {
            self.recorder.delegate = self;
            [self.recorder prepareToRecord];
        } else {
            NSLog(@"Create Recorder Error: %@",[error localizedDescription]);
        } 
    }
    return self;
}

- (BOOL)record {
    return [self.recorder record];
}

- (void)pause {
    [self.recorder pause];
}

- (void)stopWithCompletionHandler:(BDRecordingStopCompletionHanlder)handler {
    self.completionHandler = handler;
    [self.recorder stop];
}

- (void)saveRecordingWithName:(NSString *)name
            completionHandler:(BDRecordingSaveCompletionHanlder)handler {
    NSTimeInterval timestamp = [NSDate timeIntervalSinceReferenceDate];
    NSString *filename = [NSString stringWithFormat:@"%@-%f.caf", name, timestamp];
    NSString *docDir = [self documentsDirectory];
    NSString *destPath = [docDir stringByAppendingPathComponent:filename];
    NSURL *srcURL = self.recorder.url;
    NSURL *destURL = [NSURL fileURLWithPath:destPath];
    NSError *error;
    BOOL success = [[NSFileManager defaultManager] copyItemAtURL:srcURL toURL:destURL error:&error];
    if (success) {
        MemoModel *model = [MemoModel memoWithTitle:name url:destURL];
        handler(YES, model);
    }
    
    
}

- (NSString *)documentsDirectory {
    NSArray *paths = NSSearchPathForDirectoriesInDomains(NSDocumentDirectory, NSUserDomainMask, YES);
    return [paths objectAtIndex:0];
}

- (void)audioRecorderDidFinishRecording:(AVAudioRecorder *)recorder
                           successfully:(BOOL)flag {
    if (self.completionHandler) { self.completionHandler(flag); }
}

@end

```
Here, `self.completionHandler` temporarily stores the block when `stopWithCompletionHandler` is called externally, so that we can notify the outside when recording finishes, allowing a UIAlertView to be shown for saving, etc.

When recording stops and the recording enters the naming stage, let the outside call `saveRecordingWithName:completionHandler` with the file name. We then get the URL from `self.recorder.url` and copy it to the documents directory with the given name.

Next we need to implement `playbackURL:`, which takes a `MemoModel` parameter.
This `MemoModel` is a model object holding the file name, url, etc.

``` objc
#import <Foundation/Foundation.h>

@interface MemoModel : NSObject <NSCopying>
@property (copy, nonatomic, readonly) NSString *title;
@property (strong, nonatomic, readonly) NSURL *url;
@property (copy, nonatomic, readonly) NSString *dateString;
@property (copy, nonatomic, readonly) NSString *timeString;

+ (instancetype)memoWithTitle:(NSString *)title url:(NSURL *)url;

- (BOOL)deleteMemo;
@end
//For the concrete implementation, please refer to my final demo
```

To implement the playback part we need to create a player. Here we simply create an `AVAudioPlayer`.

``` objc 
/**
 Playback of the recorded file
 
 @param memo the memo model of the file currently being played
 @return whether playback started successfully
 */
- (BOOL)playbackURL:(MemoModel *)memo {
    [self.player stop];
    self.player = [[AVAudioPlayer alloc] initWithContentsOfURL:memo.url error:nil];
    if (self.player) {
        [self.player prepareToPlay];
        return YES;
    }
    return NO;
}
```

Here we pass `memo.url` to the current player for playback. This is a simple implementation; if you need something more complex, please refer to the `AVAudioPlayer` chapter I explained previously.

Finally, let's add the code for the time display part.

``` objc 
/**
 * Get the current recording time externally
 * hours:minutes:seconds  Of course, microseconds and milliseconds can be added later, just a format string like 00:03:02
 */
@property (nonatomic, readonly) NSString *formattedCurrentTime;

```

Here we need to override the `formattedCurrentTime` getter to obtain a time format such as 00:00:00.

``` objc
/**
 Return the current recording time formatted as HH:mm:ss
 
 @return the assembled string
 */
- (NSString *)formattedCurrentTime {
    NSUInteger time = (NSUInteger)self.recorder.currentTime;
    NSInteger hours = (time / 3600);
    NSInteger minutes = (time / 60) % 60;
    NSInteger seconds = time % 60;
    
    NSString *format = @"%02i:%02i:%02i";
    return [NSString stringWithFormat:format, hours, minutes, seconds];
}
```
That roughly covers the process of wrapping `BDRecorder`.

Below is the UI setup for `ViewController`. After setting up the time format, we need to create a timer in `ViewController` to update the recording time on the UI, because `self.recorder.currentTime` is a read-only property and provides no setter, so we can't observe the recorder's property changes via KVO.

Here's the code:

``` objc
//
//  ViewController.m
//  AVAudioRecorderDemo
//
//  Created by sunyazhou on 2017/3/28.
//  Copyright © 2017 Baidu, Inc. All rights reserved.
//

#import "ViewController.h"

#import <Masonry/Masonry.h>
#import <AVFoundation/AVFoundation.h>

#import "BDRecorder.h"
#import "LevelMeterView.h"
#import "MemoModel.h"
#import "MemoCell.h"
#import "LevelPair.h"

#define MEMOS_ARCHIVE    @"memos.archive"

@interface ViewController () <UITableViewDelegate, UITableViewDataSource>

@property (nonatomic, strong) NSMutableArray <MemoModel *>*memos;
@property (nonatomic, strong) BDRecorder *recorder;

@property (nonatomic, strong) NSTimer *timer;
@property (nonatomic, strong) CADisplayLink *levelTimer;

@property (weak, nonatomic) IBOutlet UIView *containerView;
@property (weak, nonatomic) IBOutlet UIButton *recordButton;
@property (weak, nonatomic) IBOutlet UIButton *stopButton;
@property (weak, nonatomic) IBOutlet UILabel *timeLabel;
@property (weak, nonatomic) IBOutlet LevelMeterView *levelMeterView;
@property (weak, nonatomic) IBOutlet UITableView *tableview;

@end

@implementation ViewController

- (void)viewDidLoad {
    [super viewDidLoad];
    
    self.recorder = [[BDRecorder alloc] init];
    self.memos = [NSMutableArray array];
    self.stopButton.enabled = NO;
    
    UIImage *recordImage = [[UIImage imageNamed:@"record"] imageWithRenderingMode:UIImageRenderingModeAlwaysOriginal];
    UIImage *pauseImage = [[UIImage imageNamed:@"pause"] imageWithRenderingMode:UIImageRenderingModeAlwaysOriginal];
    UIImage *stopImage = [[UIImage imageNamed:@"stop"] imageWithRenderingMode:UIImageRenderingModeAlwaysOriginal];
    [self.recordButton setImage:recordImage forState:UIControlStateNormal];
    [self.recordButton setImage:pauseImage forState:UIControlStateSelected];
    [self.stopButton setImage:stopImage forState:UIControlStateNormal];
    
    NSData *data = [NSData dataWithContentsOfURL:[self archiveURL]];
    if (!data) {
        _memos = [NSMutableArray array];
    } else {
        _memos = [NSKeyedUnarchiver unarchiveObjectWithData:data];
    }
    
    
    [self.tableview registerNib:[UINib nibWithNibName:@"MemoCell" bundle:[NSBundle mainBundle]] forCellReuseIdentifier:@"MemoCell"];
    
    
    [self layoutSubveiws];
}

- (void)layoutSubveiws{
    [self.containerView mas_makeConstraints:^(MASConstraintMaker *make) {
        make.top.equalTo(self.view.mas_top).offset(30);
        make.left.equalTo(self.view.mas_left).offset(20);
        make.right.equalTo(self.view.mas_right).offset(-20);
        make.centerX.equalTo(self.view.mas_centerX);
        make.bottom.equalTo(self.tableview.mas_top).offset(-50);
    }];
    
    [self.tableview mas_makeConstraints:^(MASConstraintMaker *make) {
        make.left.right.bottom.equalTo(self.view);
        make.top.equalTo(self.view.mas_top).offset(200);
    }];
    
    
    [self.timeLabel mas_makeConstraints:^(MASConstraintMaker *make) {
        make.top.left.right.equalTo(self.containerView);
        make.centerX.equalTo(self.containerView.mas_centerX);
        make.height.equalTo(@25);
    }];
    
    [self.recordButton mas_makeConstraints:^(MASConstraintMaker *make) {
        make.left.equalTo(self.containerView.mas_left);
        make.bottom.equalTo(self.containerView.mas_bottom);
        make.width.height.equalTo(@71);
    }];
    
    [self.stopButton mas_makeConstraints:^(MASConstraintMaker *make) {
        make.right.equalTo(self.containerView.mas_right);
        make.bottom.equalTo(self.containerView.mas_bottom);
        make.width.height.equalTo(@71);
    }];
    
    [self.levelMeterView mas_makeConstraints:^(MASConstraintMaker *make) {
        make.left.right.equalTo(self.view);
        make.height.equalTo(@30);
        make.bottom.equalTo(self.tableview.mas_top);
    }];
}

- (void)startTimer {
    [self.timer invalidate];
    self.timer = [NSTimer timerWithTimeInterval:0.5
                                         target:self
                                       selector:@selector(updateTimeDisplay)
                                       userInfo:nil
                                        repeats:YES];
    [[NSRunLoop mainRunLoop] addTimer:self.timer forMode:NSRunLoopCommonModes];
}

- (void)stopTimer {
    [self.timer invalidate];
    self.timer = nil;
}

- (void)updateTimeDisplay {
    self.timeLabel.text = self.recorder.formattedCurrentTime;
}

- (void)startMeterTimer {
    [self.levelTimer invalidate];
    self.levelTimer = [CADisplayLink displayLinkWithTarget:self selector:@selector(updateMeter)];
//    if ([self.levelTimer respondsToSelector:@selector(setPreferredFramesPerSecond:)]) {
//        self.levelTimer.preferredFramesPerSecond = 5;
//    } else {
    self.levelTimer.frameInterval = 5;
//    }
    [self.levelTimer addToRunLoop:[NSRunLoop currentRunLoop]
                          forMode:NSRunLoopCommonModes];
    
}

- (void)stopMeterTimer {
    [self.levelTimer invalidate];
    self.levelTimer = nil;
    [self.levelMeterView resetLevelMeter];
}

- (void)updateMeter {
    LevelPair *levels = [self.recorder levels];
    self.levelMeterView.level = levels.level;
    self.levelMeterView.peakLevel = levels.peakLevel;
    [self.levelMeterView setNeedsDisplay];
    
}

#pragma mark -
#pragma mark - UITableViewDelegate
- (NSInteger)tableView:(UITableView *)tableView numberOfRowsInSection:(NSInteger)section {
    return self.memos.count;
}

- (UITableViewCell *)tableView:(UITableView *)tableView cellForRowAtIndexPath:(NSIndexPath *)indexPath {
    MemoCell *cell = [tableView dequeueReusableCellWithIdentifier:@"MemoCell"];
    cell.model = self.memos[indexPath.row];
    return cell;
}

- (void)tableView:(UITableView *)tableView didSelectRowAtIndexPath:(NSIndexPath *)indexPath{
    MemoModel *model = self.memos[indexPath.row];
    [self.recorder playbackURL:model];
}

- (BOOL)tableView:(UITableView *)tableView canEditRowAtIndexPath:(NSIndexPath *)indexPath {
    return YES;
}

- (void)tableView:(UITableView *)tableView commitEditingStyle:(UITableViewCellEditingStyle)editingStyle forRowAtIndexPath:(NSIndexPath *)indexPath {
    if (editingStyle == UITableViewCellEditingStyleDelete) {
        MemoModel *memo = self.memos[indexPath.row];
        [memo deleteMemo];
        [self.memos removeObjectAtIndex:indexPath.row];
        [self saveMemos];
        [tableView deleteRowsAtIndexPaths:@[indexPath] withRowAnimation:UITableViewRowAnimationAutomatic];
    }
}

- (CGFloat)tableView:(UITableView *)tableView heightForRowAtIndexPath:(NSIndexPath *)indexPath {
    return 80;
}
#pragma mark - event response 所有触发的事件响应 按钮、通知、分段控件等
- (IBAction)record:(UIButton *)sender {
    self.stopButton.enabled = YES;
    if ([sender isSelected]) {
        [self stopMeterTimer];
        [self stopTimer];
        [self.recorder pause];
    } else {
        [self startMeterTimer];
        [self startTimer];
        [self.recorder record];
    }
    [sender setSelected:![sender isSelected]];
}

- (IBAction)stopRecording:(UIButton *)sender {
    [self stopMeterTimer];
    self.recordButton.selected = NO;
    self.stopButton.enabled = NO;
    [self.recorder stopWithCompletionHandler:^(BOOL result) {
        double delayInSeconds = 0.01;
        dispatch_time_t popTime = dispatch_time(DISPATCH_TIME_NOW, (int64_t) (delayInSeconds * NSEC_PER_SEC));
        dispatch_after(popTime, dispatch_get_main_queue(), ^{
            [self showSaveDialog];
        });
    }];
}

- (void)showSaveDialog {
    UIAlertController *alertController = [UIAlertController alertControllerWithTitle:@"保存录音" message:@"输入名称" preferredStyle:UIAlertControllerStyleAlert];
    [alertController addTextFieldWithConfigurationHandler:^(UITextField * _Nonnull textField) {
       textField.placeholder = @"我的录音";
    }];
    UIAlertAction *cancelAction = [UIAlertAction actionWithTitle:@"Cancel" style:UIAlertActionStyleCancel handler:nil];
    UIAlertAction *okAction = [UIAlertAction actionWithTitle:@"OK" style:UIAlertActionStyleDefault handler:^(UIAlertAction * _Nonnull action) {
        NSString *filename = [alertController.textFields.firstObject text];
        [self.recorder saveRecordingWithName:filename completionHandler:^(BOOL success, id object) {
            if (success) {
                [self.memos insertObject:object atIndex:0];
                [self saveMemos];
                [self.tableview reloadData];
            } else {
                NSLog(@"Error saving file: %@", [object localizedDescription]);
            }
        }];
    }];
    [alertController addAction:cancelAction];
    [alertController addAction:okAction];
    
    [self presentViewController:alertController animated:YES completion:nil];
}

#pragma mark - Memo Archiving
//Save the memo model, here simply stored via archiving

- (void)saveMemos {
    NSData *fileData = [NSKeyedArchiver archivedDataWithRootObject:self.memos];
    [fileData writeToURL:[self archiveURL] atomically:YES];
}

//The path where the archive is stored
- (NSURL *)archiveURL {
    NSArray *paths = NSSearchPathForDirectoriesInDomains(NSDocumentDirectory, NSUserDomainMask, YES);
    NSString *docsDir = [paths objectAtIndex:0];
    NSString *archivePath = [docsDir stringByAppendingPathComponent:MEMOS_ARCHIVE];
    return [NSURL fileURLWithPath:archivePath];
}

- (void)didReceiveMemoryWarning {
    [super didReceiveMemoryWarning];
    // Dispose of any resources that can be recreated.
}

@end

```

The code is a bit long, so let me briefly explain it. You can refer to the final demo.

``` objc 
@property (nonatomic, strong) NSMutableArray <MemoModel *>*memos;
@property (nonatomic, strong) BDRecorder *recorder;

```
Declare an array to hold the model objects to be played, including name, file URL, date, etc.

``` objc
@property (nonatomic, strong) NSTimer *timer;
@property (nonatomic, strong) CADisplayLink *levelTimer;
```

One timer is used to refresh the recording time.
`levelTimer` is used to refresh the waveform display, also known as `Audio Metering`, to meter the audio.

In `BDRecorder`, we added:

``` objc
- (LevelPair *)levels {
    [self.recorder updateMeters];
    float avgPower = [self.recorder averagePowerForChannel:0];
    float peakPower = [self.recorder peakPowerForChannel:0];
    float linearLevel = [self.meterTable valueForPower:avgPower];
    float linearPeak = [self.meterTable valueForPower:peakPower];
    return [LevelPair levelsWithLevel:linearLevel peakLevel:linearPeak];
}
```
These two methods
       1. averagePowerForChannel retrieves the average trough value
       2. peakPowerForChannel retrieves the peak value
Both methods return a floating-point value representing the sound level in decibels (dB). The range of this value is `0dB(fullscale) ~ -160dB`, where 0dB is the maximum and -160dB is the minimum.

**Enabling audio metering (need to enable it in `BDRecorder`, as shown below) brings some extra overhead, but I think it's worth it, since showing visual effects is what matters most.
If `meteringEnabled` is enabled, the audio recorder will compute decibel values for the captured audio samples.**

**How to enable Audio Metering:**

``` objc
self.recorder.meteringEnabled = YES;
```

Before updating, we call the following code:

``` objc 
- (LevelPair *)levels {
    [self.recorder updateMeters];
    ...
}
```

Each time before reading values, you need to call `[self.recorder updateMeters]` to get the latest values; otherwise the values may not be accurate enough.

Then, using the `valueForPower:` method declared by the `MeterTable` class, we convert the two thresholds above into linear values.

**That is, the decibel values are converted from the logarithmic range of `-160 ~ 0` to a linear range of 0 to 1.**

``` objc 
//
//  MeterTable.m
//  AVAudioRecorderDemo
//
//  Created by sunyazhou on 2017/4/5.
//  Copyright © 2017 Baidu, Inc. All rights reserved.
//

#import "MeterTable.h"

#define MIN_DB -60.0f
#define TABLE_SIZE 300

@implementation MeterTable {
    float _scaleFactor;
    NSMutableArray *_meterTable;
}

- (id)init {
    self = [super init];
    if (self) {
        float dbResolution = MIN_DB / (TABLE_SIZE - 1);
        
        _meterTable = [NSMutableArray arrayWithCapacity:TABLE_SIZE];
        _scaleFactor = 1.0f / dbResolution;
        
        float minAmp = dbToAmp(MIN_DB);
        float ampRange = 1.0 - minAmp;
        float invAmpRange = 1.0 / ampRange;
        
        for (int i = 0; i < TABLE_SIZE; i++) {
            float decibels = i * dbResolution;
            float amp = dbToAmp(decibels);
            float adjAmp = (amp - minAmp) * invAmpRange;
            _meterTable[i] = @(adjAmp);
        }
    }
    return self;
}

float dbToAmp(float dB) {
    return powf(10.0f, 0.05f * dB);
}

- (float)valueForPower:(float)power {
    if (power < MIN_DB) {
        return 0.0f;
    } else if (power >= 0.0f) {
        return 1.0f;
    } else {
        int index = (int) (power * _scaleFactor);
        return [_meterTable[index] floatValue];
    }
}

@end

```

> **This class creates an array `_meterTable` that stores the conversion results from the decibel values before calculation to those resolved at a certain decibel resolution. The resolution used here is `-0.2dB`. The resolution level can be modified via the two macros `MIN_DB` and `TABLE_SIZE`. Each decibel value is converted to a linear-range value by calling `dbToAmp:`, placing it within the range `0(-60dB) ~ 1()`. These range values then form a parallel curve, computed with square root and stored in an internal lookup table. Later, if needed externally, you can retrieve it by calling `valueForPower:`.**

Then it is saved to an instance of `LevelPair` and returned. This instance is very simple — it stores two values, one `level` and one `peakLevel`.

``` objc 
@interface LevelPair : NSObject
@property (nonatomic, readonly) float level;
@property (nonatomic, readonly) float peakLevel;

+ (instancetype)levelsWithLevel:(float)level peakLevel:(float)peakLevel;

- (instancetype)initWithLevel:(float)level peakLevel:(float)peakLevel;

@end
```

In `ViewController`, the related UI is displayed:

``` objc
- (void)startTimer {
    [self.timer invalidate];
    self.timer = [NSTimer timerWithTimeInterval:0.5
                                         target:self
                                       selector:@selector(updateTimeDisplay)
                                       userInfo:nil
                                        repeats:YES];
    [[NSRunLoop mainRunLoop] addTimer:self.timer forMode:NSRunLoopCommonModes];
}

- (void)stopTimer {
    [self.timer invalidate];
    self.timer = nil;
}

- (void)updateTimeDisplay {
    self.timeLabel.text = self.recorder.formattedCurrentTime;
}

- (void)startMeterTimer {
    [self.levelTimer invalidate];
    self.levelTimer = [CADisplayLink displayLinkWithTarget:self selector:@selector(updateMeter)];
//    if ([self.levelTimer respondsToSelector:@selector(setPreferredFramesPerSecond:)]) {
//        self.levelTimer.preferredFramesPerSecond = 5;
//    } else {
    self.levelTimer.frameInterval = 5;
//    }
    [self.levelTimer addToRunLoop:[NSRunLoop currentRunLoop]
                          forMode:NSRunLoopCommonModes];
    
}

- (void)stopMeterTimer {
    [self.levelTimer invalidate];
    self.levelTimer = nil;
    [self.levelMeterView resetLevelMeter];
}

- (void)updateMeter {
    LevelPair *levels = [self.recorder levels];
    self.levelMeterView.level = levels.level;
    self.levelMeterView.peakLevel = levels.peakLevel;
    [self.levelMeterView setNeedsDisplay];
    
}

```
This handles the timers.

Event handling:

``` objc
#pragma mark - event response 所有触发的事件响应 按钮、通知、分段控件等
- (IBAction)record:(UIButton *)sender {
    self.stopButton.enabled = YES;
    if ([sender isSelected]) {
        [self stopMeterTimer];
        [self stopTimer];
        [self.recorder pause];
    } else {
        [self startMeterTimer];
        [self startTimer];
        [self.recorder record];
    }
    [sender setSelected:![sender isSelected]];
}

- (IBAction)stopRecording:(UIButton *)sender {
    [self stopMeterTimer];
    self.recordButton.selected = NO;
    self.stopButton.enabled = NO;
    [self.recorder stopWithCompletionHandler:^(BOOL result) {
        double delayInSeconds = 0.01;
        dispatch_time_t popTime = dispatch_time(DISPATCH_TIME_NOW, (int64_t) (delayInSeconds * NSEC_PER_SEC));
        dispatch_after(popTime, dispatch_get_main_queue(), ^{
            [self showSaveDialog];
        });
    }];
}

```

Here the data is saved using archiving.

`BDRecorder` doesn't handle unexpected interruptions, such as external microphones or unexpected incoming calls. If you need to handle these, you can declare a few delegates in `BDRecorder` to listen to the audio session notifications. Since this is for learning purposes, I'll stop here. If there's strong demand, I'll follow up and make it open source.

Many people struggle with how to draw a better waveform. I used the demo from the book's author to implement the waveform rendering view.

``` objc 
#import "LevelMeterView.h"

#import "LevelMeterColorThreshold.h"

@interface LevelMeterView ()

@property (nonatomic) NSUInteger ledCount;
@property (strong, nonatomic) UIColor *ledBackgroundColor;
@property (strong, nonatomic) UIColor *ledBorderColor;
@property (nonatomic, strong) NSArray *colorThresholds;

@end

@implementation LevelMeterView

- (id)initWithFrame:(CGRect)frame {
    self = [super initWithFrame:frame];
    if (self) {
        [self setupView];
    }
    return self;
}

- (id)initWithCoder:(NSCoder *)coder {
    self = [super initWithCoder:coder];
    if (self) {
        [self setupView];
    }
    return self;
}

- (void)setupView {
    
    self.backgroundColor = [UIColor clearColor];
    
    _ledCount = 20;
    
    _ledBackgroundColor = [UIColor colorWithWhite:0.0f alpha:0.35f];
    _ledBorderColor = [UIColor blackColor];
    
    UIColor *greenColor = [UIColor colorWithRed:0.458 green:1.000 blue:0.396 alpha:1.000];
    UIColor *yellowColor = [UIColor colorWithRed:1.000 green:0.930 blue:0.315 alpha:1.000];
    UIColor *redColor = [UIColor colorWithRed:1.000 green:0.325 blue:0.329 alpha:1.000];
    
    _colorThresholds = @[[LevelMeterColorThreshold colorThresholdWithMaxValue:0.5 color:greenColor name:@"green"],
                         [LevelMeterColorThreshold colorThresholdWithMaxValue:0.8 color:yellowColor name:@"yellow"],
                         [LevelMeterColorThreshold colorThresholdWithMaxValue:1.0 color:redColor name:@"red"]];
}

- (void)drawRect:(CGRect)rect {
    
    CGContextRef context = UIGraphicsGetCurrentContext();
    
    CGContextTranslateCTM(context, 0, CGRectGetHeight(self.bounds));
    CGContextRotateCTM(context, (CGFloat) -M_PI_2);
    CGRect bounds = CGRectMake(0., 0., [self bounds].size.height, [self bounds].size.width);
    
    
    CGFloat lightMinValue = 0.0f;
    
    NSInteger peakLED = -1;
    
    if (self.peakLevel > 0.0f) {
        peakLED = self.peakLevel * self.ledCount;
        if (peakLED >= self.ledCount) {
            peakLED = self.ledCount - 1;
        }
    }
    
    for (int ledIndex = 0; ledIndex < self.ledCount; ledIndex++) {
        
        UIColor *ledColor = [self.colorThresholds[0] color];
        
        CGFloat ledMaxValue = (CGFloat) (ledIndex + 1) / self.ledCount;
        
        for (int colorIndex = 0; colorIndex < self.colorThresholds.count - 1; colorIndex++) {
            LevelMeterColorThreshold *currThreshold = self.colorThresholds[colorIndex];
            LevelMeterColorThreshold *nextThreshold = self.colorThresholds[colorIndex + 1];
            if (currThreshold.maxValue <= ledMaxValue) {
                ledColor = nextThreshold.color;
            }
        }
        
        CGFloat height = CGRectGetHeight(bounds);
        CGFloat width = CGRectGetWidth(bounds);
        
        CGRect ledRect = CGRectMake(0.0f, height * ((CGFloat) ledIndex / self.ledCount), width, height * (1.0f / self.ledCount));
        
        // Fill background color
        CGContextSetFillColorWithColor(context, self.ledBackgroundColor.CGColor);
        CGContextFillRect(context, ledRect);
        
        // Draw Light
        CGFloat lightIntensity;
        if (ledIndex == peakLED) {
            lightIntensity = 1.0f;
        } else {
            lightIntensity = clamp((self.level - lightMinValue) / (ledMaxValue - lightMinValue));
        }
        
        UIColor *fillColor = nil;
        if (lightIntensity == 1.0f) {
            fillColor = ledColor;
        } else if (lightIntensity > 0.0f) {
            CGColorRef color = CGColorCreateCopyWithAlpha([ledColor CGColor], lightIntensity);
            fillColor = [UIColor colorWithCGColor:color];
            CGColorRelease(color);
        }
        
        CGContextSetFillColorWithColor(context, fillColor.CGColor);
        UIBezierPath *fillPath = [UIBezierPath bezierPathWithRoundedRect:ledRect cornerRadius:2.0f];
        CGContextAddPath(context, fillPath.CGPath);
        
        // Stroke border
        CGContextSetStrokeColorWithColor(context, self.ledBorderColor.CGColor);
        UIBezierPath *strokePath = [UIBezierPath bezierPathWithRoundedRect:CGRectInset(ledRect, 0.5, 0.5) cornerRadius:2.0f];
        CGContextAddPath(context, strokePath.CGPath);
        
        CGContextDrawPath(context, kCGPathFillStroke);
        
        lightMinValue = ledMaxValue;
    }
}

CGFloat clamp(CGFloat intensity) {
    if (intensity < 0.0f) {
        return 0.0f;
    } else if (intensity >= 1.0) {
        return 1.0f;
    } else {
        return intensity;
    }
}

- (void)resetLevelMeter {
    self.level = 0.0f;
    self.peakLevel = 0.0f;
    [self setNeedsDisplay];
}

@end
```
Here we've given the thresholds for level and peak. There are many open-source views from third parties you can research on your own. It's quite simple — it's just the process of quantifying the relevant thresholds.

Summary
--
The learning of `AVAudioRecorder` is now fairly complete. I'll keep recording my learning notes and technical knowledge as I go.

![Final Demo](/assets/images/20180304AVFoundationCollection/20170328LearningAVFoundationAVAudioRecorder_FinalDemo.avif)

__Final [Demo](https://github.com/sunyazhou13/AVAudioRecorderDemo)__

Your corrections are welcome. End of article.

### 4. AVAsset Metadata (Basics)

![An app detail page in the App Store](/assets/images/20180304AVFoundationCollection/20170616LearningAVFoundationAVAssetBasic_AlbumDetail.avif)

This chapter covers `AVAsset` metadata (which can be simply understood as the model information of an audio format such as mp3: title: xxxx, artist: Andy Lau, album: Love You for Ten Thousand Years... and the sources of such data). In this sense, the field information is a property of `AVAsset`. `AV Foundation` handles the metadata of various audio formats through the `AVAsset` wrapper, __such as extracting the cover artwork from an mp3 file__. Here's what this chapter covers:

#### __Understanding Assets__
##### __Creating Assets__
  * iOS Asset Library
  * iOS iPod Library
  * macOS iTunes Library

##### __Asynchronous Loading__
##### __Media Metadata__
  * Metadata Formats
     1. QuickTime
     2. MPEG-4 Audio and Video (mp4)
     3. MP3

##### __Working with Metadata__
  * Querying Metadata
  * Using `AVMetadataItem`

##### __Creating the MetaManager Demo__
  * MediaItem (acts as the Model)
  * MediaItem Implementation
  * Data Converters (model to AVMetadataItem || AVMetadataItem to model)
  * DefaultMetadata Default Conversion
  * Converting Artwork (the album cover or artwork image)
  * Converting Comments
  * Converting Track Data (track)
  * Converting Album Data
  * Converting Genre Data (genre, e.g. blue blues, classic classical, pop pop, 126 kinds in total...)
  * Completing the final demo

##### __Saving Metadata__
---

##### __Understanding the `AVAsset` Asset__
`AVAsset` is an immutable abstract class that defines the mixed presentation of media assets. It contains the audio/video **tracks**, **formats**, **duration**, as well as **metadata NSData** (binary bytes).

`AVAsset` abstracts away two concerns of media assets:

* Provides an abstraction layer over the basic media formats
* Removes the need to handle content retrieval differently depending on the format

This means that whether you're dealing with `Quick Time` movies, `MPEG-4` video, or `MP3` audio, the framework provides a unified interface — we only need to understand the concept of an asset. The purpose of this is to __give developers a unified way to handle content in different formats, without the headache of dealing with the detail differences of multiple encoders and container formats__. Of course, this additional information can still be obtained through other means. `AVAsset` also hides the asset's location (GPS) information; when dealing with a media object, you initialize it via a URL. The URL can be one inside a Bundle, a local file system URL in the sandbox, a URL obtained from the iPod library, or a URL of an audio or video stream on a remote server.

`AVAsset` is a loosely coupled wrapper that lets the framework handle the heavy lifting, so we can easily retrieve or load media without worrying about the file location. Since we don't have to deal with complex issues like file format and file location, `AVAsset` provides developers a simple, unified way to work with `timed media`.

`AVAsset` is not itself a media asset. Think of it as a container class that carries `timed media`. It has many media components that describe its own metadata. `AVAssetTrack` is the unified media type that actually stores the media assets, and a corresponding model is built for each asset. The most common forms of `AVAssetTrack` are audio and video streams, but it can also represent media types such as __text__, __subtitles__, __closed captions__, and more. The following diagram illustrates `AVAsset` and `AVAssetTrack`:

![AV Asset Track](/assets/images/20180304AVFoundationCollection/20170616LearningAVFoundationAVAssetBasic_AVAssetTrack.avif)

Here's _**`AVAsset.tracks`**_:

``` objc 
@property (nonatomic, readonly) NSArray<AVAssetTrack *> *tracks;

```

Asset tracks can be accessed through the `tracks` property. This property returns an NSArray whose elements are all the tracks contained in the asset. In addition, `AVAsset` can also find the corresponding track by identifier, media type, or media characteristics. This makes it easy to retrieve the set of tracks we need in more advanced processing later.

##### __Creating Assets__

When creating an `AVAsset` object for an existing media asset, you do it by initializing it with a URL. Generally it's a local file URL, but it can also be a remote resource URL.

``` objc
    NSURL *assetURL = //....
    AVAsset *asset = [AVAsset assetWithURL: assetURL];
```

> ....

`AVAsset` is an abstract class and cannot be instantiated directly. When you create an instance using the `assetWithURL:` method, you're actually creating `AVURLAsset`, a subclass of `AVAsset`. Sometimes you'll use this class directly, because it allows you to fine-tune how the asset is created by passing a dictionary of options. For example, when creating an asset for use in audio or video editing scenarios, you might want to pass a dictionary of options telling the program to provide more precise duration and timing information, such as:

``` objc

    NSURL *assetURL = //....
    NSDictionary *options = @{AVURLAssetPreferPreciseDurationAndTimingKey:@YES};
    AVAsset *asset = [AVAsset assetWithURL: assetURL];
    
```

> ...

What's passed here means you're willing to accept a slightly longer load time in exchange for more precise duration and timing information. There are many common places where developers want to create asset objects. On iOS devices, we want to access video files in the user's photo library, or songs in the iPod library. On a Mac, we want to find media items in the user's iTunes library. With these helper frameworks in iOS and macOS, we can use the media assets mentioned above. Here are some examples of the frameworks to use.

##### iOS Assets Library

Audio and video captured on iOS through the camera, or via the front and rear cameras, are stored in the user's photo library. The Assets Library framework provided by iOS enables reading and writing from the photo library. The following example creates an AVAsset from a video in the user's library:

``` objc
ALAssetsLibrary *library = [[ALAssetsLibrary alloc] init];
    [library enumerateGroupsWithTypes:ALAssetsGroupSavedPhotos usingBlock:^(ALAssetsGroup *group, BOOL *stop) {
        //Filter down to only videos
        [group setAssetsFilter:[ALAssetsFilter allVideos]];
        
        //Grab the first video returned
        [group enumerateAssetsAtIndexes:[NSIndexSet indexSetWithIndex:0] options:0 usingBlock:^(ALAsset *result, NSUInteger index, BOOL *stop) {
            if (result) {
                id representation = [result defaultRepresentation];
                NSURL *url = [representation url];
                AVAsset *asset = [AVAsset assetWithURL:url];
                //Create the asset and call other APIs
            }
        }];
        
    } failureBlock:^(NSError *error) {
        NSLog(@"%@", [error localizedDescription]);
    }];
```

Above is how to get video assets stored in the photo album (this approach was deprecated after iOS 10.10). We grab the first video from the filtered results; every entry in the library is modeled as an `ALAsset` object. Selecting `ALAsset` as the default representation returns an `ALAssetRepresentation` object, which provides a URL suitable for creating an `AVAsset`.

##### iOS iPod Library

A common place to get media is the user's iPod library. The `MediaPlayer` framework provides APIs for querying and retrieving items in the iPod library. When you find the item you want, you can get a stored URL and use it to initialize an asset, as in the following example:

``` objc
    //Artist
    MPMediaPropertyPredicate *artistPredicate = [MPMediaPropertyPredicate predicateWithValue:@"刘德华" forProperty:MPMediaItemPropertyArtist];
    //Album
    MPMediaPropertyPredicate *albumPredicate = [MPMediaPropertyPredicate predicateWithValue:@"真永远" forProperty:MPMediaItemPropertyAlbumTitle];
    //Song title
    MPMediaPropertyPredicate *songPredicate = [MPMediaPropertyPredicate predicateWithValue:@"爱你一万年" forProperty:MPMediaItemPropertyTitle];
    //Query
    MPMediaQuery *query = [[MPMediaQuery alloc] init];
    [query addFilterPredicate:artistPredicate];
    [query addFilterPredicate:albumPredicate];
    [query addFilterPredicate:songPredicate];
    
    NSArray *result = [query items];
    if (result.count > 0) {
        MPMediaItem *item = result[0];
        NSURL *assetURL = [item valueForProperty:MPMediaItemPropertyAssetURL];
        AVAsset *asset = [AVAsset assetWithURL:assetURL];
        // Asset info
    }
```

The `MediaPlayer` framework provides a class called `MPMediaPropertyPredicate` that helps users build the query statements used to find specific content in the iPod library.
The example above looks up the song `爱你一万年` in `刘德华`'s `真永远` (the "True Eternity" album). After the query completes, it returns the media item's asset URL property (`MPMediaItemPropertyAssetURL`), which is then used to create the `AVAsset`.

##### macOS iTunes Library

On macOS (formerly OS X), iTunes is the user's media hub. To identify assets in the library, we usually parse the iTunes Music Library.xml file in the iTunes music directory to get the relevant data. However, after Mac OS X 10.8 Mountain Lion, there's a simpler way — the `iTunesLibrary` framework.

``` objc 
ITLibrary *library = [ITLibrary libraryWithAPIVersion:@"1.0" error:nil];
    NSArray *items = library.allMediaItems;
    
    NSString *query = @"artist.name == '刘德华'"
                      "album.title == '真永远'"
                      "title == '爱你一万年'";
    NSPredicate *predicate = [NSPredicate predicateWithFormat:query];
    
    NSArray *songs = [items filteredArrayUsingPredicate:predicate];
    if (songs.count > 0) {
        ITLibMediaItem *item = songs[0];
        AVAsset *asset = [AVAsset assetWithURL:item.location];
        // asset info
    }
    
```

The `iTunesLibrary` framework doesn't provide concrete query APIs like the `MediaPlayer` framework does. However, developers can use the standard Cocoa `NSPredicate` (predicate) class to build complex queries. After filtering out the desired set of media items, you can use the `location` property of `ITLibMediaItem` to get a URL and create an `AVAsset`.

##### Asynchronous Loading

`AVAsset` has a variety of useful methods and properties that provide information about the asset, such as duration, creation date, metadata, and more.
`AVAsset` also includes methods for retrieving and using collections of tracks. One important point, though: when an asset is created, it's just handling the underlying file; `AVAsset` uses a lazy-loading approach to speed up creating assets quickly and loading them immediately.
__*Note that `AVAsset` property access is synchronous — if the property you're requesting hasn't been preloaded, the program will block until it responds.*__ This isn't a great approach. For example, `avasset.duration` can be a time-consuming operation: if you use an MP3 file without the `TLEN` tag set in the header (a tag that defines the duration value), the entire audio track needs to be parsed to accurately determine its duration. If you do such access on the main thread, it blocks the main thread until the operation completes; the app may stutter, causing the system watchdog to step in and terminate it. To solve this problem, we should query asset properties asynchronously.

``` objc
- (AVKeyValueStatus)statusOfValueForKey:(NSString *)key error:(NSError * _Nullable *)outError;

- (void)loadValuesAsynchronouslyForKeys:(NSArray<NSString *> *)keys completionHandler:(void (^)(void))handler;

```

You can use the `statusOfValueForKey:error:` method to query the status of a given property; it returns an `AVKeyValueStatus` enum value.

``` objc
typedef enum AVKeyValueStatus : NSInteger {
    AVKeyValueStatusUnknown,
    AVKeyValueStatusLoading,
    AVKeyValueStatusLoaded,
    AVKeyValueStatusFailed,
    AVKeyValueStatusCancelled
} AVKeyValueStatus;
```

It represents the current status of the requested property. If the status is not `AVKeyValueStatusLoaded`, it means accessing this property could cause the program to stall. To load a given property asynchronously, use the `loadValuesAsynchronouslyForKeys:completionHandler:` method; the `keys` parameter is an array of one or more `asset property names`, plus a callback that's invoked when the asset is in a responsive state.

``` objc
	NSURL *assetURL = [[NSBundle mainBundle] URLForResource:@"384551_1438267683" withExtension:@"mov"];
    AVAsset *asset = [AVAsset assetWithURL:assetURL];
    //Asynchronously load the tracks property
    NSArray *keys = @[@"tracks"];
    [asset loadValuesAsynchronouslyForKeys:keys completionHandler:^{
        //Query the status of the tracks property
        NSError *error = nil;
        AVKeyValueStatus status = [asset statusOfValueForKey:@"tracks" error:&error];
        switch (status) {
            case AVKeyValueStatusLoaded:
                //Continue with the follow-up logic
                break;
            case AVKeyValueStatusFailed:
                //There's an error
                break;
            case AVKeyValueStatusCancelled:
                //Handle unexpected cancellation and similar cases
                break;
            
            default:
                break;
        }
    }];

```

Here we create an AVAsset from a `QuickTime` movie in the bundle and asynchronously load its `tracks` property. Inside the `completionHandler` block, we want to get the status of the requested property by calling the asset's `statusOfValueForKey:error:` method; the NSError is used to determine whether the asset contains error information. _*Note: the `completionHandler:` block may be called on any queue — before updating the UI, you must switch back to the main queue, or you'll get burned!!!*_

> _*Note: the demo above loads a single tracks property, but you can actually request multiple properties in one call. If you request multiple properties, keep the following two points in mind:*_
> (1) Each call to `loadValuesAsynchronouslyForKeys:completionHandler:` invokes the `completionHandler` block only once; the number of callback invocations is not determined by the number of keys passed to the method.
> (2) You need to call `statusOfValueForKey:error:` for each requested property; you can't assume all properties return the same status value.

##### __Media Metadata__

When building a media application, it's very important to understand how the media is organized. Simply showing a list of file names might be acceptable when there aren't many files, but it becomes a real pain when you need to display large batches of files. What we really need is _a way to describe the media so that users can easily find, identify, and organize it._ The main media formats we work with in `AV Foundation` (*.mp4, *.mp3, *.mov, *.mkv...) can all embed metadata that describes their content. Since each media format describes its content differently, devising a universal strategy for parsing files in various media formats requires some understanding of the underlying technologies. However, `AV Foundation` makes this easy, because it lets developers ignore most format-specific details; for handling media metadata, `AV Foundation` provides a unified approach.

##### Metadata Formats

Although there are many media formats, the ones we mainly encounter in the Apple environment are four: `QuickTime (mov)`, `MPEG-4 video (mp4 and m4v)`, `MPEG-4 audio (m4a)`, and `MPEG-Layer III audio (mp3)`. Even though `AV Foundation` uses a single interface to process the metadata embedded in these files, it's still valuable to understand how and where metadata is stored for these different asset types. This is just an overview, but it's essential groundwork for any deeper study.

1. __QuickTime__
	`QuickTime` is a cross-platform media architecture developed by Apple, part of which is the Quick File Format specification that defines the internal structure of .mov files. `QuickTime` files are made up of data structures called `atom`s. The general rule is:
	an `atom` either contains data describing one aspect of the media asset, or nests other `atom`s — but never both. Sometimes Apple's own method implementations may violate this rule. `atom`s are combined into a complex tree structure that describes the layout, audio sample formats, video frame information, and even the metadata to present (author, copyright, etc.) in detail.

	![Cartoon image of Astro Boy](/assets/images/20180304AVFoundationCollection/20170616LearningAVFoundationAVAssetBasic_atom.avif)
	*To help myself remember `atom`, I jokingly call it `Astro Boy` haha — though it has nothing to do with Astro Boy at all.*

	A good way to learn about `QuickTime` is to open a .mov file in a hex editor. (Common hex editors include Hex Fiend or Synalyze It! Pro.) A typical hex tool will show the raw data of a real `QuickTime` file, but the structure and the relationships between `atom`s aren't very intuitive. Apple provides a tool called `Atom Inspector`. It displays the atom structure in an `NSOutlineView` (a tree UI control similar to UITableView), so the atom's tree structure is clearly visible. The tool also includes a small hex viewer where you can inspect the __actual byte layout__.

	![Atom Inspector](/assets/images/20180304AVFoundationCollection/20170616LearningAVFoundationAVAssetBasic_AtomInspector.avif)

	Download: [Atom Inspector — click here](http://adcdownload.apple.com/QuickTime/atom_inspector/atom_inspector.dmg) It seems you need to log in with a developer account.
	Download center: [Apple official software download center](https://developer.apple.com/download/more/) It seems you need to log in with a developer account.

	The following figure shows the atom format:
	![Quick Time Atom Structure New](/assets/images/20180304AVFoundationCollection/20170616LearningAVFoundationAVAssetBasic_QuickTimeAtomStructureNew.avif)

	__A `QuickTime` file contains at least three top-level `atom`s__

	* __`fypy`__ describes the file type and compatibility types
	* __`mdat`__ contains the actual audio and video media
	* __`moov` atom (moo-vee)__ gives a complete description of every detail of the media asset, including the original binary data

	The following figure shows the atoms from a mov file I actually tested:
	![Quick Time Atom Structure Real](/assets/images/20180304AVFoundationCollection/20170616LearningAVFoundationAVAssetBasic_QuickTimeAtomStructureReal.avif)

	When working with QuickTime movies, you'll encounter two types of metadata. Standard `QuickTime` metadata, written by tools like `Final Cut Pro X`, lives in /moov/meta/plist, and almost all of its keys have the com.apple.quicktime prefix. Other types of data are considered `QuickTime` user data and are stored in /moov/udta/. `QuickTime` user data can contain the standard data players need to look up, e.g. the song's artist or copyright information, and can also contain any other information useful to an application. Both types of metadata are readable and writable in `AV Foundation`.
	For more `QuickTime` details, see the official [Quick Time Format Specification](https://developer.apple.com/library/content/documentation/QuickTime/QTFF/QTFFPreface/qtffPreface.html) documentation (400+ pages).
	Mastering the core knowledge of the moov atom is important and helps us better understand how `AV Foundation` uses this data.

2. __MPEG-4 (MP4) Audio and Video__

	MPEG-4 Part 14 is the specification that defines the MP4 file format. `MP4` is derived directly from the `QuickTime` file format, so the `MP4` file format is very similar to the `QuickTime` file structure. In fact, a tool that can parse one file type will often work with the other. `MP4` files are also composed of data structures called `atom`s. Technically, the `MPEG-4` specification calls them `boxes`, but since most of it comes from `QuickTime`, everyone still calls them `atom`s.
	![mp4Atom Book](/assets/images/20180304AVFoundationCollection/20170616LearningAVFoundationAVAssetBasic_mp4AtomBook.avif)

	![mp4Atom](/assets/images/20180304AVFoundationCollection/20170616LearningAVFoundationAVAssetBasic_mp4Atom.avif)

	The metadata of `MPEG-4` files is stored in /moov/udat/meta/ilst. There's no standard for the keys used in the `atom`s; everyone follows the keys defined in Apple's unpublished iTunes metadata specification by convention. Although it was never formally released, the documentation for the iTunes metadata format has long been widely known online (I've always wondered — does that count as a release or not? If it was released, why is it still described as unpublished? If it wasn't released, how did it become so well known?). You can refer to the mp4v2 library documentation for more mp4 details.

	`mp4` is the standard extension for MPEG-4 media, e.g. `.m4v`, `.m4a`, `.m4p`, `.m4b`. These variants all use the `MPEG-4` container format, and some also include additional extensions.
	You only need to remember a few points:
	* __`M4V`__ files are `MPEG-4` video format with Apple's __`FairPlay`__ encryption and __`AC3-audio`__ extensions
	* __`MP4`__ without `FairPlay` encryption and the `AC3-audio` extension is just `M4V` with a different extension name
	* __`M4A`__ is specifically for audio; this extension is used to signal that the file only contains audio assets
	* __`M4P`__ is Apple's old iTunes format, using its `FairPlay` extension
	* __`M4B`__ is used for audiobooks, containing chapter tags and bookmarking so readers can return to a specific position and resume (like an audio novel)

3. __MP3__

	`MP3` files differ significantly from `MPEG-4 (.mp4)` and `QuickTime (.mov)`: `MP3` doesn't use a container format; it uses __encoded audio data__, and the beginning of the file usually contains an optional block of metadata structures. `mp3` files use a format called ID3v2 to store descriptive information about the audio content, including the artist, performer, album, and genre.
	`ID3` data is quite simple. The first 10 bytes of an `mp3` file carry the embedded metadata; those 10 bytes define the header of the `ID3` block. The first three of the 10 bytes are always '49 44 33' (ID3), indicating an `ID3v2 tag`; the next two bytes define the major version — `2`, `3`, `4` — and the revision number. The remaining bytes define a set of flags and the size of the ID3 block.
	![ID3 header structure table with version, revision, flags and size](/assets/images/20180304AVFoundationCollection/20170616LearningAVFoundationAVAssetBasic_ID3Header.avif)

	The rest of the data in the `ID3` block is made up of frames — key-value pairs describing different metadata. Each frame has a __10-byte header with the actual tag name__, followed by 4 bytes indicating the size, then 2 more bytes defining option flags.

	 id3 | version (2 bytes) | revision (remaining bytes) | flag (2 bytes) | size (4 bytes) |

	The remaining bytes of the frame contain the actual metadata value. If the value is a text type, the first byte of the tag contains the actual metadata value. If the value is a text type, the first byte of the tag is used to define the encoding type, e.g. Ox00 represents `ISO-8859-1`, and other encoding types are also supported. The ID3 structure is shown in the figure below.
	__`AV Foundation` supports reading all versions of `ID3v2` tags, but not writing. The MP3 format is subject to patent restrictions, so `AV Foundation` cannot support encoding MP3 or ID3 data.__ However, I recently heard that the German MP3 patent institute said the patents are going to be revoked, because the `AAC` format will deliver better results compared to MP3. Let's see whether future Apple API changes add support for modifying MP3 data.

	![Diagram of the ID3v2 structure in an MP3 file](/assets/images/20180304AVFoundationCollection/20170616LearningAVFoundationAVAssetBasic_ID3Structure.avif)

> `AV Foundation` supports reading all `ID3v2` tag formats, but `ID3v2` deserves an asterisk. The layout of `ID3v2.2` differs from that of `ID3v2.3` and later versions. Note that some tags consist of 3 characters instead of 4; for example, a song's comment info is stored in the COM frame when the tag is `ID3v2.2`, but when the same song uses an `ID3v2.3` tag or newer, the song's comment info is stored in the COMM frame. The character constants defined by the framework only apply to `ID3v2.3` and later; in the upcoming demo we'll show through code how to remain forward-compatible with `ID3v2.2`.

##### __Using Metadata__

`AVAsset` and `AVAssetTrack` can query metadata.

* `AVAsset` is used in most cases
* `AVAssetTrack` gets track-level metadata

The interfaces for reading specific asset metadata can access the metadata in `QuickTime`, `MPEG-4 atom`, and `ID3` frames through the methods provided by the `AVMetadataItem` class.
`AVAsset` and `AVAssetTrack` provide two methods for retrieving related metadata, each with its own scope of use. Before understanding the scope, you first need to know what __key space__ means. `AV Foundation` uses the __key space__ as a way to group related keys together, enabling filtering of collections of `AVMetadataItem` instances. Each asset contains at least two key spaces from which metadata can be retrieved.
![Metadata key space table for iTunes, QuickTime and ID3](/assets/images/20180304AVFoundationCollection/20170616LearningAVFoundationAVAssetBasic_keyspace.avif)

The `Common` key space defines keys supported by all media types, including common elements such as title, artist, and artwork information. This provides a degree of metadata standardization across all supported media formats. We can query the `commonMetadata` property of an asset or track from the `Common` key space to get metadata; this property returns an array containing all available metadata.

To access metadata for a specific format, call the `metadataForFormat:` method on the asset or track. This method returns an array containing all the relevant metadata information. `AVMetadataFormat.h` provides string constants for the different metadata formats. Since metadata in different formats can lead to mismatched key-value types, we can use `availableMetadataFormats` (a property of AVAsset) to get the information. Like this:

``` objc

	NSURL *url = [NSURL fileURLWithPath:@"xxx.mp4"];//give a path
    //Create the asset
    AVAset *asset = [AVAsset assetWithURL:url];
    NSArray *keys = @[@"availableMetadataFormats"];
    [asset loadValuesAsynchronouslyForKeys:keys completionHandler:^{
        NSMutableArray *metadata = [NSMutableArray array];
        for (NSString *format in asset.availableMetadataFormats){
            [metadata addObjectsFromArray:[asset metadataForFormat:format]];
        }
        
        //Process the metadata (AVMetadataItems)
    }];

```

##### __Finding Metadata__

When we get an array containing metadata items (the `metadata (AVMetadataItems)` mentioned above), we usually iterate through it to extract the data values. The metadata (AVAsset) provides a way to iterate over AVMetadataItems. For example, say we want the performer and album metadata of an M4A audio file. Like this:

``` objc

	NSArray *metaData = //AVMetadataItems array
    NSString *keySpace = AVMetadataKeySpaceiTunes;
    NSString *artistKey= AVMetadataiTunesMetadataKeyArtist;
    NSString *albumKey = AVMetadataiTunesMetadataKeyAlbum;
    
    NSArray *artistMetadata = [AVMetadataItem metadataItemsFromArray:metaData withKey:artistKey keySpace:keySpace];
    NSArray *albumMetadata = [AVMetadataItem  metadataItemsFromArray:metaData withKey:albumKey keySpace:keySpace];
    
    AVMetadataItem *artistItem, *albumItem;
    
    if (artistMetadata.count > 0) {
        artistItem = artistMetadata[0];
    }
    
    if (albumMetadata.count > 0) {
        albumItem = albumMetadata[0];
    }

```

Here we use the following method to get the standard objects matching the key and keySpace; normally this array contains only one instance.

``` objc
+ (NSArray<AVMetadataItem *> *)metadataItemsFromArray:(NSArray<AVMetadataItem *> *)metadataItems withKey:(id)key keySpace:(AVMetadataKeySpace)keySpace;
```

##### Using AVMetadataItem

You can think of `AVMetadataItem` as a dictionary (key: value) type dedicated to metadata. The only difference is that its key can be a number (NSNumber), and it provides conversions to string (`stringValue`), `numberValue`, and `dataValue`.

For example: if the output key is 145238391... I think you'd have no idea what that means.

To solve this problem, we need to create a category extension for `AVMetadataItem` that converts such semantically unclear integer keys into readable string keys. Here's the code:

``` objc
#import "AVMetadataItem+Additions.h"

@implementation AVMetadataItem (Additions)

- (NSString *)keyString {
    if ([self.key isKindOfClass:[NSString class]]) {                        // 1
        return (NSString *)self.key;
    }
    else if ([self.key isKindOfClass:[NSNumber class]]) {

        UInt32 keyValue = [(NSNumber *) self.key unsignedIntValue];         // 2
        
        // Most, but not all, keys are 4 characters ID3v2.2 keys are
        // only be 3 characters long.  Adjust the length if necessary.
        
        size_t length = sizeof(UInt32);                                     // 3
        if ((keyValue >> 24) == 0) --length;
        if ((keyValue >> 16) == 0) --length;
        if ((keyValue >> 8) == 0) --length;
        if ((keyValue >> 0) == 0) --length;
        
        long address = (unsigned long)&keyValue;
        address += (sizeof(UInt32) - length);

        // keys are stored in big-endian format, swap
        keyValue = CFSwapInt32BigToHost(keyValue);                          // 4

        char cstring[length];                                               // 5
        strncpy(cstring, (char *) address, length);
        cstring[length] = '\0';

        // Replace '©' with '@' to match constants in AVMetadataFormat.h
        if (cstring[0] == '\xA9') {                                         // 6
            cstring[0] = '@';
        }

        return [NSString stringWithCString:(char *) cstring                 // 7
                                  encoding:NSUTF8StringEncoding];

    }
    else {
        return @"<<unknown>>";
    }
}

@end

```

That's it for the basics. In the next post, I'll write a demo showing how the different metadata formats can be parsed in a unified way.

End of article

### 5. AVAsset Metadata (Advanced)

![Audio Artwork](/assets/images/20180304AVFoundationCollection/20170807LearningAVFoundationAVAssetSenior_AudioArtwork.avif)

Here's the diagram first.

![metadata](/assets/images/20180304AVFoundationCollection/20170807LearningAVFoundationAVAssetSenior_metadata.avif)

In this post, **we'll learn how to parse most multimedia file formats with one set of code and turn them into a common model — a normalized metadata key-value space.**

#### Contents

Structure diagram
![Meta Data Model](/assets/images/20180304AVFoundationCollection/20170807LearningAVFoundationAVAssetSenior_MetaDataModel.avif)
 
--- 

The class code

* __MediaItem (a directly exposed interface)__
* __MetaData (the metadata model)__
* __Genre (genre)__
* __AVMetadataItem+Additions__
* __MetadataDefines__
* __MetadataKit__
* __Converters (a folder containing the following:)__
	* __MetadataConverter  (a Protocol that stores/reads `AVMetadataItem`)__
	* __MetadataConverterFactory__
	* __DefaultMetadataConverter__
	* __ArtworkMetadataConverter__
	* __CommentMetadataConverter__
	* __TrackMetadataConverter__
	* __DiscMetadataConverter__
	* __GenreMetadataConverter__

---

 
##### MediaItem

This class mainly exposes a direct interface to the outside world. You can call and use it with code like this:

``` objc
__weak typeof(self) weakSelf = self;
MediaItem *item = [[MediaItem alloc] initWithURL:self.url];
[item prepareWithCompletionHandler:^(BOOL complete) {
    __strong typeof(weakSelf) strongSelf = weakSelf;
    [strongSelf refreshDataByItem:item];
    NSLog(@"%@",[item modelDescription]);
}];

```

The implementation part

``` objc
#import <Foundation/Foundation.h>
#import <AVFoundation/AVFoundation.h>
#import "MetaData.h"
typedef void(^CompletionHandler)(BOOL complete);
@interface MediaItem : NSObject
@property (strong, readonly) NSString *filename;
@property (strong, readonly) NSString *filetype;
@property (strong, readonly) MetaData *metadata;
@property (readonly, getter = isEditable) BOOL editable;
- (id)initWithURL:(NSURL *)url;
/**
 After this method completes, the metadata is available if it succeeds.

 @param handler callback block
 */
- (void)prepareWithCompletionHandler:(CompletionHandler)handler;
- (void)saveWithCompletionHandler:(CompletionHandler)handler;
@end
@end
```

For the `.m` file, please refer to the source code — there's a lot of it, so I won't go into detail here.

Used when the block completes.
Here are the media formats currently supported for reading metadata:

* m4a
* mov
* mp4
* mp3

> Note: _**mp3 files are not editable, so they can't be modified, such as changing the artist name. If you need to edit them, try other professional software.**_

I tried the demo on macOS and editing files works fine, but on iOS I couldn't save changes for other formats either. If you find a solution, feel free to leave a comment or email me. Thank you very much.

##### MetaData

``` objc
#import <Foundation/Foundation.h>
#import <AVFoundation/AVFoundation.h>
@class Genre; //风格  eg: 蓝调、 古典 ....
@interface MetaData : NSObject
@property (copy) NSString *name;
@property (copy) NSString *artist;
@property (copy) NSString *albumArtist;
@property (copy) NSString *album;
@property (copy) NSString *grouping;
@property (copy) NSString *composer;
@property (copy) NSString *comments;
@property (strong) UIImage *artwork;
@property (strong) Genre *genre;
@property NSString *year;
@property id bpm;
@property NSNumber *trackNumber;
@property NSNumber *trackCount;
@property NSNumber *discNumber;
@property NSNumber *discCount;
- (void)addMetadataItem:(AVMetadataItem *)item withKey:(id)key;
- (NSArray *)metadataItems;
@end

```
Looking at the code above, you've probably guessed it — this is exactly the real model we need, e.g. the model parsed out of an mp3 file.

There's a lot here, and some values may be missing, so please do your own checking.

##### MetadataConverter
This protocol exists to support unified parsing of all multimedia files. For example, mp3 and mp4 are different file formats — although they share many of the same keys, their data structures are definitely different. This requires a unified protocol: for instance, given a URL, return a model. To deal with uneven key-value layouts, this protocol was created.

``` objc
@protocol zh <NSObject>
@optional
/**
 Converts AVMetadataItem to a Model for UI display

 @param item AVMetadataItem
 @return model
 */
- (id)displayValueFromMetadataItem:(AVMetadataItem *)item;
/**
 Maps AVMetadataItem to a common field
 
 @param value the value of a key extracted from the media metadata
 @param item AVMetadataItem
 @return AVMetadataItem
 */
- (AVMetadataItem *)metadataItemFromDisplayValue:(id)value
                                withMetadataItem:(AVMetadataItem *)item;
@end
```

##### MetadataConverterFactory

This class is used to uniformly output models that conform to the `MetadataConverter` protocol and to find the appropriate converter for the corresponding format.

``` objc
@interface MetadataConverterFactory : DefaultMetadataConverter
- (id <MetadataConverter>)converterForKey:(NSString *)key;
@end

@implementation MetadataConverterFactory
- (id <MetadataConverter>)converterForKey:(NSString *)key{
    id <MetadataConverter> converter = nil;
    if ([key isEqualToString:MetadataKeyArtwork]) {
        converter = [[ArtworkMetadataConverter alloc] init];
    } else if ([key isEqualToString:MetadataKeyTrackNumber]) {
        converter = [[TrackMetadataConverter alloc] init];
    } else if ([key isEqualToString:MetadataKeyDiscNumber]) {
        converter = [[DiscMetadataConverter alloc] init];
    } else if ([key isEqualToString:MetadataKeyComments]) {
        converter = [[CommentMetadataConverter alloc] init];
    } else if ([key isEqualToString:MetadataKeyGenre]) {
        converter = [[GenreMetadataConverter alloc] init];
    } else {
        converter = [[DefaultMetadataConverter alloc] init];
    }
    return converter;
}
@end
```

##### DefaultMetadataConverter

A simple implementation of the `MetadataConverter` protocol.

``` objc
@interface DefaultMetadataConverter : NSObject <MetadataConverter>

@end

@implementation DefaultMetadataConverter

- (id)displayValueFromMetadataItem:(AVMetadataItem *)item {
    return item.value;
}

- (AVMetadataItem *)metadataItemFromDisplayValue:(id)value
                                withMetadataItem:(AVMetadataItem *)item {    
    AVMutableMetadataItem *metadataItem = [item mutableCopy];
    metadataItem.value = value;
    return metadataItem;
}

```

##### ArtworkMetadataConverter
Implements the `MetadataConverter` protocol to extract the album artwork.

I'll skip the `.h` file here and only show the `.m` (the `.h` has nothing in it — you can refer to the demo).

``` objc
@implementation ArtworkMetadataConverter
- (id)displayValueFromMetadataItem:(AVMetadataItem *)item {
    UIImage *image = nil;  //下面是核心代码取出图片 
    if ([item.value isKindOfClass:[NSData class]]) {                        // 1
        image = [[UIImage alloc] initWithData:item.dataValue];
    }
    else if ([item.value isKindOfClass:[NSDictionary class]]) {             // 2
        NSDictionary *dict = (NSDictionary *)item.value;
        image = [[UIImage alloc] initWithData:dict[@"data"]];
    }
    return image;
}

- (AVMetadataItem *)metadataItemFromDisplayValue:(id)value
                                withMetadataItem:(AVMetadataItem *)item {
    
    AVMutableMetadataItem *metadataItem = [item mutableCopy];
    
    UIImage *image = (UIImage *)value;
    metadataItem.value = UIImagePNGRepresentation(image);                          // 3
    
    return metadataItem;
}

@end

```

For mp3 (ID3v2 format), the way images are extracted may differ. At 1, we determine which format it is; at 3, we convert the `UIImage` to `NSData` and put it back.

One thing to note is the type of the returned `AVMetadataItem`. Since `AV Foundation` can't write ID3 metadata, `AVMutableMetadataItem` is used here to store the artwork.

`AVMutableMetadataItem` is a subclass of `AVMetadataItem`.

##### CommentMetadataConverter

``` objc
@implementation CommentMetadataConverter

- (id)displayValueFromMetadataItem:(AVMetadataItem *)item {
    
    NSString *value = nil;
    if ([item.value isKindOfClass:[NSString class]]) {                      // 1
        value = item.stringValue;
    }
    else if ([item.value isKindOfClass:[NSDictionary class]]) {             // 2
        NSDictionary *dict = (NSDictionary *) item.value;
        if ([dict[@"identifier"] isEqualToString:@""]) {
            value = dict[@"text"];
        }
    }
    return value;
}

- (AVMetadataItem *)metadataItemFromDisplayValue:(id)value
                                withMetadataItem:(AVMetadataItem *)item {
    
    AVMutableMetadataItem *metadataItem = [item mutableCopy];               // 3
    metadataItem.value = value;
    return metadataItem;
}
@end
```

1. The value of `MPEG-4` and `QuickTime` media is an `NSString`.
2. Comments in `MP3` are stored in an `NSDictionary` that defines an `ID3 COMM frame` (or `COM` if you're dealing with `ID3V2.2`); all kinds of values are kept in this frame. e.g. iTune stores audio normalization and gapless playback settings in this frame, which means you may receive multiple `COMM frames` when requesting `ID3` metadata. The specific `COMM frame` containing the actual comment text is stored in a frame with an empty string identifier. Once you find the entry you need, you retrieve the comment by requesting the `text` key.

##### TrackMetadataConverter

Track: usually contains information such as the number position of a song within the whole record (e.g. the 4th song out of 12, 4/12).

``` objc
@implementation TrackMetadataConverter
- (id)displayValueFromMetadataItem:(AVMetadataItem *)item {
    
    NSNumber *number = nil;
    NSNumber *count = nil;
    
    if ([item.value isKindOfClass:[NSString class]]) {                      // 1
        NSArray *components =
        [item.stringValue componentsSeparatedByString:@"/"];
        if (components.count > 0) {
            number = @([components[0] integerValue]);
        }
        if (components.count > 1) {
            count = @([components[1] integerValue]);
        }
    }
    else if ([item.value isKindOfClass:[NSData class]]) {                   // 2
        NSData *data = item.dataValue;
        if (data.length == 8) {
            uint16_t *values = (uint16_t *) [data bytes];
            if (values[1] > 0) {
                number = @(CFSwapInt16BigToHost(values[1]));                // 3
            }
            if (values[2] > 0) {
                count = @(CFSwapInt16BigToHost(values[2]));                 // 4
            }
        }
    }
    
    NSMutableDictionary *dict = [NSMutableDictionary dictionary];           // 5
    [dict setObject:number ?: [NSNull null] forKey:MetadataKeyTrackNumber];
    [dict setObject:count ?: [NSNull null] forKey:MetadataKeyTrackCount];
    
    return dict;
}
- (AVMetadataItem *)metadataItemFromDisplayValue:(id)value
                                withMetadataItem:(AVMetadataItem *)item {
    AVMutableMetadataItem *metadataItem = [item mutableCopy];
    
    NSDictionary *trackData = (NSDictionary *)value;
    NSNumber *trackNumber = trackData[MetadataKeyTrackNumber];
    NSNumber *trackCount = trackData[MetadataKeyTrackCount];
    
    uint16_t values[4] = {0};                                                // 6
    
    if (trackNumber && ![trackNumber isKindOfClass:[NSNull class]]) {
        values[1] = CFSwapInt16HostToBig([trackNumber unsignedIntValue]);   // 7
    }
    
    if (trackCount && ![trackCount isKindOfClass:[NSNull class]]) {
        values[2] = CFSwapInt16HostToBig([trackCount unsignedIntValue]);    // 8
    }
    size_t length = sizeof(values);
    metadataItem.value = [NSData dataWithBytes:values length:length];       // 9
    
    return metadataItem;
}
@end
```

1. As mentioned, the `mp3` format identifies a song's position in the whole record with a string in `xx/xx` format, so we split it with `/`.
2. The track info of an iTunes `M4A` file is stored in an `NSData` that contains three 16-bit `big endian` numbers. If you print the NSData directly in the console, you'll see **`<00000008 000a0000>`, which is the hexadecimal representation of an array of four 16-bit `big endian` numbers**. The 2nd and 3rd elements of the array hold the track number and track count respectively.
3. If the track number != 0, get the value and use the [`CFSwapInt16BigToHost()`](https://developer.apple.com/documentation/corefoundation/1425282-cfswapint16bigtohost?language=objc) function to perform the `endian` conversion, converting it to `little endian` and packing it into an `NSNumber`.
4. Likewise, if the track count is non-zero, get the value, perform the `endian` conversion on the bytes, and pack it into an `NSNumber`.
5. (The reverse direction is explained below.)
6. Reverse the steps: use three `uint16_t` values to hold the track number and count.
7. If the track number is valid, convert the bytes to `big endian` format and store them at position 2 of the array.
8. If the track count is valid, convert the bytes to `big endian` format and store them at position 3 of the array.
9. Pack them into an `NSData` and set it as the value of the metadata item.

##### DiscMetadataConverter

The disc count info is used to indicate which CD in a set a song belongs to; it's usually `1/1` (typically one CD holds one album).

It's very similar to the track logic above. `4/10` means the 4th disc out of 10.
Since discs are outdated, you'll rarely see anyone walking around with a Walkman these days.

But the logic still exists. Look at the code for the logic — it's basically identical to the track logic.

##### GenreMetadataConverter

The standard genres used by digital audio originally came from MP3. The ID3 spec defines 80 default genre types plus another 46 WinAmp extensions, for a total of 126 genres. However, these aren't part of any formal format. Because of MP3's clear dominance, iTunes didn't reinvent the wheel — it basically follows the ID3 genre classification, with a small change. **iTunes genre numbers are `1` larger than the corresponding ID3 identifiers.**

![Table of music genre enumerations such as Blues, Rock and Disco](/assets/images/20180304AVFoundationCollection/20170807LearningAVFoundationAVAssetSenior_gener.avif)

Although iTunes uses the predefined genres from the ID3 set, it defines its own genre sets for TV, movies, and audiobooks. Apple's Genre IDs Appendix

The example code already includes these genres, so I won't elaborate further — please refer to the demo.

##### Saving Metadata

`AVAsset` is an immutable type. We can't modify an `AVAsset` directly; instead, we use the `AVAssetExportSession` class to export a new copy of the asset along with the metadata changes.

##### Using `AVAssetExportSession`

``` objc
- (void)saveWithCompletionHandler:(CompletionHandler)handler {
    
    NSString *presetName = AVAssetExportPresetPassthrough;                  // 1
    AVAssetExportSession *session =
    [[AVAssetExportSession alloc] initWithAsset:self.asset
                                     presetName:presetName];
    
    NSURL *outputURL = [self tempURL];                                      // 2
    session.outputURL = outputURL;
    session.outputFileType = self.filetype;
    session.metadata = [self.metadata metadataItems];                       // 3
    
    [session exportAsynchronouslyWithCompletionHandler:^{
        AVAssetExportSessionStatus status = session.status;
        BOOL success = (status == AVAssetExportSessionStatusCompleted);
        if (success) {                                                      // 4
            NSURL *sourceURL = self.url;
            NSFileManager *manager = [NSFileManager defaultManager];
            [manager removeItemAtURL:sourceURL error:nil];
            [manager moveItemAtURL:outputURL toURL:sourceURL error:nil];
            [self reset];                                                   // 5
        }
        
        if (handler) {
            dispatch_async(dispatch_get_main_queue(), ^{
                handler(success);
            });
        }
        NSLog(@"sessionError:%@",session.error);
    }];
}

- (NSURL *)tempURL {
    // Get the Caches directory path
    NSString *cachesDir = [NSSearchPathForDirectoriesInDomains(NSCachesDirectory, NSUserDomainMask, YES) firstObject];
    NSString *tempDir = cachesDir;
    NSString *ext = [[self.url lastPathComponent] pathExtension];
    NSString *tempName = [NSString stringWithFormat:@"temp.%@", ext];
    NSString *tempPath = [tempDir stringByAppendingPathComponent:tempName];
    return [NSURL fileURLWithPath:tempPath];
}
```

> Note: __**The `AVAssetExportPresetPassthrough` preset does allow modifying existing metadata in `MPEG-4` and `QuickTime` containers, but it cannot add new metadata — the only way to add metadata is to use a transcoding preset. Additionally, it can't modify `ID3` (mp3) tags. The framework doesn't support writing MP3 data.**__

#### Summary

Through implementing the code and parsing multimedia metadata with `AVAsset`, we've also become familiar with the structure of multimedia files and the artwork feature of ID3 (MP3) format files. This improves development efficiency in later work. Finally, here's the demo code — please feel free to give me your feedback.

**[Demo](https://github.com/sunyazhou13/MetaDemo)**

### 6. Playing Video

![iTunes interface for AirPlaying video to Apple TV](/assets/images/20180304AVFoundationCollection/20180304LearningAVFoundationPlayingVideo_5kAirplay.avif)

It's been a long time since I last wrote about Learning AV Foundation. Let's get back to business.
This post introduces simple video playback.

Before we get into video playback, let's look at the component model required by `AVPlayer`.

![AVPlayer component model](/assets/images/20180304AVFoundationCollection/20180304LearningAVFoundationPlayingVideo_AVPlayer.avif)

#### AVPlayer

`AVPlayer` is a controller object used to play time-based audiovisual media. It supports playing:

* Local media files
* Asynchronously downloaded media files
* Streaming media files using the HTTP Live Streaming protocol

`AVPlayer` is a component at the logic layer.

(An app can be divided into the following layers)
> UI layer  
> Business logic layer  
> Persistence + network layer  

If you're playing audio files like `MP3` or `AAC`, there's no UI to visualize. But if you're playing a `QuickTime` movie or an `MPEG-4` video, not having a UI becomes really awkward.
If you want to play video and need UI, you can use the `AVPlayerLayer` class.

> Note: _`AVPlayer` only manages the playback of a single resource. To play multiple items, you can use `AVQueuePlayer`, a subclass of `AVPlayer`, which manages a queue of resources. Use this class whenever you need to play multiple items in sequence or loop over audio/video resources._

#### AVPlayerLayer

`AVPlayerLayer` is built on top of `Core Animation` and is one of the few UI components you can find in `AV Foundation`. `Core Animation` is the fundamental framework responsible for graphics rendering and animation on `Mac` and `iOS`, mainly used to beautify the platforms and smooth their animations. `Core Animation` itself has time-based properties, and because it's based on `OpenGL`, it performs very well.

`AVPlayerLayer` extends `CALayer` from `Core Animation` and displays video content on screen through the framework.
As we know, layers don't respond to events.

To create an `AVPlayerLayer`, you instantiate an `AVPlayer` object. `AVPlayerLayer` has a `videoGravity` property that sets one of three fill modes used to stretch and scale the video. Below, a 16:9 video placed in a 4:3 rectangle is used to illustrate the different `gravity` values.

As shown below:

__AVLayerVideoGravityResizeAspect__ maintains the aspect ratio
![Video gravity ResizeAspect: keeping aspect ratio with letterbox](/assets/images/20180304AVFoundationCollection/20180304LearningAVFoundationPlayingVideo_AVLayerVideoGravityResizeAspect.avif)

__AVLayerVideoGravityResizeAspectFill__ fills the frame
![Video gravity ResizeAspectFill: filling with aspect ratio and cropping](/assets/images/20180304AVFoundationCollection/20180304LearningAVFoundationPlayingVideo_AVLayerVideoGravityResizeAspectFill.avif)

__AVLayerVideoGravityResize__ stretches

![Video gravity Resize: filling the screen illustration](/assets/images/20180304AVFoundationCollection/20180304LearningAVFoundationPlayingVideo_AVLayerVideoGravityResize.avif)

#### AVPlayerItem

We need `AVPlayer` to play an `AVAsset`. As we learned earlier, `AVAsset`'s metadata contains things like `creation date`, `metadata`, and `duration`. But it has no way to access a specific position in the media.

__This is because the `AVAsset` model only contains static information about the media resource — immutable attributes that describe static information about the object. That means you can't implement playback using only an `AVAsset` object. To play, we need to use `AVPlayerItem`__

__You can think of `AVPlayerItem` as a dynamic `AVAsset` model,__
`AVPlayerItem` has the `seekToTime:` method and a `presentationSize:` property. An `AVPlayerItem` is composed of one or more media tracks.

`AVPlayerItem` contains the `AVPlayerItemTrack` track property.

#### Playback Example

``` objc
- (void)viewDidLoad {
	self.localURL = [[NSBundle mainBundle] URLForResource:@"hubblecast" withExtension:@"m4v"];

    AVAsset *asset = [AVAsset assetWithURL:self.localURL];
    
    AVPlayerItem *item = [AVPlayerItem playerItemWithAsset:asset];
    
    AVPlayer *player = [AVPlayer playerWithPlayerItem:item];
    
    AVPlayerLayer *layer = [AVPlayerLayer playerLayerWithPlayer:player];
    
    [self.view.layer addSublayer:layer];
}
```

This `AVPlayerItem` has no delegate to tell us whether playback has started, so the usual approach is to use `KVO` to observe one of its properties — `AVPlayerItemStatus`.

``` objc
typedef NS_ENUM(NSInteger, AVPlayerItemStatus) {
	AVPlayerItemStatusUnknown,
	AVPlayerItemStatusReadyToPlay,
	AVPlayerItemStatusFailed
};
```

When its `status` becomes `AVPlayerItemStatusReadyToPlay`, it means the content has loaded and is ready to play.

#### CMTime

Use `CMTime` for all kinds of audio/video time operations. It's a struct in the `CoreMedia` framework, designed specifically for precise time. The `NSTimeInterval` we used before has precision problems (as Apple officially states).

``` objc
typedef struct
{
	CMTimeValue	value;		//分子
	CMTimeScale	timescale; //分母
	CMTimeFlags	flags;		//标记是否失效 eg. kCMTimeFlags_Valid, kCMTimeFlags_PositiveInfinity
	CMTimeEpoch	epoch;		
} CMTime;
```

The key parts of this struct are `value` (a 64-bit integer) and `timescale` (a 32-bit integer).

It represents time as a fraction, for example:

`0.5` seconds

``` objc
CMTime halfSecond = CMTimeMake(1, 2); //0.5秒
CMTime fiveSecond = CMTimeMake(5, 1); //5秒
CMTime oneSample = CMTimeMake(1, 44100); //一个抽样的样本
CMTime zeroTime = kCMTimeZero;
```

#### Building Your Own Player

First, you need to wrap a `player`.

``` objc
#import <UIKit/UIKit.h>
#import "TransportProtocol.h"
@class AVPlayer;
@interface PlayerView : UIView
@property (nonatomic, readonly) id <TransportProtocol>  transport;
- (id)initWithPlayer:(AVPlayer *)player;
@end

```

The .m file implementation

``` objc
#import "PlayerView.h"
#import <AVFoundation/AVFoundation.h>
#import "THOverlayView.h"
@interface PlayerView ()

@property (nonatomic, strong) THOverlayView *overlayView;

@end

@implementation PlayerView
+ (Class)layerClass{
    return [AVPlayerLayer class];
}

- (id)initWithPlayer:(AVPlayer *)player{
    self = [super initWithFrame:CGRectZero];
    if (self) {
        self.backgroundColor = [UIColor blackColor];
        self.autoresizingMask = UIViewAutoresizingFlexibleWidth | UIViewAutoresizingFlexibleHeight;
        [(AVPlayerLayer *)[self layer] setPlayer:player];
        [[NSBundle mainBundle] loadNibNamed:@"THOverlayView" owner:self options:nil];
        [self addSubview:self.overlayView];
    }
    return self;
}

- (void)layoutSubviews{
    [super layoutSubviews];
    self.overlayView.frame = self.bounds;
}

- (id <TransportProtocol>)transport{
    return self.overlayView;
}

@end
```

`transport` integrates the player's view, tap handling, view delegate, etc., all together.

``` objc
@protocol TransportDelegate <NSObject>
- (void)play;
- (void)pause;
- (void)stop;

- (void)scrubbingDidStart;
- (void)scrubbedToTime:(NSTimeInterval)time;
- (void)scrubbingDidEnd;

- (void)jumpedToTime:(NSTimeInterval)time;

@optional
- (void)subtitleSelected:(NSString *)subtitle;

@end

@protocol TransportProtocol <NSObject>

@property (weak, nonatomic) id <TransportDelegate> delegate;

- (void)setTitle:(NSString *)title;
- (void)setCurrentTime:(NSTimeInterval)time duration:(NSTimeInterval)duration;
- (void)setScrubbingTime:(NSTimeInterval)time;
- (void)playbackComplete;
- (void)setSubtitles:(NSArray *)subtitles;
@end
```

The THOverlayView file is the top-level view with the play button and other controls.

``` objc
#import <Foundation/Foundation.h>
#import <UIKit/UIKit.h>
@interface PlayerController : NSObject
@property (nonatomic, strong, readonly) UIView *view;
- (id)initWithURL:(NSURL *)assetURL;
@end
```

Here's the player's implementation file.

``` objc
#import "PlayerController.h"
#import <AVFoundation/AVFoundation.h>
#import "TransportProtocol.h"
#import "PlayerView.h"
#import "AVAsset+Additions.h"
#import "UIAlertView+Additions.h"
#import "THThumbnail.h"

// AVPlayerItem's status property
#define STATUS_KEYPATH @"status"

// Refresh interval for timed observations of AVPlayer
#define REFRESH_INTERVAL 0.5f

// Define this constant for the key-value observation context.
static const NSString *PlayerItemStatusContext;

@interface PlayerController () <TransportDelegate>

@property (nonatomic, strong) AVAsset               *asset;
@property (nonatomic, strong) AVPlayerItem          *playerItem;
@property (nonatomic, strong) AVPlayer              *player;
@property (nonatomic, strong) PlayerView            *playerView;
@property (nonatomic, weak) id <TransportProtocol>  transport;
@property (nonatomic, strong) id                    timeObserver;
@property (nonatomic, strong) id                    itemEndObserver;
@property (nonatomic, assign) float                 lastPlaybackRate;
@property (strong, nonatomic) AVAssetImageGenerator *imageGenerator;
@end

@implementation PlayerController

#pragma mark - Setup

- (id)initWithURL:(NSURL *)assetURL {
    self = [super init];
    if (self) {
        _asset = [AVAsset assetWithURL:assetURL];                           // 1
        [self prepareToPlay];
    }
    return self;
}

- (void)prepareToPlay {
    NSArray *keys = @[
                      @"tracks",
                      @"duration",
                      @"commonMetadata",
                      @"availableMediaCharacteristicsWithMediaSelectionOptions"
                      ];
    self.playerItem = [AVPlayerItem playerItemWithAsset:self.asset          // 2
                           automaticallyLoadedAssetKeys:keys];
    
    [self.playerItem addObserver:self                                       // 3
                      forKeyPath:STATUS_KEYPATH
                         options:0
                         context:&PlayerItemStatusContext];
    
    self.player = [AVPlayer playerWithPlayerItem:self.playerItem];          // 4
    
    self.playerView = [[PlayerView alloc] initWithPlayer:self.player];    // 5
    self.transport = self.playerView.transport;
    self.transport.delegate = self;
}

- (void)observeValueForKeyPath:(NSString *)keyPath
                      ofObject:(id)object
                        change:(NSDictionary *)change
                       context:(void *)context {
    
    if (context == &PlayerItemStatusContext) {
        
        dispatch_async(dispatch_get_main_queue(), ^{                        // 1
            
            [self.playerItem removeObserver:self forKeyPath:STATUS_KEYPATH];
            
            if (self.playerItem.status == AVPlayerItemStatusReadyToPlay) {
                
                // Set up time observers.                                   // 2
                [self addPlayerItemTimeObserver];
                [self addItemEndObserverForPlayerItem];
                
                CMTime duration = self.playerItem.duration;
                
                // Synchronize the time display                             // 3
                [self.transport setCurrentTime:CMTimeGetSeconds(kCMTimeZero)
                                      duration:CMTimeGetSeconds(duration)];
                
                // Set the video title.
                [self.transport setTitle:self.asset.title];                 // 4
                
                [self.player play];                                         // 5
                
                [self loadMediaOptions];
                [self generateThumbnails];
                
            } else {
                [UIAlertView showAlertWithTitle:@"Error"
                                        message:@"Failed to load video"];
            }
        });
    }
}

- (void)loadMediaOptions {
    NSString *mc = AVMediaCharacteristicLegible;                            // 1
    AVMediaSelectionGroup *group =
    [self.asset mediaSelectionGroupForMediaCharacteristic:mc];          // 2
    if (group) {
        NSMutableArray *subtitles = [NSMutableArray array];                 // 3
        for (AVMediaSelectionOption *option in group.options) {
            [subtitles addObject:option.displayName];
        }
        [self.transport setSubtitles:subtitles];                            // 4
    } else {
        [self.transport setSubtitles:nil];
    }
}

- (void)subtitleSelected:(NSString *)subtitle {
    NSString *mc = AVMediaCharacteristicLegible;
    AVMediaSelectionGroup *group =
    [self.asset mediaSelectionGroupForMediaCharacteristic:mc];          // 1
    BOOL selected = NO;
    for (AVMediaSelectionOption *option in group.options) {
        if ([option.displayName isEqualToString:subtitle]) {
            [self.playerItem selectMediaOption:option                       // 2
                         inMediaSelectionGroup:group];
            selected = YES;
        }
    }
    if (!selected) {
        [self.playerItem selectMediaOption:nil                              // 3
                     inMediaSelectionGroup:group];
    }
}

#pragma mark - Time Observers

- (void)addPlayerItemTimeObserver {
    
    // Create 0.5 second refresh interval - REFRESH_INTERVAL == 0.5
    CMTime interval =
    CMTimeMakeWithSeconds(REFRESH_INTERVAL, NSEC_PER_SEC);              // 1
    
    // Main dispatch queue
    dispatch_queue_t queue = dispatch_get_main_queue();                     // 2
    
    // Create callback block for time observer
    __weak PlayerController *weakSelf = self;                             // 3
    void (^callback)(CMTime time) = ^(CMTime time) {
        NSTimeInterval currentTime = CMTimeGetSeconds(time);
        NSTimeInterval duration = CMTimeGetSeconds(weakSelf.playerItem.duration);
        [weakSelf.transport setCurrentTime:currentTime duration:duration];  // 4
    };
    
    // Add observer and store pointer for future use
    self.timeObserver =                                                     // 5
    [self.player addPeriodicTimeObserverForInterval:interval
                                              queue:queue
                                         usingBlock:callback];
}

- (void)addItemEndObserverForPlayerItem {
    
    NSString *name = AVPlayerItemDidPlayToEndTimeNotification;
    
    NSOperationQueue *queue = [NSOperationQueue mainQueue];
    
    __weak PlayerController *weakSelf = self;                             // 1
    void (^callback)(NSNotification *note) = ^(NSNotification *notification) {
        [weakSelf.player seekToTime:kCMTimeZero                             // 2
                  completionHandler:^(BOOL finished) {
                      [weakSelf.transport playbackComplete];                          // 3
                  }];
    };
    
    self.itemEndObserver =                                                  // 4
    [[NSNotificationCenter defaultCenter] addObserverForName:name
                                                      object:self.playerItem
                                                       queue:queue
                                                  usingBlock:callback];
}

#pragma mark - THTransportDelegate Methods

- (void)play {
    [self.player play];
}

- (void)pause {
    self.lastPlaybackRate = self.player.rate;
    [self.player pause];
}

- (void)stop {
    [self.player setRate:0.0f];
    [self.transport playbackComplete];
}

- (void)jumpedToTime:(NSTimeInterval)time {
    [self.player seekToTime:CMTimeMakeWithSeconds(time, NSEC_PER_SEC)];
}

- (void)scrubbingDidStart {                                                 // 1
    self.lastPlaybackRate = self.player.rate;
    [self.player pause];
    [self.player removeTimeObserver:self.timeObserver];
    self.timeObserver = nil;
}

- (void)scrubbedToTime:(NSTimeInterval)time {                               // 2
    [self.playerItem cancelPendingSeeks];
    [self.player seekToTime:CMTimeMakeWithSeconds(time, NSEC_PER_SEC) toleranceBefore:kCMTimeZero toleranceAfter:kCMTimeZero];
}

- (void)scrubbingDidEnd {                                                   // 3
    [self addPlayerItemTimeObserver];
    if (self.lastPlaybackRate > 0.0f) {
        [self.player play];
    }
}

#pragma mark - Thumbnail Generation

- (void)generateThumbnails {
    
    self.imageGenerator =                                                   // 1
    [AVAssetImageGenerator assetImageGeneratorWithAsset:self.asset];
    
    // Generate the @2x equivalent
    self.imageGenerator.maximumSize = CGSizeMake(200.0f, 0.0f);             // 2
    
    CMTime duration = self.asset.duration;
    
    NSMutableArray *times = [NSMutableArray array];                         // 3
    CMTimeValue increment = duration.value / 20;
    CMTimeValue currentValue = 2.0 * duration.timescale;
    while (currentValue <= duration.value) {
        CMTime time = CMTimeMake(currentValue, duration.timescale);
        [times addObject:[NSValue valueWithCMTime:time]];
        currentValue += increment;
    }
    
    __block NSUInteger imageCount = times.count;                            // 4
    __block NSMutableArray *images = [NSMutableArray array];
    
    AVAssetImageGeneratorCompletionHandler handler;                         // 5
    
    handler = ^(CMTime requestedTime,
                CGImageRef imageRef,
                CMTime actualTime,
                AVAssetImageGeneratorResult result,
                NSError *error) {
        
        if (result == AVAssetImageGeneratorSucceeded) {                     // 6
            UIImage *image = [UIImage imageWithCGImage:imageRef];
            id thumbnail =
            [THThumbnail thumbnailWithImage:image time:actualTime];
            [images addObject:thumbnail];
        } else {
            NSLog(@"Error: %@", [error localizedDescription]);
        }
        
        // If the decremented image count is at 0, we're all done.
        if (--imageCount == 0) {                                            // 7
            dispatch_async(dispatch_get_main_queue(), ^{
                NSString *name = THThumbnailsGeneratedNotification;
                NSNotificationCenter *nc = [NSNotificationCenter defaultCenter];
                [nc postNotificationName:name object:images];
            });
        }
    };
    
    [self.imageGenerator generateCGImagesAsynchronouslyForTimes:times       // 8
                                              completionHandler:handler];
}

#pragma mark - Housekeeping

- (UIView *)view {
    return self.playerView;
}

- (void)dealloc {
    if (self.itemEndObserver) {                                             // 5
        NSNotificationCenter *nc = [NSNotificationCenter defaultCenter];
        [nc removeObserver:self.itemEndObserver
                      name:AVPlayerItemDidPlayToEndTimeNotification
                    object:self.player.currentItem];
        self.itemEndObserver = nil;
    }
}

@end

```

Now let me explain how to observe time to get playback-time callbacks.

##### Observing Time

While the player is playing, we can't tell where in the media it currently is. To solve this, `AVPlayerItem` provides two methods for observing playback, along with their specific usage `API`s.

##### Periodic Observation

``` objc
- (id)addPeriodicTimeObserverForInterval:(CMTime)interval
                                   queue:(nullable dispatch_queue_t)queue
                              usingBlock:(void (^)(CMTime time))block;
```

This is mainly used to move the player's seek position and update the time display as time changes, by observing playback time changes via `AVPlayer`'s `addPeriodicTimeObserverForInterval:queue:usingBlock:`.

* `interval` — the time interval of the observation period, a `CMTime`
* `queue` — the serial dispatch queue on which the notifications are sent; we usually put the callback on the main thread. (Note: it can't be a concurrent queue.)
* `block` — the time callback invoked at the specified interval.

Below is sample code.

``` objc
- (void)addPlayerItemTimeObserver {
    
    // Create 0.5 second refresh interval - REFRESH_INTERVAL == 0.5
    CMTime interval =
    CMTimeMakeWithSeconds(REFRESH_INTERVAL, NSEC_PER_SEC);              // 1
    
    // Main dispatch queue
    dispatch_queue_t queue = dispatch_get_main_queue();                     // 2
    
    // Create callback block for time observer
    __weak PlayerController *weakSelf = self;                             // 3
    void (^callback)(CMTime time) = ^(CMTime time) {
        NSTimeInterval currentTime = CMTimeGetSeconds(time);
        NSTimeInterval duration = CMTimeGetSeconds(weakSelf.playerItem.duration);
        [weakSelf.transport setCurrentTime:currentTime duration:duration];  // 4
    };
    
    // Add observer and store pointer for future use
    self.timeObserver =                                                     // 5
    [self.player addPeriodicTimeObserverForInterval:interval
                                              queue:queue
                                         usingBlock:callback];
}
```

##### Boundary Observation

What is boundary observation? It's when a callback fires at certain time positions as the player plays.

``` objc
- (id)addBoundaryTimeObserverForTimes:(NSArray<NSValue *> *)times
                                queue:(nullable dispatch_queue_t)queue
                           usingBlock:(void (^)(void))block;
```

* `times` — an `NSArray` of `CMTime` values that defines an array of time points. e.g., time points like 25%, 50%, 75%.
* `queue` — the serial dispatch queue on which the notifications are sent; we usually put the callback on the main thread. (Note: it can't be a concurrent queue.)
* `block` — the time callback invoked at the specified interval.

##### Displaying Subtitles

There are two classes in `AVPlayerLayer` for handling subtitles.

* AVMediaSelectionGroup
* AVMediaSelectionOption

`AVMediaSelectionOption` is used to represent the alternate media displays of an `AVAsset`. In earlier posts I mentioned that media metadata can contain `audio tracks`, `video tracks`, `subtitle tracks`, `alternate camera angles`, and more.

To find subtitles, we need to use the `availableMediaCharacteristicsWithMediaSelectionOptions` property of `AVAsset`.

``` objc
@property (nonatomic, readonly) NSArray<AVMediaCharacteristic> *availableMediaCharacteristicsWithMediaSelectionOptions NS_AVAILABLE(10_8, 5_0);
```

This property returns an array of `strings` that represent the media characteristics of the available options stored in the asset. In fact, the array's string values look like this:

* AVMediaCharacteristicVisual — video
* AVMediaCharacteristicAudible — audio
* AVMediaCharacteristicLegible — subtitles or closed captions

``` objc

- (nullable AVMediaSelectionGroup *)mediaSelectionGroupForMediaCharacteristic:(AVMediaCharacteristic)mediaCharacteristic NS_AVAILABLE(10_8, 5_0);

```

After requesting the available media characteristic data, call the `mediaSelectionGroupForMediaCharacteristic:` method of `AVAsset`, passing the specific media characteristic of the options you want to retrieve. This method returns an `AVMediaSelectionGroup`, which acts as a container for one or more mutually exclusive `AVMediaSelectionGroup` instances.

``` objc
- (void)loadMediaOptions {
    NSString *mc = AVMediaCharacteristicLegible;                            // 1
    AVMediaSelectionGroup *group =
        [self.asset mediaSelectionGroupForMediaCharacteristic:mc];          // 2
    if (group) {
        NSMutableArray *subtitles = [NSMutableArray array];                 // 3
        for (AVMediaSelectionOption *option in group.options) {
            [subtitles addObject:option.displayName];
        }
        [self.transport setSubtitles:subtitles];                            // 4
    } else {
        [self.transport setSubtitles:nil];
    }
}
```

#### AirPlay

AirPlay is something most iOS developers are familiar with. It's used to wirelessly play streaming audio/video content on `Apple TV`, or to play audio-only content on various third-party audio systems (such as CarPlay built into cars). If you have an `Apple TV` or one of those audio systems, you'll find this feature really practical. In fact, integrating this feature into our apps is quite easy.

`AVPlayer` has a property called `allowsExternalPlayback` that enables or disables `AirPlay` playback. Its default value is `YES`, which means without any extra coding, a player app automatically supports `AirPlay`.

``` objc
@property (nonatomic) BOOL allowsExternalPlayback NS_AVAILABLE(10_11, 6_0);
```

However, a dedicated framework API for AirPlay only appeared in iOS 11. Before that, we used `MPVolumeView` from the `Media Player` framework.

Sample code:

```
	MPVolumeView *volumeView = [[MPVolumeView alloc] init];
    volumeView.showsVolumeSlider = NO;
    [volumeView sizeToFit];
    [transportView addSubview:volumeView];
```

The route selection button is only shown when AirPlay is available and a Wi-Fi network is enabled. If either of these conditions isn't met, `MPVolumeView` automatically hides the button.

#### Summary

This chapter covered how to use `AVPlayer` and `AVPlayerItem`, observing playback progress callbacks, extracting subtitles, and more.

[Refer to the detailed demo](https://github.com/sunyazhou13/Learning-AV-Foundation-Demos)


## Conclusion

This collection holds six notes written while learning AV Foundation: Chinese speech synthesis, playback with AVAudioPlayer, recording with AVAudioRecorder, AVAsset metadata (basics and advanced), and video playback.

They run from the simplest text-to-speech case through audio playback and recording, to reading media metadata and playing video — covering the main everyday uses of AV Foundation. Each note keeps its working code and screenshots. Grouped in this order, they read as a complete learning path, and new AV Foundation notes can be added to the matching section later.
