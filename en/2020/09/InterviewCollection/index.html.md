---
layout: post
title: "iOS Interview Questions Collection"
description: "Common iOS interview topics from Alibaba and ByteDance, collected in one place."
date: 2020-09-22 10:03 +0800
categories: [系统理论实践]
tags: [iOS, 面试, Runtime]
typora-root-url: ..
math: false
mermaid: false
redirect_from:
  - /en/2020/07/iOSinterviewAnswers1/
  - /en/2020/08/iOSinterviewAnswers2/
  - /en/2020/08/iOSinterviewAnswers3/
  - /en/2020/09/iOSinterviewAnswers4/
  - /en/2020/09/iOSinterviewAnswers5/
  - /en/2020/09/Block/
  - /en/2020/09/GCD/
  - /en/2020/09/UIViewGraphic/
  - /en/2020/09/iOSinterviewPerformanceOptimization/
---


![i OS Interview Questions Album Cover](/assets/images/20200922IOSInterviewQuestions/20200721iOSinterviewAnswers_iOSInterviewQuestionsAlbumCover.avif)


> This article carries a strong personal flavor. If it makes you uncomfortable, please close it as soon as possible. This article is for personal study notes only. You are welcome to repost or share it within the bounds of the license agreement — please respect the copyright and keep the original link. Thank you for your understanding and cooperation. If you find this site helpful, you can subscribe via RSS. Thanks for your support!

### 1. Runtime-related Questions 1

> This post carries a strong personal flavor — if it makes you uncomfortable, please close it quickly. This article is only for personal study notes, but you're welcome to repost or share it within the scope of the license agreement. Please respect the copyright and keep the original link. Thank you for your understanding and cooperation. If you find this site helpful, you can subscribe via RSS. Thanks for your support!

