---
layout: post
title: iOS面试题合集
description: "阿里、字节面试中常见的 iOS 考点，汇总成一篇合集。"
date: 2020-09-22 10:03 +0800
categories: [系统理论实践]
tags: [iOS, 面试, Runtime]
typora-root-url: ..
math: false
mermaid: false
redirect_from:
  - /2020/07/iOSinterviewAnswers1/
  - /2020/08/iOSinterviewAnswers2/
  - /2020/08/iOSinterviewAnswers3/
  - /2020/09/iOSinterviewAnswers4/
  - /2020/09/iOSinterviewAnswers5/
  - /2020/09/Block/
  - /2020/09/GCD/
  - /2020/09/UIViewGraphic/
  - /2020/09/iOSinterviewPerformanceOptimization/
---


![i OS Interview Questions Album Cover](/assets/images/20200922IOSInterviewQuestions/20200721iOSinterviewAnswers_iOSInterviewQuestionsAlbumCover.avif)


> 本文具有强烈的个人感情色彩,如有观看不适,请尽快关闭. 本文仅作为个人学习记录使用,也欢迎在许可协议范围内转载或分享,请尊重版权并且保留原文链接,谢谢您的理解合作. 如果您觉得本站对您能有帮助,您可以使用RSS方式订阅本站,感谢支持!

### 1. runtime相关问题1


