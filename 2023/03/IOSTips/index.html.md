---
layout: post
title: iOS开发技巧合集
description: "iOS与macOS开发中的实用技巧笔记合集。"
date: 2023-03-08 10:03 +0800
categories: [系统理论实践]
tags: [iOS, macOS, 工具]
typora-root-url: ..
math: false
mermaid: false
redirect_from:
  - /2017/06/XcodeDebugViaWireless/
  - /2017/02/HowtToDisableWebviewNSScrollViewScroll/
  - /2020/10/WebviewSystemLanguage/
  - /2018/12/DetectingPanGestureDirection/
  - /2017/03/CheckNSWindowisFullScreen/
  - /2017/06/GetSandboxPathios/
  - /2017/02/ClearNSUserDefaultCcontent/
  - /2017/06/HowToDeprecatedAMothodInObjC/
---

### 1. Xcode9新功能 无线真机调试

#### 效果
 
今天小伙伴(王可成)发现Xcode有个很方便的功能 可以真机无线调试运行

看一张图  
![Xcode 无线调试设备界面，手机放在键盘上](/assets/images/20230308IOSTips/20170616XcodeDebugViaWireless_debug.avif)

#### 配置

第一步 选择设备选项

![Xcode scheme 的 Build 菜单，显示 Build Succeeded](/assets/images/20230308IOSTips/20170616XcodeDebugViaWireless_setting1.avif)

第二步 点勾选 via network

![iPhone 模拟器的应用安装确认对话框](/assets/images/20230308IOSTips/20170616XcodeDebugViaWireless_setting2.avif)

剩下的工作就是拔掉那个我们非常讨厌而且有不得不用还死贵且总折头处的白色数据线了

*注意:第一次运行的时候比较慢  可以通过数据线插上先运行一次*
*运行环境: Xcode9 beta*
*运行设备操作系统: iOS11 beta*
*Macbook+iPhone 最好在同一个局域网*

我估计苹果发布正式版本的时候这个应该比较好用了 

好了 现在可以愉快的玩耍 了

### 2. Webview的NSScrollView禁用滑动功能

在`webview`的`WebFrameLoadDelegate`代理里面实现如下代码

``` objc

#pragma mark -
#pragma mark - WebViewDelegate
- (void)webView:(WebView *)sender didFinishLoadForFrame:(WebFrame *)frame
{
    [sender stringByEvaluatingJavaScriptFromString:@"document.documentElement.style.overflow='hidden'"];
}
```

以上代码属于`macOS`上的开发内容.

### 3. 解决iOS调用系统相册不显示中文问题

最近开发遇到一个bug,在h5中点击选择iOS系统相册,显示的是英文的

![Webview System Language](/assets/images/20230308IOSTips/2020107WebviewSystemLanguage_WebviewSystemLanguage1.avif)

#### 解决方式 

在Xcode的plist中加入如下代码

``` xml
<key>CFBundleAllowMixedLocalizations</key>
<true/>
```

也可以 在 info.plist里面添加`Localized resources can be mixed` `YES`表示是否允许应用程序获取框架库内语言。

![Webview System Language](/assets/images/20230308IOSTips/2020107WebviewSystemLanguage_WebviewSystemLanguage2.avif)

然后运行效果:

![Webview System Language](/assets/images/20230308IOSTips/2020107WebviewSystemLanguage_WebviewSystemLanguage3.avif)

#### 小结
感谢大家观看 到位挠挠了

### 4. 探测UIPanGesture的滑动方向

这几天遇到一个问题 就是拖动手势作用在一个view上的时候 无法区分方向

于是找到stackOverFlow上的答案 记录一下

``` objc
- (void)panRecognized:(UIPanGestureRecognizer *)rec
{
    CGPoint vel = [rec velocityInView:self.view];
    if (vel.x > 0)
    {
        // user dragged towards the right 向右拖动
    }
    else
    {
        // user dragged towards the left 向左拖动
    }
}

```

