---
layout: post
title: Xcode9新功能 无线真机调试
date: 2017-06-16 11:07:46
categories: [iOS]
tags: [iOS, macOS, Objective-C, skills] 
typora-root-url: ..
math: false
mermaid: false

---

### 效果
 
今天小伙伴(王可成)发现Xcode有个很方便的功能 可以真机无线调试运行

看一张图  
![Xcode 无线调试设备界面，手机放在键盘上](/assets/images/20170616XcodeDebugViaWireless/debug.avif)


### 配置

第一步 选择设备选项

![Xcode scheme 的 Build 菜单，显示 Build Succeeded](/assets/images/20170616XcodeDebugViaWireless/setting1.avif)

第二步 点勾选 via network

![iPhone 模拟器的应用安装确认对话框](/assets/images/20170616XcodeDebugViaWireless/setting2.avif)

剩下的工作就是拔掉那个我们非常讨厌而且有不得不用还死贵且总折头处的白色数据线了



*注意:第一次运行的时候比较慢  可以通过数据线插上先运行一次*
*运行环境: Xcode9 beta*
*运行设备操作系统: iOS11 beta*
*Macbook+iPhone 最好在同一个局域网*

我估计苹果发布正式版本的时候这个应该比较好用了 

好了 现在可以愉快的玩耍 了

