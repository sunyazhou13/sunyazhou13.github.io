---
layout: post
title: "iOS Development Tips Collection"
description: "A collection of practical iOS and macOS development tips."
date: 2023-03-08 10:03 +0800
categories: [系统理论实践]
tags: [iOS, macOS, Tools]
typora-root-url: ..
math: false
mermaid: false
redirect_from:
  - /en/2017/06/XcodeDebugViaWireless/
  - /en/2017/02/HowtToDisableWebviewNSScrollViewScroll/
  - /en/2020/10/WebviewSystemLanguage/
  - /en/2018/12/DetectingPanGestureDirection/
  - /en/2017/03/CheckNSWindowisFullScreen/
  - /en/2017/06/GetSandboxPathios/
  - /en/2017/02/ClearNSUserDefaultCcontent/
  - /en/2017/06/HowToDeprecatedAMothodInObjC/
---

### 1. Xcode 9 New Feature: Wireless Debugging on a Real Device

#### Effect
 
Today my friend (Wang Kecheng) discovered that Xcode has a very convenient feature — you can debug and run on a real device wirelessly.

Take a look at this image.  
![Xcode wireless debugging with a phone resting on a keyboard](/assets/images/20230308IOSTips/20170616XcodeDebugViaWireless_debug.avif)

#### Configuration

Step 1: Select the device option

![The Build menu in an Xcode scheme showing Build Succeeded](/assets/images/20230308IOSTips/20170616XcodeDebugViaWireless_setting1.avif)

Step 2: Check the "via network" box

![App installation confirmation dialog in the iPhone simulator](/assets/images/20230308IOSTips/20170616XcodeDebugViaWireless_setting2.avif)

The remaining work is just unplugging that white data cable that we absolutely hate but have to use, that costs a fortune and always breaks at the connector.

*Note: the first run is a bit slow; you can plug in the cable and run it once first*
*Running environment: Xcode9 beta*
*Device OS: iOS11 beta*
*Macbook + iPhone are best on the same LAN*

I guess this will be much more usable once Apple ships the official release.

Okay, now we can have fun with it.

### 2. Disabling Scroll in Webview's NSScrollView

Implement the following code in the `webview`'s `WebFrameLoadDelegate` delegate method:

``` objc

#pragma mark -
#pragma mark - WebViewDelegate
- (void)webView:(WebView *)sender didFinishLoadForFrame:(WebFrame *)frame
{
    [sender stringByEvaluatingJavaScriptFromString:@"document.documentElement.style.overflow='hidden'"];
}
```

Note: the code above is for `macOS` development.

### 3. Fixing iOS System Photo Album Not Showing Chinese

This article is strongly personal in tone. If you find it uncomfortable to read, please close it as soon as possible. This article is only a personal learning record. You are welcome to repost or share it within the scope of the license agreement, but please respect the copyright and keep the original link. Thank you for your understanding and cooperation. If you find this site helpful, you can subscribe via RSS. Thanks for your support!

Recently in development I ran into a bug: tapping to select from the iOS system photo album in H5 shows English text.

![Webview System Language](/assets/images/20230308IOSTips/2020107WebviewSystemLanguage_WebviewSystemLanguage1.avif)

#### Solution

Add the following code to the plist in Xcode

``` xml
<key>CFBundleAllowMixedLocalizations</key>
<true/>
```

Alternatively, add `Localized resources can be mixed` in info.plist and set it to `YES`; this indicates whether the app is allowed to adopt the languages of the framework libraries.

![Webview System Language](/assets/images/20230308IOSTips/2020107WebviewSystemLanguage_WebviewSystemLanguage2.avif)

Then the result at runtime:

![Webview System Language](/assets/images/20230308IOSTips/2020107WebviewSystemLanguage_WebviewSystemLanguage3.avif)

#### Section Summary
Thanks for watching — that's all for now.

### 4. Detecting the Direction of a UIPanGesture

These past few days I ran into a problem: when a pan gesture is applied to a view, I couldn't distinguish its direction.

So I found the answer on StackOverflow and documented it here.

``` objc
- (void)panRecognized:(UIPanGestureRecognizer *)rec
{
    CGPoint vel = [rec velocityInView:self.view];
    if (vel.x > 0)
    {
        // user dragged towards the right
    }
    else
    {
        // user dragged towards the left
    }
}

```

