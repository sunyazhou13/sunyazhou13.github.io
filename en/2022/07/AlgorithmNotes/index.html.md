---
layout: post
title: "Algorithm Notes Collection"
description: "A collection of algorithm and data structure problem solutions."
date: 2022-07-04 10:03 +0800
categories: [系统理论实践]
tags: [Algorithm, C++, Data Structure]
typora-root-url: ..
math: false
mermaid: false
redirect_from:
  - /en/2022/07/Reverselist/
  - /en/2022/07/Mergetwolists/
  - /en/2022/07/Cyclelinktable/
  - /en/2022/07/Binarytreeorder/
  - /en/2022/07/Binarytreelevelorder/
  - /en/2022/07/Zigzaglevelorder/
  - /en/2022/07/Commonancestor/
  - /en/2022/07/Threesum/
  - /en/2022/07/Longestsubstring/
  - /en/2022/07/Maxsubarray/
  - /en/2022/07/Kthlargest/
  - /en/2022/07/Twosum/
  - /en/2022/07/Mergesortarray/
  - /en/2022/07/Longestpalindrome/
  - /en/2022/07/Searchrotatearray/
---

![Algorithm site logo: Making Technology Work](/assets/images/20220701ReverseList/algorithm.avif)

## Linked List

### 1. Reverse Linked List

This article carries a strong personal tone. If you find it uncomfortable to read, please close it immediately. This article is intended only as a personal study record. You are welcome to repost or share it within the scope of the license—please respect the copyright and keep the original link. Thank you for your understanding and cooperation. If you find this site helpful, you can subscribe via RSS. Thanks for your support!

#### The Problem

Given the head node `head` of a singly linked list, reverse the linked list and return the reversed list.  
![Linked list reversal diagram: 1→2→3→4→5 reversed to 5→4→3→2→1](/assets/images/20220704AlgorithmNotes/ReverseList_1.avif)

``` sh
输入：head = [1,2,3,4,5]
输出：[5,4,3,2,1]
```

#### Answer

``` c++
//Definition for singly-linked list.
struct ListNode {
    int val;
    ListNode *next;
    ListNode() : val(0), next(nullptr) {}
    ListNode(int x) : val(x), next(nullptr) {}
    ListNode(int x, ListNode *next) : val(x), next(next) {}
};
 
class Solution {
public:
    ListNode* reverseList(ListNode* head) {
        ListNode *prev = nullptr;
        ListNode *curr = head;
        while (curr){
            ListNode *next = curr->next;
            curr->next = prev;
            prev = curr;
            curr = next;
        }
        return prev;
    }
};
```