[参考](https://stackoverflow.com/questions/11777281/detecting-the-direction-of-pan-gesture-in-ios)

### 5. 判断NSWindow是否全屏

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

### 6. iOS获取各种文件目录的路径

``` objc
// 获取沙盒主目录路径
NSString *homeDir = NSHomeDirectory();
// 获取Documents目录路径
NSString *docDir = [NSSearchPathForDirectoriesInDomains(NSDocumentDirectory, NSUserDomainMask, YES) firstObject];
// 获取Library的目录路径
NSString *libDir = [NSSearchPathForDirectoriesInDomains(NSLibraryDirectory, NSUserDomainMask, YES) lastObject];
// 获取Caches目录路径
NSString *cachesDir = [NSSearchPathForDirectoriesInDomains(NSCachesDirectory, NSUserDomainMask, YES) firstObject];
// 获取tmp目录路径
NSString *tmpDir =  NSTemporaryDirectory();
```

### 7. 使用终端删除NSUserDefault的内容

前言
--
> 大家对`NSUserDefaults`非常熟悉 今天给大家讲一下如何用终端清理`NSUserDefaults`的信息  

`NSUserDefaults`和`win`开发的注册表一样 用于存储一些标记位
最近开发用到的比较多是如何不运行代码的情况下清理`NSUserDefaults `信息

**$ defaults delete + 包名**  eg: com.baidu.demo 

下面这样会删除所有以`com.baidu.demo`为包名的文件  

``` shell
$ defaults delete com.baidu.demo
```  

> 实际的的路径(把 my app和前后剪头 换成自己的应用的包名)

macOS应用非沙盒权限(如下图) `~/Library/Preferences/<my app>.plist  <my app>`  eg:QQ
![非沙盒路径](/assets/images/20230308IOSTips/20170220ClearNSUserDefaultCcontent_NonSandBoxPermission.avif)

macOS应用沙盒权限(如下图)  `~/Library/Containers/<my app>/Data/Library/Preferences/<my app>.plist` eg:qq  

![Sand Box Permission](/assets/images/20230308IOSTips/20170220ClearNSUserDefaultCcontent_SandBoxPermission.avif)

总结
--

> defaults 还有其它指令还可以为某个`key`设置`value` 大家可自行google  

谢谢大家

全文完

### 8. 如何在Objective-C中废弃一个方法

![deprecated](/assets/images/20230308IOSTips/20170616HowToDeprecatedAMothodInObjC_deprecated.avif)

最新在从事SDK方向的开发 有的时候 不能轻易的把某个API去掉 因为有些人还在使用 于是为了保留 相关方法 并标识为弃用 的方式 我采用如下代码

``` objc
__attribute__((deprecated("此方法已弃用,请使用xxxxx:方法")));
```

#### 场景1

我想标识一个方法使用其它方式传入某个参数 

例如:控制器中我想标识设置URL的方法直接使用setter方法就可以了

``` objc
@interface VideoEditorViewController : UIViewController

@property(nonatomic, strong)NSURL *videoPath;

-(instancetype)initWithUrl:(NSURL *)path __attribute__((deprecated("使用setVideoPath:方法传入")));

@end
```

这样调用的时候就直接显示警告了 告诉当前方法传入URL被弃用

![Objective-C 中标记方法废弃的代码片段](/assets/images/20230308IOSTips/20170616HowToDeprecatedAMothodInObjC_code.avif)

相关`__attribute__`更多用法 请参考苹果官方文档和其它博客 
后续会持续更新更多用法

全文完

[参考](http://www.jianshu.com/p/0237c34158f0)

## 总结

这篇把 iOS 与 macOS 开发中几类零散的小技巧收在了一起：Xcode 无线真机调试、终止 Webview 的滚动、定位系统相册不显示中文的问题、判断 UIPanGesture 方向、检查 NSWindow 是否全屏、获取沙盒目录、用终端清理 NSUserDefaults，以及在 Objective-C 里把方法标记为废弃。

这些都是日常调试里会反复用到、但单独成篇又显琐碎的知识点。集中成一篇后，查找和回看都更方便；后续遇到同类技巧，继续往里补充即可。