[Reference](https://stackoverflow.com/questions/11777281/detecting-the-direction-of-pan-gesture-in-ios)

### 5. Checking Whether NSWindow Is Full Screen

``` objc
@interface NSWindow (FullScreen)

- (BOOL)mn_isFullScreen;

@end

@implementation NSWindow (FullScreen)

- (BOOL)mn_isFullScreen
{
    return (([self styleMask] & NSFullScreenWindowMask) == NSFullScreenWindowMask);
}

@end
```

refs:[How to know if a NSWindow is fullscreen in Mac OS X Lion?](http://stackoverflow.com/questions/6815917/how-to-know-if-a-nswindow-is-fullscreen-in-mac-os-x-lion)

### 6. Getting Paths of Various Directories in iOS

``` objc
//Get the sandbox home directory path
NSString *homeDir = NSHomeDirectory();
//Get the Documents directory path
NSString *docDir = [NSSearchPathForDirectoriesInDomains(NSDocumentDirectory, NSUserDomainMask, YES) firstObject];
//Get the Library directory path
NSString *libDir = [NSSearchPathForDirectoriesInDomains(NSLibraryDirectory, NSUserDomainMask, YES) lastObject];
//Get the Caches directory path
NSString *cachesDir = [NSSearchPathForDirectoriesInDomains(NSCachesDirectory, NSUserDomainMask, YES) firstObject];
//Get the tmp directory path
NSString *tmpDir =  NSTemporaryDirectory();
```

### 7. Deleting NSUserDefaults Content Using the Terminal

Preface
--
> Most of you are very familiar with `NSUserDefaults`. Today I'll show you how to clear `NSUserDefaults` information using the terminal  

`NSUserDefaults` is like the registry in Windows development; it's used to store some flag bits
Recently in development, what I needed most was clearing `NSUserDefaults` information without running the code

**$ defaults delete + bundle identifier**  eg: com.baidu.demo 

The following deletes all files with `com.baidu.demo` as the bundle identifier  

``` shell
$ defaults delete com.baidu.demo
```  

> The actual path (replace `my app` and the arrows before and after with your own app's bundle identifier)

For macOS apps without sandbox (see below): `~/Library/Preferences/<my app>.plist  <my app>`  eg:QQ
![Non-sandbox path](/assets/images/20230308IOSTips/20170220ClearNSUserDefaultCcontent_NonSandBoxPermission.avif)

For macOS apps with sandbox (see below):  `~/Library/Containers/<my app>/Data/Library/Preferences/<my app>.plist` eg:qq  

![Sand Box Permission](/assets/images/20230308IOSTips/20170220ClearNSUserDefaultCcontent_SandBoxPermission.avif)

Summary
--

> `defaults` also has other commands, such as setting a `value` for a `key`. You can google it yourself  

Thank you all

The End

### 8. How to Deprecate a Method in Objective-C

![deprecated](/assets/images/20230308IOSTips/20170616HowToDeprecatedAMothodInObjC_deprecated.avif)

Recently I've been working on SDK development. Sometimes you can't easily remove an API because some people are still using it. So to keep the relevant method while marking it as deprecated, I use the following code:

``` objc
__attribute__((deprecated("此方法已弃用,请使用xxxxx:方法")));
```

#### Scenario 1

I want to mark a method as deprecated and suggest passing a parameter in another way.

For example, in a controller, I want to indicate that setting a URL can be done directly via the setter method.

``` objc
@interface VideoEditorViewController : UIViewController

@property(nonatomic, strong)NSURL *videoPath;

-(instancetype)initWithUrl:(NSURL *)path __attribute__((deprecated("使用setVideoPath:方法传入")));

@end
```

This way, calling it shows a warning directly, telling you that passing a URL via this method is deprecated.

![Objective-C code marking a method as deprecated](/assets/images/20230308IOSTips/20170616HowToDeprecatedAMothodInObjC_code.avif)

For more uses of `__attribute__`, please refer to Apple's official documentation and other blogs.
I'll keep updating with more uses in the future.

End of article

[Reference](http://www.jianshu.com/p/0237c34158f0)

## Conclusion

This collection gathers several small iOS and macOS development tips that used to live in separate posts: wireless debugging in Xcode, disabling Webview scrolling, fixing the system photo album not showing Chinese text, detecting the direction of a UIPanGesture, checking whether an NSWindow is full screen, locating sandbox directories, clearing NSUserDefaults from the terminal, and deprecating a method in Objective-C.

Each is a practical trick that comes up often during debugging yet felt too small to warrant its own post. Keeping them together makes them easier to find and revisit, and new tips can be appended here over time.