[206. Reverse Linked List](https://leetcode-cn.com/problems/reverse-linked-list/)  
[Quoted from codetop](https://codetop.cc/home)

### 2. Merge Two Sorted Lists

This post carries strong personal opinions. If reading it makes you uncomfortable, please close it as soon as possible. This article is only for my personal study records; you are also welcome to repost or share it within the scope of the license. Please respect the copyright and keep the original link. Thank you for your understanding and cooperation. If you find this site helpful, you can subscribe via RSS. Thanks for your support!

#### As the Title Says

Merge two ascending-sorted linked lists into a new `ascending` linked list and return it. The new list is made by splicing together all the nodes of the two given lists.

##### Example 1

![mergelinklist](/assets/images/20220704AlgorithmNotes/MergeTwoLists_mergelinklist.avif)

``` sh
输入：l1 = [1,2,4], l2 = [1,3,4]
输出：[1,1,2,3,4,4]
```
##### Example 2

``` sh
输入：l1 = [], l2 = []
输出：[]
```
##### Example 3

``` sh
输入：l1 = [], l2 = [0]
输出：[0]
```

#### Answer

``` c++
struct ListNode {
    int val;
    ListNode *next;
    ListNode() : val(0), next(nullptr) {}
    ListNode(int x) : val(x), next(nullptr) {}
    ListNode(int x, ListNode *next) : val(x), next(next) {}
};
 
class Solution {
public:
    ListNode* mergeTwoLists(ListNode* list1, ListNode* list2) {
        if (list1 == nullptr) {
            return list2;
        } else if (list2 == nullptr) {
            return list1;
        } else if (list1->val < list2->val) {
            list1->next = mergeTwoLists(list1->next, list2);
            return list1;
        } else {
            list2->next = mergeTwoLists(list2->next, list1);
            return list2;
        }
    }
};
```

[21. Merge Two Sorted Lists](https://leetcode.cn/problems/merge-two-sorted-lists/)  
[Quoted from codetop](https://codetop.cc/home)

### 3. Linked List Cycle

#### Problem Statement

Given the head of a linked list `head`, determine whether the linked list has a cycle in it.

If there is a node in the linked list that can be reached again by continuously following the `next` pointer, then the linked list has a cycle. To represent a cycle in the given linked list, the judge system internally uses the integer `pos` to denote the position (0-indexed) in the linked list where the tail connects to.

> Note: `pos` is not passed as a parameter. It is only used to identify the actual situation of the linked list.

Return `true` if there is a cycle in the linked list. Otherwise, return `false`.

##### Example 1

![Circular linked list diagram: 3→2→0→-4 pointing back to 2](/assets/images/20220704AlgorithmNotes/CycleLinkTable_1.avif)

``` sh 
输入：head = [3,2,0,-4], pos = 1
输出：true
解释：链表中有一个环，其尾部连接到第二个节点。
```

##### Example 2

![Two-node circular linked list diagram: 1→2 pointing back to 1](/assets/images/20220704AlgorithmNotes/CycleLinkTable_2.avif)

``` sh 
输入：head = [1,2], pos = 0
输出：true
解释：链表中有一个环，其尾部连接到第一个节点。
```

##### Example 3

![Single-node self-looping linked list diagram: node 1 pointing to itself](/assets/images/20220704AlgorithmNotes/CycleLinkTable_3.avif)

``` sh 
输入：head = [1], pos = -1
输出：false
解释：链表中没有环。
```

#### Implementation

``` c++
struct ListNode {
    int val;
    ListNode *next;
    ListNode(int x) : val(x), next(NULL) {}
};

class Solution {
public:
    bool hasCycle(ListNode *head) {
        unordered_set<ListNode *> seen;
        while (head != nullptr) {
            if (seen.count(head)){
                return true;
            } 
            seen.insert(head);
            head = head->next;
        }
        return false;
    }
};
```

[141. Linked List Cycle](https://leetcode.cn/problems/linked-list-cycle/)  
[Source: codetop](https://codetop.cc/home)

## Binary Tree

### 4. Binary Tree Preorder, Inorder and Postorder Traversal

This article has a strong personal flavor; if it makes you uncomfortable, please close it right away. This article is only for personal study notes. You're welcome to repost or share it within the scope of the license agreement, but please respect the copyright and keep the original link. Thank you for your understanding and cooperation. If you find this site helpful, you can subscribe via RSS. Thanks for the support!

#### As the title says

Given the root node `root` of a binary tree, return its `preorder`, `inorder`, and `postorder` traversals.

##### Example 1

![Chain-shaped binary tree diagram with three nodes 1-2-3](/assets/images/20220704AlgorithmNotes/BinaryTreeOrder_1.avif)

``` sh 
输入：root = [1,null,2,3]
输出：[1,2,3]
```

##### Example 2

``` sh 
输入：root = []
输出：[]
```

##### Example 3

``` sh 
输入：root = [1]
输出：[1]
```

#### Implementation Code

``` c++
struct TreeNode {
    int val;
    TreeNode *left;
    TreeNode *right;
    TreeNode() : val(0), left(nullptr), right(nullptr) {}
    TreeNode(int x) : val(x), left(nullptr), right(nullptr) {}
    TreeNode(int x, TreeNode *left, TreeNode *right) : val(x), left(left), right(right) {}
};

class Solution {
public:
    void inorder(TreeNode *root, vector<int> &res) {
        if (!root) {return;}
        
        //Preorder
        res.push_back(root->val);
        preorder(root->left,res);
        preorder(root->right,res);

        //Inorder
        inorder(root->left, res);
        res.push_back(root->val);
        inorder(root->right,res);

        //Postorder
        postorder(root->left, res);
        postorder(root->right, res);
        res.push_back(root->val);
    }

    vector<int> inorderTraversal(TreeNode* root) {
        vector <int> ans;
        inorder(root, ans);
        return ans;
    }
};
```

[144. Binary Tree Preorder Traversal](https://leetcode.cn/problems/binary-tree-preorder-traversal/)  
[94. Binary Tree Inorder Traversal](https://leetcode.cn/problems/binary-tree-inorder-traversal/)  
[145. Binary Tree Postorder Traversal](https://leetcode.cn/problems/binary-tree-postorder-traversal/)  
[Quoted from codetop](https://codetop.cc/home)

### 5. Binary Tree Level Order Traversal

This article contains strong personal opinions. If you find it uncomfortable to read, please close it immediately. This article is for personal learning records only. You are welcome to reproduce or share it within the scope of the license agreement. Please respect copyright and keep the original link. Thank you for your understanding and cooperation. If you find this site helpful, you can subscribe via RSS. Thank you for your support!

#### Problem

Given the root node `root` of a binary tree, return its `level order traversal` (i.e., visit all nodes level by level, from left to right).

##### Example 1

![Binary tree level-order traversal diagram with nodes 3, 9, 20, 15, 7](/assets/images/20220704AlgorithmNotes/BinaryTreeLevelOrder_1.avif)

``` sh 
输入：root = [3,9,20,null,null,15,7]
输出：[[3],[9,20],[15,7]]

```

##### Example 2

``` sh 
输入：root = [1]
输出：[[1]]
```

##### Example 3

``` sh 
输入：root = []
输出：[]
```

#### Implementation Code

``` c++
struct TreeNode {
    int val;
    TreeNode *left;
    TreeNode *right;
    TreeNode() : val(0), left(nullptr), right(nullptr) {}
    TreeNode(int x) : val(x), left(nullptr), right(nullptr) {}
    TreeNode(int x, TreeNode *left, TreeNode *right) : val(x), left(left), right(right) {}
};
  
class Solution {
public:
    vector<vector<int>> levelOrder(TreeNode* root) {
        vector<vector<int>> ret;
        if(root == nullptr) { return ret; }
        queue <TreeNode *> q;
        q.push(root);
        while(!q.empty()) {
            int levelSize = q.size();
            ret.push_back(vector<int>());
            for (int i = 1; i <= levelSize; ++i) {
                auto node = q.front();
                q.pop();
                ret.back().push_back(node->val);
                if (node->left) {
                    q.push(node->left);
                }
                if (node->right) {
                    q.push(node->right);
                }
            }
        }
        return ret;
    }
};
```

[102. Binary Tree Level Order Traversal](https://leetcode.cn/problems/binary-tree-level-order-traversal/)  
[Quoted from codetop](https://codetop.cc/home)

### 6. Binary Tree Zigzag Level Order Traversal

This article carries strong personal sentiments. If you find it uncomfortable to read, please close it. This article is for personal learning records only. You're welcome to repost or share it within the scope of the license — please respect the copyright and keep the original link. Thank you for your understanding and cooperation. If you find this site helpful, you can subscribe via RSS. Thanks for your support!

#### The Problem

Given the root of a binary tree `root`, return the `zigzag level order traversal` of its node values. (i.e., first left to right, then right to left for the next level, alternating between levels).

##### Example 1

![Zigzag level-order traversal diagram of a binary tree with nodes 3, 9, 20, 15, 7](/assets/images/20220704AlgorithmNotes/ZigzagLeveOrder_1.avif)

``` sh 
输入：root = [3,9,20,null,null,15,7]
输出：[[3],[20,9],[15,7]]
```

##### Example 2

``` sh 
输入：root = [1]
输出：[[1]]
```

##### Example 3

``` sh 
输入：root = []
输出：[]
```

#### Implementation

``` c++
struct TreeNode {
    int val;
    TreeNode *left;
    TreeNode *right;
    TreeNode() : val(0), left(nullptr), right(nullptr) {}
    TreeNode(int x) : val(x), left(nullptr), right(nullptr) {}
    TreeNode(int x, TreeNode *left, TreeNode *right) : val(x), left(left), right(right) {}
};

class Solution {
public:
    vector<vector<int>> zigzagLevelOrder(TreeNode* root) {
        vector<vector<int>> ans;
        if (root == nullptr) { return ans; }
        queue<TreeNode *> nodeQueue;
        nodeQueue.push(root);
        bool isOrderLeft = true;
        while(!nodeQueue.empty()) {
            deque<int> levelList;
            int n = nodeQueue.size();
            for (int i = 0; i < n; i++) {
                auto node = nodeQueue.front();
                nodeQueue.pop();
                if (isOrderLeft) {
                    levelList.push_back(node->val);
                } else {
                    levelList.push_front(node->val);
                }
                if (node->left) {
                    nodeQueue.push(node->left);
                }
                if (node->right) {
                    nodeQueue.push(node->right);
                }
            }
            ans.emplace_back(vector<int>{levelList.begin(),levelList.end()});
            isOrderLeft = !isOrderLeft;
        }
        return ans;
    }
};
```

[103. Binary Tree Zigzag Level Order Traversal](https://leetcode.cn/problems/binary-tree-zigzag-level-order-traversal/)  
[Quoted from codetop](https://codetop.cc/home)

### 7. Lowest Common Ancestor of a Binary Tree

This post carries strong personal opinions; if reading it makes you uncomfortable, please close it right away. This article is only for my personal study notes. You're welcome to repost or share it within the scope of the license — please respect the copyright and keep the original link. Thank you for your understanding and cooperation. If you find this site helpful, you can subscribe via RSS. Thanks for your support!

#### The Problem

Given a binary tree, find the lowest common ancestor (LCA) of two given nodes in the tree.

Per [Baidu Baike](https://baike.baidu.com/item/%E6%9C%80%E8%BF%91%E5%85%AC%E5%85%B1%E7%A5%96%E5%85%88/8918834?fr=aladdin), the definition of the lowest common ancestor is: "For two nodes p and q of a rooted tree T, the LCA is defined as a node x such that x is an ancestor of both p and q and x has the greatest depth possible (`a node can be an ancestor of itself`)."

##### Example 1

![Binary tree diagram for lowest common ancestor with root 3 and left/right subtrees](/assets/images/20220704AlgorithmNotes/CommonAncestor_1.avif)

``` sh 
输入：root = [3,5,1,6,2,0,8,null,null,7,4], p = 5, q = 1
输出：3
解释：节点 5 和节点 1 的最近公共祖先是节点 3 。

```

##### Example 2

![Binary tree diagram for lowest common ancestor with root 3](/assets/images/20220704AlgorithmNotes/CommonAncestor_2.avif)

``` sh 
输入：root = [3,5,1,6,2,0,8,null,null,7,4], p = 5, q = 4
输出：5
解释：节点 5 和节点 4 的最近公共祖先是节点 5 。因为根据定义最近公共祖先节点可以为节点本身。

```

##### Example 3

``` sh 
输入：root = [1,2], p = 1, q = 2
输出：1
```

#### Implementation

``` c++

struct TreeNode {
    int val;
    TreeNode *left;
    TreeNode *right;
    TreeNode(int x) : val(x), left(NULL), right(NULL) {}
};
 
class Solution {
public:
    unordered_map<int, TreeNode *> father;
    unordered_map<int, bool> vis; //周游过的

    void dfs(TreeNode *root) {
        if (root->left != nullptr) {
            father[root->left->val] = root;
            dfs(root->left);
        }
        if (root->right != nullptr) {
            father[root->right->val] = root;
            dfs(root->right);
        }
    }

    TreeNode* lowestCommonAncestor(TreeNode* root, TreeNode* p, TreeNode* q) {
        father[root->val] = nullptr;
        dfs(root);
        while (p != nullptr) {
            vis[p->val] = true;
            p = father[p->val];
        }
        while (q != nullptr) {
            if (vis[q->val]) {
                return q;
            }
            q = father[q->val];
        }
        return nullptr;
    }
};
```

[236. Lowest Common Ancestor of a Binary Tree](https://leetcode.cn/problems/lowest-common-ancestor-of-a-binary-tree/)  
[Quoted from codetop](https://codetop.cc/home)

## Array and String

### 8. 3Sum

This article is strongly personal in tone. If you find it uncomfortable to read, please close it as soon as possible. This article is only a personal learning record. You are welcome to repost or share it within the scope of the license agreement, but please respect the copyright and keep the original link. Thank you for your understanding and cooperation. If you find this site helpful, you can subscribe via RSS. Thanks for your support!

#### The Problem

Given an array `nums` of `n` integers, determine whether there are three elements `a`, `b`, `c` in `nums` such that `a + b + c = 0`. Find all unique triplets that sum to `0`.

> Note: The solution set must not contain duplicate triplets.

##### Example 1

``` sh 
输入：nums = [-1,0,1,2,-1,-4]
输出：[[-1,-1,2],[-1,0,1]]
```

##### Example 2

``` sh 
输入：nums = []
输出：[]
```

##### Example 3

``` sh 
输入：nums = [0]
输出：[]
```

#### Answer

``` c++
class Solution {
public:
    vector<vector<int>> threeSum(vector<int>& nums) {
        int n = nums.size();
        sort(nums.begin(),nums.end());
        vector<vector<int>> ans;
        for (int first = 0; first < n; ++first) {
            //check
            if (first > 0 && nums[first] == nums[first - 1]) {
                continue;
            }
            int third = n -1;
            int target = -nums[first];
            for (int second = first + 1; second < n; ++second) {
                if (second > first + 1 && nums[second] == nums[second - 1]) {
                    continue;
                }
                while (second < third && nums[second] + nums[third] > target) {
                    --third;
                }

                if (second == third) {
                    break;
                }
                if (nums[second] + nums[third] == target) {
                    ans.push_back({nums[first],nums[second],nums[third]});
                }
            }
        }
        return ans;
    }
};
```

[15. 3Sum](https://leetcode.cn/problems/3sum/)  
[Quoted from codetop](https://codetop.cc/home)

### 9. Longest Substring Without Repeating Characters

This post carries strong personal opinions; if reading it makes you uncomfortable, please close it right away. This article is only for my personal study notes. You're welcome to repost or share it within the scope of the license — please respect the copyright and keep the original link. Thank you for your understanding and cooperation. If you find this site helpful, you can subscribe via RSS. Thanks for your support!

#### The Problem

Given a string `s`, find the length of the longest substring without repeating characters.

##### Example 1

``` sh
输入: s = "abcabcbb"
输出: 3 
解释: 因为无重复字符的最长子串是 "abc"，所以其长度为 3。
```

##### Example 2

``` sh
输入: s = "bbbbb"
输出: 1
解释: 因为无重复字符的最长子串是 "b"，所以其长度为 1。
```

##### Example 3

``` sh
输入: s = "pwwkew"
输出: 3
解释: 因为无重复字符的最长子串是 "wke"，所以其长度为 3。
     请注意，你的答案必须是 子串 的长度，"pwke" 是一个子序列，不是子串。

```

#### Answer

``` c++
class Solution {
public:
    int lengthOfLongestSubstring(string s) {
        unordered_set<char> charSets;//哈希集合，记录每个字符是否出现过
        int n = s.size();
        int rk = -1, ans = 0;//右指针，初始值为 -1，相当于我们在字符串的左边界的左侧，还没有开始移动
        for (int i = 0; i < n; ++i) {//枚举左指针的位置，初始值隐性地表示为 -1
            if (i != 0) {
                charSets.erase(s[i-1]);// 左指针向右移动一格，移除一个字符
            }
            while (rk + 1 < n && !charSets.count(s[rk +1 ])) {
                charSets.insert(s[rk + 1]);// 不断地移动右指针
                ++rk;
            }
            ans = max(ans, rk - i + 1);// 第 i 到 rk 个字符是一个极长的无重复字符子串
        }
        return ans;
    }
};
```

[3. Longest Substring Without Repeating Characters](https://leetcode.cn/problems/longest-substring-without-repeating-characters/)  
[Quoted from codetop](https://codetop.cc/home)

### 10. Maximum Subarray

This post carries strong personal sentiment; if you feel uncomfortable reading it, please close it as soon as possible. This post is only a personal learning record. Reposting or sharing within the license terms is welcome; please respect copyright and keep the original link. Thank you for your understanding and cooperation. If you find this site helpful, you can subscribe via RSS. Thanks for your support!

#### The Problem

Given an integer array `nums`, find the contiguous subarray (containing at least one number) which has the largest sum and return its sum.

A `subarray` is a contiguous part of an array.

##### Example 1

``` sh
Input: nums = [-2,1,-3,4,-1,2,1,-5,4]
Output: 6
Explanation: The contiguous subarray [4,-1,2,1] has the largest sum, which is 6.
```

##### Example 2

``` sh
Input: nums = [1]
Output: 1
```

##### Example 3

``` sh
Input: nums = [5,4,-1,7,8]
Output: 23
```

#### Answer

``` c++
class Solution {
public:
    int maxSubArray(vector<int>& nums) {
        int pre = 0, maxAns = nums[0];
        for (const auto &x: nums) {
            pre = max( pre + x, x);
            maxAns = max(maxAns,pre);
        }
        return maxAns;
    }
};
```

[53. Maximum Subarray](https://leetcode.cn/problems/maximum-subarray/)  
[Reference from codetop](https://codetop.cc/home)

### 11. Kth Largest Element in an Array

This post carries strong personal sentiment; if you feel uncomfortable reading it, please close it as soon as possible. This post is only a personal learning record. Reposting or sharing within the license terms is welcome; please respect copyright and keep the original link. Thank you for your understanding and cooperation. If you find this site helpful, you can subscribe via RSS. Thanks for your support!

#### The Problem

Given an integer array `nums` and an integer `k`, return the `k`th largest element in the array.

Note that you need to find the `k`th largest element in the sorted order, not the `k`th distinct element.

##### Example 1

``` sh
Input: [3,2,1,5,6,4] and k = 2
Output: 5
```

##### Example 2

``` sh
Input: [3,2,3,1,2,4,5,5,6] and k = 4
Output: 4
```

#### Answer

``` c++
class Solution {
public:
   void maxHeapify(vector<int> &nums, int i, int heapsize) {
        int left = i * 2+1, right = i * 2+2, largest = i;
        if (left < heapsize && nums[left] > nums[largest]) {
            largest = left;
        }
        if (right < heapsize && nums[right] > nums[largest]) {
            largest = right;
        }
        if (largest != i) {
            swap(nums[i], nums[largest]);
            maxHeapify(nums, largest, heapsize);
        }
    }

    void buildMaxHeap(vector<int> &nums, int heapsize){
        for (int i = heapsize/2; i >= 0; --i) {
            maxHeapify(nums, i , heapsize);
        }
    }

    //Heapify
    int findKthLargest(vector<int> nums, int k){
        int heapsize = nums.size();
        buildMaxHeap(nums, heapsize);
        for (int i = nums.size() - 1; i >= nums.size() - k + 1; --i) {
            swap(nums[0],nums[i]);
            --heapsize;
            maxHeapify(nums, 0, heapsize);
        }
        return nums[0];
    }
};
```

[215. Kth Largest Element in an Array](https://leetcode.cn/problems/kth-largest-element-in-an-array/)  
[Reference from codetop](https://codetop.cc/home)

### 12. Two Sum

#### Problem Statement

Given an array of integers `nums` and an integer target value `target`, find the `two` integers in the array whose `sum equals the target value` `target`, and return their array indices.

You may assume that each input would have exactly one solution. However, the same element in the array may not appear twice in the answer.

You may return the answer in any order.

##### Example 1

``` sh 
输入：nums = [2,7,11,15], target = 9
输出：[0,1]
解释：因为 nums[0] + nums[1] == 9 ，返回 [0, 1] 。

```

##### Example 2

``` sh 
输入：nums = [3,2,4], target = 6
输出：[1,2]
```

##### Example 3

``` sh 
输入：nums = [3,3], target = 6
输出：[0,1]
```

#### Answer

``` c++
class Solution {
public:
    vector<int> twoSum(vector<int>& nums, int target) {
        int n = nums.size();
        for (int i = 0; i < n; ++i) {
            for (int j = i+1; j < n; ++j) {
                if (nums[i] + nums[j] == target) {
                    return {i,j};
                }
            }
        }
        return {};
    }
};
```

[1. Two Sum](https://leetcode.cn/problems/two-sum/)  
[Source: codetop](https://codetop.cc/home)

### 13. Merge Sorted Array

This post carries a strong personal flavor — if it makes you uncomfortable, please close it quickly. This article is only for personal study notes, but you're welcome to repost or share it within the scope of the license agreement. Please respect the copyright and keep the original link. Thank you for your understanding and cooperation. If you find this site helpful, you can subscribe via RSS. Thanks for your support!

#### The Problem

You are given two integer arrays `nums1` and `nums2`, sorted in `non-decreasing order`, and two integers `m` and `n`, representing the number of elements in `nums1` and `nums2` respectively.

`Merge` `nums2` into `nums1` so that the merged array is also sorted in `non-decreasing order`.

> Note: the merged array should not be returned by the function, but instead be stored in the array `nums1`. To accommodate this, `nums1` has an initial length of `m + n`, where the first `m` elements denote the elements that should be merged, and the last `n` elements are set to `0` and should be ignored. `nums2` has a length of `n`.

##### Example 1

``` sh 
输入：nums1 = [1,2,3,0,0,0], m = 3, nums2 = [2,5,6], n = 3
输出：[1,2,2,3,5,6]
解释：需要合并 [1,2,3] 和 [2,5,6] 。
合并结果是 [1,2,2,3,5,6] ，其中斜体加粗标注的为 nums1 中的元素。

```

##### Example 2

``` sh 
输入：nums1 = [1], m = 1, nums2 = [], n = 0
输出：[1]
解释：需要合并 [1] 和 [] 。
合并结果是 [1] 。
```

##### Example 3

``` sh 
输入：nums1 = [0], m = 0, nums2 = [1], n = 1
输出：[1]
解释：需要合并的数组是 [] 和 [1] 。
合并结果是 [1] 。
注意，因为 m = 0 ，所以 nums1 中没有元素。nums1 中仅存的 0 仅仅是为了确保合并结果可以顺利存放到 nums1 中.
```

#### Implementation

``` c++
class Solution {
public:
    void merge(vector<int>& nums1, int m, vector<int>& nums2, int n) {
        for (int i = 0; i != n; ++i) {
            nums1[m + i] = nums2[i];
        }
        sort(nums1.begin(),nums1.end());
    }
};
```

[88. Merge Sorted Array](https://leetcode.cn/problems/merge-sorted-array/)  
[From codetop](https://codetop.cc/home)

### 14. Longest Palindromic Substring

This post carries a strong personal tone. If you find it uncomfortable to read, please close it as soon as possible. This article is only for my personal learning notes. You're welcome to repost or share it within the scope of the license, but please respect the copyright and keep the original link. Thank you for your understanding and cooperation. If you find this site helpful, you can subscribe via RSS. Thanks for your support!

#### The Problem

Given a string `s`, find the longest palindromic substring in `s`.

##### Example 1

``` sh 
输入：s = "babad"
输出："bab"
解释："aba" 同样是符合题意的答案。
```

##### Example 2

``` sh 
输入：s = "cbbd"
输出："bb"
```

#### Implementation

``` c++
// Center expansion algorithm
class Solution {
public:
    pair<int, int> expandAroundCenter(const string& s, int left, int right) {
        while (left >= 0 && right < s.size() && s[left] == s[right]) {
            --left;
            ++right;
        }
        return {left + 1, right - 1};
    }

    string longestPalindrome(string s) {
        int start = 0, end = 0;
        for (int i = 0; i < s.size(); ++i) {
            auto [left1, right1] = expandAroundCenter(s, i, i);
            auto [left2, right2] = expandAroundCenter(s, i, i + 1);
            if (right1 - left1 > end - start) {
                start = left1;
                end = right1;
            }
            if (right2 - left2 > end - start) {
                start = left2;
                end = right2;
            }
        }
        return s.substr(start, end - start + 1);
    }
};
```

[5. Longest Palindromic Substring](https://leetcode.cn/problems/longest-palindromic-substring/)  
[Referenced from CodeTop](https://codetop.cc/home)

### 15. Search in Rotated Sorted Array

This article carries a strong personal tone. If you find it uncomfortable to read, please close it immediately. This article is intended only as a personal study record. You are welcome to repost or share it within the scope of the license—please respect the copyright and keep the original link. Thank you for your understanding and cooperation. If you find this site helpful, you can subscribe via RSS. Thanks for your support!

#### The Problem

The integer array `nums` is sorted in ascending order, with all values being distinct.

Before being passed to the function, `nums` was rotated at an unknown pivot index `k` (`0 <= k < nums.length`) such that the array becomes `[nums[k], nums[k+1], ..., nums[n-1], nums[0], nums[1], ..., nums[k-1]]` (0-indexed). For example, `[0,1,2,4,5,6,7]` rotated at index `3` might become `[4,5,6,7,0,1,2]`.

Given the rotated array `nums` and an integer `target`, return the index of `target` if it exists in `nums`, otherwise return `-1`.

You must design an algorithm with `O(log n)` time complexity to solve this problem.

##### Example 1

``` sh 
输入：nums = [4,5,6,7,0,1,2], target = 0
输出：4

```

##### Example 2

``` sh 
输入：nums = [4,5,6,7,0,1,2], target = 3
输出：-1
```

##### Example 3

``` sh 
输入：nums = [1], target = 0
输出：-1
```

#### Answer

``` c++
class Solution {
public:
    int search(vector<int>& nums, int target) {
        int n = (int)nums.size();
        if (!n) { return -1; }
        if (n == 1) {
            return nums[0] == target? 0 : -1;
        }
        int left = 0, right = n -1;
        while (left <= right) {
            int mid = (right + left) /2;
            if (nums[mid] == target) {
                return mid;
            }
            if (nums[0] <= nums[mid]) {
                if (nums[0] <= target && target < nums[mid]) {
                    right = mid -1;
                } else {
                    left = mid + 1;
                }
            } else {
                if (nums[mid] < target && target <= nums[n-1]) {
                    left = mid +1;
                } else {
                    right = mid -1;
                }
            }
        }
        return -1;
    }
};
```

[33. Search in Rotated Sorted Array](https://leetcode.cn/problems/search-in-rotated-sorted-array/)  
[Quoted from codetop](https://codetop.cc/home)

## Conclusion

This collection brings together 15 previously scattered solutions on linked lists, binary trees, arrays and strings: reversing and merging linked lists, cycle detection, four kinds of tree traversal and lowest common ancestor, 3Sum, Two Sum, longest substring and palindromic substring, kth largest element, maximum subarray, and searching a rotated array.

Most are approach notes and C++ implementations jotted down while working through LeetCode problems. Grouped by data structure, they are easier to revisit than when spread across separate posts. Each problem keeps a link to the original question, and new solutions can be added to the matching section later.