记得过年时候 [有一个微信公众号](https://mp.weixin.qq.com/s/bDnsaD__ZpdHIk3_So382w) 的面试题引起了我的关注,但是只有问题没有答案,由于最近半年时间太忙了,博客几乎停更了一个季度,所以今天我打算把这个面试题的答案 整理一下,方便后续iOS开发者需要时可时常关注.期间如果有解答不清楚或者不对之处还请各位指正.

#### 面试题的结构分类和细化

* runtime相关问题
	1. runtime结构模型
	2. 内存管理
	3. 关联属性或者hook相关的Method Swizzle
* NSNotification相关
	1. 参考GNUStep源码
	2. NSNotification实现原理 相关
* Runloop & KVO
	1. runloop
	2. KVO
* Block
	1. Block实现原理和注意事项相关
* 多线程
	1. GCD相关和一些多线程概念
* 视图&图像相关
	1.  视图UI布局方案
	2. 视图渲染相关
* 性能优化
* 开发证书
* 架构设计
	1. 各种设计模式
	2. 自己的设计
* 其他问题
	1. 方法调用和切面编程等
* 系统基础知识
* 数据结构与算法

#### runtime相关问题

[objc-runtime源码地址](https://github.com/RetVal/objc-runtime)   
[objc4官方源码地址](https://opensource.apple.com/tarballs/objc4/)

##### 结构模型

##### 介绍下runtime的内存模型（isa、对象、类、metaclass、结构体的存储信息等）

##### 对象

OC中的对象指向的是一个`objc_object`指针类型，`typedef struct objc_object *id;`从它的结构体中可以看出，它包括一个isa指针，指向的是这个对象的类对象,一个对象实例就是通过这个isa找到它自己的Class，而这个Class中存储的就是这个实例的方法列表、属性列表、成员变量列表等相关信息的。

``` objc
/// Represents an instance of a class.
struct objc_object {
    Class _Nonnull isa  OBJC_ISA_AVAILABILITY;
};

/// A pointer to an instance of a class.
typedef struct objc_object *id;
```
这个objc_object 的实现比较长 在这里[查看](https://github.com/RetVal/objc-runtime/blob/master/runtime/objc-private.h)

##### 类

在OC中的类是用Class来表示的，实际上它指向的是一个`objc_class`的指针类型，`typedef struct objc_class *Class;`  
对应的结构体如下：

``` objc
struct objc_class {
    Class _Nonnull isa  OBJC_ISA_AVAILABILITY;

#if !__OBJC2__
    Class _Nullable super_class                              OBJC2_UNAVAILABLE;
    const char * _Nonnull name                               OBJC2_UNAVAILABLE;
    long version                                             OBJC2_UNAVAILABLE;
    long info                                                OBJC2_UNAVAILABLE;
    long instance_size                                       OBJC2_UNAVAILABLE;
    struct objc_ivar_list * _Nullable ivars                  OBJC2_UNAVAILABLE;
    struct objc_method_list * _Nullable * _Nullable methodLists                    OBJC2_UNAVAILABLE;
    struct objc_cache * _Nonnull cache                       OBJC2_UNAVAILABLE;
    struct objc_protocol_list * _Nullable protocols          OBJC2_UNAVAILABLE;
#endif

}
```

##### class和 object  小结

从结构体中定义的变量可知，OC的`Class`类型包括如下

数据（即：元数据`metadata`）：`super_class`（父类类对象）;  
name（类对象的名称）;   
version、info（版本和相关信息）;  
instance_size（实例内存大小）;  
ivars（实例变量列表）；  
methodLists（方法列表）；  
cache（缓存）；  
protocols（实现的协议列表）;  
当然也包括一个isa指针，这说明Class也是一个对象类型，所以我们称之为类对象，
这里的isa指向的是元类对象（metaclass），元类中保存了创建类对象（Class）的类方法的全部信息。

![Objective-C的对象原型继承链](/assets/images/20200922IOSInterviewQuestions/20200721iOSinterviewAnswers_class_inherit.avif)  Objective-C的对象原型继承链

从图中可知，最终的基类`NSObject`的元类对象`isa`指向的是自己本身，从而形成一个闭环。  
元类（`Meta Class`）：是一个类对象的类，即：Class的类，这里保存了类方法等相关信息。  
我们再看一下类对象中存储的方法、属性、成员变量等信息的结构体  
`objc_ivar_list`：存储了类的成员变量，  
可以通过`object_getIvar`或`class_copyIvarList`获取；  
另外这两个方法是用来获取类的属性列表的`class_getProperty`和`class_copyPropertyList`，属性和成员变量是有区别的。

``` objc
struct objc_ivar {
    char * _Nullable ivar_name                               OBJC2_UNAVAILABLE;
    char * _Nullable ivar_type                               OBJC2_UNAVAILABLE;
    int ivar_offset                                          OBJC2_UNAVAILABLE;
#ifdef __LP64__
    int space                                                OBJC2_UNAVAILABLE;
#endif
}                                                            OBJC2_UNAVAILABLE;

struct objc_ivar_list {
    int ivar_count                                           OBJC2_UNAVAILABLE;
#ifdef __LP64__
    int space                                                OBJC2_UNAVAILABLE;
#endif
    /* variable length structure */
    struct objc_ivar ivar_list[1]                            OBJC2_UNAVAILABLE;
} 
```

`objc_method_list`：存储了类的方法列表，可以通过`class_copyMethodList`获取。

结构体如下:

``` objc
struct objc_method {
    SEL _Nonnull method_name                                 OBJC2_UNAVAILABLE;
    char * _Nullable method_types                            OBJC2_UNAVAILABLE;
    IMP _Nonnull method_imp                                  OBJC2_UNAVAILABLE;
}                                                            OBJC2_UNAVAILABLE;

struct objc_method_list {
    struct objc_method_list * _Nullable obsolete             OBJC2_UNAVAILABLE;

    int method_count                                         OBJC2_UNAVAILABLE;
#ifdef __LP64__
    int space                                                OBJC2_UNAVAILABLE;
#endif
    /* variable length structure */
    struct objc_method method_list[1]                        OBJC2_UNAVAILABLE;
} 
```

`objc_protocol_list`：储存了类的协议列表，可以通过`class_copyProtocolList`获取。

结构体如下：

``` objc
struct objc_protocol_list {
    struct objc_protocol_list * _Nullable next;
    long count;
    __unsafe_unretained Protocol * _Nullable list[1];
};
```

此问题参考[介绍下runtime的内存模型（isa、对象、类、metaclass、结构体的存储信息等）](https://developer.aliyun.com/ask/282811)

##### 为什么要设计metaclass?

先说结论: 为了更好的**复用传递消息**.metaclass只是需要**实现复用消息传递**为目的工具.而Objective-C所有的类默认都是同一个MetaClass(通过isa指针最终指向metaclass). 因为Objective-C的特性基本上是照搬的Smalltalk,Smalltalk中的MetaClass的设计是Smalltalk-80加入的.所以Objective-C也就有了metaclass的设计.

> 本质上因为Smalltalk的面向对象的亮点是它的**消息发送机制**.

回答这个问题之前我们先回看一下上边的Objective-C的对象原型继承链![Objective-C的对象原型继承链](/assets/images/20200922IOSInterviewQuestions/20200721iOSinterviewAnswers_class_inherit2.avif)

通过上图我们明白如下 重点内容:

* **实例的实例方法函数存在类结构体中**
* **类方法函数存在metaclass结构体中**

而Objective-C的方法调用（消息）就会根据对象去找isa指针指向的Class对象中的方法列表找到对应的方法。
> isa 指向的类就是我们创建实例的类型.

通过[Why is MetaClass in Objective-C？](https://www.jianshu.com/p/ea7c42e16da8)文章我们了解到一个十分重要的概念,python和**Objective-C不太一样的是,并不是每一个类都有一个MetaClass,而是Objective-C所有的类默认都是同一个MetaClass.**

##### Smalltalk中的metaclass

Smalltalk，被公认为历史上第二个面向对象的语言，其亮点是它的**消息发送机制**。  
Smalltalk中的MetaClass的设计是Smalltalk-80加入的。而之前的Smalltalk-76，并不是每个类有一个MetaClass，而是所有类的isa指针都指向一个特殊的类，叫做Class(这种设计之后也被Java借鉴了）。  
而每个类都有自己MetaClass的设计，加入的原因是，因为Smalltalk里面，类是对象，而对象就可以响应消息，那么类的消息的响应的方法就应该由类的类去存储，而每个MetaClass就持有每个类的类方法。

##### 每个MetaClass的isa指针指向什么？

如果MetaClass再有MetaClass，那么这个关系将无穷无尽。Smalltalk里的解决方案是，指向同一个叫MetaClass的类。

##### MetaClass的isa指针指向什么？

指向他的实例，也就是实例的isa指向MetaClass，同时MetaClassisa指向实例，相互指着。

那么Smalltalk的继承关系，其实和Objective-C的很像了（后面有class的是前者的MetaClass）。

![class_inherit2_smaltalk](/assets/images/20200922IOSInterviewQuestions/20200721iOSinterviewAnswers_class_inherit2_smaltalk.avif)

##### 这时候产生了一个重要的问题，假如去掉MetaClass，把类方法放到也类里面是否可行？

这个问题，我思索许久，发现其实是一个对面向对象的哲学思想问题，要对这个问题下结论，不得不重新讲讲面向对象

##### 从Smalltalk重新认识面向对象

以前谈到面向对象，总会提到，面向对象三特征：封装、继承、多态。但其实，面向对象中也分流派，如C++这种来自Simula的设计思想的，更注重的是类的划分，因为方法调用是静态的。而如Objective-C这种借鉴Smalltalk的，更注重的是消息传递，是动态响应消息。

而面向对象三种特征，更基于的是类的划分而提出的。

这两种思想最大的不同，我认为是自上而下和自下而上的思考方式。

* 类的划分，要求类的设计者是以一个很高的层次去设计这个类，提取出类的特性和本质，进行类的构建。知道类型才可以去发送消息给对象。
* 消息传递，要求的是类的设计者以消息为起点去构建类，也就是对外界的变化进行响应，而不关心自身的类型，设计接口。尝试理解消息，无法处理则进行特殊处理。
在此不讨论两种方式的优劣之分，而着重讲讲Smalltalk这种设计。

消息传递对于面向对象的设计，其实在于给出一种对消息的解决方案。而面向对象优点之一的复用，在这种设计里，更多在于复用解决方案，而不是单纯的类本身。这种思想就如设计组件一般，关心接口，关心组合而非类本身。其实之所以有MetaClass这种设计，我的理解并不是先有MetaClass，而是在万物都是对象的Smalltalk里，向对象发送消息的基本解决方案是统一的，希望复用的。而实例和类之间用的这一套通过isa指针指向的Class单例中存储方法列表和查询方法的解决方案的流程，是应该在类上复用的，而MetaClass就顺理成章出现罢了。

##### 为什么要设计metaclass小结 

##### 回到一开始那个问题，为什么要设计MetaClass，去掉把类方法放到类里面行不行？

我的理解是，可以，但不Smalltalk。这样的设计是C++那种自上而下的设计方式，类方法也是类的一种特征描述。而Smalltalk的精髓正在于消息传递，复用消息传递才是根本目的，而MetaClass只不过是因此需要的一个工具罢了。

参考[Why is MetaClass in Objective-C？](https://www.jianshu.com/p/ea7c42e16da8)

##### **class_copyIvarList()** & **class_copyPropertyList()**区别

先说结论:

* **class_copyIvarList()** 能获取到所有的成员变量,包括 花括号内的变量(`.h`和`.m`都包括).
* **class_copyPropertyList()** 只能获取到 以`@property`关键字 声明的中属性(`.h`和`.m`都包括)

区别:

* `class_copyIvarList()`获取默认是带下划线的变量
* `class_copyPropertyList()`获取默认是不带下划线的变量名称.

> 但是以上两个方法都只能获取到当前类的属性和变量（也就是说获取不到父类的属性和变量）  

___

举例说明:

我们声明一个`ClassA` 通过 调试代码实现

``` objc
#import <Foundation/Foundation.h>
#import <objc/runtime.h>

@interface ClassA : NSObject {
    int _a;
    int _b;
    int _c;
    CGFloat d; //不推荐这样写
}

@property (nonatomic, strong) NSArray          *arrayA;
@property (nonatomic, copy  ) NSString         *stringA;
@property (nonatomic, assign) dispatch_queue_t testQueue;

@end

@implementation ClassA
@end
```
如果是通过`class_copyIvarList()`函数获取则打印如下结果.

``` sh
 --- class_copyIvarList ↓↓↓---
 _a
 _b
 _c
 d
 _arrayA
 _stringA
 _testQueue
 --------------END----------------
```

如果是通过`class_copyPropertyList()`函数获取则打印如下结果.

``` sh
 --- class_copyPropertyList ↓↓↓---
 arrayA
 stringA
 testQueue
 --------------END----------------
```

debug代码如下:

``` objc
- (void)printIvarOrProperty {
    NSLog(@"--- class_copyPropertyList ↓↓↓---");
    ClassA *classA = [[ClassA alloc] init];
    unsigned int propertyCount;
    objc_property_t *result = class_copyPropertyList(object_getClass(classA), &propertyCount);
    for (unsigned int i = 0; i < propertyCount; i++) {
        objc_property_t objc_property_name = result[i];
        NSLog(@"%@",[NSString stringWithFormat:@"%s", property_getName(objc_property_name)]);
    }
    free(result);
    NSLog(@"--------------END----------------");
    NSLog(@"--- class_copyIvarList ↓↓↓---");
    Ivar *iv = class_copyIvarList(object_getClass(classA), &propertyCount);
    for (unsigned int i = 0; i < propertyCount; i++) {
        Ivar ivar = iv[i];
        NSLog(@"%@",[NSString stringWithFormat:@"%s", ivar_getName(ivar)]);
    }
    free(iv);
    NSLog(@"--------------END----------------");
}
```

以上[demo点击这里下载](https://github.com/sunyazhou13/IvarAndPropertyDemo)

___

下面我们看下[objc的源码](https://github.com/sunyazhou13/objc-runtime)

以下代码位于`objc-runtime-new.mm`中

``` c++
/***********************************************************************
* class_copyPropertyList. Returns a heap block containing the 
* properties declared in the class, or nil if the class 
* declares no properties. Caller must free the block.
* Does not copy any superclass's properties.
* Locking: read-locks runtimeLock
**********************************************************************/
objc_property_t *
class_copyPropertyList(Class cls, unsigned int *outCount)
{
    if (!cls) {
        if (outCount) *outCount = 0;
        return nil;
    }

    mutex_locker_t lock(runtimeLock);

    checkIsKnownClass(cls);
    ASSERT(cls->isRealized());
    
    auto rw = cls->data();

    property_t **result = nil;
    unsigned int count = rw->properties.count();
    if (count > 0) {
        result = (property_t **)malloc((count + 1) * sizeof(property_t *));

        count = 0;
        for (auto& prop : rw->properties) {
            result[count++] = &prop;
        }
        result[count] = nil;
    }

    if (outCount) *outCount = count;
    return (objc_property_t *)result;
}
```
通过源码我们可以看到 

``` c
auto rw = cls->data();
rw->properties; //通过rw直接拿到properties
```
通过rw直接拿到properties,然后遍历拿出想要的 以`@property`关键字 声明变量名称.

`properties `详细内容 还请异步运行时源码看下这里篇幅限制就不啰嗦了.

--- 

``` c++
/***********************************************************************
* class_copyIvarList
* fixme
* Locking: read-locks runtimeLock
**********************************************************************/
Ivar *
class_copyIvarList(Class cls, unsigned int *outCount)
{
    const ivar_list_t *ivars;
    Ivar *result = nil;
    unsigned int count = 0;

    if (!cls) {
        if (outCount) *outCount = 0;
        return nil;
    }

    mutex_locker_t lock(runtimeLock);

    ASSERT(cls->isRealized());
    
    if ((ivars = cls->data()->ro->ivars)  &&  ivars->count) {
        result = (Ivar *)malloc((ivars->count+1) * sizeof(Ivar));
        
        for (auto& ivar : *ivars) {
            if (!ivar.offset) continue;  // anonymous bitfield
            result[count++] = &ivar;
        }
        result[count] = nil;
    }
    
    if (outCount) *outCount = count;
    return result;
}
```
这里就一个关键点

``` c
ivars = cls->data()->ro->ivars
```
拿到ivars.

由于这两者拿到的成员不一样所以两个API就会有区别.

##### `class_rw_t` 和 `class_ro_t` 的区别

先说结论: 

* 两个结构体都存放着当前类的属性、实例变量、方法、协议等.
* `class_ro_t`存放的是编译期间就确定的.
* 而`class_rw_t`是在runtime时才确定，它会先将`class_ro_t`的内容拷贝过去，然后再将当前类的分类的这些属性、方法等拷贝到其中。所以可以说`class_rw_t`是`class_ro_t`的超集，当然实际访问类的方法、属性等也都是访问的`class_rw_t`中的内容.

___

##### 下面我来深入了解两者具体是什么

首先我们需要了解它俩的由来,在`objc_class`我们知道有一个成员变量叫`isa`,我们这里要介绍的是`objc_class`的另一成员变量`bits`.

`objc_class`的结构如下:

![objc_class的结构](/assets/images/20200922IOSInterviewQuestions/20200721iOSinterviewAnswers_objc_class_struct.avif)

`bits` 用来存储类的属性，方法，协议等信息。它是一个`class_data_bits_t`类型

`class_data_bits_t` 如下:

``` objc
struct class_data_bits_t {
    uintptr_t bits;
    // method here
}
```
这个结构体只有一个`64bit`的成员变量`bits`，先来看看这`64bit`分别存放的什么信息：

![objc_class_bits](/assets/images/20200922IOSInterviewQuestions/20200721iOSinterviewAnswers_objc_class_bits.avif)

* `is_swift` : 第一个bit，判断类是否是Swift类
* `has_default_rr` ：第二个bit，判断当前类或者父类含有默认的`retain/release/autorelease/retainCount/_tryRetain/_isDeallocating/retainWeakReference/allowsWeakReference` 方法
* `require_raw_isa` ：第三个bit， 判断当前类的实例是否需要`raw_isa`
* `data` : 第4-48位，存放一个指向class_rw_t结构体的指针，该结构体包含了该类的属性，方法，协议等信息。至于为何只用44bit来存放地址

##### `class_rw_t` 和` class_ro_t`

先来看看两个结构体的内部成员变量

``` objc
struct class_rw_t {
    uint32_t flags;
    uint32_t version;

    const class_ro_t *ro;

    method_array_t methods;
    property_array_t properties;
    protocol_array_t protocols;

    Class firstSubclass;
    Class nextSiblingClass;
};
```

``` objc
struct class_ro_t {
    uint32_t flags;
    uint32_t instanceStart;
    uint32_t instanceSize;
    uint32_t reserved;

    const uint8_t * ivarLayout;

    const char * name;
    method_list_t * baseMethodList;
    protocol_list_t * baseProtocols;
    const ivar_list_t * ivars;

    const uint8_t * weakIvarLayout;
    property_list_t *baseProperties;
};
```

`class_rw_t`结构体内有一个指向`class_ro_t`结构体的指针.

每个类都对应有一个`class_ro_t`结构体和一个`class_rw_t`结构体。在编译期间，`class_ro_t`结构体就已经确定，`objc_class`中的`bits`的`data`部分存放着该结构体的地址。在`runtime`运行之后，具体说来是在运行`runtime`的`realizeClass` 方法时，会生成`class_rw_t`结构体，该结构体包含了`class_ro_t`，并且更新`data`部分，换成`class_rw_t`结构体的地址。

用两张图来说明这个过程：

类的`realizeClass`运行之前：  
![before_bits](/assets/images/20200922IOSInterviewQuestions/20200721iOSinterviewAnswers_before_bits.avif)

类的`realizeClass`运行之后：

![after_bits](/assets/images/20200922IOSInterviewQuestions/20200721iOSinterviewAnswers_after_bits.avif)

细看两个结构体的成员变量会发现很多相同的地方，他们都存放着当前类的属性、实例变量、方法、协议等等。区别在于：`class_ro_t`存放的是编译期间就确定的；而`class_rw_t`是在`runtime`时才确定，它会先将`class_ro_t`的内容拷贝过去，然后再将当前类的分类的这些属性、方法等拷贝到其中。所以可以说`class_rw_t`是`class_ro_t`的超集，当然实际访问类的方法、属性等也都是访问的`class_rw_t`中的内容

属性(property)存放在`class_rw_t`中，实例变量(ivar)存放在`class_ro_t`中。

详细内容请 参考资料[Objective-C runtime - 属性与方法](http://vanney9.com/2017/06/05/objective-c-runtime-property-method/)

##### category如何被加载的,两个category的load方法的加载顺序，两个category的同名方法的加载顺序

结论: 

1. category 是 这样 `realizeClass ` -> `methodizeClass()` -> `attachCategories()` 一步步被加载的.
2. 主类与分类的加载顺序是:**主类优先于分类加载,无关编译顺序**.
3. 分类间的加载顺序取决于编译的顺序:**编译在前则先加载,编译在后则后加载**.

---

##### category如何被加载的

我在运行时的源码 `objc-runtime-new.mm`中找到如下:

```  objc
static Class realizeClassWithoutSwift(Class cls, Class previously)
{
	...
	// Attach categories  被加载
	methodizeClass(cls, previously);
	return cls;
}
```
`realizeClass ` -> `methodizeClass()` -> `attachCategories()`

核心是在methodizeClass()函数中实现的.

``` c
static void methodizeClass(Class cls)
{
    runtimeLock.assertLocked();
    bool isMeta = cls->isMetaClass();
    auto rw = cls->data();
    auto ro = rw->ro;
    ...
    property_list_t *proplist = ro->baseProperties;
    if (proplist) {
        rw->properties.attachLists(&proplist, 1);
    }
    ...
    // Attach categories.
    category_list *cats = unattachedCategoriesForClass(cls, true /*realizing*/);
    attachCategories(cls, cats, false /*don't flush caches*/);
    ...    
    if (cats) free(cats);

}
```
通过上述代码我们发现`ro->baseProperties;` ,  baseProperties 在前，category 在后,

``` objc
property_list_t *proplist = ro->baseProperties;
if (proplist) {
  rw->properties.attachLists(&proplist, 1);
}
```
但决定顺序的是 rw->`properties.attachLists ()`这个方法.

``` c
/// category 被附加进去
void attachLists(List* const * addedLists, uint32_t addedCount) {
    if (addedCount == 0) return;
    if (hasArray()) {
        // many lists -> many lists
        uint32_t oldCount = array()->count;
        uint32_t newCount = oldCount + addedCount;
        setArray((array_t *)realloc(array(), array_t::byteSize(newCount)));
        array()->count = newCount;
        // 将旧内容移动偏移量 addedCount 然后将 addedLists copy 到起始位置
        /*
            struct array_t {
                    uint32_t count;
                    List* lists[0];
                    };
        */
        memmove(array()->lists + addedCount, array()->lists, 
                oldCount * sizeof(array()->lists[0]));
        memcpy(array()->lists, addedLists, 
               addedCount * sizeof(array()->lists[0]));
    }
    else if (!list  &&  addedCount == 1) {
        // 0 lists -> 1 list
        list = addedLists[0];
    } 
    else {
        // 1 list -> many lists
        List* oldList = list;
        uint32_t oldCount = oldList ? 1 : 0;
        uint32_t newCount = oldCount + addedCount;
        setArray((array_t *)malloc(array_t::byteSize(newCount)));
        array()->count = newCount;
        if (oldList) array()->lists[addedCount] = oldList;
        memcpy(array()->lists, addedLists, 
        addedCount * sizeof(array()->lists[0]));
    }
}
```
所以 category 的属性总是在前面的，baseClass的属性被往后偏移了。

##### 两个category的load方法的加载顺序

``` txt
A class’s +load method is called after all of its superclasses’ +load methods.
一个类的+load方法在其父类的+load方法后调用

A category +load method is called after the class’s own +load method.
一个Category的+load方法在被其扩展的类的自有+load方法后调用
```
结论: 主类与分类的加载顺序是:**主类优先于分类加载,无关编译顺序**.

##### 两个category的同名方法的加载顺序

应用程序 image 镜像加载到内存中时， `Category` 解析的过程，注意下面的 `while(i--)` 循环 这里倒序将 `category` 中的协议 方法 属性添加到了` rw = cls->data() `中的 `methods/properties/protocols`中。

``` objc
static void 
attachCategories(Class cls, category_list *cats, bool flush_caches)
{
    if (!cats) return;
    if (PrintReplacedMethods) printReplacements(cls, cats);

    bool isMeta = cls->isMetaClass();

    // fixme rearrange to remove these intermediate allocations
    method_list_t **mlists = (method_list_t **)
        malloc(cats->count * sizeof(*mlists));
    property_list_t **proplists = (property_list_t **)
        malloc(cats->count * sizeof(*proplists));
    protocol_list_t **protolists = (protocol_list_t **)
        malloc(cats->count * sizeof(*protolists));

    // Count backwards through cats to get newest categories first
    int mcount = 0;
    int propcount = 0;
    int protocount = 0;
    int i = cats->count;
    bool fromBundle = NO;
    while (i--) {
        auto& entry = cats->list[i];

        method_list_t *mlist = entry.cat->methodsForMeta(isMeta);
        if (mlist) {
            mlists[mcount++] = mlist;
            fromBundle |= entry.hi->isBundle();
        }

        property_list_t *proplist = 
            entry.cat->propertiesForMeta(isMeta, entry.hi);
        if (proplist) {
            proplists[propcount++] = proplist;
        }

        protocol_list_t *protolist = entry.cat->protocols;
        if (protolist) {
            protolists[protocount++] = protolist;
        }
    }
    auto rw = cls->data();
        
    // 注意下面的代码，上面采用倒序遍历方式，所以后编译的 category 会先add到数组的前部
    prepareMethodLists(cls, mlists, mcount, NO, fromBundle);
    rw->methods.attachLists(mlists, mcount);
    free(mlists);
    if (flush_caches  &&  mcount > 0) flushCaches(cls);

    rw->properties.attachLists(proplists, propcount);
    free(proplists);

    rw->protocols.attachLists(protolists, protocount);
    free(protolists);
}
```

所以结论是:分类间的加载顺序取决于编译的顺序:编译在前则先加载,编译在后则后加载

这个问题网上有很多例子 就不多在这举例了.

##### `category` & `extension`区别，能给NSObject添加Extension吗，结果如何

##### `category`

* 运行时添加分类属性/协议/方法
* 分类添加的方法会“覆盖”原类方法，因为方法查找的话是从头至尾，一旦查找到了就停止了
* 同名分类方法谁生效取决于编译顺序，image 读取的信息是倒序的，所以编译越靠后的越先读入
* 名字相同的分类会引起编译报错；

##### `extension`

* 编译时决议
* 只以声明的形式存在，多数情况下就存在于 .m 文件中；
* 不能为系统类添加扩展

可以给类添加成员变量，但是是私有的 可以给类添加方法，但是是私有的 添加的属性和方法是类的一部分，在编译期就决定的。在编译器和头文件的@interface和实现文件里的@implement一起形成了一个完整的类。 伴随着类的产生而产生，也随着类的消失而消失

> **必须有类的源码才可以给类添加extension**!!!

##### `category` & `extension`区别

* Category的小括号中有名字,而Extension没有;
* Category只能扩充方法,不能扩充成员变量和属性;
* 如果Category声明了声明了一个属性,那么Category只会生成这个属性的set,get方法的声明,也就不是会实现.所以对于系统一些类，如nsstring，就无法添加类扩展 不能给NSObject添加Extension，因为在extension中添加的方法或属性必须在源类的文件的.m文件中实现才可以，即：你必须有一个类的源码才能添加一个类的`extension`

##### 能给NSObject添加Extension吗，结果如何?

不能 因为没有NSObject的.m源码文件.

> 如果能的话那应该不叫Extension.或者我们自己通过运行时的api自己造一套ExtensionDIY.结果就是你用的根本不能称为`Extension`,而是api调用而已. 

##### 消息转发机制，消息转发机制和其他语言的消息机制优劣对比

 > 前言: 了解消息转发之前我们有必要了解一些Objective-C中的消息传递机制

##### 消息传递机制

在Objective-C中,我们通过`实例变量(对象)`或者`类方法名`调用一个方法,那么我们实际上是在发送一条消息

``` objc
id returnValue = [someObject messageName:parameter];  //实例调用方式
id returnValue = [ClassA messageName:parameter];  //类调用方式
```
上述`someObject`和`ClassA`是接收者(receiver)，`messageName:`是选择器(`selector`),选择器和参数合起来称为消息(`message`)。编译器看到此消息后，将其转换为一条标准的c语言函数调用，所调用的函数乃是消息传递机制中的核心函数：`objc_msgSend()`。

``` c
void objc_msgSend(id self, SEL cmd, ...)
```
第一个参数代表接收者，第二个参数代表选择子，后续参数就是消息中的那些参数
编译器会把刚才的那个例子中的消息转换为如下函数：

``` objc
id returnValue = objc_msgSend(someObject, @selector(messageName:),parameter);
id returnValue = objc_msgSend(ClassA, @selector(messageName:),parameter);
```
`objc_msgSend()`函数会依据接收者与选择器的类型来调用适当的方法.为了完成此操作，该方法需要在接收者所属的类中搜寻其“方法列表”(也就是上文我们说的`class_ro_t`中的method_list)。找到则跳到实现代码，否则，就沿着继承体系继续向上查找，如果还没有则执行消息转发操作。对于其他的“边界情况”，则需要交由Objective-c运行环境的另一些函数来处理：

``` c
objc_msgSend_stret  //待发送的消息返回结构体时
objc_msgSend_fpret  //消息返回的是浮点型
objc_msgSendSuper   //如果要给超类发送消息
```

##### 消息转发机制

结合上边的消息传递机制,在Objective-C中如果给一个对象发送一条它无法处理的消息，就会进入下图描述的消息转发(Message Forwarding)流程

![methodforward](/assets/images/20200922IOSInterviewQuestions/20200721iOSinterviewAnswers_methodforward.avif)

在objc中消息转发需要经历3个阶段  `resolveInstanceMethod` -> `forwardingTargetForSelectoer` -> `forwardInvocation` ->`消息未能处理`。  

* 第一阶段:**动态方法解析(Dynamic Method Resolution)**也就是在所属的类中先征询接收者,看其是否能动态加方法，来处理当前这个**未知选择器**
* 第二阶段:**替换消息接收者快速转发**
* 第三阶段:**完全消息转发机制**

##### 第一阶段:**动态方法解析(Dynamic Method Resolution)**

对象在受到无法解读的消息后，首先将调用其所属类的下列类方法:  

``` objc
+ (BOOL)resolveClassMethod:(SEL)sel OBJC_AVAILABLE(10.5, 2.0, 9.0, 1.0, 2.0);
+ (BOOL)resolveInstanceMethod:(SEL)sel OBJC_AVAILABLE(10.5, 2.0, 9.0, 1.0, 2.0);
```
> 这俩方法在NSObject.h中    

返回一个`Boolean`类型，表示这个类是否能新增一个实例方法以处理选择器.

在 消息转发过程中,我们可以使用`resolveInstanceMethod:`动态的将一个方法添加到一个类中.

例下面示例代码:

``` objc
@implementation MyClass
+ (BOOL)resolveInstanceMethod:(SEL)aSEL
{
    if (aSEL == @selector(resolveThisMethodDynamically)) {
          class_addMethod([self class], aSEL, (IMP) dynamicMethodIMP, "v@:");
          return YES;
    }
    return [super resolveInstanceMethod:aSEL];
}
@end
```

这里我们用到一个运行时函数`class_addMethod()`.

``` c
BOOL 
class_addMethod(Class cls, SEL name, IMP imp, const char *types)
{
    if (!cls) return NO;

    mutex_locker_t lock(runtimeLock);
    return ! addMethod(cls, name, imp, types ?: "", NO);
}
```

*  `class_addMethod()`最后一个参数叫做`types`，是一个描述方法的参数类型的字符串.
* `v`代表`void`
* `@`代表对象或者说`id类型`
* `:`(这个冒号)代表方法选择器SEL

具体代表什么不是我们瞎写的,得按照苹果的这个标准 [Objective-C Runtime Programming Guide->Type Encodings](https://developer.apple.com/library/archive/documentation/Cocoa/Conceptual/ObjCRuntimeGuide/Articles/ocrtTypeEncodings.html#//apple_ref/doc/uid/TP40008048-CH100-SW1)

上面的`dynamicMethodIMP`，返回值是`void`，两个入参分别是`id`和`SEL`，所以描述这个方法的参数类型的字符串就是`v@:`

这个阶段的意义是为一个类动态提供方法实现,严格来说，还没进入消息转发流程。

`resolveInstanceMethod:` 控制着下面两个方法是否会被调用

* `respondsToSelector:`  
* `instancesRespondToSelector:`  

> 也就是说，如果`resolveInstanceMethod:`返回了`YES`，那么`respondsToSelector:`和`instancesRespondToSelector:`都会返回`YES`.

##### 第二阶段：替换消息接收者(快速转发)

如果第一阶段中`resolveInstanceMethod:`返回NO,就会调用`forwardingTargetForSelector:`询问是否把消息转发给另一个对象.消息的接收者就改变了。

``` objc
- (id)forwardingTargetForSelector:(SEL)aSelector {
    return someOtherObject;
}
```

##### 第三阶段：完全消息转发机制

如果第二阶段的`forwardingTargetForSelector:`返回了`nil`，这就进入了所谓完全消息转发的机制。

首先调用`methodSignatureForSelector:`为要转发的消息返回正确的签名：

``` objc
- (void)forwardInvocation:(NSInvocation *)anInvocation {
    NSLog(@"forwardInvocation");
    SomeOtherObject *someOtherObject = [SomeOtherObject new];
    if ([someOtherObject respondsToSelector:[anInvocation selector]]) {
        [anInvocation invokeWithTarget:someOtherObject];
    } else {
        [super forwardInvocation:anInvocation];
    }
}
```

上面代码是将消息转发给其他对象，其实这与第二阶段中示例代码做的事情是一样的。区别就在于这个阶段会有一个`NSInvocation`对象。[`NSInvocation`](https://developer.apple.com/documentation/foundation/nsinvocation?language=objc)是一个用来存储和转发消息的对象。它包含了一个Objective-C消息的所有元素：一个target，一个selector，参数和返回值。每个元素都可以被直接设置。

> `NSInvocation`可以简单理解为一个对象把我们用到 selector方法和对象都存储了一下,然后哪个是指向我们需要调用的指针对象.

所以不同于第二阶段，在这个阶段你可以：

* 把消息存储，在你觉得合适的时机转发出去，或者不处理这个消息。
* 修改消息的target，selector，参数等
* 多次转发这个消息，转发给多个对象

显然在这个阶段，你可以对一个OC消息做更多的事情

---

##### 消息转发机制和其他语言的消息机制优劣对比

这个目前没有深入其它编程语言的运行时层面,比如C的底层或者C++的底层或者Java的底层消息传递这里提供 一个android的类似消息转发的文章（探索 Android App Bundle）

##### 在方法调用的时候，方法查询-> 动态解析-> 消息转发 之前做了什么

Objective-C 实例对象执行方法步骤

1. 获取 receiver 对应的类 Class
2. 在 Class 缓存列表中(就是`objc_class`里的`cache_t`到`class_ro_t`的方法list)根据选择子`selector`查找`IMP`
3. 若缓存中没有找到，则在方法列表中继续查找.
4. 若方法列表没有，则从父类查找，重复以上步骤.
5. 若最终没有找到，则进行消息转发操作.

* 方法查询之前 要知道  receiver和 selector.主要是要明确我们是哪个实例调用了哪个方法.  
* 动态解析之前要 在所属的类中先征询接收者,看其是否能动态加方法，来处理当前这个未知选择器.
* 消息转发 之前 要询问是否把消息转发给另一个对象. 

> 如果更深入的而理解 那应该是 objc_msgSend() 为啥是汇编实现的,上面的那些方法 调用之前 汇编的哪些指令被执行

这里找到两篇文章可以参考一下  
[深入了解Objective-C消息发送与转发过程](https://chipengliu.github.io/2019/06/02/objc-msgSend-forward/)   
[汇编语言编写的，其中具体过程细节](https://chipengliu.github.io/2019/04/07/objc-msg-armd64/)

##### `IMP`、`SEL`、`Method`的区别和使用场景

* `IMP` : 是方法的具体实现(指针)
* `SEL` :方法名称
* `Method `:是objc_method类型指针，它是一个结构体 ,如下:

	``` objc
	struct objc_method {
	    SEL _Nonnull method_name                                 OBJC2_UNAVAILABLE;
	    char * _Nullable method_types                            OBJC2_UNAVAILABLE;
	    IMP _Nonnull method_imp                                  OBJC2_UNAVAILABLE;
	}
	```  

使用场景

* 例如 Button添加Target和Selector的时候.或者 实现类的`swizzle`的时候会用到，通过`class_getInstanceMethod(class, SEL)`来获取类的方法`Method`，其中用到了SEL作为方法名

* 例如 给类动态添加方法，此时我们需要调用class_addMethod(Class, SEL, IMP, types)，该方法需要我们传递一个方法的实现函数IMP，例如:

``` objc
static void funcName(id receiver, SEL cmd, 方法参数...) {
   // 方法具体的实现   
}
```

> SEL相当于 方法的类型 关键字.

##### `load`、`initialize`方法的区别什么？在继承关系中他们有什么区别

在Objective-C的类被加载和初始化的时候, 类 是 可以收到 方法回调的.

``` objc
- (void)load;
- (void)initialize;
```

##### `+load`

`+ load`方法是在这个文件(就是你复写的子类化的class)被程序装载时调用,只要是在Xcode `Compile Sources`中出现的文件总是会被装载，这与这个类是否被用到无关，因此+load方法总是在`main()`函数之前调用.

调用时机比较早，运行环境有不确定因素。具体说来，在iOS上通常就是App启动时进行加载，但当load调用的时候，并不能保证所有类都加载完成且可用，必要时还要自己负责做auto release处理。

> 补充上面一点，对于有依赖关系的两个库中，被依赖的类的+load会优先调用。但在一个库之内，父、子类、类别之间调用有顺序，不同类之间调用顺序是不确定的。

* 关于继承：对于一个类而言，没有+load方法实现就不会调用，不会考虑对NSObject的继承，就是不会沿用父类的+load。
* 父类和本类的调用：父类的方法优先于子类的方法。一个类的+load方法不用写明`[super load]`，父类就会收到调用。
* 本类和Category的调用：本类的方法优先于类别(Category)中的方法。Category的+load也会收到调用，但顺序上在本类的+load调用之后。
* 不会直接触发initialize的调用。

##### `+initialize`

`+initialize`方法是在类或它的子类收到第一条消息之前被调用的，这里所指的消息包括实例方法和类方法的调用，并且只会调用一次。`initialize`方法实际上是一种惰性(lazy load)调用，也就是说如果一个类一直没被用到，那它的initialize方法也不会被调用，这一点有利于节约资源.

runtime 使用了发送消息 `objc_msgSend` 的方式对 `+initialize` 方法进行调用。也就是说 `+initialize` 方法的调用与普通方法的调用是一样的，走的都是`发送消息的流程`。换言之，如果子类没有实现 +initialize 方法，那么继承自父类的实现会被调用；如果一个类的分类实现了 `+initialize` 方法，那么就会对这个类中的实现造成覆盖(override)。

* initialize的自然调用是在第一次主动使用当前类的时候。
* 在initialize方法收到调用时，运行环境基本健全。
* 关于继承：和load不同，即使子类不实现initialize方法，会把父类的实现继承过来调用一遍，就是会沿用父类的+initialize。（沿用父类的方法中，self还是指子类）
* 父类和本类的调用：子类的+initialize将要调用时会激发父类调用的+initialize方法，所以也不需要在子类写明[super initialize]。(本着除主动调用外，只会调用一次的原则，如果父类的+initialize方法调用过了，则不会再调用)
* 本类和Category的调用：Category中的+initialize方法会覆盖本类的方法，只执行一个Category的+initialize方法。

下面是我整理的一个表格希望对解释这俩方法有帮助:

| | + load |  + initialize | 
| ------| ------ | ------ |
| 调用方式 | 直接使用函数内存地址  | objc_msgSend()方式  |
| 调用时机 | 被程序装载时调用main()函数之前,就是被添加到runtime时 | 在本类或它的子类收到第一条消息之前被调用 |
| 是否被系统单次调用(除主动调用外) | 是 | 是 |
| 运行时环境是否稳定| 不确定 | 稳定 |
| 线程是否安全 | 默认是安全的(已加锁) | 安全(已加锁 ) |
| 特性 | 由于非`objc_msgSend()`方式调用就使得 +load 方法拥有了一个非常有趣的特性，那就是子类、父类和分类中的 +load 方法的实现是被区别对待的。也就是说如果子类没有实现 +load 方法，那么当它被加载时 runtime 是不会去调用父类的 +load 方法的。同理，当一个类和它的分类都实现了 +load 方法时，两个方法都会被调用 | +initialize 方法的调用与普通方法的调用是一样的，如果子类没有实现 +initialize 方法，那么继承自父类的实现会被调用；如果一个类的分类实现了 +initialize 方法，那么就会对这个类中的实现造成覆盖 |

参考[类方法load和initialize的区别](https://cloud.tencent.com/developer/article/1355957)

##### 在继承关系中他们有什么区别

super的方法会成功调用，但是这是多余的，因为runtime会自动对父类的+load方法进行调用，而+initialize则会随子类自动激发父类的方法（如Apple文档中所言）不需要显式调用。另一方面，如果父类中的方法用到的self（像示例中的方法），其指代的依然是类自身，而不是父类

##### 说说消息转发机制的优劣

优点: 
  
* 利用消息转发机制可以无代码侵入的实现多重代理，让不同对象可以同时代理同个回调，然后在各自负责的区域进行相应的处理，降低了代码的耦合程度。  
* 使用 @synthesize 可以为 @property 自动生成 getter 和 setter 方法（现 Xcode 版本中，会自动生成），而 @dynamic 则是告诉编译器，不用生成 getter 和 setter 方法。当使用 @dynamic 时，我们可以使用消息转发机制，来动态添加 getter 和 setter 方法。当然你也用其他的方法来实现。

缺点:

* Objective-C本身不支持多继承，这是因为消息机制名称查找发生在运行时而非编译时，很难解决多个基类可能导致的二义性问题，但是可以通过消息转发机制在内部创建多个功能的对象，把不能实现的功能给转发到其他对象上去，这样就做出来一种多继承的假象。转发和继承相似，可用于为OC编程添加一些多继承的效果，一个对象把消息转发出去，就好像他把另一个对象中方法接过来或者“继承”一样。消息转发弥补了objc不支持多继承的性质，也避免了因为多继承导致单个类变得臃肿复杂。

#### 小结

本篇讲述的面试题中的**runtime相关问题**之**结构模型**部分。下一章打算继续讲一下 **runtime相关问题**之**内存管理**,这样循序渐进把相关面试的文章都讲完. 

这里不得不说 这样的面试确实很有挑战,顺便 我也喷一下阿里 头条希望厚道一点,有问题可以但是也要有答案.这件事 让我观察出 这两家公司干事 有头没尾,能善始未能善终.

### 2. runtime相关问题2


本篇我们来讲一下 [阿里、字节：一套高效的iOS面试题](https://mp.weixin.qq.com/s/bDnsaD__ZpdHIk3_So382w) 中的runtime相关问题部分的内存管理相关的内容.

#### runtime相关问题之 内存管理

基本内容包括:

* weak的实现原理？SideTable的结构是什么样的
* 关联对象的应用？系统如何实现关联对象的
* 关联对象的如何进行内存管理的？关联对象如何实现weak属性
* Autoreleasepool的原理？所使用的数据结构是什么
* ARC的实现原理？ARC下对retain, release做了哪些优化
* ARC下哪些情况会造成内存泄漏

#### weak的实现原理？SideTable的结构是什么样的

先说结论:

* `weak表`其实是一个hash(哈希)表.`Key`是所指对象的地址，`Value`是`weak`指针的地址数组.实现原理是通过新旧表的更新指针方式,对weak对象单独存储于`SideTable`中的`weak_table_t`(类型)  `weak_table`表中,通过函数`objc_initWeak()`->`storeWeak()`函数中的新旧`SideTable`(结构体)表来实现
* `SideTable`是一个结构体，内部主要有引用计数表和弱引用表两个成员，内存存储的其实都是对象的地址和引用计数和weak变量的地址，而不是对象本身的数据,它的结构如下

``` objc
struct SideTable {
    spinlock_t slock;
    RefcountMap refcnts;
    weak_table_t weak_table;
    SideTable() {
        memset(&weak_table, 0, sizeof(weak_table));
    }
    ~SideTable() {
        _objc_fatal("Do not delete SideTable.");
    }
    void lock() { slock.lock(); }
    void unlock() { slock.unlock(); }
    void forceReset() { slock.forceReset(); }
    // Address-ordered lock discipline for a pair of side tables.
    template<HaveOld, HaveNew>
    static void lockTwo(SideTable *lock1, SideTable *lock2);
    template<HaveOld, HaveNew>
    static void unlockTwo(SideTable *lock1, SideTable *lock2);
};
```

##### weak实现原理

实现原理概括分为3个时机

* 1.初始化
* 2.添加引用
* 3.释放

##### 1.初始化时候

`runtime`会调用`objc_initWeak`函数，初始化一个新的`weak`指针指向对象的地址.

我们引入一段测试代码

``` objc
NSObject *obj = [[NSObject alloc] init];
id __weak obj1 = obj;
```

当我们初始化一个weak变量时，`runtime`会调用`NSObject.mm`中的`objc_initWeak()`函数。这个函数在Clang中的声明如下：

``` objc
id objc_initWeak(id *location, id newObj) {
    if (!newObj) { // 查看对象实例是否有效 无效对象直接导致指针释放
        *location = nil;
        return nil;
    }
    // 这里传递了三个 bool 数值 old, new, crash.使用 template 进行常量参数传递是为了优化性能
    return storeWeak<DontHaveOld, DoHaveNew, DontCrashIfDeallocating>
        (location, (objc_object*)newObj);
}
```

可以看出，这个函数仅仅是一个深层函数的调用入口，而一般的入口函数中，都会做一些简单的判断（例如 `objc_msgSend` 中的缓存判断），这里判断了其指针指向的类对象是否有效，无效直接释放，不再往深层调用函数。否则，object将被注册为一个指向value的`__weak`对象。而这事应该是`objc_storeWeak`函数干的.  

> 注意：	`objc_initWeak`函数有一个前提条件：就是object必须是一个没有被注册为`__weak`对象的有效指针。而value则可以是null，或者指向一个有效的对象.

##### 2.添加引用时

`objc_initWeak`函数会调用 `objc_storeWeak() `函数,`objc_storeWeak() `则会调用`storeWeak()`函数， `storeWeak()`的作用是更新指针指向，创建对应的弱引用表

模板

``` c
// HaveOld:  true - 变量有值 ,false - 需要被及时清理，当前值可能为 nil
// HaveNew:  true - 需要被分配的新值，当前值可能为nil, false - 不需要分配新值
// CrashIfDeallocating: true - 说明 newObj 已经释放或者 newObj 不支持弱引用，该过程需要暂停,false - 用 nil 替代存储
template <HaveOld haveOld, HaveNew haveNew,CrashIfDeallocating crashIfDeallocating>
```
weak实现函数 **该过程用来更新弱引用指针的指向**.

``` objc
static id 
storeWeak(id *location, objc_object *newObj)
{
    ASSERT(haveOld  ||  haveNew);
    if (!haveNew) ASSERT(newObj == nil);  
    // 初始化 previouslyInitializedClass 指针.
    Class previouslyInitializedClass = nil;
    id oldObj;
    // 声明两个 SideTable,① 新旧散列创建
    SideTable *oldTable;
    SideTable *newTable;
    //获得新值和旧值的锁存位置(用地址作为唯一标示),通过地址来建立索引标志,防止桶重复,下面指向的操作会改变旧值.
    if (haveOld) {
        oldObj = *location;// 更改指针，获得以 oldObj 为索引所存储的值地址
        oldTable = &SideTables()[oldObj];
    } else {
        oldTable = nil;
    }
    if (haveNew) {
        newTable = &SideTables()[newObj];// 更改新值指针，获得以 newObj 为索引所存储的值地址
    } else {
        newTable = nil;
    }
    // 加锁操作，防止多线程中竞争冲突
    SideTable::lockTwo<haveOld, haveNew>(oldTable, newTable);
	// 避免线程冲突重处理,location 应该与 oldObj 保持一致，如果不同，说明当前的 location 已经处理过 oldObj 可是又被其他线程所修改
    if (haveOld  &&  *location != oldObj) {
        SideTable::unlockTwo<haveOld, haveNew>(oldTable, newTable);
        goto retry;
    }
    // 防止弱引用间死锁,并且通过 +initialize 初始化构造器保证所有弱引用的 isa 非空指向
    if (haveNew  &&  newObj) {
        Class cls = newObj->getIsa();// 获得新对象的 isa 指针
        // 判断 isa 非空且已经初始化
        if (cls != previouslyInitializedClass  &&  
            !((objc_class *)cls)->isInitialized()) 
        { 
            SideTable::unlockTwo<haveOld, haveNew>(oldTable, newTable);/ 解锁
            class_initialize(cls, (id)newObj); //如果该类已经完成执行 +initialize 方法是最理想情况,如果该类 +initialize 在线程中,例如 +initialize 正在调用 storeWeak 方法,需要手动对其增加保护策略，并设置 previouslyInitializedClass 指针进行标记
            previouslyInitializedClass = cls;
            goto retry; //重试
        }
    }
    // ② 清除旧值
    if (haveOld) {
        weak_unregister_no_lock(&oldTable->weak_table, oldObj, location);
    }
	 // ③ 分配新值
    if (haveNew) {
        newObj = (objc_object *)
            weak_register_no_lock(&newTable->weak_table, (id)newObj, location, 
                                  crashIfDeallocating);
        //如果弱引用被释放 weak_register_no_lock 方法返回 nil,在引用计数表中设置若引用标记位
        if (newObj  &&  !newObj->isTaggedPointer()) {
	        //弱引用位初始化操作,引用计数那张散列表的weak引用对象的引用计数中标识为weak引用
            newObj->setWeaklyReferenced_nolock();
        }
        //之前不要设置 location 对象，这里需要更改指针指向
        *location = (id)newObj;
    }
    else {
        // 没有新值，则无需更改
    }
    
    SideTable::unlockTwo<haveOld, haveNew>(oldTable, newTable);

    return (id)newObj;
}
```

##### SideTable

SideTable就是一个结构体，内部主要有引用计数表和弱引用表两个成员，内存存储的其实都是对象的地址和引用计数和weak变量的地址，而不是对象本身的数据.
> 主要用于管理对象的引用计数和 weak 表.

我们来看图

![Side Table Structure](/assets/images/20200922IOSInterviewQuestions/20200808iOSinterviewAnswers_SideTableStructure.avif)

> 操作系统维护64个SideTable，通过对象的地址位置hash之后模64(就是%64求余数)找到指定的SideTable
每个SideTable维护了一个RefcountMap的引用计数表，key就是对象地址，value就是此对象的引用计数

``` objc
struct SideTable {
    spinlock_t slock; //保证原子操作的自旋锁
    RefcountMap refcnts; //引用计数的 hash 表
    weak_table_t weak_table; //weak 引用全局 hash 表
    ...
};

```

* slock 防止竞争的自旋锁
* refcnts 协助对象的 isa 指针的`extra_rc`共同引用计数的变量

##### weak表

弱引用hash表,`weak_table_t`类型的结构体,存储某个实例对象相关的所有弱引用信息. 定义如下:

``` objc
struct weak_table_t {
    weak_entry_t *weak_entries; // 保存了所有指向指定对象的 weak 指针
    size_t    num_entries;		 // 存储空间
    uintptr_t mask;     			// 参与判断引用计数辅助量
    uintptr_t max_hash_displacement;     // hash key 最大偏移值
};
```
这是一个全局弱引用hash表。使用不定类型对象的地址作为`key`，用`weak_entry_t`类型结构体对象作为`value`,其中的`weak_entries` 成员,即为弱引用表入口.

其中`weak_entry_t`是存储在弱引用表中的一个内部结构体，它负责维护和存储指向一个对象的所有弱引用hash表。其定义如下：

``` objc
typedef DisguisedPtr<objc_object *> weak_referrer_t;
struct weak_entry_t {
    DisguisedPtr<objc_object> referent;
    union {
        struct {
            weak_referrer_t *referrers;
            uintptr_t        out_of_line_ness : 2;
            uintptr_t        num_refs : PTR_MINUS_2;
            uintptr_t        mask;
            uintptr_t        max_hash_displacement;
        };
        struct {
            // out_of_line_ness field is low bits of inline_referrers[1]
            weak_referrer_t  inline_referrers[WEAK_INLINE_COUNT];
        };
    };
    ...
};
```
其中`DisguisedPtr`类型的`referent`变量是**对泛型对象的指针的封装**,通过这个`泛型类`来解决内存泄露的问题.  

注释中有个很重要的`out_of_line`成员,它代表最低的有效位,当它为0的时候,`weak_referrer_t `成员将扩展为多行静态的`hash table`.

其中`weak_referrer_t ` 是一个二维`objc_object`的别名(typedef),通过一个二维指针地址偏移,用下标作hash的`key`,做成了一个弱引用的散列。

那么`weak_entry_t`中的各成员`out_of_line`、`num_refs`、`mask` 、`max_hash_displacement` 在有效位未生效的时候有什么作用？

* `out_of_line`:最低有效位，也是标志位。当标志位 0 时，增加引用表指针纬度。
* `num_refs`: 引用数值。这里记录弱引用表中引用有效数字，因为弱引用表使用的是静态 hash 结构，所以需要使用变量来记录数目。
* `mask`:计数辅助量。
* `max_hash_displacement`:`hash`元素上限阀值。  

> 其实 `out_of_line` 的值通常情况下是等于零的，所以弱引用表总是一个`objc_objective`指针二维数组。一维 `objc_objective`指针可构成一张弱引用散列表，通过第三纬度实现了多张散列表，并且表数量为 `WEAK_INLINE_COUNT`.

以上是weak表的实现原理.

##### 3.释放

释放时，调用`clearDeallocating`函数。`clearDeallocating`函数首先根据对象地址获取所有`weak`指针地址的数组，然后遍历这个数组把其中的数据设为`nil`，最后把这个`entry`从`weak`表中删除，最后清理对象的记录.

##### 当weak引用指向的对象被释放时，又是如何去处理weak指针的呢？当释放对象时，其基本流程如下:

* 1.调用`objc_release`
* 2.因为对象的引用计数为0，所以执行`dealloc`
* 3.在dealloc中，调用了`_objc_rootDealloc`函数
* 4.在`_objc_rootDealloc`中，调用了`object_dispose`函数
* 5.调用`objc_destructInstance`
* 6.最后调用`objc_clear_deallocating`

重点看对象被释放时调用的`objc_clear_deallocating`函数。该函数实现如下:

``` objc
void objc_clear_deallocating(id obj)  
{
    ASSERT(obj);
    if (obj->isTaggedPointer()) return;
    obj->clearDeallocating();
}
```
调用了`clearDeallocating()`,点击源码进去追踪发现,它最终是使用了迭代器来取`weak`表的`value`,然后调用`weak_clear_no_lock()`查找对应`value`,将该`weak`指针置空.

`weak_clear_no_lock()`函数的实现如下:

``` objc
void weak_clear_no_lock(weak_table_t *weak_table, id referent_id) 
{
    objc_object *referent = (objc_object *)referent_id;
    weak_entry_t *entry = weak_entry_for_referent(weak_table, referent);
    if (entry == nil) {
        /// XXX shouldn't happen, but does with mismatched CF/objc
        //printf("XXX no entry for clear deallocating %p\n", referent);
        return;
    }
    // zero out references
    weak_referrer_t *referrers;
    size_t count;
    if (entry->out_of_line()) {
        referrers = entry->referrers;
        count = TABLE_SIZE(entry);
    } 
    else {
        referrers = entry->inline_referrers;
        count = WEAK_INLINE_COUNT;
    }
    for (size_t i = 0; i < count; ++i) {
        objc_object **referrer = referrers[i];
        if (referrer) {
            if (*referrer == referent) {
                *referrer = nil;
            }
            else if (*referrer) {
                _objc_inform("__weak variable at %p holds %p instead of %p. "
                             "This is probably incorrect use of "
                             "objc_storeWeak() and objc_loadWeak(). "
                             "Break on objc_weak_error to debug.\n", 
                             referrer, (void*)*referrer, (void*)referent);
                objc_weak_error();
            }
        }
    }
    weak_entry_remove(weak_table, entry);
}
```

`objc_clear_deallocating()`该函数的动作如下：

* 1.从weak表中获取废弃对象的地址为键值的记录
* 2.将包含在记录中的所有附有 weak修饰符变量的地址，赋值为nil
* 3.将weak表中该记录删除
* 4.从引用计数表中删除废弃对象的地址为键值的记录

[参考](https://www.jianshu.com/p/13c4fb1cedea)

#### 关联对象的应用？系统如何实现关联对象的

##### 关联对象的应用？

一般应用在`category`(分类)中为 当前类 添加关联属性,因为不能直接添加成员变量，但是可以通过runtime的方式间接实现添加成员变量的效果。

当我们在`category`中声明如下代码:

``` objc
@interface ClassA : NSObject (Category)
@property (nonatomic, strong) NSString *property;
@end
```

实际上`@property`这个objc标准库的内建关键字帮我们实现了  setter和 getter,但是在category中并不能帮我们声明成员变量 `property` 我们需要通过runtime提供的两个C函数的api间接实现 动态添加 成员变量`property`.

* `objc_setAssociatedObject()`
* `objc_getAssociatedObject()`

``` objc
#import "ClassA+Category.h"
#import <objc/runtime.h>

@implementation ClassA (Category)

- (NSString *) property {
    return objc_getAssociatedObject(self, _cmd);
}

- (void)setProperty:(NSString *)categoryProperty {
    objc_setAssociatedObject(self, @selector(property), categoryProperty, OBJC_ASSOCIATION_RETAIN_NONATOMIC);
}

@end
```

看到上面的关联方法,我们来仔细研究一下下面经常使用的关联属性相关的API

``` c
void objc_setAssociatedObject(id object, const void *key, id value, objc_AssociationPolicy policy);
id objc_getAssociatedObject(id object, const void *key);
void objc_removeAssociatedObjects(id object);
```

1. `objc_setAssociatedObject()`以键值对形式添加关联对象
2. `objc_getAssociatedObject()`根据 key 获取关联对象
3. `objc_removeAssociatedObjects()`移除所有关联对象

`objc_setAssociatedObject()`的调用栈

``` objc
void objc_setAssociatedObject(id object, const void *key, id value, objc_AssociationPolicy policy)
└── SetAssocHook.get()(object, key, value, policy)
    └── void _object_set_associative_reference(id object, void *key, id value, uintptr_t policy)
```

上述调用栈中的`_object_set_associative_reference()`函数实际完成了设置关联对象的任务：

``` c++
void
_object_set_associative_reference(id object, const void *key, id value, uintptr_t policy)
{
     if (!object && !value) return;
    if (object->getIsa()->forbidsAssociatedObjects())
        _objc_fatal("objc_setAssociatedObject called on instance (%p) of class %s which does not allow associated objects", object, object_getClassName(object));
    DisguisedPtr<objc_object> disguised{(objc_object *)object};
    ObjcAssociation association{policy, value};
    association.acquireValue();
    {
        AssociationsManager manager;
        AssociationsHashMap &associations(manager.get());
        if (value) {
            auto refs_result = associations.try_emplace(disguised, ObjectAssociationMap{});
            if (refs_result.second) {
                object->setHasAssociatedObjects();
            }
            auto &refs = refs_result.first->second;
            auto result = refs.try_emplace(key, std::move(association));
            if (!result.second) {
                association.swap(result.first->second);
            }
        } else {
            ...
        }
    }
    association.releaseHeldValue();
}
```

省略的很多代码,上述代码中就是应用场景,上面调用的类`AssociationsManager`就是我们下面要讲的系统如何实现关联对象的原理.

##### 系统如何实现关联对象的(关联对象实现原理)

实现关联对象技术的核心对象 有如下这么几个:

1. AssociationsManager
2. AssociationsHashMap  
3. ObjectAssociationMap
4. ObjcAssociation  

> 其中Map同我们平时使用的字典类似。通过`key`-`value`的形式对应存值.

下面我们通过源码来一探究竟

##### `objc_setAssociatedObject()`函数

runtime源码

``` sh
void objc_setAssociatedObject(id object, const void *key, id value, objc_AssociationPolicy policy)
{
    _object_set_associative_reference(object, key, value, policy);
}
```
> 源码调用过程有hook函数,有点长,这里我简化一下,直接调用核心的函数

下面看下`_object_set_associative_reference()`函数的代码实现

``` objc
void _object_set_associative_reference(id object, const void *key, id value, uintptr_t policy)
{
    if (object->getIsa()->forbidsAssociatedObjects())
        _objc_fatal("objc_setAssociatedObject called on instance (%p) of class %s which does not allow associated objects", object, object_getClassName(object));
    DisguisedPtr<objc_object> disguised{(objc_object *)object};
    ObjcAssociation association{policy, value}; //4. 我们用到的ObjcAssociation
    association.acquireValue();
    {
        AssociationsManager manager; //1. 我们用到的AssociationsManager
        AssociationsHashMap &associations(manager.get()); //2.我们上面列举的AssociationsHashMap
        if (value) {
            auto refs_result = associations.try_emplace(disguised, ObjectAssociationMap{}); //3.我们用到的ObjectAssociationMap
            if (refs_result.second) {
                object->setHasAssociatedObjects();
            }
            auto &refs = refs_result.first->second;
            auto result = refs.try_emplace(key, std::move(association));
            if (!result.second) {
                association.swap(result.first->second);
            }
        } else {
            auto refs_it = associations.find(disguised);
            if (refs_it != associations.end()) {
                auto &refs = refs_it->second;
                auto it = refs.find(key);
                if (it != refs.end()) {
                    association.swap(it->second);
                    refs.erase(it);
                    if (refs.size() == 0) {
                        associations.erase(refs_it);
                    }
                }
            }
        }
    }
    association.releaseHeldValue();
}
```
上述代码可以找到我们实现关联对象技术的核心对象. 下面我们分别介绍一下几个核心对象的内部实现.

##### AssociationsManager

``` objc
typedef DenseMap<const void *, ObjcAssociation> ObjectAssociationMap;
typedef DenseMap<DisguisedPtr<objc_object>, ObjectAssociationMap> AssociationsHashMap;
class AssociationsManager {
    using Storage = ExplicitInitDenseMap<DisguisedPtr<objc_object>, ObjectAssociationMap>;
    static Storage _mapStorage;

public:
    AssociationsManager()   { AssociationsManagerLock.lock(); }
    ~AssociationsManager()  { AssociationsManagerLock.unlock(); }

    AssociationsHashMap &get() {
        return _mapStorage.get();
    }
    static void init() {
        _mapStorage.init();
    }
};
```

`AssociationsManager`内部有一个`get()`函数返回一个`AssociationsHashMap`对象

##### AssociationsHashMap

`AssociationsHashMap` 是`DenseMap`的typedef(可以理解为别名) 只不过它被定义成符合某些`元组`的条件的`DenseMap`类型

实际上 `AssociationsHashMap` 用与保存从对象的 `disguised_ptr_t `到 `ObjectAssociationMap`的映射,这个数据结构保存了当前对象对应的所有关联对象

``` objc
typedef DenseMap<const void *, ObjcAssociation> ObjectAssociationMap;
typedef DenseMap<DisguisedPtr<objc_object>, ObjectAssociationMap> AssociationsHashMap;
```

这里的`ObjectAssociationMap `是另一类型的typedef,里面存着`ObjcAssociation`类型的对象指针的key,value形式.

下面再看下 `ObjcAssociation` ,这是一个C++的类对象,最关键的`ObjcAssociation`包含了`policy`以及`value`.

``` c++
class ObjcAssociation {
    uintptr_t _policy;
    id _value;
public:
    ObjcAssociation(uintptr_t policy, id value) : _policy(policy), _value(value) {}
    ObjcAssociation() : _policy(0), _value(nil) {}
    ObjcAssociation(const ObjcAssociation &other) = default;
    ObjcAssociation &operator=(const ObjcAssociation &other) = default;
    ObjcAssociation(ObjcAssociation &&other) : ObjcAssociation() {
        swap(other);
    }
    inline void swap(ObjcAssociation &other) {
        std::swap(_policy, other._policy);
        std::swap(_value, other._value);
    }
    inline uintptr_t policy() const { return _policy; }
    inline id value() const { return _value; }
    ...
};
```

##### 关联对象在内存中以什么形式存储的？

示例代码

``` objc
int main(int argc, const char * argv[]) {
    @autoreleasepool {
        NSObject *obj = [NSObject new];
        objc_setAssociatedObject(obj, @selector(hello), @"Hello", OBJC_ASSOCIATION_RETAIN_NONATOMIC);
    }
    return 0;
}
```

这个调用函数`objc_setAssociatedObject(OBJC_ASSOCIATION_RETAIN_NONATOMIC, @"Hello")`在内存中是这样的存储结构

![Association Order](/assets/images/20200922IOSInterviewQuestions/20200808iOSinterviewAnswers_AssociationOrder.avif)

##### `objc_setAssociatedObject()`

我们回头来详细分解一下`objc_setAssociatedObject()`函数中的真实实现部分,`_object_set_associative_reference()`

这个函数需要传入`(id object, const void *key, id value, uintptr_t policy)`,这么几个参数,我们拿第3个`value`参数来分解.

我们分解为2步

1. `value != nil` 设置或者更新关联对象的值
2. `value == nil` 删除一个关联对象.

下面是具体是代码解释 **注意看代码注释!!!**

``` objc
void
_object_set_associative_reference(id object, const void *key, id value, uintptr_t policy)
{
    // 判空
    if (!object && !value) return;

	// 判断本类对象是否允许关联其他对象.如果允许则进入代码块
    if (object->getIsa()->forbidsAssociatedObjects())
        _objc_fatal("objc_setAssociatedObject called on instance (%p) of class %s which does not allow associated objects", object, object_getClassName(object));

	// 将被关联的对象封装成DisguisedPtr方便在后边hash表中的管理,它的作用就像是一个指针
    DisguisedPtr<objc_object> disguised{(objc_object *)object};
    // 将需要关联的对象,封装成ObjcAssociation,方便管理
    ObjcAssociation association{policy, value};

    // 处理policy为retain和copy的修饰情况,
    association.acquireValue();

    {
    	// 获取关联对象管理者对象
        AssociationsManager manager;
        // 根据管理者对象获取对应关联表(HashMap)
        AssociationsHashMap &associations(manager.get());

        if (value) {
        	// 如果这个disguised存在于ObjectAssociationMap()中,则替换,如果不存在则初始化后在插入
        	// 这里说明一下,我们关联的对象关系存在于ObjectAssociationMap中,而
        	//	ObjectAssociationMap有多个,所以,这一步是对ObjectAssociationMap的一个管理,下边才是对我们要关联的对象的操作
            auto refs_result = associations.try_emplace(disguised, ObjectAssociationMap{});
            // 如果这是此对象第一次被关联
            if (refs_result.second) {
               // 修改isa_t中的has_assoc字段,标记其被关联状态
                object->setHasAssociatedObjects();
            }

            // 这里才是对我们要关联的对象操作
            auto &refs = refs_result.first->second;
            // 想map中插入key value对
            auto result = refs.try_emplace(key, std::move(association));
            // 这里没有看懂,为什么没有第二个就要交换一下..
            if (!result.second) {
                association.swap(result.first->second);
            }
        } else {
        	// value为空, 并且在associations中有记录,则进行擦除操作 
            auto refs_it = associations.find(disguised);
            if (refs_it != associations.end()) {
                auto &refs = refs_it->second;
                auto it = refs.find(key);
                if (it != refs.end()) {
                    association.swap(it->second);
                    refs.erase(it);
                    if (refs.size() == 0) {
                        associations.erase(refs_it);
                    }
                }
            }
        }
    }

    // release the old value (outside of the lock).
    association.releaseHeldValue();
}
```

##### `objc_setAssociatedObject()`函数的作用是什么?

``` c++
inline void
objc_object::setHasAssociatedObjects()
{
    if (isTaggedPointer()) return;

 retry:
    isa_t oldisa = LoadExclusive(&isa.bits);
    isa_t newisa = oldisa;
    if (!newisa.nonpointer  ||  newisa.has_assoc) {
        ClearExclusive(&isa.bits);
        return;
    }
    newisa.has_assoc = true;
    if (!StoreExclusive(&isa.bits, oldisa.bits, newisa.bits)) goto retry;
}
```

它会将`isa`结构体中的标记位`has_assoc`标记为`true`，也就是表示当前对象有关联对象，如下图`isa`中的各个标记位都是干什么的.

![Objective-C isa_t 联合体的位域结构图](/assets/images/20200922IOSInterviewQuestions/20200808iOSinterviewAnswers_isa.avif)

##### `objc_getAssociatedObject()`

这个函数的调用栈如下

``` sh
id objc_getAssociatedObject(id object, const void *key)
└── id _object_get_associative_reference(id object, const void *key);
```
通过上面我们介绍，理解这个函数相当简单了 

``` objc
id
_object_get_associative_reference(id object, const void *key)
{
    ObjcAssociation association{};
    {
        AssociationsManager manager; //1
        AssociationsHashMap &associations(manager.get()); //1
        AssociationsHashMap::iterator i = associations.find((objc_object *)object); //2
        if (i != associations.end()) {
            ObjectAssociationMap &refs = i->second;
            ObjectAssociationMap::iterator j = refs.find(key);
            if (j != refs.end()) {
                association = j->second;
                association.retainReturnedValue();
            }
        }
    }
    return association.autoreleaseReturnedValue();
}
```
1. 通过`AssociationsManager`拿到`AssociationsHashMap`哈希表
2. 通过哈希表寻找关联对象
3. 剩下的就是更新对象是否初次创建等标记 然后返回对象 

##### `objc_removeAssociatedObjects()`

调用栈如下:

``` sh
void objc_removeAssociatedObjects(id object)
└── void _object_remove_assocations(id object)
```

代码具体实现

``` objc
void objc_removeAssociatedObjects(id object) 
{
    if (object && object->hasAssociatedObjects()) { 
        _object_remove_assocations(object);
    }
}
```
> check对象是否为nil 且 关联对象是否存在 

然后调用实现跟上边的get差不多

``` objc
void
_object_remove_assocations(id object)
{
    ObjectAssociationMap refs{};
    {
        AssociationsManager manager;
        AssociationsHashMap &associations(manager.get());
        AssociationsHashMap::iterator i = associations.find((objc_object *)object);
        if (i != associations.end()) {
            refs.swap(i->second);
            associations.erase(i);
        }
    }
    // release everything (outside of the lock).
    for (auto &i: refs) {
        i.second.releaseHeldValue();
    }
}
```
通过`AssociationsManager` -> `AssociationsHashMap` -> object 是否存在,如果存在就**擦除**.- >  releaseHeldValue()是否对象 
 
##### 小结

关联对象的应用和系统如何实现关联对象的大概顺序如下:  
`AssociationsManager`关联对象管理器->`AssociationsHashMap`哈希映射表->`ObjectAssociationMap`关联对象指针->`ObjcAssociation`关联对象

#### 关联对象的如何进行内存管理的？关联对象如何实现weak属性?

##### 关联对象的如何进行内存管理的？

当我调用关联对象函数`objc_setAssociatedObject()`的时候会调用如下函数：

`_object_set_associative_reference(id object, const void *key, id value, uintptr_t policy)`,这里面有个方法

``` objc
ObjcAssociation association{policy, value};
// retain the new value (if any) outside the lock.
association.acquireValue();
```

这里的 `policy`就是具体绝对内存使用retain还是其它相关的内存枚举.

``` objc
enum {
    OBJC_ASSOCIATION_SETTER_ASSIGN      = 0,
    OBJC_ASSOCIATION_SETTER_RETAIN      = 1,
    OBJC_ASSOCIATION_SETTER_COPY        = 3,            // NOTE:  both bits are set, so we can simply test 1 bit in releaseValue below.
    OBJC_ASSOCIATION_GETTER_READ        = (0 << 8),
    OBJC_ASSOCIATION_GETTER_RETAIN      = (1 << 8),
    OBJC_ASSOCIATION_GETTER_AUTORELEASE = (2 << 8)
};
```
通过 acquireValue()函数判断使用哪种内存关键字.  

``` objc
inline void acquireValue() {
    if (_value) {
        switch (_policy & 0xFF) {
        case OBJC_ASSOCIATION_SETTER_RETAIN:
            _value = objc_retain(_value);
            break;
        case OBJC_ASSOCIATION_SETTER_COPY:
            _value = ((id(*)(id, SEL))objc_msgSend)(_value, @selector(copy));
            break;
        }
    }
}
```

##### 关联对象如何实现weak属性？

首先说一下 这个问题问得非常有技术含量,完全考验iOS开发者对底层了解的程度.

在为NSObject对象绑定 associated object 时可以指定如下依赖关系：

``` objc
typedef OBJC_ENUM(uintptr_t, objc_AssociationPolicy) {
    OBJC_ASSOCIATION_ASSIGN = 0, //弱引用
    OBJC_ASSOCIATION_RETAIN_NONATOMIC = 1, //强引用，非原子操作
    OBJC_ASSOCIATION_COPY_NONATOMIC = 3,  //先 copy，然后强引用
    OBJC_ASSOCIATION_RETAIN = 01401, //强引用，原子操作
    OBJC_ASSOCIATION_COPY = 01403 //先 copy，然后强引用，原子操作
};
```
根据上述的枚举我们发现一个很奇怪的问题,这里的枚举中并没有`OBJC_ASSOCIATION_WEAK`这样的选项.

基于上述的代码介绍我们知道`Objective-C`在底层使用`AssociationsManager`统一管理各个对象的 `associated objects`关联对象.然后通过`static key`(一般是一个固定值)去访问对应的`associated object`关联对象.然后在`dealloc`的时候调用`擦除函数`(`associations.erase() `)来解除对这些关联对象的引用:

``` sh
dealloc
    object_dispose
        objc_destructInstance
            _object_remove_assocations  // 移除必要的associated objects
```
也就是说,在`NSObject`对象的内存空间里，并没有为 `associated objects`(关联对象) 分配任何变量.

我们知道weak变量和 assign变量的区别是:weak指向的对象销毁的时候,`Objective-C`会自动帮我们设置`nil`,而`assign`却不能.

这个逻辑是如何实现的呢？

`Runtime`在底层维护一个`weak`表(也就是本文开头讲的`SlideTable`中的`weak_table_t` `weak_tabl`)，每每分配一个`weak`指针并赋值有效对象的地址时，会将对象地址和`weak`指针地址注册到`weak`表中，其中对象地址作为`key`;当对象被废弃时,可根据对象地址快速寻找到指向它的所有`weak` 指针,这些`weak`指针会被赋值`0`(即`nil`）并移出`weak表。

所以,实现`weak`引用(而非`assign`引用)的前提是存在一个`__weak`指针指向到被引用对象的地址,只有这样,当对象被销毁时，指针才能被`runtime`找到然后被设置为`nil`；`NSObject`对象和其`associated object`关联对象的关系，并不存在指针这样的**中间媒介**，因此只存在`OBJC_ASSOCIATION_ASSIGN`选项，而不存在`OBJC_ASSOCIATION_WEAK`选项.

##### 那我们怎么解决为关联对象实现weak属性呢？

可以通过曲线救国的方式声明一个`class`类 持有一个weak的成员变量,然后通过 实例化 我们自定义的class的实例,然后把这个实例作为关联对象即可.

声明封装weak对象的类

```  objc
@interface WeakAssociatedObjectWrapper : NSObject
@property (nonatomic, weak) id object;
@end

@implementation WeakAssociatedObjectWrapper
@end
```

调用

``` objc
@interface UIView (ViewController)
@property (nonatomic, weak) UIViewController *vc;
@end

@implementation UIView (ViewController)
- (void)setVc:(UIViewController *)vc {
    WeakAssociatedObjectWrapper *wrapper = [WeakAssociatedObjectWrapper new];
    wrapper.object = vc;
    objc_setAssociatedObject(self, @selector(vc), wrapper, OBJC_ASSOCIATION_RETAIN_NONATOMIC);
}
- (UIViewController *)vc {
    WeakAssociatedObjectWrapper *wrapper = objc_getAssociatedObject(self, _cmd);
    return wrapper.object;
}
@end
```
> 看明白没有,曲线救国.代码引入自[Weak Associated Object](https://zhangbuhuai.com/post/weak-associated-object.html)  

[关联对象参考](https://draveness.me/ao/)

#### Autoreleasepool的原理？所使用的数据结构是什么？

在ARC下我们使用`@autoreleasepool{}` 关键字 把需要自动管理的代码块圈起来 ,这个过程就是在使用一个`AutoReleasePool`

``` objc
@autoreleasepool {
	 <#statements#> //代码块
}
```
以上代码编译器 最终会把它改写成下面的样子

``` c
void *context = objc_autoreleasePoolPush();
```

既然有压栈一定就有 出栈操作`objc_autoreleasePoolPop(context)`;

* `objc_autoreleasePoolPush()`
* `objc_autoreleasePoolPop()`

这俩函数都是对`AutoreleasePoolPage`的封装,自动释放机制的核心就是这个类

##### `AutoreleasePoolPage`

`AutoreleasePoolPage`是个C++的类

![autoreleasepoolpage](/assets/images/20200922IOSInterviewQuestions/20200808iOSinterviewAnswers_autoreleasepoolpage.avif)*AutoreleasePool**并没有单独的结构,而是由若干个`AutoreleasePoolPage`以`双向链表`的形式组合成的,根据上图可以看出,这个双向链表有`前驱parent `和`后继child `.
*  **AutoreleasePool**是按`线程`一一对应的(thread 成员变量)
*  **AutoreleasePoolPage**就是自动释放池存储对象的数据结构每个Page占用`4KB`内存，本身的成员变量占用`56`字节，剩下的空间用来存放调用了`autorelease`方法的对象地址,同时将一个哨兵插入到Page中，这个哨兵其实就是一个空地址
*  当一个page被占满以后会新建一个新的`AutoreleasePoolPage`对象,并插入哨兵标记. 
具体代码如下:

``` objc
class AutoreleasePoolPage {
#### define EMPTY_POOL_PLACEHOLDER ((id*)1)
#### define POOL_BOUNDARY nil
    static pthread_key_t const key = AUTORELEASE_POOL_KEY;
    static uint8_t const SCRIBBLE = 0xA3;  // 0xA3A3A3A3 after releasing
    static size_t const SIZE = 
#if PROTECT_AUTORELEASEPOOL
        PAGE_MAX_SIZE;  // must be multiple of vm page size
#else
        PAGE_MAX_SIZE;  // size and alignment, power of 2
#endif
    static size_t const COUNT = SIZE / sizeof(id);
    magic_t const magic;
    id *next;
    pthread_t const thread;
    AutoreleasePoolPage * const parent;
    AutoreleasePoolPage *child;
    uint32_t const depth;
    uint32_t hiwat;
};

```

* `magic` 检查校验完整性的变量
* `next` 指向新加入的autorelease对象
* `thread` page当前所在的线程，AutoreleasePool是按线程一一对应的（结构中的thread指针指向当前线程）
* `parent` 父节点 指向前一个page
* `child` 子节点 指向下一个page
* `depth` 链表的深度，节点个数
* `hiwat` high water mark 数据容纳的一个上限
* `EMPTY_POOL_PLACEHOLDER` 空池占位
* `POOL_BOUNDARY` 是一个边界对象 nil,之前的源代码变量名是 `POOL_SENTINEL`哨兵对象,用来区别每个page即每个 AutoreleasePoolPage 边界
* `PAGE_MAX_SIZE` = 4096, 为什么是4096呢？其实就是虚拟内存每个扇区4096个字节,4K对齐的说法。
* `COUNT` 一个page里对象数

下面看下工作机制图

![autoreleasepoolworkflow](/assets/images/20200922IOSInterviewQuestions/20200808iOSinterviewAnswers_autoreleasepoolworkflow.avif)

> 这张图来自快手同事 周学运,如果大佬看到这张图的话希望能允许授权给我使用哈.

根据上面的示意图我们大概明白, `AutoreleasePoolPage`是以栈的形式存在,并且内部对象通过进栈出栈来对应着`objc_autoreleasePoolPush`和`objc_autoreleasePoolPop`

如果嵌套AutoreleasePool 就是通过`哨兵对象`来标识,每次更新链表的next和`前驱``后继`来完成表的创建销毁.

![autoreleasepoolpage](/assets/images/20200922IOSInterviewQuestions/20200808iOSinterviewAnswers_autoreleasepoolpage1.avif)

当我们对一个对象发送一条`autorelease`消息的时候实际上就是将这个对象加入到当前`AutoreleasePoolPage`的栈顶`next`指针指向的位置

> 这里只拿了一张page举例.

##### 小结

* 自动释放池是有N张`AutoreleasePoolPage`组成,每张page  4K大小, AutoreleasePoolPage是c++的类, AutoreleasePoolPage以双向链表连接起来形成一个自动释放池
* 当对象调用 autorelease 方法时，会将对象加入 AutoreleasePoolPage 的栈中
* pop 时是传入边界对象(哨兵对象),然后对page 中的对象发送release 的消息

[自动释放池原理](https://www.jianshu.com/p/0afda1f23782)
[AutoreleasePool底层实现原理](https://juejin.im/post/6844903609428115470)

#### ARC的实现原理？ARC下对retain, release做了哪些优化

ARC自动引用计数,是苹果objc4引入的编译器自动在适当位置 帮助实例对象进行 自动retain后者release的一套机制.

它的实现原理就是在编译层面插入相关代码,帮助补全MRC时代需要开发者手动填写的和管理的对象的相关内存操作的方法.

为了解释清楚具体实现原理 ,我找到一篇有代码示例的文章,从代码编译成汇编过程中 编译器做了很多优化工作. 更新`isa指针`的信息.

[理解 ARC 实现原理](https://juejin.im/post/6844903847622606861#heading-4)

这里有个点需要跟大家说一下, 上文 中我们讲了SlideTable,但是还是有不懂得地方下面我们来通过isa串联起来

isa的组成

``` c
union isa_t 
{
    Class cls;
    uintptr_t bits;
    struct {
         uintptr_t nonpointer        : 1;//->表示使用优化的isa指针
         uintptr_t has_assoc         : 1;//->是否包含关联对象
         uintptr_t has_cxx_dtor      : 1;//->是否设置了析构函数，如果没有，释放对象更快
         uintptr_t shiftcls          : 33; // MACH_VM_MAX_ADDRESS 0x1000000000 ->类的指针
         uintptr_t magic             : 6;//->固定值,用于判断是否完成初始化
         uintptr_t weakly_referenced : 1;//->对象是否被弱引用
         uintptr_t deallocating      : 1;//->对象是否正在销毁
         uintptr_t has_sidetable_rc  : 1;//1->在extra_rc存储引用计数将要溢出的时候,借助Sidetable(散列表)存储引用计数,has_sidetable_rc设置成1
        uintptr_t extra_rc          : 19;  //->存储引用计数
    };
};

```

其中`nonpointer`、`weakly_referenced`、`has_sidetable_rc`和`extra_rc`都是 `ARC`有直接关系的成员变量，其他的大多也有涉及到。

##### retain,release做了哪些优化

大概可以分为如下

* TaggedPointer  指针优化
* !newisa.nonpointer：未优化的 isa 的情况下retain或者release
* newisa.nonpointer：已优化的 isa ， 这其中又分 extra_rc 溢出区别 我把相关代码贴在下面并且把结论输出出来.

| 内存操作 | objc_retain | objc_release |
| :------:| :------: | :------: |
| TaggedPointer | 值存在指针内，直接返回 | 直接返回 false。 |
| !nonpointer | 未优化的`isa`,使用`sidetable_retain()` | 未优化的`isa`执行`sidetable_release` |
| nonpointer| 已优化的`isa`,这其中又分`extra_rc`溢出和未溢出的两种情况 | 已优化的`isa`,分下溢和未下溢两种情况 |

|nonpointer已优化isa的extra_rc | objc_retain | objc_release |
| ------| ------ | ------ |
| 未溢出时 |`isa.extra_rc`+1 | NA |
|溢出时|将`isa.extra_rc`中一半值转移至`sidetable`中,然后将`isa.has_sidetable_rc`设置为`true`,表示使用了`sidetable`来计算引用次数|NA|
|未下溢|NA|extra_rc--|
|下溢|NA|从`sidetable`中借位给`extra_rc`达到半满,如果无法借位则说明引用计数归零需要进行释放,其中借位时可能保存失败会不断重试|  
> NA -> non available 不可获得 

下面我们看下retain源码

``` objc
ALWAYS_INLINE id objc_object::rootRetain(bool tryRetain, bool handleOverflow) {
    if (isTaggedPointer()) return (id)this;     // 如果是 TaggedPointer 直接返回
    bool sideTableLocked = false;
    bool transcribeToSideTable = false;
    isa_t oldisa;
    isa_t newisa;
    do {
        transcribeToSideTable = false;
        oldisa = LoadExclusive(&isa.bits);  // 获取 isa
        newisa = oldisa;
        if (slowpath(!newisa.nonpointer)) {
            ClearExclusive(&isa.bits);// 未优化的 isa 部分
            if (!tryRetain && sideTableLocked) sidetable_unlock();
            if (tryRetain) return sidetable_tryRetain() ? (id)this : nil;
            else return sidetable_retain();
        }
        if (slowpath(tryRetain && newisa.deallocating)) { // 正在被释放的处理
            ClearExclusive(&isa.bits);
            if (!tryRetain && sideTableLocked) sidetable_unlock();
            return nil;
        }
        // extra_rc 未溢出时引用计数++
        uintptr_t carry;
        newisa.bits = addc(newisa.bits, RC_ONE, 0, &carry);  // extra_rc++
        // extra_rc 溢出
        if (slowpath(carry)) {
            // newisa.extra_rc++ overflowed
            if (!handleOverflow) {
                ClearExclusive(&isa.bits);
                return rootRetain_overflow(tryRetain);   // 重新调用该函数 入参 handleOverflow 为 true
            } 
            // 保留一半引用计数,准备将另一半复制到 side table.
            if (!tryRetain && !sideTableLocked) sidetable_lock();
            sideTableLocked = true;
            transcribeToSideTable = true;
            newisa.extra_rc = RC_HALF;
            newisa.has_sidetable_rc = true;
        }
        //  更新 isa 值
    } while (slowpath(!StoreExclusive(&isa.bits, oldisa.bits, newisa.bits)));
    if (slowpath(transcribeToSideTable)) {
        sidetable_addExtraRC_nolock(RC_HALF); // 将另一半复制到 side table side table.
    }
    if (slowpath(!tryRetain && sideTableLocked)) sidetable_unlock();
    return (id)this;
}
```

`release`源码 

``` objc
ALWAYS_INLINE bool objc_object::rootRelease(bool performDealloc, bool handleUnderflow)
{
    if (isTaggedPointer()) return false;
    bool sideTableLocked = false;
    isa_t oldisa;
    isa_t newisa;
 retry:
    do {
        oldisa = LoadExclusive(&isa.bits);
        newisa = oldisa;
        if (slowpath(!newisa.nonpointer)) {
            ClearExclusive(&isa.bits);// 未优化 isa
            if (sideTableLocked) sidetable_unlock();
            return sidetable_release(performDealloc);// 入参是否要执行 Dealloc 函数，如果为 true 则执行 SEL_dealloc
        }
        newisa.bits = subc(newisa.bits, RC_ONE, 0, &carry);  // extra_rc--
        if (slowpath(carry)) {
            // donot ClearExclusive()
            goto underflow;
        }
        // 更新 isa 值
    } while (slowpath(!StoreReleaseExclusive(&isa.bits, 
                                             oldisa.bits, newisa.bits)));
    if (slowpath(sideTableLocked)) sidetable_unlock();
    return false;
 underflow:
 	// 处理下溢，从 side table 中借位或者释放
    newisa = oldisa;
    if (slowpath(newisa.has_sidetable_rc)) { // 如果使用了 sidetable_rc
        if (!handleUnderflow) {
        	ClearExclusive(&isa.bits);// 调用本函数处理下溢
            return rootRelease_underflow(performDealloc);
        }
        size_t borrowed = sidetable_subExtraRC_nolock(RC_HALF); // 从 sidetable 中借位引用计数给 extra_rc

        if (borrowed > 0) {
		// extra_rc 是计算额外的引用计数，0 即表示被引用一次
            newisa.extra_rc = borrowed - 1;  // redo the original decrement too
            bool stored = StoreReleaseExclusive(&isa.bits, 
                                                oldisa.bits, newisa.bits);                                    
            // 保存失败，恢复现场，重试                                    
            if (!stored) {
                isa_t oldisa2 = LoadExclusive(&isa.bits);
                isa_t newisa2 = oldisa2;
                if (newisa2.nonpointer) {
                    uintptr_t overflow;
                    newisa2.bits = 
                        addc(newisa2.bits, RC_ONE * (borrowed-1), 0, &overflow);
                    if (!overflow) {
                        stored = StoreReleaseExclusive(&isa.bits, oldisa2.bits, 
                                                       newisa2.bits);
                    }
                }
            }
		// 如果还是保存失败，则还回 side table
            if (!stored) {
                sidetable_addExtraRC_nolock(borrowed);
                goto retry;
            }
            sidetable_unlock();
            return false;
        }
        else {
            // Side table is empty after all. Fall-through to the dealloc path.
        }
    }
    // 没有使用 sidetable_rc ，或者 sidetable_rc 计数 == 0 的就直接释放
    // 如果已经是释放中，抛个过度释放错误
    if (slowpath(newisa.deallocating)) {
        ClearExclusive(&isa.bits);
        if (sideTableLocked) sidetable_unlock();
        return overrelease_error();
    }
    // 更新 isa 状态
    newisa.deallocating = true;
    if (!StoreExclusive(&isa.bits, oldisa.bits, newisa.bits)) goto retry;
    if (slowpath(sideTableLocked)) sidetable_unlock();
	// 执行 SEL_dealloc 事件
    __sync_synchronize();
    if (performDealloc) {
        ((void(*)(objc_object *, SEL))objc_msgSend)(this, SEL_dealloc);
    }
    return true;
}
```

##### 小结

到这里可以知道 引用计数分别保存在`isa.extra_rc`和`sidetable`中，当`isa.extra_rc`溢出时，将一半计数转移至`sidetable`中，而当其下溢时，又会将计数转回。当二者都为空时，会执行释放流程 

#### ARC下哪些情况会造成内存泄漏

* block中的循环引用
* NSTimer的循环引用
* addObserver的循环引用
* delegate的强引用
* 大次数循环内存暴涨
* 非OC对象的内存处理（需手动释放）

#### 小结

以上就是我们讨论上述一套面试题的 runtime相关问题之 内存管理部分,下一篇将把剩余的问题收一下尾 感谢各位支持

### 3. runtime相关问题3

#### runtime相关问题之内存部分的关联属性或者hook相关的Method Swizzle

经过前两期内容  我们这期来讲一下 内存部分的剩余问题 主要包含如下:

1. `Method Swizzle`注意事项
2. 属性修饰符atomic的内部实现是怎么样的?能保证线程安全吗
3. iOS 中内省的几个方法有哪些？内部实现原理是什么
4. `class`、`objc_getClass`、`object_getclass` 方法有什么区别?

#### `Method Swizzle`注意事项

1. **需要注意的是交换方法实现后的副作用**, `method_exchangeImplementations()`.交换方法函数最终会以`objc_msgSend()`方式调用,副作用主要集中在第一个参数  如下示例

	``` objc
	objc_msgSend(payment, @selector(quantity))
	```
	方法交换后再去调用quantity方法将有可能会crash.解决这种副作用的方式是使用`method_setImplementation()`来替换原来的交换方式,这样才最为合理, 具体原理请参照 Objc 黑科技 - Method Swizzle 的一些注意事项  

2. **避免交换父类方法** 

	如果当前类没有实现被交换的方法且父类实现了,此时父类的实现会被交换,若此父类的多个继承者都在交换时会引起多次交换导致混乱,同时调用父类方法有可能因为找不到方法签名而crash.  
	所以交换前都应该check能否为当前类添加被交换的函数的新的实现IMP,这个过程大概分为3步骤
	
	* `class_addMethod` check能否添加方法
		``` objc
		BOOL class_addMethod(Class cls, SEL name, IMP imp, const char *types)
		```
		
		> 给类cls的SEL添加一个实现IMP, 返回YES则表明类cls并未实现此方法，返回NO则表明类已实现了此方法。注意：添加成功与否，完全由该类本身来决定，与父类有无该方法无关。
	*  `class_replaceMethod` 替换类cls的SEL的函数实现为imp
		``` objc
			class_replaceMethod(Class _Nullable cls, SEL _Nonnull name, IMP _Nonnull imp, 
                    const char * _Nullable types)	
		```
		
	*  `method_exchangeImplementations` 最终方法交换
		``` objc
		method_exchangeImplementations(Method _Nonnull m1, Method _Nonnull m2) 
		```
3. 交换方法应在+load方法  
	
	这个前面讲消息转发的时候讲过,+load不是消息转发的方式实现的且在运行时初始化过程中类被加载的时候调用,而且父类,当前类,category,子类等 都会调用一次.所以这里最适合写方法交换的hook(Method Swizzle).

4. 交换的分类方法应该添加自定义前缀,避免冲突
	
	这个毫无疑问,方法名称一样的时候会出现,分类的方法会覆盖类中同名的方法.

[method swizzling你应该注意的点](https://blog.csdn.net/weixin_34168700/article/details/88762738)
	
	
#### 属性修饰符atomic的内部实现是怎么样的?能保证线程安全吗?

##### atomic内部实现

``` objc
id objc_getProperty(id self, SEL _cmd, ptrdiff_t offset, BOOL atomic) {
    ...
    id *slot = (id*) ((char*)self + offset);
    if (!atomic) return *slot;  
    // Atomic retain release world
    spinlock_t& slotlock = PropertyLocks[slot];
    slotlock.lock();
    id value = objc_retain(*slot);
    slotlock.unlock();
    return objc_autoreleaseReturnValue(value);
}
```
``` objc
static inline void reallySetProperty(id self, SEL _cmd, id newValue, ptrdiff_t offset, bool atomic, bool copy, bool mutableCopy)
{
    ...
    if (!atomic) {
        oldValue = *slot;
        *slot = newValue;
    } else {
        spinlock_t& slotlock = PropertyLocks[slot];
        slotlock.lock();
        oldValue = *slot;
        *slot = newValue;        
        slotlock.unlock();
    }
    objc_release(oldValue);
}
```

`property` 的 `atomic` 是采用 `spinlock_t`自旋锁实现的.

##### 能保证线程安全吗?
 
`atomic`通过这种方法.在运行时仅仅是保证了`set`,`get`方法的原子性.所以使用atomic并不能保证线程安全。

#### iOS 中内省的几个方法有哪些？内部实现原理是什么?

首先要明白一个名词 `introspection` 反省,内省的意思,在iOS开发中我们会称它为反射.

内省方法 例如常用的`NSObject`中的`isKindOfClass:` 通过实例对象判断`class`这就是一种内省方法或者叫反射方法,但我认为`NSClassFromString()`这个应该也算一种反射方法.

##### iOS 中内省的几个方法

我们从NSObject.h中看下吧 

``` objc
- (BOOL)isKindOfClass:(Class)aClass; //判断是否是这个类或者这个类的子类的实例
- (BOOL)isMemberOfClass:(Class)aClass; //判断是否是这个类的实例
- (BOOL)conformsToProtocol:(Protocol *)aProtocol;  //判断是否遵守某个协议
+ (BOOL)conformsToProtocol:(Protocol *)protocol; //判断某个类是否遵守某个协议
- (BOOL)respondsToSelector:(SEL)aSelector;  //判读实例是否有这样方法
+ (BOOL)instancesRespondToSelector:(SEL)aSelector; //判断类是否有这个方法
...
```
##### 内部实现原理

1.`isKindOfClass:`  

``` objc
+ (BOOL)isKindOfClass:(Class)cls {
    for (Class tcls = self->ISA(); tcls; tcls = tcls->superclass) {
        if (tcls == cls) return YES;
    }
    return NO;
}
	
- (BOOL)isKindOfClass:(Class)cls {
    for (Class tcls = [self class]; tcls; tcls = tcls->superclass) {
        if (tcls == cls) return YES;
    }
    return NO;
}
```
类方法是通过ISA()函数拿到指向元类的存储isa指针数据的地址bit位按位与上相关掩码的方式判断当前是否是某个类的子类.  
实例方法是通过`objc_object::getIsa()`函数通过存储的`tag_ext`表形式拿到isa对于的class来取出class平check来实现的.

2.`isMemberOfClass:`

``` objc
+ (BOOL)isMemberOfClass:(Class)cls {
    return self->ISA() == cls;
}

- (BOOL)isMemberOfClass:(Class)cls {
    return [self class] == cls;
}
```

这俩方法非常简单直接 拿到isa指针对比

3.`conformsToProtocol:`

``` objc
+ (BOOL)conformsToProtocol:(Protocol *)protocol {
    if (!protocol) return NO;
    for (Class tcls = self; tcls; tcls = tcls->superclass) {
        if (class_conformsToProtocol(tcls, protocol)) return YES;
    }
    return NO;
}

- (BOOL)conformsToProtocol:(Protocol *)protocol {
    if (!protocol) return NO;
    for (Class tcls = [self class]; tcls; tcls = tcls->superclass) {
        if (class_conformsToProtocol(tcls, protocol)) return YES;
    }
    return NO;
}
```

两个方法最终还是去isa->data()->protocols 拿到相关协议然后判断是否存在相关协议
如下代码：

``` objc
BOOL class_conformsToProtocol(Class cls, Protocol *proto_gen)
{
    protocol_t *proto = newprotocol(proto_gen);  
    if (!cls) return NO;
    if (!proto_gen) return NO;
    mutex_locker_t lock(runtimeLock);
    checkIsKnownClass(cls);
    ASSERT(cls->isRealized())
    for (const auto& proto_ref : cls->data()->protocols) {
        protocol_t *p = remapProtocol(proto_ref);
        if (p == proto || protocol_conformsToProtocol_nolock(p, proto)) {
            return YES;
        }
    }
    return NO;
}
```
> 这里可以清晰的看到for循环 取出相关protocol指针 然后通过指针和传入的参数生成的`proto`对比

4.`respondsToSelector:`

``` objc
+ (BOOL)respondsToSelector:(SEL)sel {
    return class_respondsToSelector_inst(self, sel, self->ISA());
}

- (BOOL)respondsToSelector:(SEL)sel {
    return class_respondsToSelector_inst(self, sel, [self class]);
}
```

这个源码比较麻烦 我简单叙述一下吧 实际上调用栈比较深就是一直寻找到当前实例能响应哪些方法,当前类没有就去父类,父类没有则直到元类.

``` sh
respondsToSelector:
	|__ class_respondsToSelector_inst()
		|__ lookUpImpOrNil()
			|__ lookUpImpOrForward()
				返回IMP结果
```

这就是整个消息转发的过程 就不在这里赘述了.感兴趣回看一下[第二章](https://www.sunyazhou.com/2020/08/iOSinterviewAnswers2/) 消息转发部分

我上述列举了一些常用的内省方法,其它的都方法基本没什么特别之处都是拿到isa各种操作内部的获取相关属性的函数返回结.

#### `class`、`objc_getClass`、`object_getclass` 方法有什么区别?

我用xcode随便建了一个demo 打印一下viewcontrooller的内容

``` objc
@implementation ViewController

- (void)viewDidLoad {
    [super viewDidLoad];

    Class cls1 = [self class];
    Class cls2 = object_getClass(cls1);
    Class cls3 = objc_getClass(object_getClassName([self class]));
    NSLog(@"%p",cls1);
    NSLog(@"%p",cls2);
    NSLog(@"%p",cls3);
}
@end
```
输出

``` sh
2020-08-31 16:15:48.150285+0800 ClassDemo[5582:55836] 0x10205b3b0
2020-08-31 16:15:48.150456+0800 ClassDemo[5582:55836] 0x10205b3d8
2020-08-31 16:15:48.150575+0800 ClassDemo[5582:55836] 0x10205b3b0
```

我简单列举了一张表格

|  | `class` | `object_getclass()`  | `objc_getClass()` |
| :-----: | :-----: | :-----: | :-----: |
| 传入参数 | N/a | id类型  | 类名的字符串 |
| 操作对象 | obj | 这个id的isa指针所指向的Class |这个类的类对象 |
| 实例对象时 | 和`object_getclass()`一致 |和`class`一致 | N/a |
| 类对象/元类对象时 | 返回的消息对象本身 | 返回的是下一个对象  | N/a |

> 原因：因为class返回的是self，而object_getClass返回的是isa指向的对象

#### 小结

以上就是"一套高效的iOS面试题之我整理的答案之runtime相关问题3"中的内存剩余部分,问题答案虽然简短 但是每道题都问得非常到位,下一期我们讲一下 通知部分 争取用最快时间内把所有问题都整理出来答案.

[参考](https://www.codenong.com/cs106358283/)

### 4. NSNotification

前3篇中已经讲完了内存管理,今天我们继续完成[阿里、字节：一套高效的iOS面试题](https://juejin.im/post/6844904064937902094)的通知部分. 主要内容包含如下:

* 实现原理（结构设计、通知如何存储的、name&observer&SEL之间的关系等）
* 通知的发送时同步的，还是异步的
* NSNotificationCenter接受消息和发送消息是在一个线程里吗？如何异步发送消息
* NSNotificationQueue是异步还是同步发送？在哪个线程响应
* NSNotificationQueue和runloop的关系
* 如何保证通知接收的线程在主线程
* 页面销毁时不移除通知会崩溃吗
* 多次添加同一个通知会是什么结果？多次移除通知呢
* 下面的方式能接收到通知吗？为什么  
	``` objc
	// 发送通知
	[[NSNotificationCenter defaultCenter] addObserver:self selector:@selector(handleNotification:) name:@"TestNotification" object:@1];
	// 接收通知
	[NSNotificationCenter.defaultCenter postNotificationName:@"TestNotification" object:nil];
	```
	
	

在解释这些内容之前 强烈建议认真研读一下这篇 [一文全解iOS通知机制(经典收藏)](https://juejin.im/post/6844904082516213768)文章 了解一下大概 所有的问题就迎刃而解了.

#### 实现原理（结构设计、通知如何存储的、name&observer&SEL之间的关系等

首先通知中心结构大概分为如下几个类

* `NSNotification` 通知的模型 name、object、userinfo.
* `NSNotificationCenter`通知中心 负责发送`NSNotification`
* `NSNotificationQueue`通知队列 负责在某些时机触发 调用`NSNotificationCenter`通知中心 `post`通知

通知是结构体通过双向链表进行数据存储

``` objc
// 根容器，NSNotificationCenter持有
typedef struct NCTbl {
  Observation		*wildcard;	/* 链表结构，保存既没有name也没有object的通知 */
  GSIMapTable		nameless;	/* 存储没有name但是有object的通知	*/
  GSIMapTable		named;		/* 存储带有name的通知，不管有没有object	*/
    ...
} NCTable;

// Observation 存储观察者和响应结构体，基本的存储单元
typedef	struct	Obs {
  id		observer;	/* 观察者，接收通知的对象	*/
  SEL		selector;	/* 响应方法		*/
  struct Obs	*next;		/* Next item in linked list.	*/
  ...
} Observation;

```
主要是以`key` `value`的形式存储,这里需要重点强调一下 通知以 `name`和`object`两个纬度来存储相关通知内容,也就是我们添加通知的时候传入的两个不同的方法.

![NC Table](/assets/images/20200922IOSInterviewQuestions/20200901iOSinterviewAnswers_NCTable.avif)  
![NC Table](/assets/images/20200922IOSInterviewQuestions/20200901iOSinterviewAnswers_NCTable2.avif)  

简单理解`name`&`observer`&`SEL`之间的关系就是`name`作为`key`, `observer`作为观察者对象,当合适时机触发就会调用`observer`的`SEL`.这基本很简单,如果觉得我说的不准确可以看下文章开头的文章.

#### 通知的发送时同步的，还是异步的

同步发送.因为要调用消息转发.所谓异步，指的是**非实时发送**而是**在合适的时机发送**，并没有开启异步线程.

#### NSNotificationCenter接受消息和发送消息是在一个线程里吗？如何异步发送消息

是的, 异步线程发送通知则响应函数也是在异步线程.

异步发送通知可以开启异步线程发送即可.

#### NSNotificationQueue是异步还是同步发送？在哪个线程响应

``` objc
// 表示通知的发送时机
typedef NS_ENUM(NSUInteger, NSPostingStyle) {
    NSPostWhenIdle = 1, // runloop空闲时发送通知
    NSPostASAP = 2, // 尽快发送，这种时机是穿插在每次事件完成期间来做的
    NSPostNow = 3 // 立刻发送或者合并通知完成之后发送
};
```

|  | NSPostWhenIdle |  NSPostASAP  | NSPostNow |
| ------| ------ |  ------ |  ------ |
| NSPostingStyle | 异步发送 | 异步发送 | 同步发送 |

`NSNotificationCenter`都是同步发送的，而这里介绍关于`NSNotificationQueue`的异步发送，从线程的角度看并不是真正的异步发送，或可称为**延时发送**，它是利用了`runloop`的时机来触发的.

异步线程发送通知则响应函数也是在异步线程,主线程发送则在主线程.

#### NSNotificationQueue和runloop的关系

`NSNotificationQueue`依赖`runloop`. 因为通知队列要在runloop回调的某个时机调用通知中心发送通知.从下面的枚举值就能看出来

``` objc
// 表示通知的发送时机
typedef NS_ENUM(NSUInteger, NSPostingStyle) {
    NSPostWhenIdle = 1, // runloop空闲时发送通知
    NSPostASAP = 2, // 尽快发送，这种时机是穿插在每次事件完成期间来做的
    NSPostNow = 3 // 立刻发送或者合并通知完成之后发送
};
```

#### 如何保证通知接收的线程在主线程

如果想在主线程响应异步通知的话可以用如下两种方式

1.系统接受通知的API指定队列

``` objc
- (id <NSObject>)addObserverForName:(nullable NSNotificationName)name object:(nullable id)obj queue:(nullable NSOperationQueue *)queue usingBlock:(void (^)(NSNotification *note))block
```
2.`NSMachPort`的方式 通过在主线程的runloop中添加machPort，设置这个port的delegate，通过这个Port其他线程可以跟主线程通信，在这个port的代理回调中执行的代码肯定在主线程中运行，所以，在这里调用NSNotificationCenter发送通知即可

#### 页面销毁时不移除通知会崩溃吗?

iOS9.0之前，会crash，原因：通知中心对观察者的引用是unsafe_unretained，导致当观察者释放的时候，观察者的指针值并不为nil，出现野指针.  

iOS9.0之后，不会crash，原因：通知中心对观察者的引用是weak。

#### 多次添加同一个通知会是什么结果？多次移除通知呢

多次添加同一个通知，会导致发送一次这个通知的时候，响应多次通知回调。
多次移除通知不会产生crash。

#### 下面的方式能接收到通知吗？为什么
	
``` objc
// 发送通知
[[NSNotificationCenter defaultCenter] addObserver:self selector:@selector(handleNotification:) name:@"TestNotification" object:@1];
// 接收通知
[NSNotificationCenter.defaultCenter postNotificationName:@"TestNotification" object:nil];
```

不能

首先我们看下通知中心存储通知观察者的结构

``` objc
// 根容器，NSNotificationCenter持有
typedef struct NCTbl {
  Observation  *wildcard;    /* 链表结构，保存既没有name也没有object的通知 */
  GSIMapTable nameless;    /* 存储没有name但是有object的通知    */
  GSIMapTable named;        /* 存储带有name的通知，不管有没有object    */
    ...
} NCTable;

// Observation 存储观察者和响应结构体，基本的存储单元
typedef	struct Obs {
  id observer;    /* 观察者，接收通知的对象    */
  SEL selector;    /* 响应方法        */
  struct Obs *next;        /* Next item in linked list.    */
  ...
} Observation;
```
`nameless`与`named`的具体数据结构如下:

![NC Table](/assets/images/20200922IOSInterviewQuestions/20200901iOSinterviewAnswers_NCTable.avif)  
![NC Table](/assets/images/20200922IOSInterviewQuestions/20200901iOSinterviewAnswers_NCTable2.avif)  

当添加通知监听的时候，我们传入了`name`和`object`，所以，观察者的存储链表是这样的：

`named`表：`key(name)` : `value`->`key(object)` : `value(Observation)`

因此在发送通知的时候，如果只传入`name`而并没有传入`object`，是找不到`Observation`的，也就不能执行观察者回调.

#### 小结

经过今天的 复习又重新认识了iOS中的通知中心,希望大家经常温故而知新. 下一篇我们开始讲解 `Runloop`& `KVO`

### 5. Runloop & KVO

[前几篇](https://www.sunyazhou.com/2020/07/iOSinterviewAnswers1/)我们一路讲了内存,关联对象、ARC、AutoreleasePool、weak对象, NSNotifacionCenter等, 今天这一篇我们来讲一下 Runloop和KVO

本章的主要回答的问题如下:

##### Runloop

* app如何接收到触摸事件的
* 为什么只有主线程的runloop是开启的
* 为什么只在主线程刷新UI
* PerformSelector和runloop的关系
* 如何使线程保活

##### KVO

* 实现原理
* 如何手动关闭kvo
* 通过KVC修改属性会触发KVO么
* 哪些情况下使用kvo会崩溃，怎么防护崩溃
* kvo的优缺点

#### Runloop

作为一个合格的iOS开发者必须对runloop有一个更深入的了解,下面我们来回答一下 相关问题

##### 1.app如何接收到触摸事件的

回答这个问题前请认真阅读一下 [iOS触摸事件全家桶](https://mp.weixin.qq.com/s/9rvSRt4kfpy7e87EJoaJOQ)

![runloop_event_receive](/assets/images/20200922IOSInterviewQuestions/20200902iOSinterviewAnswers_runloop_event_receive.avif)

通过上图可以看出整个流程就是 我们app启动默认会通过machPort监听端口的方式 来接受IOHIDEvent 来接收和处理触摸事件.

##### 2.为什么只有主线程的runloop是开启的

mian()函数中调用UIApplicationMain，这里会创建一个主线程，用于UI处理，为了让程序可以一直运行并接收事件，所以在主线程中开启一个runloop，让主线程常驻.

##### 3.为什么只在主线程刷新UI

我们所有用到的UI都是来自于UIKit这个基础库.因为objc不是一门线程安全的语言所以存在多线程读写不同步的问题,如果使用加锁的方式操作系统开销很大,会耗费大量的系统资源(内存、时间片轮转、cpu处理速度...)，加上上面讲到的系统事件的接收处理都在主线程,如果UI异步线程的话 还会存在 同步处理事件的问题,所以多点触摸手势等一些事件要保持和UI在同一个线程相对是最优解.

另一方面是 屏幕的渲染是 60帧(60Hz/秒), 也就是1秒钟回调60次的频率,(iPad Pro 是120Hz/秒),我们的runloop 理想状态下也会按照时钟周期 回调60次(iPad Pro 120次), 这么高频率的调用是为了 屏幕图像显示能够垂直同步 不卡顿.在异步线程的话是很难保证这个处理过程的同步更新. 即便能保证的话 相对主线程而言 系统资源开销 线程调度等等将会占据大部分资源和在同一个线程只专门干一件事有点得不偿失.

##### 4.PerformSelector和runloop的关系

当调用NSObect的 performSelector:相关的时候,内部会创建一个timer定时器添加到当前线程的runloop中,如果当前线程没有启动runloop,则该方法不会被调用.  

开发中遇到最多的问题就是这个performSelector: 导致对象的延迟释放,这里开发过程中注意一下,可以用单次的NSTimer替代.

详细可以参考[Runloop与performSelector](https://juejin.im/post/6844903781755256840)

##### 5.如何使线程保活？

想要线程保活的话就开启该线程的runloop即可,注意:在NSThread执行的方法中添加while(true){}，这样是模拟runloop的运行原理，结合GCD的信号量，在{}代码块中处理任务.

但是注意 开启runloop的方法要正确

如下代码

``` objc
//测试开启线程
- (void)memoryTest {
    for (int i = 0; i < 100000; ++i) {
        NSThread *thread = [[NSThread alloc] initWithTarget:self selector:@selector(run) object:nil];
        [thread start];
        [self performSelector:@selector(stopThread) onThread:thread withObject:nil waitUntilDone:YES];
    }
}
//线程停止
- (void)stopThread {
    CFRunLoopStop(CFRunLoopGetCurrent());
    NSThread *thread = [NSThread currentThread];
    [thread cancel];
}
//运行线程的runloop 注意 意添加的那个空port,否则会出现内存泄露
- (void)run {
    @autoreleasepool {
        NSLog(@"current thread = %@", [NSThread currentThread]);
        NSRunLoop *runLoop = [NSRunLoop currentRunLoop];
        if (!self.emptyPort) {
            self.emptyPort = [NSMachPort port];
        }
        [runLoop addPort:self.emptyPort forMode:NSDefaultRunLoopMode];
        [runLoop runMode:NSRunLoopCommonModes beforeDate:[NSDate distantFuture]];
    }
}
//下列代码用于模拟线程内部做的一些耗时任务
- (void)printSomething {
    NSLog(@"current thread = %@", [NSThread currentThread]);
    [self performSelector:@selector(printSomething) withObject:nil afterDelay:1];
}
//模拟手动点击按钮 让 runloop停掉
- (void)stopButtonDidClicked:(id)sender {
    [self performSelector:@selector(stopRunloop) onThread:self.thread withObject:nil waitUntilDone:YES];
}

- (void)stopRunloop {
    CFRunLoopStop(CFRunLoopGetCurrent());
}
```
详细请参考:[iOS开发深入研究Runloop与线程保活](https://allluckly.cn/%E6%8A%95%E7%A8%BF/tuogao55)

#### KVO

在开发过程中我们经常使用KVO,下面解答一下KVO相关的问题.

##### KVO的实现原理

通过`runtime`派生子类的方式 复写相关需要KVO监听的属性,在该属性setter之前和之后调用NSObject的监听方法,这样KVO就实现了属性变换前后的回调.

KVO派生的子类具体格式应该是:`NSKVONotifying_+类名`的类 eg: NSKVONotifying_Person

下面示例代码为Person类的name添加KVO的模拟实验

``` objc
- (void)setName:(NSString *)name{
    _NSSetObjectValueAndNotify();
}

void _NSSetObjectValueAndNotify {
    [self willChangeValueForKey:@"name"];
    [super setName:name];
    [self didChangeValueForKey:@"name"];
}

- (void)didChangeValueForKey:(NSString *)key{
    [observe observeValueForKeyPath:key ofObject:self change:nil context:nil];
}
```

问题来了如何动态创建类呢?

``` objc
//动态创建XXCustomClass
Class customClass = objc_allocateClassPair([NSObject class], "XXCustomClass", 0);
// 添加实例变量
class_addIvar(customClass, "age", sizeof(int), 0, "i");
// 动态添加方法
class_addMethod(customClass, @selector(hahahha), (IMP)hahahha, "V@:");

//需要实现的方法
void hahahha(id self, SEL _cmd)
{
    NSLog(@"hahahha====");
}

- (void)hahahha{

}

//最后注册到运行时环境
objc_registerClassPair(customClass);

```

> [V@:表示方法的参数和返回值](https://developer.apple.com/library/archive/documentation/Cocoa/Conceptual/ObjCRuntimeGuide/Articles/ocrtTypeEncodings.html#//apple_ref/doc/uid/TP40008048-CH100-SW1)

具体原理以及自定义实现KVO可以参考[KVO详解及底层实现](https://cloud.tencent.com/developer/article/1136759)

##### 如何手动关闭KVO?

被观察的对象复写如下方法 返回`NO`即可关闭KVO
``` objc
+ (BOOL)automaticallyNotifiesObserversForKey:(NSString *)key {
	return NO;
}
```

如果关闭后还想触发 KVO的话 修改需要手动调用在变量setter的前后 主动调用 `willChangeValueForKey:`和`didChangeValueForKey:`

##### 通过KVC修改属性会触发KVO么?

会的 

##### 哪些情况下使用kvo会崩溃，怎么防护崩溃？

使用不当 会crash,比如:

\- 添加和移出不是成对出现且存在多线程添加KVO的情况,经常遇到的crash是移出
\- 内存dealloc的时候 或者对象销毁前没有正确移出Observer

如何防护？

1.注意移出对象 匹配  
2.内存野指针问题,一定要在对象销毁前移出观察者
3.可以使用第三方库BlockKit添加KVO,blockkit内部会自动移除Observer避免crash.

##### KVO的优缺点

优点:

\- 方便两个对象间同步状态(keypath)更加方便,一般都是在A类要观察B类的属性的变化.  
\- 非侵入式的得到某内部对象的状态改变并作出响应.(就是在不改变原来对象类的代码情况下即可做出对该对象的状态变化进行监听)  
\- 可以嵌入更改前后的两个时机的状态.
\- 可以通过Keypaths对嵌套对象的监听.

缺点:

\- 需要手动移除观察者,不移除容易造成crash.  
\- 注册和移出成对匹配出现.  
\- keypath参数的类型String, 如果对象的成员变量被重构而变化字符串不会被编译器识别而报错.  
\- 实现观察的方式是复写NSObjec的相关KVO的方法,应该更加面向protocol的方式会更好.  

#### 小结

这一篇我们讲了 runloop和KVO相关的内容,这里面最负责的当属runloop如何处理触摸手势事件.建议认真研读相关链接文章.这样才有一个对runloop更深刻的理解, 下一篇我们讲一下Block,敬请期待.

### 6. Block

#### block

这一篇我们来研究一下objc的block并回答一下面试中的下列问题:
 
1.block的内部实现，结构体是什么样的  
2.block是类吗，有哪些类型  
3.一个int变量被 `__block` 修饰与否的区别？block的变量截获  
4.block在修改NSMutableArray，需不需要添加`__block`  
5.怎么进行内存管理的  
6.block可以用strong修饰吗  
7.解决循环引用时为什么要用`__strong`、`__weak`修饰  
8.`block`发生`copy`时机  
9.`Block`访问对象类型的`auto`变量时，在`ARC`和`MRC`下有什么区别

在回答所有问题之前我们需要了解一些block背景相关的知识. 如下:

\- 如何查看Block的内部实现,也就是说转换成背后真正的c/c++代码的block是什么样的？以及转换格式或者原理等.  
\-关于变量的作用域

##### Objective-C 转 C++的方法

下面我写了个示例`TestClass.m`类其中block代码如下

OC代码:

``` objc
@interface TestClass ()
@end

@implementation TestClass
- (void)testMethods {
    void (^blockA)(int a) = ^(int a) {
        NSLog(@"%d",a);
    };
    if (blockA) {
        blockA(1990);
    }
}
@end
```

经过上述转换操作我们在TestClass.cpp中最下面发现如下代码

C++代码

``` objc
// @interface TestClass ()
/* @end */

// @implementation TestClass

struct __TestClass__testMethods_block_impl_0 {
  struct __block_impl impl;
  struct __TestClass__testMethods_block_desc_0* Desc;
  __TestClass__testMethods_block_impl_0(void *fp, struct __TestClass__testMethods_block_desc_0 *desc, int flags=0) {
    impl.isa = &_NSConcreteStackBlock;
    impl.Flags = flags;
    impl.FuncPtr = fp;
    Desc = desc;
  }
};

static void __TestClass__testMethods_block_func_0(struct __TestClass__testMethods_block_impl_0 *__cself, int a) {

        NSLog((NSString *)&__NSConstantStringImpl__var_folders_wx_b8tcry0j24dbhr7zlzjq3v340000gn_T_TestClass_ee18d3_mi_0,a);
    }

static struct __TestClass__testMethods_block_desc_0 {
  size_t reserved;
  size_t Block_size;
} __TestClass__testMethods_block_desc_0_DATA = { 0, sizeof(struct __TestClass__testMethods_block_impl_0)};

static void _I_TestClass_testMethods(TestClass * self, SEL _cmd) {
    void (*blockA)(int a) = ((void (*)(int))&__TestClass__testMethods_block_impl_0((void *)__TestClass__testMethods_block_func_0, &__TestClass__testMethods_block_desc_0_DATA));
    if (blockA) {
        ((void (*)(__block_impl *, int))((__block_impl *)blockA)->FuncPtr)((__block_impl *)blockA, 1990);
    }
}
```

上面的代码生成是通过如下操作:

打开终端，cd到TestClass.m所在文件夹,使用如下命令

``` c++
clang -rewrite-objc TestClass.m
```
就会在当前文件夹内自动生成对应的TestClass.cpp文件

> 注意: 如果提示clang没有的话 需要安装, 输入如下
   
   ``` sh
   brew install clang-format
   或者
   brew link clang-forma
   然后输入 下面命令测试是否好使
   clang-format --help
   ```

通过上述代码我们发现Block的其实是一个结构体类型

底层实现 会根据 `__`**类名**`__`**方法名**`_`block`_`impl`_`**下标** (0代表这个方法或者这个类中第0个block 下面如果还有将会 第1个block 第2个...)

``` objc
struct __类名__方法名_block_impl_下标
```

##### 关于变量的作用域

c语言的函数中可能使用的参数变量种类

* 参数类型
* 自动变量(局部变量)
* 静态变量(静态局部变量)
* 静态全局变量
* 全局变量

由于存储区域特殊,这其中有三种变量是可以在任何时候以任何状态调用的.

* 静态变量
* 静态全局变量
* 全局变量

而其他两种,则是有各自相应的作用域,超过作用域后,会被销毁.  

---

##### 1.block的内部实现，结构体是什么样的  

看了上面的背景知识我们来回到一下这个问题

block的内部实现如下:

``` objc
struct __TestClass__testMethods_block_impl_0 {
  struct __block_impl impl; //成员变量
  struct __TestClass__testMethods_block_desc_0* Desc; //desc 结构体声明
  // 构造函数
  // fp 函数指针
  // desc 静态全局变量初始化的 __main_block_desc_ 结构体实例指针
  // flags block 的负载信息(引用计数和类型信息),按位存储.
  __TestClass__testMethods_block_impl_0(void *fp, struct __TestClass__testMethods_block_desc_0 *desc, int flags=0) {
    impl.isa = &_NSConcreteStackBlock;
    impl.Flags = flags;
    impl.FuncPtr = fp;
    Desc = desc;
  }
};
//将来被调用的block内部的代码：block值被转换为C的函数代码
//这里，*__cself 是指向Block的值的指针，也就相当于是Block的值它自己(相当于C++里的this，
OC里的self)
//__cself 是指向__TestClass__testMethods_block_impl_0结构体实现的指针
//Block结构体就是__TestClass__testMethods_block_impl_0结构体.Block的值就是通过__TestClass__testMethods_block_impl_0构造出来的
static void __TestClass__testMethods_block_func_0(struct __TestClass__testMethods_block_impl_0 *__cself, int a) {
	NSLog((NSString *)&__NSConstantStringImpl__var_folders_wx_b8tcry0j24dbhr7zlzjq3v340000gn_T_TestClass_9f58f7_mi_0,a);
}

static struct __TestClass__testMethods_block_desc_0 {
  size_t reserved;
  size_t Block_size;
} __TestClass__testMethods_block_desc_0_DATA = { 0, sizeof(struct __TestClass__testMethods_block_impl_0)};

static void _I_TestClass_testMethods(TestClass * self, SEL _cmd) {
    void (*blockA)(int a) = ((void (*)(int))&__TestClass__testMethods_block_impl_0((void *)__TestClass__testMethods_block_func_0, &__TestClass__testMethods_block_desc_0_DATA));
    if (blockA) {
        ((void (*)(__block_impl *, int))((__block_impl *)blockA)->FuncPtr)((__block_impl *)blockA, 1990);
    }
}
```

可以看得出来`__TestClass__testMethods_block_impl_0`有3个部分组成

* impl 函数指针指向`__TestClass__testMethods_block_impl_0`  

	``` objc
	struct __block_impl {
	  void *isa;
	  int Flags;
	  int Reserved;  //今后版本升级所需的区域
	  void *FuncPtr; //函数指针
	};
	```
	
* Desc 指向`__TestClass__testMethods_block_impl_0`的Desc指针,用于描述当前这个block的附加信息的，包括结构体的大小等等信息.
	
	``` objc
	static struct __TestClass__testMethods_block_desc_0 {
	  size_t reserved; //今后升级版本所需区域
	  size_t Block_size; //block的大小
	} __TestClass__testMethods_block_desc_0_DATA = { 0, sizeof(struct __TestClass__testMethods_block_impl_0)};
	```
* `__TestClass__testMethods_block_impl_0()`构造函数,也就是该block的具体实现

	``` objc
	__TestClass__testMethods_block_impl_0(void *fp, struct __TestClass__testMethods_block_desc_0 *desc, int flags=0) {
    impl.isa = &_NSConcreteStackBlock;
    impl.Flags = flags;
    impl.FuncPtr = fp;
    Desc = desc;
	}
	```
	此结构体中
	* isa指针保持这所属类的结构体的实例的指针.
	* `struct __TestClass__testMethods_block_impl_0`相当于Objective-C类对象的结构体
	* `_NSConcreteStackBlock`相当于Block的结构体实例,也就是说**block其实就是Objective-C对于闭包的对象实现**

讲到这里block的内部实现你看懂了吗?结构体是什么样的你记住了吗? 其实看着繁琐 细心观察代码会发现还是比较简单的.

##### 2.block是类吗，有哪些类型?

block也算是个类,因为它有isa指针,block.isa的类型包括

* _NSConcreteGlobalBlock 跟全局变量一样,设置在程序的数据区域(.data)中
* _NSConcreteStackBlock栈上(前面讲的都是栈上的 block)
* _NSConcreteMallocBlock 堆上

> 这个isa可以按位运算

##### 3.一个int变量被 `__block` 修饰与否的区别？block的变量截获

##### 被`__block` 修饰与否的区别
用一段示例代码来解答这个问题吧:

``` objc
__block int a = 10;
int b = 20;
    
PrintTwoIntBlock block = ^(){
    a -= 10;
    printf("%d, %d\n",a,b);
};
    
block();//0 20
    
a += 20;
b += 30;
    
printf("%d, %d\n",a,b);//20 50
    
block();/10 20
 
```
通过`__block`修饰`int` `a`,block体中对这个变量的引用是指针拷贝,它会作为block结构体构造参数传入到结构体中且复制这个变量的指针引用，从而达到可以修改变量的作用.

`int` `b`没有被`__block`修饰,block内部对`b`是值copy.所以在block内部修改`b`不影响外部b的变化.

##### block的变量截获

通过如下代码我们来观察要一下变量的捕获

``` objc
blk_t blk;
{
    id array = [NSMutableArray new];
    blk = [^(id object){
        [array addObject:object];
        NSLog(@"array count = %ld",[array count]);
    } copy];
}
blk([NSObject new]);
blk([NSObject new]);
blk([NSObject new]);
```
输出打印

``` sh
block_demo[28963:1629127] array count = 1
block_demo[28963:1629127] array count = 2
block_demo[28963:1629127] array count = 3
```
我们把上面的代码翻译成C++看下

``` c++
struct __main_block_impl_0 {
  struct __block_impl impl;
  struct __main_block_desc_0* Desc;
  id array;//截获的对象
  __main_block_impl_0(void *fp, struct __main_block_desc_0 *desc, id _array, int flags=0) : array(_array) {
    impl.isa = &_NSConcreteStackBlock;
    impl.Flags = flags;
    impl.FuncPtr = fp;
    Desc = desc;
  }
};
```

在Objc中，C结构体里不能含有被`__strong`修饰的变量，因为编译器不知道应该何时初始化和废弃C结构体。但是Objc的运行时库能够准确把握`Block`从栈复制到堆，以及堆上的block被废弃的时机，在实现上是通过`__TestClass__testMethods_block_copy_0`函数和`__TestClass__testMethods_block_dispose_0`函数进行的

``` objc
static void __TestClass__testMethods_block_copy_0(struct __TestClass__testMethods_block_impl_0*dst, struct __TestClass__testMethods_block_impl_0*src) {
    _Block_object_assign((void*)&dst->array, (void*)src->array, 3/*BLOCK_FIELD_IS_OBJECT*/);
}  
static void __TestClass__testMethods_block_dispose_0(struct __TestClass__testMethods_block_impl_0*src) {
    _Block_object_dispose((void*)src->array, 3/*BLOCK_FIELD_IS_OBJECT*/);
}
```

* `_Block_object_assign`相当于retain操作,将对象赋值在对象类型的结构体成员变量中.  
* `_Block_object_dispose`相当于release操作.  

这两个函数调用的时机是在什么时候呢？

| 函数 | 被调用时机 |
| ------ | ------ |
| `__TestClass__testMethods_block_copy_0 ` | 从栈复制到堆时 | 
| `__TestClass__testMethods_block_dispose_0 ` | 堆上的Block被废弃时 | 

##### 什么时候栈上的Block会被复制到堆呢？

* 调用block的copy函数时。  
* Block作为函数返回值返回时。  
* 将Block赋值给附有`__strong`修饰符id类型的类或者Block类型成员变量时。  
* 方法中含有usingBlock的Cocoa框架方法或者GCD的API中传递Block时。  

##### 什么时候Block被废弃呢？

* 堆上的Block被释放后,谁都不再持有Block时调用dispose函数。

以上就是变量被block捕获的内容

---

##### 4.`block`在修改`NSMutableArray`，需不需要添加`__block`

* 如修改`NSMutableArray`的存储内容的话,是不需要添加`__block`修饰的。
* 如修改`NSMutableArray`对象的本身,那必须添加`__block`修饰。

##### 5.怎么进行内存管理的?

在上面Block的构造函数`__TestClass__testMethods_block_impl_0`中的isa指针指向的是&_NSConcreteStackBlock，它表示当前的Block位于栈区中.

| block内存操作 | 存储域/存储位置 |  copy操作的影响 |
| :------: | :------: |  :------: |
| _NSConcreteGlobalBlock |程序的数据区域  |  什么也不做 |   
| _NSConcreteStackBlock | 栈 | 从栈拷贝到堆 | 
| _NSConcreteMallocBlock| 堆 | 引用计数增加 | 

* 全局Block:`_NSConcreteGlobalBlock`的结构体实例设置在程序的数据存储区，所以可以在程序的任意位置通过指针来访问，它的产生条件:
	* 记述全局变量的地方有block语法时.
	* block不截获的自动变量.  
	
	> 以上两个条件只要满足一个就可以产生全局Block.  [参考](https://juejin.im/post/6844903474312773646#heading-13)
* 栈Block:`_NSConcreteStackBlock`在生成Block以后，如果这个Block不是全局Block,那它就是栈Block,生命周期在其所属的变量作用域内.(也就是说如果销毁取决于所属的变量作用域).如果Block变量和`__block`变量复制到了堆上以后，则不再会受到变量作用域结束的影响了，因为它变成了堆Block.  
* 堆Block:`_NSConcreteMallocBlock`将栈block复制到堆以后，block结构体的isa成员变量变成了`_NSConcreteMallocBlock`。

##### 6.block可以用strong修饰吗?

在ARC中可以，因为在ARC环境中的block只能在堆内存或全局内存中，因此不涉及到从栈拷贝到堆中的操作.

在MRC中不行,因为要有拷贝过程.如果执行copy用strong的话会crash, `strong`是ARC中引入的关键字.如果使用retain相当于忽视了block的copy过程.

##### 7.解决循环引用时为什么要用`__strong`、`__weak`修饰?

首先因为block捕获变量的时候 结构体构造时传入了self,造成了默认的引用关系,所以一般在block外部对操作对象会加上`__weak`,在Block内部使用`__strong`修饰符的对象类型的自动变量，那么当Block从栈复制到堆的时候，该对象就会被Block所持有,但是持有的是我们上面加了`__weak`所以行程了比消此长的链条,刚好能解决block延迟销毁的时候对外部对象生命周期造成的影响.如果不这样做很容易造成循环引用.

##### 8.block发生copy时机?

在ARC中,编译器将创建在栈中的block会自动拷贝到堆内存中,而block作为方法或函数的参数传递时,编译器不会做copy操作.

* 调用block的copy函数时。  
* Block作为函数返回值返回时。  
* 将Block赋值给附有`__strong`修饰符id类型的类或者Block类型成员变量时。  
* 方法中含有usingBlock的Cocoa框架方法或者GCD的API中传递Block时。

##### 9.Block访问对象类型的auto变量时，在ARC和MRC下有什么区别?

ARC下会对这个对象强引用，MRC下不会

[详细请参考](https://juejin.im/post/6844903474312773646)

### 7. 多线程

本篇我们来讲一下 [阿里、字节：一套高效的iOS面试题](https://mp.weixin.qq.com/s/bDnsaD__ZpdHIk3_So382w) 中的多线程相关的问题.

#### 多线程

这一篇我们来解答下多线程问题,主要以GCD为主:

* iOS开发中有多少类型的线程？分别对比
* GCD有哪些队列，默认提供哪些队列
* GCD有哪些方法api
* GCD主线程 & 主队列的关系
* 如何实现同步，有多少方式就说多少
* `dispatch_once`实现原理
* 什么情况下会死锁
* 有哪些类型的线程锁，分别介绍下作用和使用场景
* NSOperationQueue中的`maxConcurrentOperationCount`默认值
* NSTimer、CADisplayLink、`dispatch_source_t` 的优劣

##### 1.iOS开发中有多少类型的线程?分别对比

| 线程类型 | 对比 | 备注 |
| :------| :------: | :------: |
| `pthread_t` | 跨平台C语言标准库中的多线程框架 | 过于底层使用很麻烦,需要封装使用. |
| GCD(Grand Central Dispatch) | iOS5后苹果推出的双核CPU优化的多线程框架,对A5以后的CPU有很多底层优化,C函数的形式调用 有点面向过程,不能直接设置并发数,需要写一些代码曲线方式实现并发 |   推荐使用  |
| NSOperation & NSOperationQueue | 更加面向对象 可以设置并发数量 | GCD 的封装 |

> 苹果底层库经过自己多年实践没有问题才会推荐给上层使用, eg:siri. 所以NSOperation实际上是苹果的ver1.0的多线程SDK,对GCD封装和`pthread_t`的封装.

##### 2.GCD有哪些队列，默认提供哪些队列

* 1.主线程串行队列
* 2.全局并行队列
* 3.自定义队列(可自行设置`串/并`的参数`DISPATCH_QUEUE_SERIAL`和`DISPATCH_QUEUE_CONCURRENT`)

下面我整理了一个表格:

| 队列类型 | 对应函数 | 系统默认提供/自定义 | 优先级 |
| :------| :------: | :------: | :------: |
| 主线程串行队列(mian)| `dispatch_get_main_queue()` | 系统 |  |
| 全局并行队列(global)| `dispatch_get_global_queue(DISPATCH_QUEUE_PRIORITY_DEFAULT, 0)` | 系统 | 系统提供参数设置 |
| 自定义并行队列(Concurrent)| `dispatch_queue_create("com.sunyazhou.self.queue.concurrent", DISPATCH_QUEUE_CONCURRENT)` | 自定义 | |
| 自定义串行队列(Serial)| `dispatch_queue_create("com.sunyazhou.self.queue.serial", DISPATCH_QUEUE_SERIAL)` | 自定义 |  |

`dispatch_get_global_queue(DISPATCH_QUEUE_PRIORITY_DEFAULT, 0)` 其中的第一个参数就是队列的优先级,具体对于优先级QOS如下:

| GCD全局队列优先级宏定义 |  对应枚举数值 | 对应Qos |
| :------| :------: | :------ | 
| `DISPATCH_QUEUE_PRIORITY_HIGH` | 2 | `QOS_CLASS_USER_INITIATED` |
| `DISPATCH_QUEUE_PRIORITY_DEFAULT` | 0 | `QOS_CLASS_DEFAULT` |
| `DISPATCH_QUEUE_PRIORITY_LOW` | -2 | `QOS_CLASS_UTILITY` |
| `DISPATCH_QUEUE_PRIORITY_BACKGROUND` | `INT16_MIN` | `QOS_CLASS_BACKGROUND` |

> 其中`dispatch_get_global_queue `的第二个参数flag只是一个苹果予保留字段，通常我们传0（你可以试试传1应该队列创建失败）

##### 3.GCD有哪些方法api

* 队列相关API  

	``` objc
	dispatch_get_main_queue(void) //获取主线程队列
	dispatch_get_global_queue(intptr_t identifier, uintptr_t flags) //获取全局队列
	dispatch_queue_create(const char *_Nullable label,dispatch_queue_attr_t _Nullable attr) //创建自定义队列 (一般大家都用域名倒置来区分队列的唯一标识,苹果对标识符是否一致在iOS10后有优化请注意.)
	```
* 执行API

	``` objc
	dispatch_async(dispatch_queue_t queue, dispatch_block_t block) //在某队列开启异步线程 block{}花括号内的代码将在某队列异步运行
	dispatch_sync(dispatch_queue_t queue, DISPATCH_NOESCAPE dispatch_block_t block) //在某队列开启同步线程 block{}花括号内的代码将在某队列同步运行
	dispatch_after(dispatch_time_t when, dispatch_queue_t queue, dispatch_block_t block) //GCD定时器 多久后执行 block
	dispatch_once(dispatch_once_t *predicate, DISPATCH_NOESCAPE dispatch_block_t block) //单次操作 (单位时间内只允许一个线程进入操作系统的临界区,一般创建单利时使用)这个变量可以区分冷热启动.
	dispatch_apply(size_t iterations, dispatch_queue_t DISPATCH_APPLY_QUEUE_ARG_NULLABILITY queue, DISPATCH_NOESCAPE void (^block)(size_t)) //向队列中追加任务操作并等待处理执行结束.
	dispatch_barrier_async()  //将自己的任务插入到队列之后，不会等待自己的任务结束，它会继续把后面的任务插入到队列，然后等待自己的任务结束后才执行后面任务
	dispatch_barrier_sync()  //将自己的任务插入到队列的时候，需要等待自己的任务结束之后才会继续插入被写在它后面的任务，然后执行它们
	```
* 调度组API
	
	``` objc
	dispatch_group_create(void) //创建GCD 调度组
	dispatch_group_async(dispatch_group_t group, dispatch_queue_t queue,dispatch_block_t block) //调度组开启异步线程
	dispatch_group_enter() //调度组信号量 需要和leave成对出现.
	dispatch_group_leave() //调度组信号量 需要和enter成对出现.
	dispatch_group_notify() //调度组任务完成通知调用方 操作(一般都回到主线程)
	dispatch_group_wait() //整个调度组 阻塞操作.只等待不做结束处理
	```
* 信号量API
	
	``` objc
	dispatch_semaphore_create(intptr_t value) //创建信号量 (可以理解为是线程锁)
	dispatch_semaphore_wait(dispatch_semaphore_t dsema, dispatch_time_t timeout) //信号-1
	dispatch_semaphore_signal(dispatch_semaphore_t dsema) //信号+1
	```
* 调度资源API
	
	``` objc
	dispatch_source_create() 
	dispatch_source_set_timer()
	dispatch_source_set_event_handler()
	dispatch_activate()
	dispatch_resume()
	dispatch_suspend()
	dispatch_source_cancel()
	dispatch_source_testcancel()
	dispatch_source_set_cancel_handler()
	dispatch_notify()
	dispatch_get_context()
	dispatch_set_contex()
	dispatch_queue_set_specific() 给队列设置标识
	dispatch_queue_get_specific() 取出队列标识
	dispatch_get_specific() 查询线程标识
	...
	```

##### 4.GCD主线程 & 主队列的关系

提交到主队列的任务在主线程执行.

##### 5.如何实现同步，有多少方式就说多少

* `dispatch_sync(dispatch_queue_t queue, DISPATCH_NOESCAPE dispatch_block_t block)` 在某队列开启同步线程
* dispatch_barrier_sync() 障碍锁的方式同步
* dispatch_group_create() + dispatch_group_wait()
* dispatch_apply() 插队追加 操作同步
* dispatch_semaphore_create() + dispatch_semaphore_wait() 信号量锁
* 串行NSOperationQueue队列并发数为1的时候 [NSOpertaion start] 启动任务即使同步操作 (NSOperationQueue.maxConcurrentOperationCount = 1)
* `pthread_mutex`底层锁函数
* 上层应用层封装的NSLock
* NSRecursiveLock 递归锁，这个锁可以被同一线程多次请求，而不会引起死锁。这主要是用在循环或递归操作中
* NSConditionLock & NSCondition 条件锁
* @synchronized 同步操作  单位时间内只允许一个线程进入临界区
* dispatch_once() 单位时间内只允许一个线程进入临界区
...

##### 6.`dispatch_once`实现原理

这个问题问的很傻吊也很高超.因为要解释清楚所有步骤需要记住里面所有代码

我认为这个问题应该从操作系统层面回答, 这个问题的核心是操作系统返回状态决定的,**单位时间内操作系统只允许一个线程进入临界区,进入临界区的线程会被标记**

回归到代码就是

``` sh
dispatch_once(dispatch_once_t *val, dispatch_block_t block)  
	|_____dispatch_once_f(val, block, _dispatch_Block_invoke(block))  
		|_______&l->dgo_once  // &l->dgo_once 地址中存储的值。显然若该值为DLOCK_ONCE_DONE，即为once已经执行过
```

`dgo_once`是`dispatch_once_gate_s`的成员变量

``` objc
typedef struct dispatch_once_gate_s {
	union {
		dispatch_gate_s dgo_gate;
		uintptr_t dgo_once;
	};
} dispatch_once_gate_s, *dispatch_once_gate_t;
```
有个内联函数`static inline bool
_dispatch_once_gate_tryenter(dispatch_once_gate_t l)`

这个内联函数返回一个 原子性操作的结果 

``` 
return os_atomic_cmpxchg(&l->dgo_once, DLOCK_ONCE_UNLOCKED,(uintptr_t)_dispatch_lock_value_for_self(), relaxed)
```
比较+交换 的原子操作。比较 `&l->dgo_once` 的值是否等于 `DLOCK_ONCE_UNLOCKED`

这样就实现了我们的执行1次的GCD API.

[dispatch_once的底层实现](https://juejin.im/post/6844904143753052174)

##### 7.什么情况下会死锁

造成死锁的主要是 线程信息不对称,出现A等B的同时 B也在等A的情况.

``` objc
/// 在主线程中执行这句代码
dispatch_sync(dispatch_get_main_queue(), ^{
    NSLog(@"这里死锁了");
});
```

主线程一直不会执行完,追加到主线程同步执行的任务显然惨死.卡住主线程无法自拔.

其它的情况 都是资源产生竞争或者调用lock的函数没有调用unlock导致,异步线程 先后调用等产生的较多.

##### 8.有哪些类型的线程锁，分别介绍下作用和使用场景

| 锁类型 |  使用场景 |  备注 |
| :------| :------: | :------ | 
| `pthread_mutex` | 互斥锁 | `PTHREAD_MUTEX_NORMAL`,`#import <pthread.h>`|
| OSSpinLock | 自旋锁 | 不安全，iOS 10 已启用 |
| `os_unfair_lock ` | 互斥锁 | 替代 OSSpinLock |
| `pthread_mutex`(recursive)  | 递归锁 | `PTHREAD_MUTEX_RECURSIVE`,`#import <pthread.h>`|
| `pthread_cond_t` | 条件变量 | `#import <pthread.h>`|
| `pthread_rwlock ` | 读写锁 | 读操作重入，写操作互斥 |
| @synchronized | 互斥锁 | 性能差，且无法锁住内存地址更改的对象 |
| NSLock | 互斥锁 | 封装 `pthread_mutex` |
| NSRecursiveLock | 递归锁 | 封装`pthread_mutex`(recursive)|
| NSCondition | 条件锁| 封装 `pthread_cond_t ` | 
| NSConditionLock | 条件锁 | 可以指定具体条件值  封装 `pthread_cond_t `| 

##### 9.NSOperationQueue中的maxConcurrentOperationCount默认值

默认值 -1. 这个值操作系统会根据资源使用的综合开销情况设置.

##### 10.`NSTimer、CADisplayLink、`dispatch_source_t` 的优劣

| 定时器类型 |  优势 |  劣势 |
| :------| :------: | :------ | 
| NSTimer  |使用简单  | 依赖 Runloop，具体表现在 无 Runloop 无法使用、NSRunLoopCommonModes、不精确 |
| CADisplayLink  | 依赖屏幕刷新频率出发事件,最精.最合适做UI刷新 | 若屏幕刷新被影响，事件也被影响、事件触发的时间间隔只能是屏幕刷新 duration 的倍数、若事件所需时间大于触发事件，跳过数次、不能被继承 |
| `dispatch_source_t` |不依赖 Runloop | 依赖线程队列,使用麻烦 使用不当容易Crash |

#### 小结

今天这篇多线程 也算是一个objc开发者的知识总结,这里面问到的知识大部分和队列线程关系比较多. 高阶一些的搞法并没有. 比如:如何停掉`dispatch_source_t `的定时器.再比如 为什么要存在`dispatch_source`. 下一篇我们讲解一下 视图&图像相关文章.

### 8. 视图 & 图形

本篇我们来讲一下 [阿里、字节：一套高效的iOS面试题](https://mp.weixin.qq.com/s/bDnsaD__ZpdHIk3_So382w) 中的视图&图形相关的问题.

#### 视图&图像相关

主要问题列表如下:

1. AutoLayout的原理，性能如何
2. UIView &amp; CALayer的区别
3. 事件响应链
4. drawrect &amp; layoutsubviews调用时机
5. UI的刷新原理
6. 隐式动画 & 显示动画区别
7. 什么是离屏渲染
8. imageName&imageWithContentsOfFile区别
9. 多个相同的图片，会重复加载吗
10. 图片是什么时候解码的，如何优化
11. 图片渲染怎么优化
12. 如果GPU的刷新率超过了iOS屏幕60Hz刷新率是什么现象，怎么解决

##### 1.AutoLayout的原理，性能如何?

##### AutoLayout的原理

> 来历
一般大家都会认为Auto Layout这个东西是苹果自己搞出来的，其实不然，早在1997年Alan Borning, Kim Marriott, Peter Stuckey等人就发布了《Solving Linear Arithmetic Constraints for User Interface Applications》论文（[论文地址:http://constraints.cs.washington.edu/solvers/uist97.html](http://constraints.cs.washington.edu/solvers/uist97.html)）提出了在解决布局问题的Cassowary constraint-solving算法实现，并且将代码发布在他们搭建的[Cassowary网站上http://constraints.cs.washington.edu/cassowary/](http://constraints.cs.washington.edu/cassowary/)。后来更多开发者用各种语言来写Cassowary，比如说pybee用python写的自从它发布以来JavaScript，.NET，JAVA，Smalltall和C++都有相应的库。2011年苹果将这个算法运用到了自家的布局引擎中，美其名曰Auto Layout。

论文下载链接比较慢,我下载了一份[Cassowary原文 大家可以自由下载](https://github.com/sunyazhou13/blogfiles/blob/main/Cassowary.pdf).

**AutoLayout的原理就是用Cassowary算法来将布局问题抽象成线性不等式，并分解成多个位置间的约束**  
因为多了计算视图大小frame的过程,所以性能肯定没有指定Frame坐标要快.

详细的原理以及高阶原理请参考戴铭老师的文章
[戴铭老师写的 深入剖析Auto Layout，分析iOS各版本新增特性](http://www.starming.com/2015/11/03/deeply-analyse-autolayout/)

##### 性能如何?

下面是[WWDC2018 High Performance Auto Layout](https://developer.apple.com/videos/play/wwdc2018/220/)中对比的iOS12和iOS11下分别使用自动布局的性能对比现场.

![巴黎圣母院火灾夜景](/assets/images/20200922IOSInterviewQuestions/20200920UIViewGraphic_HighPerformanceAutoLayoutiOS11iOS12Compare.avif)

经过实验得出如下图标结论:

![High Performance Auto Layout Result](/assets/images/20200922IOSInterviewQuestions/20200920UIViewGraphic_HighPerformanceAutoLayoutResult.avif)

iOS12之前，视图嵌套的数量对性能的影响是呈指数级增长的，而iOS12优化之后对性能的影响是线性增长，对性能消耗不大。

无论如何优化也肯定不如CGRectFrame那样的设置更加直接,性能更好.

##### 2.UIView & CALayer的区别

| 区别 | UIView | CALayer |
| :------| :------: | :------: |
| 继承父类 | UIView:UIResponder:NSObject | CALayer:NSObject |
| 用途 | 可以处理触摸事件 | 不处理用户的交互,不参与响应事件传递 |
| 两者关系 | 有一个CALayer成员变量 eg: view.layer | 是UIView的成员变量 |
| 分工 | 处理交互层事件并包装各种图形的简单设置 | 底层渲染图形,支持动画 |

##### 3.事件响应链

下面这篇文章我已经在前几篇将runloop的时候提了不止一次,前列建议阅读,快手的同事大部分都以这个理解为标准

[iOS触摸事件全家桶](https://mp.weixin.qq.com/s/9rvSRt4kfpy7e87EJoaJOQ)

##### 4. drawrect & layoutsubviews调用时机

`layoutSubviews:`(相当于layoutSubviews函数)在以下情况下会被调用：
 
1. init初始化不会触发layoutSubviews。
2. addSubview会触发layoutSubviews。
3. 设置view的Frame会触发layoutSubviews (frame发生变化触发)。
4. 滚动一个UIScrollView会触发layoutSubviews。
5. 旋转Screen会触发父UIView上的layoutSubviews事件。
6. 改变一个UIView大小的时候也会触发父UIView上的layoutSubviews事件。
7. 直接调用setLayoutSubviews。

`drawrect:`(drawrect函数)在以下情况下会被调用：

1. `drawrect:`是在UIViewController的`loadView:`和`ViewDidLoad:`方法之后调用.
2. 当我们调用`[UIFont的 sizeToFit]`后,会触发系统自动调用`drawRect:`
3. 当设置UIView的contentMode或者Frame后会立即触发触发系统调用`drawRect:`
4. 直接调用`setNeedsDisplay`设置标记 或`setNeedsDisplayInRect:`的时候会触发`drawRect:`

> 知识点扩充: 当我们操作drawRect方法的时候实际是在操作内存中存放视图的backingStore区域,用于后续图形的渲染操作,如果不理解可以看下[UIView的渲染过程](https://www.sunyazhou.com/2017/10/UIViewRendering/).

##### 5.UI的刷新原理

这个问题我不知道问的是不是iOS离屏渲染过程,我来简单的回到一下这个吧

iOS 的`MainRunloop` 是一个60fps 的回调,也就是说16.7ms(毫秒)会绘制一次屏幕在这过程中要完成以下的工作:

* view的缓冲区创建
* view内容的绘制(如果重写了 drawRect)
* 接收和处理系统的触摸事件

我们看到的UI图形实际上是CPU和GPU不断配合工作的结果.经过[UIView的渲染过程](https://www.sunyazhou.com/2017/10/UIViewRendering/) 后我们的UI会不间断的接收系统图给我们的事件.

由于主线程的runloop 一直在回调,我们的UI就得到了刷新的窗口,是渲染还是处理事件都是因为runloop不断工作的结果.前几篇我们学过 main线程的runloop默认是启动的.因为我们响应交互.

不知道我这样回答是否满足这个问题的答案.如果回答的不对烦请下方评论区留言 告知我将持续改进.

##### 6.隐式动画 & 显示动画区别

隐式动画一直存在 如需关闭需设置  
显式动画是不存在，如需显式 要开启  

只需要观察动画执行完成的结果
比如: 一个简单UIView的frame移动 如果从A点移动到B点 移动完成 回到原始位置就是隐式动画

Core Animation 是显式动画.因为它既可以直接对其layer属性做动画，也可以覆盖默认的图层行为.

##### 7.imageName&imageWithContentsOfFile区别

| 区别 | UIView | imageWithContentsOfFile |
| :------| :------: | :------: |
| 不同点 | 会图片缓存到内存中 | 无缓存 |

##### 8.什么是离屏渲染

![Core Animation Pipeline](/assets/images/20200922IOSInterviewQuestions/20200920UIViewGraphic_CoreAnimationPipeline.avif)

[iOS离屏渲染的深入研究](https://zhuanlan.zhihu.com/p/72653360)

##### 9.多个相同的图片，会重复加载吗

不会,GPU有 像素点缓存的mask.

##### 10.图片是什么时候解码的，如何优化

是加载到内存中,从UIImge->CGImage->CGImageSourceCreateWithData(data) 创建ImageSource变成bitmap位图,这些工作都是CoreAnimation在图片被加载到内存中存在在backingStore里,送给GPU流水线处理之前被解码.

##### 如何优化

自己手动操作图片的编码API

CGImageSource开头的哪些,根据合理利用时机和操作系统资源调整出一套缓存小加载快的库.

参考[PINRemoteImage](https://github.com/pinterest/PINRemoteImage)或者[YYWebImage](https://github.com/ibireme/YYWebImage)开源

##### 11.图片渲染怎么优化

可以从阴影,圆角入手.帧率,电量,图片的锯齿等等.

[iOS开发-视图渲染与性能优化](https://www.jianshu.com/p/748f9abafff8)

##### 12.如果GPU的刷新率超过了iOS屏幕60Hz刷新率是什么现象，怎么解决

现象是 图形清晰,场景逼真,但是一般arm芯片的GPU 刷新超过60Hz一定会超级费电,手机发热导致降频.FPS降低,因为低能耗电量不足,无法支持GPU高刷新率

解决办法只能用xcode自带工具检测,看渲染过程哪里可以优化.

#### 小结

简单回答了一些图形相关的问题,大部分都是iOS离屏渲染,这个地方大家要认真学习.很多资料看起来比较耗时.

### 9. 性能优化

本篇我们来讲一下 [阿里、字节：一套高效的iOS面试题](https://mp.weixin.qq.com/s/bDnsaD__ZpdHIk3_So382w) 中的性能优化相关的问题.

#### 性能优化

主要的优化如下:

1. 如何做启动优化，如何监控
2. 如何做卡顿优化，如何监控
3. 如何做耗电优化，如何监控
4. 如何做网络优化，如何监控

首先优化要从多维度进行才有较大的收益 

这里推荐大家认真分析一下自己的工程并研读一下戴铭老师的[如何对 iOS 启动阶段耗时进行分析](https://ming1016.github.io/2019/12/07/how-to-analyze-startup-time-cost-in-ios/) 文章

必须要从多维度分析并入手.

运行时初始化过程 分为：

* 加载类扩展
* 加载 C++静态对象
* 调用+load 函数
* 执行 main 函数
* Application 初始化，到 applicationDidFinishLaunchingWithOptions 执行完
初始化帧渲染，到 viewDidAppear 执行完，用户可见可操作。

#### 小结

性能优化部分 并没有标准的答案,所以分享给大家一篇重要的文章作为抓手和参考,只要达到预期的优化目的并保证程序稳定即可.


## 总结

这一系列把阿里、字节面试中常见的 iOS 考点整理到了一起，共 9 篇：runtime 的三个部分、NSNotification、Runloop 与 KVO、Block、多线程、视图与图形，以及性能优化。

每篇都是围绕一个主题展开的问答式笔记，既有底层原理的梳理，也有实际代码和示意图。分散发布时读起来零散，按主题收进一篇后，复习时可以顺着目录一路看下来，也方便定位某个具体考点。后续若补充新的面试考点，直接按类别加进对应章节即可。