I remember during the Spring Festival that a set of interview questions from [a WeChat official account](https://mp.weixin.qq.com/s/bDnsaD__ZpdHIk3_So382w) caught my attention, but it only had questions without answers. Since I've been so busy over the past half year that my blog was almost dormant for a quarter, today I plan to organize the answers to these interview questions, so that iOS developers can refer to them when needed. If any explanation is unclear or incorrect, please point it out.

#### Structure and Breakdown of the Interview Questions

* Runtime-related questions
	1. Runtime structural model
	2. Memory management
	3. Associated objects or hook-related Method Swizzling
* NSNotification-related
	1. Refer to the GNUStep source code
	2. NSNotification implementation principles
* Runloop & KVO
	1. Runloop
	2. KVO
* Block
	1. Block implementation principles and cautions
* Multithreading
	1. GCD-related and other multithreading concepts
* Views & Images
	1.  View UI layout solutions
	2. View rendering
* Performance optimization
* Development certificates
* Architecture design
	1. Various design patterns
	2. One's own designs
* Other questions
	1. Method invocation and aspect-oriented programming, etc.
* System fundamentals
* Data structures and algorithms

#### Runtime-related Questions

[objc-runtime source code](https://github.com/RetVal/objc-runtime)   
[Official objc4 source code](https://opensource.apple.com/tarballs/objc4/)

##### Structural Model

##### Describe the runtime memory model (isa, objects, classes, metaclasses, struct storage information, etc.)

##### Objects

An object in Objective-C is a pointer to an `objc_object`, `typedef struct objc_object *id;` As can be seen from its struct, it contains an isa pointer that points to the class object of this object. An object instance finds its own Class through this isa, and this Class stores the instance's method list, property list, ivar list, and other related information.

``` objc
/// Represents an instance of a class.
struct objc_object {
    Class _Nonnull isa  OBJC_ISA_AVAILABILITY;
};

/// A pointer to an instance of a class.
typedef struct objc_object *id;
```
The objc_object implementation is quite long; [view it here](https://github.com/RetVal/objc-runtime/blob/master/runtime/objc-private.h)

##### Classes

A class in Objective-C is represented by Class, which is actually a pointer to an `objc_class`: `typedef struct objc_class *Class;`  
Here's the corresponding struct:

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

##### Summary of class and object

From the variables defined in the struct, we can see that Objective-C's `Class` type includes the following:

Data (i.e., metadata): `super_class` (the superclass class object);  
name (the name of the class object);   
version and info (version and related information);  
instance_size (the instance memory size);  
ivars (the instance variable list);  
methodLists (the method list);  
cache (the cache);  
protocols (the list of implemented protocols);  
It also includes an isa pointer, which shows that Class is also an object type, so we call it the class object.
The isa here points to the metaclass object, which stores all the information about the class methods used to create the class object (Class).

![Objective-C object prototype inheritance chain](/assets/images/20200922IOSInterviewQuestions/20200721iOSinterviewAnswers_class_inherit.avif)  Objective-C object prototype inheritance chain

As shown in the figure, the `isa` of the root class `NSObject`'s metaclass object points to itself, forming a closed loop.  
A metaclass (`Meta Class`) is the class of a class object, i.e., the class of Class. It stores class methods and related information.  
Let's also look at the structs in the class object that store methods, properties, ivars, and other information:  
`objc_ivar_list`: stores the class's ivars,  
which can be obtained via `object_getIvar` or `class_copyIvarList`;  
There are also two methods for getting the class's property list: `class_getProperty` and `class_copyPropertyList`. Properties and ivars are different.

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

`objc_method_list`: stores the class's method list, which can be obtained via `class_copyMethodList`.

Here's the struct:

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

`objc_protocol_list`: stores the class's protocol list, which can be obtained via `class_copyProtocolList`.

Here's the struct:

``` objc
struct objc_protocol_list {
    struct objc_protocol_list * _Nullable next;
    long count;
    __unsafe_unretained Protocol * _Nullable list[1];
};
```

This question references [Describe the runtime memory model (isa, objects, classes, metaclasses, struct storage information, etc.)](https://developer.aliyun.com/ask/282811)

##### Why Design a Metaclass?

Let me start with the conclusion: it's for better **message-passing reuse**. The metaclass is merely a tool needed to **achieve message-passing reuse**. And in Objective-C, all classes share the same MetaClass by default (the isa pointer ultimately points to the metaclass). Because Objective-C's features are largely copied from Smalltalk, and the MetaClass design in Smalltalk was introduced in Smalltalk-80, Objective-C inherited the metaclass design.

> Essentially, the highlight of Smalltalk's object orientation is its **message-sending mechanism**.

Before answering this question, let's review the Objective-C object prototype inheritance chain above:![Objective-C object prototype inheritance chain](/assets/images/20200922IOSInterviewQuestions/20200721iOSinterviewAnswers_class_inherit2.avif)

From the figure above, we understand the following key points:

* **Instance methods of an instance are stored in the class struct**
* **Class methods are stored in the metaclass struct**

In Objective-C, a method call (message) finds the corresponding method by looking up the method list of the Class object pointed to by the isa pointer.
> The class pointed to by isa is the type of the instance we create.

Through the article [Why is MetaClass in Objective-C?](https://www.jianshu.com/p/ea7c42e16da8), we learn a very important concept: unlike Python, **in Objective-C it's not that every class has its own MetaClass — rather, all classes share the same MetaClass by default.**

##### Metaclass in Smalltalk

Smalltalk, widely recognized as the second object-oriented language in history, is known for its **message-sending mechanism**.  
The MetaClass design in Smalltalk was introduced in Smalltalk-80. In the earlier Smalltalk-76, not every class had a MetaClass; instead, the isa pointers of all classes pointed to a special class called Class (a design later adopted by Java as well).  
The reason for giving each class its own MetaClass is that in Smalltalk, classes are objects, and objects can respond to messages. Therefore, the methods that respond to class messages should be stored in the class of the class, and each MetaClass holds the class methods of its corresponding class.

##### What does each MetaClass's isa pointer point to?

If MetaClass had its own MetaClass, this relationship would go on infinitely. Smalltalk's solution is to point them all to the same class called MetaClass.

##### What does MetaClass's isa pointer point to?

It points to its instance. That is, the instance's isa points to MetaClass, and MetaClass's isa points to the instance — they point at each other.

So Smalltalk's inheritance relationship is actually very similar to Objective-C's (the one with "class" at the end is the MetaClass of the former).

![class_inherit2_smaltalk](/assets/images/20200922IOSInterviewQuestions/20200721iOSinterviewAnswers_class_inherit2_smaltalk.avif)

##### An important question arises here: if we remove MetaClass and put class methods into the class itself, is that feasible?

I pondered this question for a long time and found that it's actually a philosophical question about object orientation. To draw a conclusion, I have to revisit object orientation.

##### Re-understanding Object Orientation from Smalltalk

When discussing object orientation, people always mention its three features: encapsulation, inheritance, and polymorphism. But in fact, object orientation also has different schools. For example, C++, which draws from Simula's design philosophy, focuses more on class division because method calls are static. In contrast, Objective-C, which borrows from Smalltalk, focuses more on message passing — dynamically responding to messages.

The three features of object orientation are more based on class division.

I think the biggest difference between these two schools of thought is the top-down versus bottom-up way of thinking.

* Class division requires the class designer to design the class from a high level, extracting the class's characteristics and essence to build it. Only when you know the type can you send messages to the object.
* Message passing requires the class designer to build the class starting from messages, i.e., responding to external changes without caring about its own type, and designing interfaces. Try to understand the message; if it can't be handled, apply special handling.
Here I won't discuss which approach is better; I'll focus on the Smalltalk design.

Message passing in object-oriented design is essentially about providing a solution for messages. One of object orientation's advantages — reuse — in this design is more about reusing solutions rather than reusing the class itself. This is like designing components: you care about interfaces and composition rather than the class itself. Actually, the reason the MetaClass design exists, in my understanding, is not that MetaClass came first, but that in Smalltalk, where everything is an object, the basic solution for sending messages to objects is unified and intended to be reused. The mechanism used between instances and classes — storing the method list in the Class singleton pointed to by the isa pointer and looking up methods — is a process that should be reused at the class level, and so MetaClass naturally came into being.

##### Summary of Why to Design a Metaclass

##### Back to the original question: why design MetaClass? Would it work to remove it and put class methods into the class?

My understanding is: it can work, but it's not Smalltalk. That design is the C++ top-down approach, where class methods are just another description of the class's characteristics. The essence of Smalltalk lies in message passing; reusing message passing is the fundamental goal, and MetaClass is merely a tool needed for that purpose.

Reference: [Why is MetaClass in Objective-C?](https://www.jianshu.com/p/ea7c42e16da8)

##### Differences Between **class_copyIvarList()** and **class_copyPropertyList()**

First, the conclusion:

* **class_copyIvarList()** can get all ivars, including the variables inside braces (both in `.h` and `.m`).
* **class_copyPropertyList()** can only get the properties declared with the `@property` keyword (both in `.h` and `.m`).

Differences:

* `class_copyIvarList()` returns variables with underscores by default
* `class_copyPropertyList()` returns variable names without underscores by default

> However, both methods can only get the properties and variables of the current class (i.e., they can't get the superclass's properties and variables)  

___

For example:

Let's declare a `ClassA` and test it with debug code:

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
If you go through the `class_copyIvarList()` function, the output looks like this:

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

If you go through the `class_copyPropertyList()` function, the output looks like this:

``` sh
 --- class_copyPropertyList ↓↓↓---
 arrayA
 stringA
 testQueue
 --------------END----------------
```

Here's the debug code:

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

[Click here to download the demo](https://github.com/sunyazhou13/IvarAndPropertyDemo)

___

Now let's look at the [objc source code](https://github.com/sunyazhou13/objc-runtime)

The following code is in `objc-runtime-new.mm`:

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
From the source code, we can see:

``` c
auto rw = cls->data();
rw->properties; //通过rw直接拿到properties
```
Get properties directly through rw, then iterate to extract the desired variable names declared with the `@property` keyword.

For the detailed content of `properties`, please look at the runtime source code on your own — space is limited here so I won't elaborate.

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
There's just one key point here:

``` c
ivars = cls->data()->ro->ivars
```
Get the ivars.

Since the two obtain different members, the two APIs differ.

##### Differences Between `class_rw_t` and `class_ro_t`

First, the conclusion:

* Both structs store the current class's properties, ivars, methods, protocols, etc.
* `class_ro_t` stores what is determined at compile time.
* `class_rw_t` is determined at runtime: it first copies the contents of `class_ro_t`, then copies in the properties, methods, etc., from the class's categories. So `class_rw_t` can be said to be a superset of `class_ro_t`. Of course, actually accessing a class's methods and properties accesses the contents of `class_rw_t`.

___

##### Let's Dig Deeper into What These Two Are

First, we need to understand where they come from. We know that `objc_class` has a member variable called `isa`; here we're going to introduce another member variable of `objc_class`: `bits`.

Here's the structure of `objc_class`:

![The structure of objc_class](/assets/images/20200922IOSInterviewQuestions/20200721iOSinterviewAnswers_objc_class_struct.avif)

`bits` is used to store the class's properties, methods, protocols, and other information. It is of type `class_data_bits_t`.

Here's `class_data_bits_t`:

``` objc
struct class_data_bits_t {
    uintptr_t bits;
    // method here
}
```
This struct has only one `64-bit` member variable `bits`. Let's first look at what information these `64 bits` store:

![objc_class_bits](/assets/images/20200922IOSInterviewQuestions/20200721iOSinterviewAnswers_objc_class_bits.avif)

* `is_swift`: the first bit, indicating whether the class is a Swift class
* `has_default_rr`: the second bit, indicating whether the current class or its superclass has the default `retain/release/autorelease/retainCount/_tryRetain/_isDeallocating/retainWeakReference/allowsWeakReference` methods
* `require_raw_isa`: the third bit, indicating whether instances of the current class need `raw_isa`
* `data`: bits 4-48, storing a pointer to the class_rw_t struct, which contains the class's properties, methods, protocols, and other information. (As for why only 44 bits are used to store the address...

##### `class_rw_t` and `class_ro_t`

First, let's look at the member variables of the two structs:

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

`class_rw_t` contains a pointer to a `class_ro_t` struct.

Every class has a corresponding `class_ro_t` struct and a `class_rw_t` struct. During compilation, the `class_ro_t` struct is already determined, and the `data` part of `bits` in `objc_class` stores the address of this struct. After the `runtime` runs — specifically when the runtime's `realizeClass` method runs — the `class_rw_t` struct is generated. This struct contains `class_ro_t`, and the `data` part is updated to the address of the `class_rw_t` struct.

Two figures illustrate this process:

Before the class's `realizeClass` runs:  
![before_bits](/assets/images/20200922IOSInterviewQuestions/20200721iOSinterviewAnswers_before_bits.avif)

After the class's `realizeClass` runs:

![after_bits](/assets/images/20200922IOSInterviewQuestions/20200721iOSinterviewAnswers_after_bits.avif)

A close look at the member variables of the two structs reveals many similarities: both store the current class's properties, ivars, methods, and protocols. The difference is that `class_ro_t` stores what is determined at compile time, while `class_rw_t` is determined at `runtime`: it first copies the contents of `class_ro_t`, then copies in the properties, methods, etc., from the class's categories. So `class_rw_t` can be said to be a superset of `class_ro_t`. Of course, actually accessing a class's methods and properties accesses the contents of `class_rw_t`.

Properties are stored in `class_rw_t`, while instance variables (ivars) are stored in `class_ro_t`.

For details, please refer to [Objective-C runtime - Properties and Methods](http://vanney9.com/2017/06/05/objective-c-runtime-property-method/)

##### How Categories Are Loaded, the Loading Order of Two Categories' load Methods, and the Loading Order of Two Categories' Methods with the Same Name

Conclusion:

1. A category is loaded step by step like this: `realizeClass` -> `methodizeClass()` -> `attachCategories()`.
2. The loading order of the main class and its categories: **the main class is loaded before its categories, regardless of compile order**.
3. The loading order between categories depends on the compile order: **the one compiled first is loaded first; the one compiled later is loaded later**.

---

##### How Categories Are Loaded

In the runtime source code `objc-runtime-new.mm`, I found the following:

```  objc
static Class realizeClassWithoutSwift(Class cls, Class previously)
{
	...
	// Attach categories
	methodizeClass(cls, previously);
	return cls;
}
```
`realizeClass` -> `methodizeClass()` -> `attachCategories()`

The core is implemented in the methodizeClass() function.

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
From the code above, we find that `ro->baseProperties;` comes first and categories come after:

``` objc
property_list_t *proplist = ro->baseProperties;
if (proplist) {
  rw->properties.attachLists(&proplist, 1);
}
```
But what actually determines the order is the rw->`properties.attachLists()` method.

``` c
/// categories are attached here
void attachLists(List* const * addedLists, uint32_t addedCount) {
    if (addedCount == 0) return;
    if (hasArray()) {
        // many lists -> many lists
        uint32_t oldCount = array()->count;
        uint32_t newCount = oldCount + addedCount;
        setArray((array_t *)realloc(array(), array_t::byteSize(newCount)));
        array()->count = newCount;
        //move the old content by the addedCount offset, then copy addedLists to the start position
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
So the category's properties always come first, and the base class's properties are shifted back.

##### The Loading Order of Two Categories' load Methods

``` txt
A class’s +load method is called after all of its superclasses’ +load methods.
一个类的+load方法在其父类的+load方法后调用

A category +load method is called after the class’s own +load method.
一个Category的+load方法在被其扩展的类的自有+load方法后调用
```
Conclusion: the loading order of the main class and its categories is: **the main class is loaded before its categories, regardless of compile order**.

##### The Loading Order of Two Categories' Methods with the Same Name

When the application's image is loaded into memory, during the `Category` resolution process — note the `while(i--)` loop below — the protocols, methods, and properties in the `category` are added in reverse order to `methods/properties/protocols` in `rw = cls->data()`.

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
        
    //note: the code above traverses in reverse order, so categories compiled later are added to the front of the array first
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

So the conclusion is: the loading order between categories depends on the compile order: the one compiled first is loaded first; the one compiled later is loaded later.

There are many examples of this online, so I won't add more here.

##### The Difference Between `category` and `extension`; Can You Add an Extension to NSObject, and What Happens?

##### `category`

* Adds category properties/protocols/methods at runtime
* Methods added by a category "override" the original class methods, because method lookup goes from start to end and stops as soon as it finds a match
* Which same-named category method takes effect depends on the compile order. The image reads the information in reverse order, so the ones compiled later are read in first
* Two categories with the same name cause a compile error;

##### `extension`

* Resolved at compile time
* Exists only in declaration form; in most cases it lives in the .m file;
* Cannot add extensions to system classes

It can add member variables to a class, but they are private; it can add methods to a class, but they are private too. The added properties and methods are part of the class, determined at compile time. The @interface in the header file and @implementation in the implementation file together form a complete class. It comes into being with the class and disappears with the class.

> **You must have the class's source code to add an extension to it**!!!

##### The Difference Between `category` and `extension`

* A Category has a name in its parentheses, while an Extension doesn't;
* A Category can only add methods, not member variables or properties;
* If a Category declares a property, the Category only generates the declarations of the setter and getter for that property, but doesn't implement them. So for system classes such as NSString, you can't add a class extension. You can't add an Extension to NSObject either, because the methods or properties added in an extension must be implemented in the .m file of the source class — that is, you must have the source code of a class to add an `extension` to it.

##### Can You Add an Extension to NSObject, and What Happens?

No, because there's no .m source file for NSObject.

> If you could, it wouldn't be called an Extension. Or you'd be building your own ExtensionDIY with runtime APIs. In that case, what you're using can't really be called an `Extension` — it's just API calls.

##### The Message Forwarding Mechanism, and a Comparison of the Message Forwarding Mechanism with Other Languages' Message Mechanisms

> Preface: before understanding message forwarding, it's necessary to understand some of the message-passing mechanisms in Objective-C

##### The Message-Passing Mechanism

In Objective-C, when we call a method through an `instance (object)` or a `class method name`, we are actually sending a message.

``` objc
id returnValue = [someObject messageName:parameter];  //实例调用方式
id returnValue = [ClassA messageName:parameter];  //类调用方式
```
In the above, `someObject` and `ClassA` are the receivers, and `messageName:` is the selector. The selector and its parameters together form the message. When the compiler sees this message, it converts it into a standard C function call, and the function called is the core function of the message-passing mechanism: `objc_msgSend()`.

``` c
void objc_msgSend(id self, SEL cmd, ...)
```
The first parameter represents the receiver, the second parameter represents the selector, and the remaining parameters are the message's parameters.
The compiler converts the message in the example above into the following function:

``` objc
id returnValue = objc_msgSend(someObject, @selector(messageName:),parameter);
id returnValue = objc_msgSend(ClassA, @selector(messageName:),parameter);
```
The `objc_msgSend()` function calls the appropriate method based on the types of the receiver and the selector. To do this, it searches the "method list" in the class the receiver belongs to (which is the method_list in `class_ro_t` we mentioned above). If found, it jumps to the implementation; otherwise, it keeps searching up the inheritance hierarchy. If still not found, it performs message forwarding. For other "edge cases", some other functions in the Objective-C runtime environment handle them:

``` c
objc_msgSend_stret  //待发送的消息返回结构体时
objc_msgSend_fpret  //消息返回的是浮点型
objc_msgSendSuper   //如果要给超类发送消息
```

##### The Message Forwarding Mechanism

Building on the message-passing mechanism above, in Objective-C, if you send an object a message it can't handle, it enters the Message Forwarding flow described in the figure below:

![methodforward](/assets/images/20200922IOSInterviewQuestions/20200721iOSinterviewAnswers_methodforward.avif)

Message forwarding in objc goes through 3 stages: `resolveInstanceMethod` -> `forwardingTargetForSelectoer` -> `forwardInvocation` -> `message not handled`.  

* Stage 1: **Dynamic Method Resolution** — first ask the receiver in its class whether it can dynamically add a method to handle this **unknown selector**
* Stage 2: **Replace the message receiver (fast forwarding)**
* Stage 3: **Full message forwarding mechanism**

##### Stage 1: **Dynamic Method Resolution**

After an object receives an uninterpretable message, it first calls the following class methods of its class:  

``` objc
+ (BOOL)resolveClassMethod:(SEL)sel OBJC_AVAILABLE(10.5, 2.0, 9.0, 1.0, 2.0);
+ (BOOL)resolveInstanceMethod:(SEL)sel OBJC_AVAILABLE(10.5, 2.0, 9.0, 1.0, 2.0);
```
> These two methods are in NSObject.h    

It returns a `Boolean` indicating whether this class can add an instance method to handle the selector.

During message forwarding, we can use `resolveInstanceMethod:` to dynamically add a method to a class.

For example, the following sample code:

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

Here we use a runtime function `class_addMethod()`.

``` c
BOOL 
class_addMethod(Class cls, SEL name, IMP imp, const char *types)
{
    if (!cls) return NO;

    mutex_locker_t lock(runtimeLock);
    return ! addMethod(cls, name, imp, types ?: "", NO);
}
```

*  The last parameter of `class_addMethod()` is called `types`; it's a string describing the parameter types of the method.
* `v` stands for `void`
* `@` stands for an object, i.e., the `id type`
* `:` (this colon) stands for the method selector SEL

What each character means is not something we make up — it must follow Apple's standard: [Objective-C Runtime Programming Guide -> Type Encodings](https://developer.apple.com/library/archive/documentation/Cocoa/Conceptual/ObjCRuntimeGuide/Articles/ocrtTypeEncodings.html#//apple_ref/doc/uid/TP40008048-CH100-SW1)

The `dynamicMethodIMP` above has a return value of `void` and two input parameters: `id` and `SEL`. So the string describing the method's parameter types is `v@:`.

The meaning of this stage is to dynamically provide a method implementation for a class. Strictly speaking, it hasn't entered the message forwarding flow yet.

`resolveInstanceMethod:` controls whether the following two methods are called:

* `respondsToSelector:`  
* `instancesRespondToSelector:`  

> That is, if `resolveInstanceMethod:` returns `YES`, then both `respondsToSelector:` and `instancesRespondToSelector:` will return `YES`.

##### Stage 2: Replace the Message Receiver (Fast Forwarding)

If `resolveInstanceMethod:` in stage 1 returns NO, `forwardingTargetForSelector:` is called to ask whether the message should be forwarded to another object. The message's receiver then changes.

``` objc
- (id)forwardingTargetForSelector:(SEL)aSelector {
    return someOtherObject;
}
```

##### Stage 3: The Full Message Forwarding Mechanism

If `forwardingTargetForSelector:` in stage 2 returns `nil`, the full message forwarding mechanism kicks in.

First, `methodSignatureForSelector:` is called to return the correct signature for the message to be forwarded:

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

The code above forwards the message to another object, which is actually the same thing the sample code in stage 2 does. The difference is that this stage has an `NSInvocation` object. [`NSInvocation`](https://developer.apple.com/documentation/foundation/nsinvocation?language=objc) is an object used to store and forward messages. It contains all the elements of an Objective-C message: a target, a selector, arguments, and a return value. Each element can be set directly.

> `NSInvocation` can be simply understood as an object that stores the selector method and the object we use, and which one points to the target we need to call.

So unlike stage 2, in this stage you can:

* Store the message and forward it when you think it's appropriate, or simply not handle it.
* Modify the message's target, selector, arguments, etc.
* Forward the message multiple times, to multiple objects

At this stage you can do much more with an Objective-C message.

---

##### Comparison of the Message Forwarding Mechanism with Other Languages' Message Mechanisms

I haven't yet gone deep into the runtime level of other programming languages, such as C's underlying implementation, C++'s, or Java's underlying message passing. Here's an article about something similar to message forwarding on Android (探索 Android App Bundle)

##### Before Method Lookup -> Dynamic Resolution -> Message Forwarding, What Happens When a Method Is Called

The steps for an Objective-C instance object to execute a method:

1. Get the Class corresponding to the receiver
2. In the Class's cache list (i.e., from `cache_t` in `objc_class` to the method list in `class_ro_t`), look up the `IMP` by the selector
3. If not found in the cache, continue searching in the method list.
4. If not in the method list, search the superclass and repeat the above steps.
5. If still not found, perform message forwarding.

* Before method lookup, you need to know the receiver and the selector — mainly to clarify which instance called which method.  
* Before dynamic resolution, you ask the receiver in its class whether it can dynamically add a method to handle this unknown selector.
* Before message forwarding, you ask whether the message should be forwarded to another object.

> For a deeper understanding, it comes down to why objc_msgSend() is implemented in assembly and which assembly instructions are executed before those methods are called.

Here are two articles for reference:  
[An in-depth look at Objective-C message sending and forwarding](https://chipengliu.github.io/2019/06/02/objc-msgSend-forward/)   
[Written in assembly, with the specific process details](https://chipengliu.github.io/2019/04/07/objc-msg-armd64/)

##### Differences Between `IMP`, `SEL`, and `Method` and Their Usage Scenarios

* `IMP`: the concrete implementation of a method (a pointer)
* `SEL`: the method name
* `Method`: a pointer of type objc_method, which is a struct, shown below:

	``` objc
	struct objc_method {
	    SEL _Nonnull method_name                                 OBJC2_UNAVAILABLE;
	    char * _Nullable method_types                            OBJC2_UNAVAILABLE;
	    IMP _Nonnull method_imp                                  OBJC2_UNAVAILABLE;
	}
	```  

Usage scenarios:

* For example, when a Button adds a Target and Selector, or when implementing `swizzling`, you use `class_getInstanceMethod(class, SEL)` to get the class's `Method`, where SEL is used as the method name.

* For example, to dynamically add a method to a class, we need to call class_addMethod(Class, SEL, IMP, types), which requires us to pass an IMP implementation function, e.g.:

``` objc
static void funcName(id receiver, SEL cmd, 方法参数...) {
   // the concrete implementation of the method
}
```

> SEL is like the method's type keyword.

##### What's the Difference Between `load` and `initialize`? What's the Difference in Inheritance Relationships?

When an Objective-C class is loaded and initialized, the class can receive method callbacks.

``` objc
- (void)load;
- (void)initialize;
```

##### `+load`

The `+load` method is called when the file (i.e., the subclassed class you override) is loaded by the program. Any file that appears in Xcode's `Compile Sources` is always loaded, regardless of whether the class is used. Therefore, the +load method is always called before the `main()` function.

The call happens early, so the runtime environment has uncertain factors. Specifically, on iOS it's usually loaded when the app starts. But when load is called, it's not guaranteed that all classes have finished loading and are usable; if necessary, you have to handle autorelease yourself.

> One more point: for two libraries with a dependency relationship, the +load of the depended-upon class is called first. But within a library, calls between parent, child, and category classes have an order, while the call order between unrelated classes is uncertain.

* About inheritance: for a class, if it doesn't implement +load, it won't be called — inheritance from NSObject doesn't matter, i.e., the superclass's +load won't be inherited.
* Calls between the superclass and the current class: the superclass's method is called before the subclass's. A class's +load method doesn't need to explicitly call `[super load]`; the superclass will still receive the call.
* Calls between the current class and its Categories: the current class's method is called before the category's methods. A Category's +load is also called, but after the current class's +load.
* It doesn't directly trigger the initialize call.

##### `+initialize`

The `+initialize` method is called before the class or its subclasses receive their first message. Here, "message" includes calls to instance methods and class methods, and it's only called once. The `initialize` method is actually a lazy-load call: if a class is never used, its initialize method won't be called either. This helps save resources.

The runtime calls `+initialize` via message sending (`objc_msgSend`). That is, `+initialize` is called the same way as an ordinary method — both go through the `message-sending flow`. In other words, if a subclass doesn't implement +initialize, the inherited implementation from the superclass is called; if a class's category implements `+initialize`, it overrides the class's own implementation.

* initialize is naturally called when the current class is first actively used.
* When the initialize method is called, the runtime environment is basically sound.
* About inheritance: unlike load, even if a subclass doesn't implement the initialize method, the superclass's implementation is inherited and called — i.e., the superclass's +initialize is used. (When using the inherited superclass method, self still refers to the subclass.)
* Calls between the superclass and the current class: when the subclass's +initialize is about to be called, it triggers the superclass's +initialize method, so you don't need to write [super initialize] in the subclass either. (Following the principle that it's called only once unless actively invoked, if the superclass's +initialize has already been called, it won't be called again.)
* Calls between the current class and its Categories: a Category's +initialize method overrides the current class's method, and only one Category's +initialize method runs.

Here's a table I put together that I hope helps explain these two methods:

| | + load |  + initialize | 
| ------| ------ | ------ |
| Invocation | Directly using the function's memory address | Via objc_msgSend() |
| Timing | Called when the program loads it, before main(), i.e., when it's added to the runtime | Called before the class or its subclasses receive their first message |
| Called only once by the system (unless actively invoked) | Yes | Yes |
| Is the runtime environment stable? | Uncertain | Stable |
| Is it thread-safe | Safe by default (locked) | Safe (locked) |
| Characteristics | Because it's not called via `objc_msgSend()`, the +load method has a very interesting characteristic: implementations of +load in the subclass, superclass, and categories are treated differently. That is, if a subclass doesn't implement +load, the runtime won't call the superclass's +load when it's loaded. Similarly, when both a class and its category implement +load, both methods are called | `+initialize` is called the same way as an ordinary method. If a subclass doesn't implement +initialize, the inherited implementation from the superclass is called; if a class's category implements +initialize, it overrides the class's own implementation |

Reference: [The difference between load and initialize](https://cloud.tencent.com/developer/article/1355957)

##### What's the Difference in Inheritance Relationships?

Calling super's method will succeed, but it's redundant, because the runtime automatically calls the superclass's +load method, and +initialize automatically triggers the superclass's method along with the subclass (as stated in Apple's documentation), so no explicit call is needed. On the other hand, if a method in the superclass uses self (like the method in the example), self still refers to the class itself, not the superclass.

##### Discuss the Pros and Cons of the Message Forwarding Mechanism

Advantages:
  
* Using the message forwarding mechanism, you can implement multiple delegates without code intrusion, allowing different objects to simultaneously act as delegates for the same callback and handle it in their respective areas, reducing code coupling.  
* Using @synthesize can automatically generate getter and setter methods for @property (in current Xcode versions, they're generated automatically), while @dynamic tells the compiler not to generate getter and setter methods. When using @dynamic, we can use the message forwarding mechanism to dynamically add getter and setter methods. Of course, you can also implement this with other approaches.

Disadvantages:

* Objective-C itself doesn't support multiple inheritance, because name lookup in the message mechanism happens at runtime rather than compile time, making it hard to resolve the ambiguity that multiple base classes could cause. But through the message forwarding mechanism, you can internally create multiple objects with different functionality and forward unimplementable functionality to other objects, creating the illusion of multiple inheritance. Forwarding is similar to inheritance and can be used to add some multiple-inheritance effects to OC programming: when an object forwards a message, it's as if it takes over or "inherits" the methods of another object. Message forwarding makes up for objc's lack of multiple inheritance and also prevents a single class from becoming bloated and complex due to multiple inheritance.

#### Section Summary

This post covers the **structural model** part of the **runtime-related questions** from the interview questions. In the next chapter, I plan to cover **memory management**, another part of the **runtime-related questions**, and continue step by step through all the interview-related articles.

I have to say, this kind of interview is indeed quite challenging. By the way, let me also take a jab at Alibaba and Toutiao: I hope they can be more fair — it's fine to ask questions, but there should also be answers. This whole thing made me observe that these two companies start things but don't finish them — they begin well but don't end well.

### 2. Runtime-related Questions 2

> This article carries strong personal sentiments. If you find it uncomfortable to read, please close it. This article is for personal learning records only. You're welcome to repost or share it within the scope of the license — please respect the copyright and keep the original link. Thank you for your understanding and cooperation. If you find this site helpful, you can subscribe via RSS. Thanks for your support!

In this article, we'll discuss the runtime-related questions and memory management content from [Alibaba, ByteDance: An Efficient Set of iOS Interview Questions](https://mp.weixin.qq.com/s/bDnsaD__ZpdHIk3_So382w).

#### Runtime Related Questions — Memory Management

Basic content includes:

* What is the implementation principle of weak? What is the structure of SideTable?
* Applications of associated objects? How does the system implement associated objects?
* How are associated objects managed in memory? How to implement weak properties with associated objects?
* What is the principle of Autoreleasepool? What data structure does it use?
* What is the implementation principle of ARC? What optimizations were made to retain and release under ARC?
* What situations can cause memory leaks under ARC?

#### What is the implementation principle of weak? What is the structure of SideTable?

Let's start with the conclusion:

* The `weak table` is actually a hash table. The `Key` is the address of the pointed-to object, and the `Value` is an array of `weak` pointer addresses. The implementation principle is that through the old/new table pointer update mechanism, weak objects are stored separately in the `weak_table_t` (type) `weak_table` table within `SideTable` (struct). This is implemented through the `objc_initWeak()` -> `storeWeak()` function using old and new `SideTable` (struct) tables.
* `SideTable` is a struct with two main members: a reference count table and a weak reference table. What's stored in memory are actually the object's address, reference count, and weak variable addresses — not the object's own data. Here's its structure:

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

##### weak Implementation Principle

The implementation principle can be divided into 3 timing phases:

* 1. Initialization
* 2. Adding reference
* 3. Release

##### 1. During Initialization

`runtime` calls the `objc_initWeak` function to initialize a new `weak` pointer pointing to the object's address.

Let's introduce a piece of test code:

``` objc
NSObject *obj = [[NSObject alloc] init];
id __weak obj1 = obj;
```

When we initialize a weak variable, `runtime` calls the `objc_initWeak()` function in `NSObject.mm`. Here's this function's declaration in Clang:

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

As we can see, this function is merely an entry point for a deeper function call. General entry functions do some simple checks (like the cache check in `objc_msgSend`). Here it checks whether the class object the pointer points to is valid — if invalid, it releases directly without calling deeper functions. Otherwise, object will be registered as a `__weak` object pointing to value. And this is what the `objc_storeWeak` function does.

> Note: The `objc_initWeak` function has a prerequisite: object must be a valid pointer that hasn't been registered as a `__weak` object. value can be null or point to a valid object.

##### 2. When Adding a Reference

The `objc_initWeak` function calls `objc_storeWeak()`, which in turn calls `storeWeak()`. The purpose of `storeWeak()` is to update the pointer's target and create the corresponding weak reference table.

Template:

``` c
// HaveOld:  true - 变量有值 ,false - 需要被及时清理，当前值可能为 nil
// HaveNew:  true - 需要被分配的新值，当前值可能为nil, false - 不需要分配新值
// CrashIfDeallocating: true - 说明 newObj 已经释放或者 newObj 不支持弱引用，该过程需要暂停,false - 用 nil 替代存储
template <HaveOld haveOld, HaveNew haveNew,CrashIfDeallocating crashIfDeallocating>
```

The weak implementation function **this process is used to update the weak reference pointer's target**:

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

SideTable is a struct with two main members: a reference count table and a weak reference table. What's stored in memory are actually the object's address, reference count, and weak variable addresses — not the object's own data.
> It's primarily used to manage the object's reference count and weak table.

Let's look at the diagram:

![Side Table Structure](/assets/images/20200922IOSInterviewQuestions/20200808iOSinterviewAnswers_SideTableStructure.avif)

> The operating system maintains 64 SideTables. After hashing the object's address and taking modulo 64 (i.e., %64 for the remainder), the specified SideTable is found.
Each SideTable maintains a RefcountMap reference count table, where the key is the object's address and the value is the object's reference count.

``` objc
struct SideTable {
    spinlock_t slock; //保证原子操作的自旋锁
    RefcountMap refcnts; //引用计数的 hash 表
    weak_table_t weak_table; //weak 引用全局 hash 表
    ...
};

```

* slock — a spinlock to prevent race conditions
* refcnts — a variable that assists the object's isa pointer's `extra_rc` for joint reference counting

##### weak table

The weak reference hash table, a struct of type `weak_table_t`, stores all weak reference information related to a particular instance object. Here's its definition:

``` objc
struct weak_table_t {
    weak_entry_t *weak_entries; // 保存了所有指向指定对象的 weak 指针
    size_t    num_entries;		 // 存储空间
    uintptr_t mask;     			// 参与判断引用计数辅助量
    uintptr_t max_hash_displacement;     // hash key 最大偏移值
};
```
This is a global weak reference hash table. It uses the address of an object of unspecified type as the `key`, and a `weak_entry_t` type struct object as the `value`. The `weak_entries` member is the entry point to the weak reference table.

The `weak_entry_t` is an internal struct stored in the weak reference table, responsible for maintaining and storing all weak reference hash tables pointing to an object. Here's its definition:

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
The `referent` variable of type `DisguisedPtr` is **a wrapper around a pointer to a generic object**. This `generic class` is used to solve memory leak problems.

There's an important member `out_of_line` in the comments. It represents the lowest significant bit. When it's 0, the `weak_referrer_t` member expands into a multi-line static `hash table`.

The `weak_referrer_t` is a typedef alias for a two-dimensional `objc_object`. Through a two-dimensional pointer address offset, using the index as the hash `key`, a weak reference hash table is created.

So what role do the members `out_of_line`, `num_refs`, `mask`, and `max_hash_displacement` in `weak_entry_t` play when the significant bit is not active?

* `out_of_line`: The lowest significant bit, also a flag bit. When the flag is 0, it increases the dimension of the reference table pointer.
* `num_refs`: The reference count value. This records the number of valid references in the weak reference table. Since the weak reference table uses a static hash structure, a variable is needed to record the count.
* `mask`: Counting auxiliary value.
* `max_hash_displacement`: The upper threshold for hash elements.

> In fact, the value of `out_of_line` is usually zero, so the weak reference table is always a two-dimensional array of `objc_objective` pointers. A one-dimensional `objc_objective` pointer array can form a weak reference hash table. Through the third dimension, multiple hash tables are implemented, and the number of tables is `WEAK_INLINE_COUNT`.

That's how the weak table works under the hood.

##### 3. Release

During release, the `clearDeallocating` function is called. The `clearDeallocating` function first gets the array of all `weak` pointer addresses based on the object's address, then iterates through this array setting the data to `nil`, and finally removes this `entry` from the `weak` table, and cleans up the object's record.

##### When the object pointed to by a weak reference is released, how is the weak pointer handled? Here's the basic flow when an object is released:

* 1. Call `objc_release`
* 2. Because the object's reference count is 0, execute `dealloc`
* 3. In dealloc, call `_objc_rootDealloc`
* 4. In `_objc_rootDealloc`, call `object_dispose`
* 5. Call `objc_destructInstance`
* 6. Finally call `objc_clear_deallocating`

Let's focus on the `objc_clear_deallocating` function called when the object is released. Here's this function's implementation:

``` objc
void objc_clear_deallocating(id obj)  
{
    ASSERT(obj);
    if (obj->isTaggedPointer()) return;
    obj->clearDeallocating();
}
```
It calls `clearDeallocating()`. Tracing through the source code, it ultimately uses an iterator to get the `value` from the `weak` table, then calls `weak_clear_no_lock()` to find the corresponding `value` and set the `weak` pointer to nil.

Here's the `weak_clear_no_lock()` function's implementation:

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

The `objc_clear_deallocating()` function does the following:

* 1. Get the record with the deallocated object's address as the key from the weak table
* 2. Set all addresses of weak-modified variables contained in the record to nil
* 3. Delete this record from the weak table
* 4. Delete the record with the deallocated object's address as the key from the reference count table

[Reference](https://www.jianshu.com/p/13c4fb1cedea)

#### Applications of Associated Objects? How Does the System Implement Associated Objects?

##### Applications of Associated Objects?

Generally used in `category` to add associated properties to the current class, because you can't directly add member variables, but you can indirectly achieve the effect of adding member variables through runtime.

When we declare the following code in a `category`:

``` objc
@interface ClassA : NSObject (Category)
@property (nonatomic, strong) NSString *property;
@end
```

Actually, the `@property` keyword, a built-in keyword in the objc standard library, helps us implement the setter and getter. But in a category, it can't help us declare the member variable `property`. We need to indirectly implement dynamically adding the member variable `property` through two C function APIs provided by runtime:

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

Looking at the associated methods above, let's study the commonly used associated property-related APIs in detail:

``` c
void objc_setAssociatedObject(id object, const void *key, id value, objc_AssociationPolicy policy);
id objc_getAssociatedObject(id object, const void *key);
void objc_removeAssociatedObjects(id object);
```

1. `objc_setAssociatedObject()` adds an associated object in key-value pair form
2. `objc_getAssociatedObject()` gets the associated object by key
3. `objc_removeAssociatedObjects()` removes all associated objects

The call stack of `objc_setAssociatedObject()`:

``` objc
void objc_setAssociatedObject(id object, const void *key, id value, objc_AssociationPolicy policy)
└── SetAssocHook.get()(object, key, value, policy)
    └── void _object_set_associative_reference(id object, void *key, id value, uintptr_t policy)
```

The `_object_set_associative_reference()` function in the above call stack actually accomplishes the task of setting the associated object:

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

A lot of code has been omitted. The above code shows the application scenario. The `AssociationsManager` class called above is the principle of how the system implements associated objects, which we'll discuss below.

##### How Does the System Implement Associated Objects? (Associated Object Implementation Principle)

The core objects for implementing associated object technology are:

1. AssociationsManager
2. AssociationsHashMap  
3. ObjectAssociationMap
4. ObjcAssociation  

> The Map is similar to the dictionaries we usually use. Values are stored in `key`-`value` form.

Let's explore through the source code:

##### `objc_setAssociatedObject()` Function

Runtime source code:

``` sh
void objc_setAssociatedObject(id object, const void *key, id value, objc_AssociationPolicy policy)
{
    _object_set_associative_reference(object, key, value, policy);
}
```
> The source code call process has hook functions and is a bit long. I'll simplify it here by directly calling the core function.

Now let's look at the implementation of the `_object_set_associative_reference()` function:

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
The code above shows the core objects behind associated objects. Let's walk through the internal implementation of each one.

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

`AssociationsManager` has a `get()` function inside that returns an `AssociationsHashMap` object.

##### AssociationsHashMap

`AssociationsHashMap` is a typedef of `DenseMap` (can be understood as an alias), but it's defined as a `DenseMap` type that conforms to certain `tuple` conditions.

Actually, `AssociationsHashMap` is used to save the mapping from an object's `disguised_ptr_t` to `ObjectAssociationMap`. This data structure stores all associated objects corresponding to the current object.

``` objc
typedef DenseMap<const void *, ObjcAssociation> ObjectAssociationMap;
typedef DenseMap<DisguisedPtr<objc_object>, ObjectAssociationMap> AssociationsHashMap;
```

Here `ObjectAssociationMap` is a typedef of another type, storing `ObjcAssociation` type object pointers in key-value form.

Now let's look at `ObjcAssociation`. This is a C++ class object. The key is that `ObjcAssociation` contains `policy` and `value`.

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

##### In What Form Are Associated Objects Stored in Memory?

Example code:

``` objc
int main(int argc, const char * argv[]) {
    @autoreleasepool {
        NSObject *obj = [NSObject new];
        objc_setAssociatedObject(obj, @selector(hello), @"Hello", OBJC_ASSOCIATION_RETAIN_NONATOMIC);
    }
    return 0;
}
```

This call to `objc_setAssociatedObject(OBJC_ASSOCIATION_RETAIN_NONATOMIC, @"Hello")` has the following storage structure in memory:

![Association Order](/assets/images/20200922IOSInterviewQuestions/20200808iOSinterviewAnswers_AssociationOrder.avif)

##### `objc_setAssociatedObject()`

Let's go back and break down the actual implementation part of the `objc_setAssociatedObject()` function, which is `_object_set_associative_reference()`.

This function takes `(id object, const void *key, id value, uintptr_t policy)` as parameters. Let's use the third `value` parameter to break it down.

We can break it down into 2 steps:

1. `value != nil` — set or update the associated object's value
2. `value == nil` — remove an associated object.

Below is the detailed code explanation. **Pay attention to the code comments!!!**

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

##### What Does the `objc_setAssociatedObject()` Function Do?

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

It marks the `has_assoc` flag in the `isa` struct as `true`, indicating that the current object has associated objects. The diagram below shows what each flag bit in `isa` does.

![Bit-field structure diagram of the Objective-C isa_t union](/assets/images/20200922IOSInterviewQuestions/20200808iOSinterviewAnswers_isa.avif)

##### `objc_getAssociatedObject()`

Here's the call stack of this function:

``` sh
id objc_getAssociatedObject(id object, const void *key)
└── id _object_get_associative_reference(id object, const void *key);
```
With the introduction above, understanding this function is quite simple now:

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
1. Get the `AssociationsHashMap` hash table through `AssociationsManager`
2. Find the associated object through the hash table
3. The rest is updating flags like whether the object is being created for the first time, then returning the object

##### `objc_removeAssociatedObjects()`

Here's the call stack:

``` sh
void objc_removeAssociatedObjects(id object)
└── void _object_remove_assocations(id object)
```

Specific code implementation:

``` objc
void objc_removeAssociatedObjects(id object) 
{
    if (object && object->hasAssociatedObjects()) { 
        _object_remove_assocations(object);
    }
}
```
> Check whether the object is nil and whether associated objects exist

Then the implementation call is similar to get above:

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
Through `AssociationsManager` -> `AssociationsHashMap` -> check whether the object exists, if it does, **erase** it -> releaseHeldValue() to release the object.
 
##### Section Summary

Here's the general order of associated object applications and how the system implements associated objects:
`AssociationsManager` associated object manager -> `AssociationsHashMap` hash map -> `ObjectAssociationMap` associated object pointer -> `ObjcAssociation` associated object

#### How Are Associated Objects Managed in Memory? How to Implement weak Properties with Associated Objects?

##### How Are Associated Objects Managed in Memory?

When I call the associated object function `objc_setAssociatedObject()`, the following function is called:

`_object_set_associative_reference(id object, const void *key, id value, uintptr_t policy)`, which has a method:

``` objc
ObjcAssociation association{policy, value};
// retain the new value (if any) outside the lock.
association.acquireValue();
```

The `policy` here determines whether to use retain or other related memory enums.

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
The acquireValue() function determines which memory keyword to use:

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

##### How to Implement weak Properties with Associated Objects?

First, this is a very technically deep question that fully tests an iOS developer's understanding of the underlying mechanisms.

When binding an associated object to an NSObject, you can specify the following dependency relationships:

``` objc
typedef OBJC_ENUM(uintptr_t, objc_AssociationPolicy) {
    OBJC_ASSOCIATION_ASSIGN = 0, //弱引用
    OBJC_ASSOCIATION_RETAIN_NONATOMIC = 1, //强引用，非原子操作
    OBJC_ASSOCIATION_COPY_NONATOMIC = 3,  //先 copy，然后强引用
    OBJC_ASSOCIATION_RETAIN = 01401, //强引用，原子操作
    OBJC_ASSOCIATION_COPY = 01403 //先 copy，然后强引用，原子操作
};
```
Based on the above enum, we find a strange problem — there's no `OBJC_ASSOCIATION_WEAK` option in this enum.

Based on the code introduction above, we know that `Objective-C` uses `AssociationsManager` at the underlying level to uniformly manage each object's `associated objects`. Then it accesses the corresponding `associated object` through a `static key` (usually a fixed value). When `dealloc` is called, it calls the `erase function` (`associations.erase()`) to remove references to these associated objects:

``` sh
dealloc
    object_dispose
        objc_destructInstance
            _object_remove_assocations  // 移除必要的associated objects
```
In other words, in the `NSObject` object's memory space, no variables are allocated for `associated objects`.

We know the difference between weak and assign variables is: when the object pointed to by a weak variable is deallocated, `Objective-C` automatically sets it to `nil`, but `assign` does not.

How is this logic implemented?

`Runtime` maintains a `weak` table at the underlying level (which is the `weak_table_t` `weak_tabl` in the `SlideTable` described at the beginning of this article). Each time a `weak` pointer is allocated and assigned a valid object address, the object address and `weak` pointer address are registered in the `weak` table, with the object address as the `key`. When the object is deallocated, all `weak` pointers pointing to it can be quickly found by the object address, and these `weak` pointers are set to `0` (i.e., `nil`) and removed from the `weak` table.

Therefore, the prerequisite for implementing a `weak` reference (rather than an `assign` reference) is the existence of a `__weak` pointer pointing to the referenced object's address. Only in this way, when the object is deallocated, can the pointer be found by `runtime` and set to `nil`. The relationship between an `NSObject` object and its `associated object` does not have such a **intermediary** pointer, so there's only an `OBJC_ASSOCIATION_ASSIGN` option, but no `OBJC_ASSOCIATION_WEAK` option.

##### So How Do We Implement weak Properties for Associated Objects?

We can use an indirect approach by declaring a `class` that holds a weak member variable, then instantiating our custom class and using that instance as the associated object.

Declare a class that wraps the weak object:

```  objc
@interface WeakAssociatedObjectWrapper : NSObject
@property (nonatomic, weak) id object;
@end

@implementation WeakAssociatedObjectWrapper
@end
```

Usage:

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
> Do you see it? An indirect approach. Code adapted from [Weak Associated Object](https://zhangbuhuai.com/post/weak-associated-object.html)  

[Associated Object Reference](https://draveness.me/ao/)

#### What Is the Principle of Autoreleasepool? What Data Structure Does It Use?

Under ARC, we use the `@autoreleasepool{}` keyword to wrap the code block that needs automatic management. This process is using an `AutoReleasePool`:

``` objc
@autoreleasepool {
	 <#statements#> //代码块
}
```
The compiler eventually rewrites that code into:

``` c
void *context = objc_autoreleasePoolPush();
```

Since there's a push, there must be a pop operation `objc_autoreleasePoolPop(context)`;

* `objc_autoreleasePoolPush()`
* `objc_autoreleasePoolPop()`

Both functions are wrappers for `AutoreleasePoolPage`. The core of the autorelease mechanism is this class.

##### `AutoreleasePoolPage`

`AutoreleasePoolPage` is a C++ class:

![autoreleasepoolpage](/assets/images/20200922IOSInterviewQuestions/20200808iOSinterviewAnswers_autoreleasepoolpage.avif)*AutoreleasePool** doesn't have a separate structure. Instead, it's composed of several `AutoreleasePoolPage` objects in a `doubly linked list` form. As shown in the diagram above, this doubly linked list has `parent predecessor` and `child successor`.
*  **AutoreleasePool** corresponds one-to-one by `thread` (thread member variable)
*  **AutoreleasePoolPage** is the data structure for the autorelease pool to store objects. Each page occupies `4KB` of memory. Its own member variables occupy `56` bytes. The remaining space is used to store the addresses of objects that called the `autorelease` method. A sentinel is also inserted into the page — this sentinel is actually a nil address.
*  When a page is full, a new `AutoreleasePoolPage` object is created and a sentinel is inserted.
Here's the specific code:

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

* `magic` — variable for checking integrity
* `next` — points to the newly added autorelease object
* `thread` — the thread the page is currently on. AutoreleasePool corresponds one-to-one by thread (the thread pointer in the struct points to the current thread)
* `parent` — parent node, points to the previous page
* `child` — child node, points to the next page
* `depth` — the depth of the linked list, number of nodes
* `hiwat` — high water mark, the upper limit for data capacity
* `EMPTY_POOL_PLACEHOLDER` — empty pool placeholder
* `POOL_BOUNDARY` — is a boundary object nil. The previous source code variable name was `POOL_SENTINEL` sentinel object, used to distinguish each page boundary of each AutoreleasePoolPage
* `PAGE_MAX_SIZE` = 4096. Why 4096? It's actually the virtual memory page size of 4096 bytes, the 4K alignment concept.
* `COUNT` — number of objects in a page

Now let's look at the working mechanism diagram:

![autoreleasepoolworkflow](/assets/images/20200922IOSInterviewQuestions/20200808iOSinterviewAnswers_autoreleasepoolworkflow.avif)

> This diagram is from my Kuaishou colleague Zhou Xueyun. If the original author sees this, I hope they'll allow me to use it.

Based on the diagram above, we can roughly understand that `AutoreleasePoolPage` exists in stack form, and internal objects are pushed and popped corresponding to `objc_autoreleasePoolPush` and `objc_autoreleasePoolPop`.

If AutoreleasePools are nested, they're identified by the `sentinel object`. Each time the linked list's next, `predecessor`, and `successor` are updated to complete the creation and destruction of the table.

![autoreleasepoolpage](/assets/images/20200922IOSInterviewQuestions/20200808iOSinterviewAnswers_autoreleasepoolpage1.avif)

When we send an `autorelease` message to an object, it's actually adding the object to the position pointed to by the current `AutoreleasePoolPage`'s stack top `next` pointer.

> Only one page is used as an example here.

##### Section Summary

* The autorelease pool consists of N `AutoreleasePoolPage` objects, each page 4K in size. AutoreleasePoolPage is a C++ class. AutoreleasePoolPage objects are connected as a doubly linked list to form the autorelease pool.
* When an object calls the autorelease method, the object is added to the AutoreleasePoolPage's stack
* During pop, the boundary object (sentinel object) is passed in, and then release messages are sent to the objects in the page

[Autorelease Pool Principle](https://www.jianshu.com/p/0afda1f23782)
[AutoreleasePool Implementation Principle](https://juejin.im/post/6844903609428115470)

#### What Is the Implementation Principle of ARC? What Optimizations Were Made to retain and release Under ARC?

ARC (Automatic Reference Counting) is a mechanism introduced by Apple in objc4 where the compiler automatically inserts retain or release calls at appropriate positions for instance objects.

Its implementation principle is to insert relevant code at the compilation level, helping to complete the object-related memory operation methods that developers needed to manually write and manage in the MRC era.

To explain the implementation principle clearly, I found an article with code examples. From the process of compiling code into assembly, the compiler does a lot of optimization work. It updates the `isa pointer` information.

[Understanding ARC Implementation Principles](https://juejin.im/post/6844903847622606861#heading-4)

There's a point I need to mention. Above we discussed SlideTable, but there are still some unclear parts. Let's connect them through isa.

The composition of isa:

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

Among them, `nonpointer`, `weakly_referenced`, `has_sidetable_rc`, and `extra_rc` are member variables directly related to `ARC`. Most of the others are also involved.

##### What Optimizations Were Made to retain and release

It can be roughly divided into the following:

* TaggedPointer — pointer optimization
* !newisa.nonpointer — retain or release with unoptimized isa
* newisa.nonpointer — optimized isa. This is further divided by extra_rc overflow. I'll put the relevant code below and output the conclusions.

| Memory Operation | objc_retain | objc_release |
| :------:| :------: | :------: |
| TaggedPointer | Value stored in pointer, return directly | Return false directly. |
| !nonpointer | Unoptimized `isa`, use `sidetable_retain()` | Unoptimized `isa`, execute `sidetable_release` |
| nonpointer| Optimized `isa`, further divided by `extra_rc` overflow and non-overflow | Optimized `isa`, divided by underflow and non-underflow |

|nonpointer optimized isa's extra_rc | objc_retain | objc_release |
| ------| ------ | ------ |
| No overflow |`isa.extra_rc`+1 | NA |
| Overflow|Transfer half of `isa.extra_rc` to `sidetable`, then set `isa.has_sidetable_rc` to `true`, indicating `sidetable` is used for reference counting|NA|
| No underflow|NA|extra_rc--|
| Underflow|NA|Borrow from `sidetable` to fill `extra_rc` to half. If borrowing fails, it means the reference count has reached zero and the object needs to be released. Borrowing may fail and retry continuously|  
> NA -> not available

Now let's look at the retain source code:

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

`release` source code:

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

##### Section Summary

From this, we can see that reference counts are stored in `isa.extra_rc` and `sidetable` respectively. When `isa.extra_rc` overflows, half the count is transferred to `sidetable`. When it underflows, the count is transferred back. When both are empty, the deallocation process is executed.

#### What Situations Can Cause Memory Leaks Under ARC

* Circular references in blocks
* Circular references with NSTimer
* Circular references from addObserver
* Strong references from delegates
* Memory spikes from large number of loop iterations
* Memory handling of non-OC objects (need manual release)

#### Section Summary

That wraps up the runtime and memory management questions from this set of interview questions. The next article will wrap up the remaining questions. Thank you all for your support.

### 3. Runtime-related Questions 3

This article has a strong personal flavor; if it makes you uncomfortable, please close it right away. This article is only for personal study notes. You're welcome to repost or share it within the scope of the license agreement, but please respect the copyright and keep the original link. Thank you for your understanding and cooperation. If you find this site helpful, you can subscribe via RSS. Thanks for the support!

#### Runtime Related Questions — Memory Part: Associated Properties or Method Swizzle Hooks

Following the previous two posts, this time we'll talk about the remaining memory questions, which mainly include:

1. `Method Swizzle` caveats
2. How is the property modifier `atomic` implemented internally? Can it guarantee thread safety?
3. What are the introspection methods in iOS? What are their internal implementation principles?
4. What's the difference between `class`, `objc_getClass`, and `object_getclass`?

#### `Method Swizzle` Caveats

1. **Be aware of the side effects after swapping method implementations** — `method_exchangeImplementations()`. The swapped methods end up being called via `objc_msgSend()`, and the side effects are mainly concentrated in the first argument, as shown in the following example:

	``` objc
	objc_msgSend(payment, @selector(quantity))
	```
	After the swap, calling the quantity method again may crash. The way to solve this side effect is to use `method_setImplementation()` instead of the swapping approach — that's the most reasonable. For the specific principle, refer to Objc black magic — some caveats of Method Swizzle  

2. **Avoid swapping parent class methods** 

	If the current class doesn't implement the method being swapped but its parent class does, then the parent's implementation gets swapped. If multiple subclasses of this parent class all swap, repeated swapping causes chaos. Also, calling the parent class method may crash because the method signature can't be found.  
	So before swapping, you should always check whether you can add a new implementation IMP for the method being swapped to the current class. This process is roughly divided into 3 steps:
	
	* `class_addMethod` — check whether the method can be added
		``` objc
		BOOL class_addMethod(Class cls, SEL name, IMP imp, const char *types)
		```
		
		> Adds an implementation IMP for the SEL on class cls. Returning YES indicates that class cls did not implement this method; returning NO indicates the class already implemented it. Note: whether the addition succeeds is entirely determined by the class itself and has nothing to do with whether the parent class has this method.
	* `class_replaceMethod` — replace the implementation of SEL name on class cls with imp
		``` objc
			class_replaceMethod(Class _Nullable cls, SEL _Nonnull name, IMP _Nonnull imp, 
                    const char * _Nullable types)	
		```
		
	* `method_exchangeImplementations` — the final method swap
		``` objc
		method_exchangeImplementations(Method _Nonnull m1, Method _Nonnull m2) 
		```
3. The swap should be done in the +load method  
	
	As covered earlier when talking about message forwarding, +load is not implemented via message forwarding, and it's called when the class is loaded during runtime initialization. Moreover, the parent class, current class, categories, subclasses, etc., all get called once. So this is the most suitable place for writing method swap hooks (Method Swizzle).

4. Category methods being swapped should have a custom prefix to avoid conflicts
	
	There's no doubt about this: when method names are the same, category methods override methods with the same name in the class.

[Points you should note about method swizzling](https://blog.csdn.net/weixin_34168700/article/details/88762738)

	
#### How is the property modifier atomic implemented internally? Can it guarantee thread safety?

##### Internal implementation of atomic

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

`property`'s `atomic` is implemented with the `spinlock_t` spinlock.

##### Can it guarantee thread safety?
 
`atomic` works this way. At runtime, it only guarantees the atomicity of the `set` and `get` methods. So using atomic does not guarantee thread safety.

#### What are the introspection methods in iOS? What are their internal implementation principles?

First, let's understand the term `introspection` — self-examination, introspection. In iOS development, we also call it reflection.

Introspection methods, such as the commonly used `isKindOfClass:` in `NSObject`, judge the `class` through an instance object — that's one kind of introspection or reflection method. But I think `NSClassFromString()` should also count as a reflection method.

##### Introspection methods in iOS

Let's look at NSObject.h:

``` objc
- (BOOL)isKindOfClass:(Class)aClass; //判断是否是这个类或者这个类的子类的实例
- (BOOL)isMemberOfClass:(Class)aClass; //判断是否是这个类的实例
- (BOOL)conformsToProtocol:(Protocol *)aProtocol;  //判断是否遵守某个协议
+ (BOOL)conformsToProtocol:(Protocol *)protocol; //判断某个类是否遵守某个协议
- (BOOL)respondsToSelector:(SEL)aSelector;  //判读实例是否有这样方法
+ (BOOL)instancesRespondToSelector:(SEL)aSelector; //判断类是否有这个方法
...
```
##### Internal implementation principles

1. `isKindOfClass:`  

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
The class method uses the ISA() function to get the isa pointer to the metaclass, then does a bitwise AND with the relevant mask on the stored isa data address bits to determine whether the current class is a subclass of the given class.  
The instance method uses the `objc_object::getIsa()` function to get the class corresponding to the isa via the stored `tag_ext` table, then walks the class chain to check.

2. `isMemberOfClass:`

``` objc
+ (BOOL)isMemberOfClass:(Class)cls {
    return self->ISA() == cls;
}

- (BOOL)isMemberOfClass:(Class)cls {
    return [self class] == cls;
}
```

These two methods are very simple and direct — just get the isa pointer and compare.

3. `conformsToProtocol:`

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

Both methods ultimately get the relevant protocols via isa->data()->protocols, then check whether the protocol exists.  
Here's the code:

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
> Here you can clearly see the for loop taking out the relevant protocol pointers, then comparing them with the `proto` generated from the passed-in parameter.

4. `respondsToSelector:`

``` objc
+ (BOOL)respondsToSelector:(SEL)sel {
    return class_respondsToSelector_inst(self, sel, self->ISA());
}

- (BOOL)respondsToSelector:(SEL)sel {
    return class_respondsToSelector_inst(self, sel, [self class]);
}
```

This source code is a bit complicated, so I'll briefly explain: the call stack is actually quite deep — it keeps looking up which methods the current instance can respond to. If the current class doesn't have it, it goes to the parent class; if the parent class doesn't have it either, it continues up to the metaclass.

``` sh
respondsToSelector:
	|__ class_respondsToSelector_inst()
		|__ lookUpImpOrNil()
			|__ lookUpImpOrForward()
				返回IMP结果
```

That's the whole message forwarding process, which I won't elaborate on here. If you're interested, take a look at the message forwarding part of [Chapter 2](https://www.sunyazhou.com/2020/08/iOSinterviewAnswers2/).

I've listed some commonly used introspection methods above. The other methods basically have nothing special — they all get the isa and perform various internal operations on functions that fetch the relevant attributes and return the result.

#### What's the difference between `class`, `objc_getClass`, and `object_getclass`?

I casually created a demo in Xcode to print the contents of a view controller.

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
Output:

``` sh
2020-08-31 16:15:48.150285+0800 ClassDemo[5582:55836] 0x10205b3b0
2020-08-31 16:15:48.150456+0800 ClassDemo[5582:55836] 0x10205b3d8
2020-08-31 16:15:48.150575+0800 ClassDemo[5582:55836] 0x10205b3b0
```

Let me briefly list a table:

|  | `class` | `object_getclass()`  | `objc_getClass()` |
| :-----: | :-----: | :-----: | :-----: |
| Passed-in argument | N/a | id type  | string of the class name |
| Operated object | obj | the Class pointed to by this id's isa pointer | the class object of this class |
| On an instance object | same as `object_getclass()` | same as `class` | N/a |
| On a class object/metaclass object | returns the message object itself | returns the next object  | N/a |

> Reason: because class returns self, while object_getClass returns the object that isa points to.

#### Section Summary

That's the remaining memory part of "a set of efficient iOS interview questions — my compiled answers — runtime related questions part 3". Although the answers are short, each question is spot on. Next time, we'll talk about the notification part and try to compile the answers to all the questions as quickly as possible.

[Reference](https://www.codenong.com/cs106358283/)

### 4. NSNotification

This article is strongly personal in tone. If you find it uncomfortable to read, please close it as soon as possible. This article is only a personal learning record. You are welcome to repost or share it within the scope of the license agreement, but please respect the copyright and keep the original link. Thank you for your understanding and cooperation. If you find this site helpful, you can subscribe via RSS. Thanks for your support!

In the first three parts, we covered memory management. Today we continue with the notification part of [Alibaba & ByteDance: A Set of Efficient iOS Interview Questions](https://juejin.im/post/6844904064937902094). The main content includes:

* Implementation principles (structure design, how notifications are stored, the relationship among name & observer & SEL, etc.)
* Is notification posting synchronous or asynchronous?
* Do NSNotificationCenter's receiving and posting happen on the same thread? How to post asynchronously
* Does NSNotificationQueue post asynchronously or synchronously? Which thread responds
* The relationship between NSNotificationQueue and runloop
* How to guarantee the notification is received on the main thread
* Will it crash if the notification is not removed when the page is destroyed
* What happens when the same notification is added multiple times? What about removing it multiple times
* Can the following approach receive the notification? Why  
	``` objc
	// Post the notification
	[[NSNotificationCenter defaultCenter] addObserver:self selector:@selector(handleNotification:) name:@"TestNotification" object:@1];
	// Receive the notification
	[NSNotificationCenter.defaultCenter postNotificationName:@"TestNotification" object:nil];
	```
	
	

Before explaining these, I strongly recommend carefully reading this article, [A Complete Guide to the iOS Notification Mechanism (Classic)](https://juejin.im/post/6844904082516213768), to get an overview — then all the questions will be readily solved.

#### Implementation Principles (Structure Design, How Notifications Are Stored, the Relationship Among name & observer & SEL, etc.)

First, the notification center structure can be roughly divided into the following classes:

* `NSNotification` The notification model: name, object, userinfo.
* `NSNotificationCenter` The notification center, responsible for posting `NSNotification`
* `NSNotificationQueue` The notification queue, responsible for triggering at certain moments and calling the `NSNotificationCenter` to `post` notifications

Notifications are stored as structs in a doubly-linked list

``` objc
// Root container, held by NSNotificationCenter
typedef struct NCTbl {
  Observation		*wildcard;	/* Linked list that stores notifications with neither name nor object */
  GSIMapTable		nameless;	/* Stores notifications without a name but with an object	*/
  GSIMapTable		named;		/* Stores notifications with a name, whether or not they have an object	*/
    ...
} NCTable;

// Observation: the structure that stores the observer and the response, the basic storage unit
typedef	struct Obs {
  id		observer;	/* Observer: the object that receives notifications	*/
  SEL		selector;	/* Response selector		*/
  struct Obs	*next;		/* Next item in linked list.	*/
  ...
} Observation;

```
Notifications are stored mainly in `key`-`value` form. One key point to emphasize: notifications are stored along two dimensions — `name` and `object` — which correspond to the two different parameters we pass when adding a notification.

![NC Table](/assets/images/20200922IOSInterviewQuestions/20200901iOSinterviewAnswers_NCTable.avif)  
![NC Table](/assets/images/20200922IOSInterviewQuestions/20200901iOSinterviewAnswers_NCTable2.avif)  

To put it simply, the relationship among `name` & `observer` & `SEL` is: `name` acts as the `key`, `observer` is the observing object, and when the right moment comes, the `observer`'s `SEL` is invoked. This is quite simple. If you think my explanation is imprecise, check the article linked at the beginning.

#### Is Notification Posting Synchronous or Asynchronous?

Synchronous. Because message forwarding is invoked. The "asynchronous" here means **not posted in real time** but **posted at an appropriate moment**; no asynchronous thread is spawned.

#### Do NSNotificationCenter's Receiving and Posting Happen on the Same Thread? How to Post Asynchronously

Yes. If a notification is posted on an asynchronous thread, the response method is also called on that asynchronous thread.

To post asynchronously, simply spawn an asynchronous thread to post the notification.

#### Does NSNotificationQueue Post Asynchronously or Synchronously? Which Thread Responds

``` objc
// The timing for posting notifications
typedef NS_ENUM(NSUInteger, NSPostingStyle) {
    NSPostWhenIdle = 1, // runloop空闲时发送通知
    NSPostASAP = 2, // 尽快发送，这种时机是穿插在每次事件完成期间来做的
    NSPostNow = 3 // 立刻发送或者合并通知完成之后发送
};
```

|  | NSPostWhenIdle |  NSPostASAP  | NSPostNow |
| ------| ------ |  ------ |  ------ |
| NSPostingStyle | Asynchronous | Asynchronous | Synchronous |

`NSNotificationCenter` always posts synchronously. The asynchronous posting of `NSNotificationQueue` introduced here is not truly asynchronous from a thread perspective; it could be called **delayed posting**, since it leverages `runloop` timing to trigger.

If a notification is posted on an asynchronous thread, the response runs on the asynchronous thread; if posted on the main thread, the response runs on the main thread.

#### The Relationship Between NSNotificationQueue and runloop

`NSNotificationQueue` depends on `runloop`, because the notification queue needs to call the notification center to post notifications at certain moments during runloop callbacks. You can see this from the enum values below:

``` objc
// The timing for posting notifications
typedef NS_ENUM(NSUInteger, NSPostingStyle) {
    NSPostWhenIdle = 1, // runloop空闲时发送通知
    NSPostASAP = 2, // 尽快发送，这种时机是穿插在每次事件完成期间来做的
    NSPostNow = 3 // 立刻发送或者合并通知完成之后发送
};
```

#### How to Guarantee the Notification Is Received on the Main Thread

If you want to respond to an asynchronous notification on the main thread, you can use the following two approaches:

1. Use the system API that lets you specify a queue when accepting notifications

``` objc
- (id <NSObject>)addObserverForName:(nullable NSNotificationName)name object:(nullable id)obj queue:(nullable NSOperationQueue *)queue usingBlock:(void (^)(NSNotification *note))block
```
2. The `NSMachPort` approach: add a machPort to the main thread's runloop and set its delegate. Other threads can communicate with the main thread through this Port, and the code executed in this port's delegate callback is guaranteed to run on the main thread. So you can call NSNotificationCenter to post notifications here.

#### Will It Crash If the Notification Is Not Removed When the Page Is Destroyed?

Before iOS 9.0, it will crash, because the notification center holds observers as unsafe_unretained, so when the observer is deallocated, its pointer isn't nil — a dangling pointer occurs.

After iOS 9.0, it won't crash, because the notification center holds observers as weak.

#### What Happens When the Same Notification Is Added Multiple Times? What About Removing It Multiple Times

Adding the same notification multiple times means that posting the notification once triggers multiple callback invocations.
Removing a notification multiple times won't cause a crash.

#### Can the Following Approach Receive the Notification? Why
	
``` objc
// Post the notification
[[NSNotificationCenter defaultCenter] addObserver:self selector:@selector(handleNotification:) name:@"TestNotification" object:@1];
// Receive the notification
[NSNotificationCenter.defaultCenter postNotificationName:@"TestNotification" object:nil];
```

No.

First, let's look at the structure the notification center uses to store observers.

``` objc
// Root container, held by NSNotificationCenter
typedef struct NCTbl {
  Observation  *wildcard;    /* Linked list that stores notifications with neither name nor object */
  GSIMapTable nameless;    /* Stores notifications without a name but with an object    */
  GSIMapTable named;        /* Stores notifications with a name, whether or not they have an object    */
    ...
} NCTable;

// Observation: the structure that stores the observer and the response, the basic storage unit
typedef	struct Obs {
  id observer;    /* Observer: the object that receives notifications    */
  SEL selector;    /* Response selector        */
  struct Obs *next;        /* Next item in linked list.    */
  ...
} Observation;
```
Here are the concrete data structures of `nameless` and `named`:

![NC Table](/assets/images/20200922IOSInterviewQuestions/20200901iOSinterviewAnswers_NCTable.avif)  
![NC Table](/assets/images/20200922IOSInterviewQuestions/20200901iOSinterviewAnswers_NCTable2.avif)  

When adding an observer, we passed in `name` and `object`, so the observer's storage linked list looks like this:

`named` table: `key(name)` : `value`->`key(object)` : `value(Observation)`

Therefore, when posting a notification, if you only pass `name` but not `object`, the `Observation` can't be found, and the observer callback won't be executed.

#### Section Summary

Through today's review, I've gained a fresh understanding of the notification center in iOS. I hope everyone regularly reviews old knowledge to gain new insights. In the next article, we'll start explaining `Runloop` & `KVO`.

### 5. Runloop & KVO

This post carries strong personal sentiment; if you feel uncomfortable reading it, please close it as soon as possible. This post is only a personal learning record. Reposting or sharing within the license terms is welcome; please respect copyright and keep the original link. Thank you for your understanding and cooperation. If you find this site helpful, you can subscribe via RSS. Thanks for your support!

In [the previous posts](https://www.sunyazhou.com/2020/07/iOSinterviewAnswers1/) we covered memory, associated objects, ARC, AutoreleasePool, weak objects, and NSNotificationCenter. Today we'll talk about Runloop and KVO.

The main questions answered in this chapter are:

##### Runloop

* How does an app receive touch events?
* Why is only the main thread's runloop running?
* Why refresh UI only on the main thread?
* The relationship between PerformSelector and runloop
* How to keep a thread alive

##### KVO

* Implementation principle
* How to manually disable KVO
* Does modifying a property via KVC trigger KVO?
* In which cases does using KVO crash, and how to prevent crashes?
* Pros and cons of KVO

#### Runloop

As a qualified iOS developer, you must have a deeper understanding of runloop. Let's answer the related questions below.

##### 1. How does an app receive touch events?

Before answering this question, please read [iOS touch event full set](https://mp.weixin.qq.com/s/9rvSRt4kfpy7e87EJoaJOQ) carefully.

![runloop_event_receive](/assets/images/20200922IOSInterviewQuestions/20200902iOSinterviewAnswers_runloop_event_receive.avif)

As the figure above shows, the whole flow is: when our app starts, it listens on a machPort by default to receive IOHIDEvent for receiving and processing touch events.

##### 2. Why is only the main thread's runloop running?

`UIApplicationMain` is called in the `main()` function, which creates a main thread for UI processing. To keep the program running and receiving events, a runloop is started on the main thread so that the main thread stays resident.

##### 3. Why refresh UI only on the main thread?

All the UI we use comes from the `UIKit` base library. Since Objective-C is not a thread-safe language, there are problems with multi-threaded read/write synchronization. Locking would incur a large OS overhead and consume a lot of system resources (memory, time-slice rotation, CPU processing speed...). Combined with the fact that system event reception and processing all happen on the main thread, as mentioned above, if UI were on an async thread there would also be issues with synchronized event processing. So keeping multi-touch gesture and other events on the same thread as the UI is relatively the optimal solution.

On the other hand, screen rendering is 60 fps (60Hz/s), i.e. the frequency is 60 callbacks per second (120Hz/s on iPad Pro). Ideally our runloop will also be called back 60 times (120 times on iPad Pro) per clock cycle. This high-frequency invocation ensures the screen image display stays vertically synced without stuttering. On an async thread, it's hard to guarantee synchronized updates during this process. Even if it could be guaranteed, compared to the main thread, system resource overhead, thread scheduling, etc. would consume most of the resources, and dedicating a single thread to doing just one thing is not worth it.

##### 4. The relationship between PerformSelector and runloop

When calling `performSelector:` and related methods on NSObject, a timer is created internally and added to the current thread's runloop. If the current thread hasn't started its runloop, the method won't be called.

The most common issue encountered in development is `performSelector:` causing delayed release of the object. Pay attention to this during development; you can use a one-shot NSTimer instead.

For details, see [Runloop and performSelector](https://juejin.im/post/6844903781755256840).

##### 5. How to keep a thread alive?

To keep a thread alive, just start that thread's runloop. Note: adding `while(true){}` inside the method executed by NSThread simulates how a runloop works; combined with GCD's semaphore, you can process tasks in the `{}` block.

But be careful: the way you start the runloop must be correct.

Like this:

``` objc
//Test starting a thread
- (void)memoryTest {
    for (int i = 0; i < 100000; ++i) {
        NSThread *thread = [[NSThread alloc] initWithTarget:self selector:@selector(run) object:nil];
        [thread start];
        [self performSelector:@selector(stopThread) onThread:thread withObject:nil waitUntilDone:YES];
    }
}
//Stop the thread
- (void)stopThread {
    CFRunLoopStop(CFRunLoopGetCurrent());
    NSThread *thread = [NSThread currentThread];
    [thread cancel];
}
//Run the thread's runloop; note the added empty port, otherwise a memory leak occurs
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
//The following code simulates some time-consuming tasks done inside the thread
- (void)printSomething {
    NSLog(@"current thread = %@", [NSThread currentThread]);
    [self performSelector:@selector(printSomething) withObject:nil afterDelay:1];
}
//Simulate manually clicking a button to stop the runloop
- (void)stopButtonDidClicked:(id)sender {
    [self performSelector:@selector(stopRunloop) onThread:self.thread withObject:nil waitUntilDone:YES];
}

- (void)stopRunloop {
    CFRunLoopStop(CFRunLoopGetCurrent());
}
```
For details, see: [In-depth research on Runloop and thread keep-alive in iOS development](https://allluckly.cn/%E6%8A%95%E7%A8%BF/tuogao55)

#### KVO

We often use KVO in development. Let's answer KVO-related questions below.

##### KVO implementation principle

By deriving a subclass via `runtime`, the properties that need KVO observation are overridden. NSObject's observation methods are called before and after the setter of that property, so KVO implements callbacks before and after the property change.

The specific format of the subclass derived by KVO should be: `NSKVONotifying_ + class name`, e.g. `NSKVONotifying_Person`.

The following example code is a simulated experiment adding KVO to the `name` property of the Person class.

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

So the question is, how do you create a class dynamically?

``` objc
//Dynamically create XXCustomClass
Class customClass = objc_allocateClassPair([NSObject class], "XXCustomClass", 0);
//Add an instance variable
class_addIvar(customClass, "age", sizeof(int), 0, "i");
//Dynamically add a method
class_addMethod(customClass, @selector(hahahha), (IMP)hahahha, "V@:");

//The method that needs to be implemented
void hahahha(id self, SEL _cmd)
{
    NSLog(@"hahahha====");
}

- (void)hahahha{

}

//Finally register it into the runtime environment
objc_registerClassPair(customClass);

```

> [V@: represents the method's parameters and return value](https://developer.apple.com/library/archive/documentation/Cocoa/Conceptual/ObjCRuntimeGuide/Articles/ocrtTypeEncodings.html#//apple_ref/doc/uid/TP40008048-CH100-SW1)

For the specific principle and a custom KVO implementation, see [KVO detailed explanation and underlying implementation](https://cloud.tencent.com/developer/article/1136759).

##### How to manually disable KVO?

Have the observed object override the following method and return `NO` to disable KVO:
``` objc
+ (BOOL)automaticallyNotifiesObserversForKey:(NSString *)key {
	return NO;
}
```

If you still want KVO to fire after disabling it, you need to manually call `willChangeValueForKey:` and `didChangeValueForKey:` before and after the variable's setter.

##### Does modifying a property via KVC trigger KVO?

Yes.

##### In which cases does using KVO crash, and how to prevent crashes?

Improper use can crash, for example:

\- Adding and removing observers are not paired, and KVO is added from multiple threads; the crash most often encountered is on removal.
\- During memory `dealloc`, or when the Observer isn't properly removed before the object is destroyed.

How to prevent?

1. Make sure the removed objects match.
2. Regarding wild pointer issues, be sure to remove the observer before the object is destroyed.
3. You can use the third-party library BlockKit to add KVO; BlockKit automatically removes observers internally to avoid crashes.

##### Pros and cons of KVO

Pros:

\- Conveniently synchronizes state (keypath) between two objects; typically class A observes a property change in class B.
\- Non-intrusively gets the state change of an internal object and responds to it. (That is, you can listen for an object's state changes without modifying the original object's class code.)
\- You can hook into the state at both the before and after moments of the change.
\- Nested objects can be observed via keypaths.

Cons:

\- You must manually remove observers; failure to remove can easily cause crashes.
\- Registration and removal must appear in matched pairs.
\- The keypath parameter is of type String; if an object's member variables are refactored, the changed string won't be caught by the compiler and won't error out.
\- The observation mechanism is implemented by overriding NSObject's KVO-related methods; a protocol-oriented approach would be better.

#### Section Summary

In this post we covered runloop and KVO related content. Among these, the most complex is how runloop handles touch gesture events. I recommend studying the linked articles carefully to gain a deeper understanding of runloop. In the next post we'll talk about Block — stay tuned.

### 6. Block

This article has a strong personal flavor; if it makes you uncomfortable, please close it right away. This article is only for personal study notes. You're welcome to repost or share it within the scope of the license agreement, but please respect the copyright and keep the original link. Thank you for your understanding and cooperation. If you find this site helpful, you can subscribe via RSS. Thanks for the support!

#### Block

In this post, we'll study objc's Block and answer the following interview questions:

1. Block's internal implementation — what does its struct look like?
2. Is Block a class? What types are there?
3. What's the difference between an int variable modified with `__block` and one without? Block variable capture
4. When modifying an `NSMutableArray` in a Block, do you need to add `__block`?
5. How is memory managed?
6. Can a Block be modified with `strong`?
7. When solving circular references, why use `__strong` and `__weak`?
8. When does a `block` get `copy`ed?
9. When a `Block` accesses an object-type `auto` variable, what's the difference under `ARC` and `MRC`?

Before answering all these questions, we need to understand some background knowledge about Block:

\- How to view Block's internal implementation, i.e., what the block looks like after being converted into the underlying real c/c++ code? And what's the conversion format or principle?  
\- About variable scope

##### Converting Objective-C to C++

Below is a sample `TestClass.m` class I wrote, with the block code shown here:

OC code:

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

After the conversion operation above, we find the following code at the bottom of TestClass.cpp:

C++ code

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

The code above is generated through the following operations:

Open the terminal, cd to the folder containing TestClass.m, and use the following command:

``` c++
clang -rewrite-objc TestClass.m
```
This will automatically generate the corresponding TestClass.cpp file in the current folder.

> Note: if it says clang is missing, you need to install it. Enter the following:

   ``` sh
   brew install clang-format
   或者
   brew link clang-forma
   然后输入 下面命令测试是否好使
   clang-format --help
   ```

From the code above, we can see that Block is actually a struct type.

The underlying implementation is named based on `__`**class name**`__`**method name**`_`block`_`impl`_`**index** (0 means the 0th block in this method or class; if there are more below, they'll be the 1st block, 2nd, and so on).

``` objc
struct __类名__方法名_block_impl_下标
```

##### About variable scope

The kinds of parameter variables that may be used in a C function:

* Parameter types
* Automatic variables (local variables)
* Static variables (static local variables)
* Static global variables
* Global variables

Because of their special storage regions, three of these variables can be called at any time and in any state:

* Static variables
* Static global variables
* Global variables

The other two each have their own scope; once the scope is exceeded, they get destroyed.  

---

##### 1. Block's internal implementation — what does its struct look like?

Now that we've looked at the background knowledge, let's answer this question.

Here's Block's internal implementation:

``` objc
struct __TestClass__testMethods_block_impl_0 {
  struct __block_impl impl; //成员变量
  struct __TestClass__testMethods_block_desc_0* Desc; //desc 结构体声明
  // Constructor
  // fp function pointer
  // desc pointer to the __main_block_desc_ struct instance initialized as a static global variable
  // flags the block's load info (reference count and type info), stored bitwise.
  __TestClass__testMethods_block_impl_0(void *fp, struct __TestClass__testMethods_block_desc_0 *desc, int flags=0) {
    impl.isa = &_NSConcreteStackBlock;
    impl.Flags = flags;
    impl.FuncPtr = fp;
    Desc = desc;
  }
};
//The code inside the block that will be called later: the block value is converted into a C function
//Here, *__cself is the pointer to the Block's value, which is basically the Block's value itself (equivalent to this in C++,
OC里的self)
//__cself is the pointer to the __TestClass__testMethods_block_impl_0 struct implementation
//The Block struct is the __TestClass__testMethods_block_impl_0 struct. The Block's value is constructed through __TestClass__testMethods_block_impl_0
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

As you can see, `__TestClass__testMethods_block_impl_0` consists of 3 parts:

* impl — the function pointer points to `__TestClass__testMethods_block_impl_0`  

	``` objc
	struct __block_impl {
	  void *isa;
	  int Flags;
	  int Reserved;  //今后版本升级所需的区域
	  void *FuncPtr; //函数指针
	};
	```
	
* Desc — the Desc pointer pointing to `__TestClass__testMethods_block_impl_0`, used to describe the additional info of this block, including the size of the struct, etc.
	
	``` objc
	static struct __TestClass__testMethods_block_desc_0 {
	  size_t reserved; //今后升级版本所需区域
	  size_t Block_size; //block的大小
	} __TestClass__testMethods_block_desc_0_DATA = { 0, sizeof(struct __TestClass__testMethods_block_impl_0)};
	```
* `__TestClass__testMethods_block_impl_0()` constructor — that is, the concrete implementation of this block

	``` objc
	__TestClass__testMethods_block_impl_0(void *fp, struct __TestClass__testMethods_block_desc_0 *desc, int flags=0) {
    impl.isa = &_NSConcreteStackBlock;
    impl.Flags = flags;
    impl.FuncPtr = fp;
    Desc = desc;
	}
	```
	In this struct:
	* The isa pointer holds the pointer to the struct instance of the class it belongs to.
	* `struct __TestClass__testMethods_block_impl_0` is equivalent to the struct of an Objective-C class object.
	* `_NSConcreteStackBlock` is equivalent to the struct instance of a Block — that is, **a Block is actually Objective-C's object-based implementation of closures**.

So — do you understand Block's internal implementation now? Do you remember what its struct looks like? It may look tedious, but if you observe the code carefully, you'll find it's actually fairly simple.

##### 2. Is Block a class? What types are there?

Block can be considered a class, because it has an isa pointer. Block's isa type includes:

* _NSConcreteGlobalBlock — like a global variable, placed in the program's data region (.data)
* _NSConcreteStackBlock — on the stack (everything discussed earlier was about stack blocks)
* _NSConcreteMallocBlock — on the heap

> This isa can be manipulated with bitwise operations.

##### 3. What's the difference between an int variable modified with `__block` and one without? Block variable capture

##### The difference between being modified by `__block` or not
Let's answer this question with a piece of sample code:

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
When `int` `a` is modified by `__block`, the reference to this variable inside the block body is a pointer copy. It's passed into the struct as a constructor parameter, and the pointer reference to the variable is copied, which allows the variable to be modified.

`int` `b` is not modified by `__block`, so inside the block, `b` is copied by value. Modifying `b` inside the block doesn't affect the outer `b`.

##### Block variable capture

Let's observe variable capture with the following code:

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
Output:

``` sh
block_demo[28963:1629127] array count = 1
block_demo[28963:1629127] array count = 2
block_demo[28963:1629127] array count = 3
```
Let's translate the code above into C++ and take a look:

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

In ObjC, a C struct can't contain variables modified by `__strong`, because the compiler doesn't know when to initialize and discard a C struct. However, ObjC's runtime library can precisely grasp when a `Block` is copied from the stack to the heap, and when a heap block is discarded. This is implemented through the `__TestClass__testMethods_block_copy_0` function and the `__TestClass__testMethods_block_dispose_0` function.

``` objc
static void __TestClass__testMethods_block_copy_0(struct __TestClass__testMethods_block_impl_0*dst, struct __TestClass__testMethods_block_impl_0*src) {
    _Block_object_assign((void*)&dst->array, (void*)src->array, 3/*BLOCK_FIELD_IS_OBJECT*/);
}  
static void __TestClass__testMethods_block_dispose_0(struct __TestClass__testMethods_block_impl_0*src) {
    _Block_object_dispose((void*)src->array, 3/*BLOCK_FIELD_IS_OBJECT*/);
}
```

* `_Block_object_assign` is equivalent to a retain operation — it assigns the object to the struct member variable of object type.  
* `_Block_object_dispose` is equivalent to a release operation.  

When are these two functions called?

| Function | When it's called |
| ------ | ------ |
| `__TestClass__testMethods_block_copy_0 ` | When copying from the stack to the heap | 
| `__TestClass__testMethods_block_dispose_0 ` | When the Block on the heap is discarded | 

##### When is a Block on the stack copied to the heap?

* When the block's copy function is called.  
* When the Block is returned as a function's return value.  
* When the Block is assigned to an id-type or Block-type member variable with the `__strong` modifier.  
* When the Block is passed to a Cocoa framework method that uses a usingBlock parameter, or to a GCD API.  

##### When is a Block discarded?

* When the Block on the heap is released and nobody holds the Block anymore, the dispose function is called.

That's the content about variables being captured by a block.

---

##### 4. When modifying `NSMutableArray` in a `block`, do you need to add `__block`?

* If you modify the stored contents of `NSMutableArray`, you don't need to add the `__block` modifier.
* If you modify the `NSMutableArray` object itself, you must add the `__block` modifier.

##### 5. How is memory managed?

In the Block constructor `__TestClass__testMethods_block_impl_0` above, the isa pointer points to &_NSConcreteStackBlock, which indicates that the current Block is located in the stack region.

| Block memory operation | Storage region/location |  Effect of the copy operation |
| :------: | :------: |  :------: |
| _NSConcreteGlobalBlock | The program's data region  |  Does nothing |   
| _NSConcreteStackBlock | Stack | Copies from the stack to the heap | 
| _NSConcreteMallocBlock| Heap | Increases the reference count | 

* Global Block: the struct instance of `_NSConcreteGlobalBlock` is set up in the program's data storage region, so it can be accessed by pointer from anywhere in the program. Its conditions:
	* When there's block syntax in a place that records global variables.
	* A block that captures no automatic variables.  
	
	> A global Block is produced as long as either of the above conditions is satisfied.  [Reference](https://juejin.im/post/6844903474312773646#heading-13)
* Stack Block: after `_NSConcreteStackBlock` is generated, if this Block isn't a global Block, then it's a stack Block, and its lifetime is within its enclosing variable scope. (In other words, its destruction depends on the enclosing variable scope.) Once the Block variable and `__block` variable are copied to the heap, they're no longer affected by the end of the variable scope, because they've become heap Blocks.  
* Heap Block: after `_NSConcreteMallocBlock` copies a stack block to the heap, the block struct's isa member variable becomes `_NSConcreteMallocBlock`.

##### 6. Can a block be modified with strong?

Under ARC, yes — because in the ARC environment, blocks can only exist in heap memory or global memory, so there's no stack-to-heap copy involved.

Under MRC, no — because there's a copy process. If you use strong when a copy is required, it'll crash. `strong` is a keyword introduced in ARC. Using retain is equivalent to ignoring the block's copy process.

##### 7. When solving circular references, why use `__strong` and `__weak`?

First, because when a block captures variables, self is passed in during the struct construction, creating a default reference relationship. So generally, the object being operated on is decorated with `__weak` outside the Block, and inside the Block, the object-type automatic variable is decorated with `__strong`. Then when the Block is copied from the stack to the heap, the object is held by the Block — but since we've added `__weak` to it, a give-and-take chain forms, which just happens to solve the impact the Block's delayed destruction would have on the outer object's lifecycle. Without doing this, it's easy to cause circular references.

##### 8. When does a block get copyed?

Under ARC, the compiler automatically copies blocks created on the stack to heap memory. But when a block is passed as a parameter to a method or function, the compiler does not perform the copy operation.

* When the block's copy function is called.  
* When the Block is returned as a function's return value.  
* When the Block is assigned to an id-type or Block-type member variable with the `__strong` modifier.  
* When the Block is passed to a Cocoa framework method that uses a usingBlock parameter, or to a GCD API.

##### 9. When a Block accesses an object-type auto variable, what's the difference between ARC and MRC?

Under ARC, the object is strongly referenced; under MRC, it isn't.

[See here for details](https://juejin.im/post/6844903474312773646)

### 7. Multithreading

In this post, we'll answer the multithreading-related questions from [Alibaba, ByteDance: A Set of Efficient iOS Interview Questions](https://mp.weixin.qq.com/s/bDnsaD__ZpdHIk3_So382w).

#### Multithreading

In this post, we'll answer the multithreading questions, mainly GCD:

* How many types of threads are there in iOS development? Compare them
* What queues does GCD have, and which queues are provided by default
* What method APIs does GCD have
* The relationship between the GCD main thread & the main queue
* How to achieve synchronization — name as many ways as you can
* The implementation principle of `dispatch_once`
* When does a deadlock occur
* What types of thread locks are there? Describe their functions and use cases
* The default value of `maxConcurrentOperationCount` in NSOperationQueue
* Pros and cons of NSTimer, CADisplayLink, and `dispatch_source_t`

##### 1. How Many Types of Threads Are There in iOS Development? Compare Them

| Thread Type | Comparison | Notes |
| :------| :------: | :------: |
| `pthread_t` | Multithreading framework from the cross-platform C standard library | Too low-level and troublesome to use; needs to be wrapped. |
| GCD (Grand Central Dispatch) | Apple's multithreading framework with dual-core CPU optimization released after iOS 5, with many low-level optimizations for A5 and later CPUs. Called in C function form, somewhat procedural; can't directly set the concurrency count, requires writing some code to achieve concurrency indirectly | Recommended |
| NSOperation & NSOperationQueue | More object-oriented; can set the concurrency count | A wrapper around GCD |

> Apple only recommends its low-level libraries to upper layers after years of practice without problems, e.g., Siri. So NSOperation is actually Apple's ver1.0 multithreading SDK — a wrapper around GCD and `pthread_t`.

##### 2. What Queues Does GCD Have, and Which Queues Are Provided by Default

* 1. Main thread serial queue
* 2. Global concurrent queue
* 3. Custom queues (you can set the `serial/concurrent` parameters `DISPATCH_QUEUE_SERIAL` and `DISPATCH_QUEUE_CONCURRENT` yourself)

I've put together a table below:

| Queue Type | Corresponding Function | Provided by System / Custom | Priority |
| :------| :------: | :------: | :------: |
| Main thread serial queue (mian) | `dispatch_get_main_queue()` | System |  |
| Global concurrent queue (global) | `dispatch_get_global_queue(DISPATCH_QUEUE_PRIORITY_DEFAULT, 0)` | System | Set via system parameters |
| Custom concurrent queue (Concurrent) | `dispatch_queue_create("com.sunyazhou.self.queue.concurrent", DISPATCH_QUEUE_CONCURRENT)` | Custom | |
| Custom serial queue (Serial) | `dispatch_queue_create("com.sunyazhou.self.queue.serial", DISPATCH_QUEUE_SERIAL)` | Custom |  |

In `dispatch_get_global_queue(DISPATCH_QUEUE_PRIORITY_DEFAULT, 0)`, the first parameter is the queue's priority. Here are the specifics of the priority QoS:

| GCD Global Queue Priority Macro | Corresponding Enum Value | Corresponding QoS |
| :------| :------: | :------ | 
| `DISPATCH_QUEUE_PRIORITY_HIGH` | 2 | `QOS_CLASS_USER_INITIATED` |
| `DISPATCH_QUEUE_PRIORITY_DEFAULT` | 0 | `QOS_CLASS_DEFAULT` |
| `DISPATCH_QUEUE_PRIORITY_LOW` | -2 | `QOS_CLASS_UTILITY` |
| `DISPATCH_QUEUE_PRIORITY_BACKGROUND` | `INT16_MIN` | `QOS_CLASS_BACKGROUND` |

> The second parameter, flag, of `dispatch_get_global_queue ` is just a reserved field from Apple; we usually pass 0 (you can try passing 1 — the queue creation should fail).

##### 3. What Method APIs Does GCD Have

* Queue-related APIs  

	``` objc
	dispatch_get_main_queue(void) //获取主线程队列
	dispatch_get_global_queue(intptr_t identifier, uintptr_t flags) //获取全局队列
	dispatch_queue_create(const char *_Nullable label,dispatch_queue_attr_t _Nullable attr) //创建自定义队列 (一般大家都用域名倒置来区分队列的唯一标识,苹果对标识符是否一致在iOS10后有优化请注意.)
	```
* Execution APIs

	``` objc
	dispatch_async(dispatch_queue_t queue, dispatch_block_t block) //在某队列开启异步线程 block{}花括号内的代码将在某队列异步运行
	dispatch_sync(dispatch_queue_t queue, DISPATCH_NOESCAPE dispatch_block_t block) //在某队列开启同步线程 block{}花括号内的代码将在某队列同步运行
	dispatch_after(dispatch_time_t when, dispatch_queue_t queue, dispatch_block_t block) //GCD定时器 多久后执行 block
	dispatch_once(dispatch_once_t *predicate, DISPATCH_NOESCAPE dispatch_block_t block) //单次操作 (单位时间内只允许一个线程进入操作系统的临界区,一般创建单利时使用)这个变量可以区分冷热启动.
	dispatch_apply(size_t iterations, dispatch_queue_t DISPATCH_APPLY_QUEUE_ARG_NULLABILITY queue, DISPATCH_NOESCAPE void (^block)(size_t)) //向队列中追加任务操作并等待处理执行结束.
	dispatch_barrier_async()  //将自己的任务插入到队列之后，不会等待自己的任务结束，它会继续把后面的任务插入到队列，然后等待自己的任务结束后才执行后面任务
	dispatch_barrier_sync()  //将自己的任务插入到队列的时候，需要等待自己的任务结束之后才会继续插入被写在它后面的任务，然后执行它们
	```
* Dispatch group APIs
	
	``` objc
	dispatch_group_create(void) //创建GCD 调度组
	dispatch_group_async(dispatch_group_t group, dispatch_queue_t queue,dispatch_block_t block) //调度组开启异步线程
	dispatch_group_enter() //调度组信号量 需要和leave成对出现.
	dispatch_group_leave() //调度组信号量 需要和enter成对出现.
	dispatch_group_notify() //调度组任务完成通知调用方 操作(一般都回到主线程)
	dispatch_group_wait() //整个调度组 阻塞操作.只等待不做结束处理
	```
* Semaphore APIs
	
	``` objc
	dispatch_semaphore_create(intptr_t value) //创建信号量 (可以理解为是线程锁)
	dispatch_semaphore_wait(dispatch_semaphore_t dsema, dispatch_time_t timeout) //信号-1
	dispatch_semaphore_signal(dispatch_semaphore_t dsema) //信号+1
	```
* Dispatch source APIs
	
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

##### 4. The Relationship Between the GCD Main Thread & the Main Queue

Tasks submitted to the main queue are executed on the main thread.

##### 5. How to Achieve Synchronization — Name as Many Ways as You Can

* `dispatch_sync(dispatch_queue_t queue, DISPATCH_NOESCAPE dispatch_block_t block)` — start a synchronous thread on a queue
* dispatch_barrier_sync() — synchronize with a barrier lock
* dispatch_group_create() + dispatch_group_wait()
* dispatch_apply() — jump the queue and append; synchronizes operations
* dispatch_semaphore_create() + dispatch_semaphore_wait() — semaphore lock
* When a serial NSOperationQueue has a concurrency count of 1, [NSOpertaion start] starts the task as a synchronous operation (NSOperationQueue.maxConcurrentOperationCount = 1)
* `pthread_mutex` — low-level lock function
* NSLock — the upper-layer application-level wrapper
* NSRecursiveLock — a recursive lock. This lock can be requested multiple times by the same thread without causing a deadlock. Mainly used in loops or recursive operations.
* NSConditionLock & NSCondition — condition locks
* @synchronized — synchronous operation; only allows one thread into the critical section per unit time
* dispatch_once() — only allows one thread into the critical section per unit time
...

##### 6. The Implementation Principle of `dispatch_once`

This question is both silly and profound. Because to explain every step clearly, you'd need to memorize all the code inside.

I think this question should be answered at the operating system level. The core of this question is determined by the state the OS returns: **within a unit of time, the operating system only allows one thread into the critical section, and the thread that enters the critical section gets marked.**

Back to the code, it looks like this:

``` sh
dispatch_once(dispatch_once_t *val, dispatch_block_t block)  
	|_____dispatch_once_f(val, block, _dispatch_Block_invoke(block))  
		|_______&l->dgo_once  // &l->dgo_once 地址中存储的值。显然若该值为DLOCK_ONCE_DONE，即为once已经执行过
```

`dgo_once` is a member variable of `dispatch_once_gate_s`:

``` objc
typedef struct dispatch_once_gate_s {
	union {
		dispatch_gate_s dgo_gate;
		uintptr_t dgo_once;
	};
} dispatch_once_gate_s, *dispatch_once_gate_t;
```

There's an inline function `static inline bool
_dispatch_once_gate_tryenter(dispatch_once_gate_t l)`.

This inline function returns the result of an atomic operation.

``` 
return os_atomic_cmpxchg(&l->dgo_once, DLOCK_ONCE_UNLOCKED,(uintptr_t)_dispatch_lock_value_for_self(), relaxed)
```

It's a compare-and-swap atomic operation. It compares whether the value of `&l->dgo_once` equals `DLOCK_ONCE_UNLOCKED`.

And that's how GCD implements the "execute once" API.

[The low-level implementation of dispatch_once](https://juejin.im/post/6844904143753052174)

##### 7. When Does a Deadlock Occur

Deadlocks are mainly caused by asymmetric thread information — a situation where A waits for B while B is also waiting for A.

``` objc
/// Execute this line of code on the main thread
dispatch_sync(dispatch_get_main_queue(), ^{
    NSLog(@"这里死锁了");
});
```

The main thread never finishes executing, so the synchronous task dispatched to the main thread is dead on arrival — it jams the main thread beyond rescue.

Other cases are all caused by resource contention or by calling lock functions without calling unlock — more common with async threads calling in sequence and waiting.

##### 8. What Types of Thread Locks Are There? Describe Their Functions and Use Cases

| Lock Type | Use Case | Notes |
| :------| :------: | :------ | 
| `pthread_mutex` | Mutex | `PTHREAD_MUTEX_NORMAL`,`#import <pthread.h>`|
| OSSpinLock | Spin lock | Unsafe; deprecated in iOS 10 |
| `os_unfair_lock ` | Mutex | Replaces OSSpinLock |
| `pthread_mutex`(recursive)  | Recursive lock | `PTHREAD_MUTEX_RECURSIVE`,`#import <pthread.h>`|
| `pthread_cond_t` | Condition variable | `#import <pthread.h>`|
| `pthread_rwlock ` | Read-write lock | Reads can re-enter; writes are mutually exclusive |
| @synchronized | Mutex | Poor performance, and can't lock objects whose memory address changes |
| NSLock | Mutex | Wraps `pthread_mutex` |
| NSRecursiveLock | Recursive lock | Wraps `pthread_mutex`(recursive)|
| NSCondition | Condition lock | Wraps `pthread_cond_t ` | 
| NSConditionLock | Condition lock | Can specify a concrete condition value; wraps `pthread_cond_t ` | 

##### 9. The Default Value of maxConcurrentOperationCount in NSOperationQueue

The default value is -1. The operating system sets this value based on the overall resource usage and overhead.

##### 10. Pros and Cons of `NSTimer`, `CADisplayLink`, and `dispatch_source_t`

| Timer Type | Advantages | Disadvantages |
| :------| :------: | :------ | 
| NSTimer  | Simple to use  | Depends on Runloop, specifically: unusable without a Runloop, NSRunLoopCommonModes, imprecise |
| CADisplayLink  | Fires based on the screen refresh rate — the most precise; best for UI refreshes | If screen refresh is affected, the events are affected too; the event interval can only be a multiple of the screen refresh duration; if the event takes longer than the trigger interval, several firings are skipped; can't be inherited |
| `dispatch_source_t` | Doesn't depend on Runloop | Depends on thread queues; troublesome to use; easy to crash if used improperly |

#### Section Summary

Today's post on multithreading is also a knowledge summary for an Objective-C developer. Most of the knowledge asked here relates to queues and threads. There's no advanced stuff, though — for example, how to stop a `dispatch_source_t ` timer, or why `dispatch_source` exists at all. In the next post, we'll cover view & image-related articles.

### 8. Views & Graphics

This post carries strong personal opinions; if reading it makes you uncomfortable, please close it right away. This article is only for my personal study notes. You're welcome to repost or share it within the scope of the license — please respect the copyright and keep the original link. Thank you for your understanding and cooperation. If you find this site helpful, you can subscribe via RSS. Thanks for your support!

In this post, we'll cover the views & graphics related questions from [Alibaba & ByteDance: An Efficient Set of iOS Interview Questions](https://mp.weixin.qq.com/s/bDnsaD__ZpdHIk3_So382w).

#### Views & Graphics Related

Here's the main question list:

1. How does AutoLayout work, and how is its performance
2. Differences between UIView &amp; CALayer
3. The event response chain
4. When drawrect &amp; layoutsubviews get called
5. How UI refreshing works
6. Differences between implicit and explicit animations
7. What is off-screen rendering
8. Differences between imageName & imageWithContentsOfFile
9. Will multiple identical images be loaded repeatedly
10. When are images decoded, and how to optimize
11. How to optimize image rendering
12. What happens if the GPU's refresh rate exceeds the iOS screen's 60Hz refresh rate, and how to fix it

##### 1. How does AutoLayout work, and how is its performance?

##### How AutoLayout works

> Origin
Most people assume Auto Layout is something Apple invented. Actually, no — as early as 1997, Alan Borning, Kim Marriott, Peter Stuckey and others published the paper "Solving Linear Arithmetic Constraints for User Interface Applications" ([paper link: http://constraints.cs.washington.edu/solvers/uist97.html](http://constraints.cs.washington.edu/solvers/uist97.html)), which proposed the Cassowary constraint-solving algorithm implementation for layout problems, and released the code on their [Cassowary website http://constraints.cs.washington.edu/cassowary/](http://constraints.cs.washington.edu/cassowary/). Later, more developers wrote Cassowary in various languages — for example, pybee's Python implementation at https://github.com/pybee/cassowary. Since its release, JavaScript, .NET, JAVA, Smalltalk, and C++ all have corresponding libraries. In 2011, Apple applied this algorithm in its own layout engine, grandly naming it Auto Layout.

The paper's download link is rather slow, so I downloaded a copy of the [Cassowary original paper — feel free to download](https://github.com/sunyazhou13/blogfiles/blob/main/Cassowary.pdf).

**The principle of AutoLayout is using the Cassowary algorithm to abstract layout problems into linear inequalities, decomposed into constraints between multiple positions**
Since it adds the process of computing view size frames, its performance is definitely not as fast as specifying Frame coordinates directly.

For detailed principles and advanced internals, please refer to teacher Dai Ming's article:
[Written by Dai Ming: Deep Analysis of Auto Layout and the new features in each iOS version](http://www.starming.com/2015/11/03/deeply-analyse-autolayout/)

##### How is its performance?

Below is the live performance comparison of automatic layout under iOS12 vs. iOS11 from [WWDC2018 High Performance Auto Layout](https://developer.apple.com/videos/play/wwdc2018/220/).

![Night view of the Notre-Dame Cathedral fire](/assets/images/20200922IOSInterviewQuestions/20200920UIViewGraphic_HighPerformanceAutoLayoutiOS11iOS12Compare.avif)

The experiments produced the chart conclusions below:

![High Performance Auto Layout Result](/assets/images/20200922IOSInterviewQuestions/20200920UIViewGraphic_HighPerformanceAutoLayoutResult.avif)

Before iOS12, the impact of view nesting depth on performance grew exponentially; after iOS12's optimization, the impact grows linearly, consuming little performance.

No matter how it's optimized, it still can't be as direct and performant as setting with CGRectFrame.

##### 2. Differences between UIView & CALayer

| Difference | UIView | CALayer |
| :------| :------: | :------: |
| Parent class | UIView:UIResponder:NSObject | CALayer:NSObject |
| Purpose | Can handle touch events | Doesn't handle user interaction, doesn't participate in response event delivery |
| Relationship | Has a CALayer member variable, eg: view.layer | Is a member variable of UIView |
| Division of labor | Handles interaction-layer events and wraps simple settings of various graphics | Renders graphics at a low level, supports animation |

##### 3. The event response chain

I've mentioned the following article more than once in earlier posts when discussing runloop. Highly recommended reading — most of my Kuaishou colleagues take this understanding as the standard:

[iOS Touch Event: The Whole Shebang](https://mp.weixin.qq.com/s/9rvSRt4kfpy7e87EJoaJOQ)

##### 4. When drawrect & layoutsubviews get called

`layoutSubviews:` (equivalent to the layoutSubviews() function) is called in the following situations:
 
1. init does not trigger layoutSubviews.
2. addSubview triggers layoutSubviews.
3. Setting a view's Frame triggers layoutSubviews (triggered when the frame changes).
4. Scrolling a UIScrollView triggers layoutSubviews.
5. Rotating the screen triggers the layoutSubviews event on the parent UIView.
6. Resizing a UIView also triggers the layoutSubviews event on the parent UIView.
7. Directly calling setLayoutSubviews.

`drawrect:` (the drawrect() function) is called in the following situations:

1. `drawrect:` is called after the UIViewController's `loadView:` and `ViewDidLoad:` methods.
2. After we call `[UIFont sizeToFit]`, the system automatically calls `drawRect:`
3. Setting a UIView's contentMode or Frame immediately triggers the system to call `drawRect:`
4. Directly calling `setNeedsDisplay` to set the flag, or `setNeedsDisplayInRect:`, triggers `drawRect:`

> Knowledge expansion: when we manipulate the drawRect method, we're actually operating on the backingStore region in memory that holds the view, for subsequent graphics rendering operations. If this is unclear, see [The rendering process of UIView](https://www.sunyazhou.com/2017/10/UIViewRendering/).

##### 5. How UI refreshing works

I'm not sure whether this question is asking about iOS's off-screen rendering process, so let me briefly answer that.

iOS's `MainRunloop` is a 60fps callback — that is, the screen is drawn once every 16.7ms (milliseconds), during which the following work must be completed:

* Creation of the view's buffer
* Drawing of the view's content (if drawRect is overridden)
* Receiving and processing system touch events

The UI graphics we see are actually the result of continuous cooperation between the CPU and GPU. After [the rendering process of UIView](https://www.sunyazhou.com/2017/10/UIViewRendering/), our UI continuously receives the events the system gives us.

Because the main thread's runloop keeps callback-ing, our UI gets the window for refreshing. Whether rendering or handling events, it's all the result of the runloop working non-stop. In earlier posts we learned that the main thread's runloop is started by default, because we respond to interaction.

I don't know whether my answer satisfies this question. If my answer is wrong, please leave a comment below to let me know, and I'll keep improving.

##### 6. Differences between implicit & explicit animations

Implicit animations always exist; to disable them, you must set a flag.
Explicit animations don't exist; to make one explicit, you have to enable it.

Just observe the result after the animation finishes executing.
For example: a simple UIView frame movement — if it moves from point A to point B, and upon completion returns to the original position, that's an implicit animation.

Core Animation is explicit animation, because it can animate layer properties directly and also override default layer behavior.

##### 7. Differences between imageName & imageWithContentsOfFile

| Difference | UIView | imageWithContentsOfFile |
| :------| :------: | :------: |
| Difference | Caches the image in memory | No caching |

##### 8. What is off-screen rendering

![Core Animation Pipeline](/assets/images/20200922IOSInterviewQuestions/20200920UIViewGraphic_CoreAnimationPipeline.avif)

[An In-Depth Study of iOS Off-Screen Rendering](https://zhuanlan.zhihu.com/p/72653360)

##### 9. Will multiple identical images be loaded repeatedly

No — the GPU has a pixel cache mask.

##### 10. When are images decoded, and how to optimize

Decoding happens when loading into memory: from UIImage -> CGImage -> CGImageSourceCreateWithData(data) to create an ImageSource and turn it into a bitmap. All this work is done by Core Animation while the image is loaded into memory, stored in the backingStore, and decoded before being sent to the GPU pipeline for processing.

##### How to optimize

Manually operate the image encoding APIs yourself —

the CGImageSource family. Based on sensible timing and use of operating system resources, tune out a library with small caching and fast loading.

See the open-source [PINRemoteImage](https://github.com/pinterest/PINRemoteImage) or [YYWebImage](https://github.com/ibireme/YYWebImage)

##### 11. How to optimize image rendering

You can start with shadows and corner radius. Also frame rate, battery, image aliasing, and the like.

[iOS Development — View Rendering and Performance Optimization](https://www.jianshu.com/p/748f9abafff8)

##### 12. What happens if the GPU's refresh rate exceeds the iOS screen's 60Hz refresh rate, and how to fix it

The phenomenon: graphics are sharp and scenes look realistic, but an Arm-chip GPU refreshing above 60Hz is guaranteed to be a huge battery drain. The phone heats up and throttles down; FPS drops — because low power/battery can't sustain a high GPU refresh rate.

The solution is to use Xcode's built-in tools to inspect the rendering process and see where it can be optimized.

#### Section Summary

I briefly answered some graphics-related questions — most are about iOS off-screen rendering. This area deserves your serious study; a lot of the material takes time to go through.

### 9. Performance Optimization

This article is strongly personal in tone. If you find it uncomfortable to read, please close it as soon as possible. This article is only a personal learning record. You are welcome to repost or share it within the scope of the license agreement, but please respect the copyright and keep the original link. Thank you for your understanding and cooperation. If you find this site helpful, you can subscribe via RSS. Thanks for your support!

In this article, we'll talk about the performance optimization related questions from [Alibaba & ByteDance: A Set of Efficient iOS Interview Questions](https://mp.weixin.qq.com/s/bDnsaD__ZpdHIk3_So382w).

#### Performance Optimization

Here are the main optimizations:

1. How to optimize startup, and how to monitor it
2. How to optimize lag, and how to monitor it
3. How to optimize battery consumption, and how to monitor it
4. How to optimize networking, and how to monitor it

First, optimization must be approached from multiple dimensions to yield significant gains.

Here I recommend carefully analyzing your own project and studying Dai Ming's article [How to Analyze iOS Startup Time Cost](https://ming1016.github.io/2019/12/07/how-to-analyze-startup-time-cost-in-ios/).

You must analyze and approach it from multiple dimensions.

The runtime initialization process is divided into:

* Loading class extensions
* Loading C++ static objects
* Calling +load functions
* Executing the main function
* Application initialization, until applicationDidFinishLaunchingWithOptions finishes executing
Initializing frame rendering, until viewDidAppear finishes executing, when the user can see and interact with the UI.

#### Section Summary

There are no standard answers for performance optimization, so I'm sharing an important article as a starting point and reference. As long as you achieve the intended optimization goals and keep the program stable, that's enough.


## Conclusion

This collection brings together nine posts on common iOS interview topics from Alibaba and ByteDance: three parts on runtime, NSNotification, Runloop and KVO, Block, multithreading, views and graphics, and performance optimization.

Each one is a question-and-answer style note around a single topic, mixing explanations of underlying mechanics with real code and diagrams. They felt scattered when published separately; grouped by topic here, they can be read straight through when reviewing, or jumped into when looking for a specific point. New interview topics can be added to the matching section later.
