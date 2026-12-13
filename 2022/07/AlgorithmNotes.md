---
layout: post
title: 算法笔记合集
description: "算法与数据结构题解笔记合集。"
date: 2022-07-04 10:03 +0800
categories: [系统理论实践]
tags: [Algorithm, C++, 数据结构]
typora-root-url: ..
math: false
mermaid: false
redirect_from:
  - /2022/07/Reverselist/
  - /2022/07/Mergetwolists/
  - /2022/07/Cyclelinktable/
  - /2022/07/Binarytreeorder/
  - /2022/07/Binarytreelevelorder/
  - /2022/07/Zigzaglevelorder/
  - /2022/07/Commonancestor/
  - /2022/07/Threesum/
  - /2022/07/Longestsubstring/
  - /2022/07/Maxsubarray/
  - /2022/07/Kthlargest/
  - /2022/07/Twosum/
  - /2022/07/Mergesortarray/
  - /2022/07/Longestpalindrome/
  - /2022/07/Searchrotatearray/
---

![Algorithm 站点 logo：Making Technology Work](/assets/images/20220701ReverseList/algorithm.avif)

## 链表

### 1. 反转链表

#### 如题

给你单链表的头节点`head`，请你反转链表，并返回反转后的链表。  
![链表反转示意图：1→2→3→4→5 反转为 5→4→3→2→1](/assets/images/20220704AlgorithmNotes/ReverseList_1.avif)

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

[206. 反转链表](https://leetcode-cn.com/problems/reverse-linked-list/)  
[引用自codetop](https://codetop.cc/home)

### 2. 合并两个有序链表

#### 如题

将两个升序链表合并为一个新的`升序`链表并返回。新链表是通过拼接给定的两个链表的所有节点组成的。 

##### 示例1

![mergelinklist](/assets/images/20220704AlgorithmNotes/MergeTwoLists_mergelinklist.avif)

``` sh
输入：l1 = [1,2,4], l2 = [1,3,4]
输出：[1,1,2,3,4,4]
```
##### 示例2

``` sh
输入：l1 = [], l2 = []
输出：[]
```
##### 示例3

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

[21. 合并两个有序链表](https://leetcode.cn/problems/merge-two-sorted-lists/)  
[引用自codetop](https://codetop.cc/home)

### 3. 环形链表

#### 如题

给你一个链表的头节点`head`，判断链表中是否有环。

如果链表中有某个节点，可以通过连续跟踪`next`指针再次到达，则链表中存在环。 为了表示给定链表中的环，评测系统内部使用整数`pos`来表示链表尾连接到链表中的位置（索引从 0 开始）.

> 注意：`pos`不作为参数进行传递 。仅仅是为了标识链表的实际情况。

如果链表中存在环 ，则返回`true`。 否则，返回`false`。

##### 示例1

![环形链表示意图：3→2→0→-4 指回 2 形成环](/assets/images/20220704AlgorithmNotes/CycleLinkTable_1.avif)

``` sh 
输入：head = [3,2,0,-4], pos = 1
输出：true
解释：链表中有一个环，其尾部连接到第二个节点。
```

##### 示例2

![两节点环形链表示意图：1→2 指回 1](/assets/images/20220704AlgorithmNotes/CycleLinkTable_2.avif)

``` sh 
输入：head = [1,2], pos = 0
输出：true
解释：链表中有一个环，其尾部连接到第一个节点。
```

##### 示例3

![单节点自环链表示意图：节点 1 指回自己](/assets/images/20220704AlgorithmNotes/CycleLinkTable_3.avif)

``` sh 
输入：head = [1], pos = -1
输出：false
解释：链表中没有环。
```

#### 实现代码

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

[141. 环形链表](https://leetcode.cn/problems/linked-list-cycle/)  
[引用自codetop](https://codetop.cc/home)

## 二叉树

### 4. 二叉树的前、中、后序遍历

#### 如题

给定一个二叉树的根节点`root`，返回 它的`前序`、`中序`、`后序`遍历 。

##### 示例1

![三个节点 1-2-3 连成的链状二叉树示意图](/assets/images/20220704AlgorithmNotes/BinaryTreeOrder_1.avif)

``` sh 
输入：root = [1,null,2,3]
输出：[1,2,3]
```

##### 示例2

``` sh 
输入：root = []
输出：[]
```

##### 示例3

``` sh 
输入：root = [1]
输出：[1]
```

#### 实现代码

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
        
        //前序
        res.push_back(root->val);
        preorder(root->left,res);
        preorder(root->right,res);

        //中序
        inorder(root->left, res);
        res.push_back(root->val);
        inorder(root->right,res);

        //后序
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

[144. 二叉树的前序遍历](https://leetcode.cn/problems/binary-tree-preorder-traversal/)  
[94. 二叉树的中序遍历](https://leetcode.cn/problems/binary-tree-inorder-traversal/)  
[145. 二叉树的后序遍历](https://leetcode.cn/problems/binary-tree-postorder-traversal/)  
[引用自codetop](https://codetop.cc/home)

### 5. 二叉树的层序遍历

#### 如题

给你二叉树的根节点`root`，返回其节点值的`层序遍历`.（即逐层地，从左到右访问所有节点）.

##### 示例1

![二叉树层序遍历示意图，节点 3/9/20/15/7](/assets/images/20220704AlgorithmNotes/BinaryTreeLevelOrder_1.avif)

``` sh 
输入：root = [3,9,20,null,null,15,7]
输出：[[3],[9,20],[15,7]]

```

##### 示例2

``` sh 
输入：root = [1]
输出：[[1]]
```

##### 示例3

``` sh 
输入：root = []
输出：[]
```

#### 实现代码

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

[102. 二叉树的层序遍历](https://leetcode.cn/problems/binary-tree-level-order-traversal/)  
[引用自codetop](https://codetop.cc/home)

### 6. 二叉树的锯齿形层序遍历

#### 如题

给你二叉树的根节点`root`，返回其节点值的`锯齿形层序遍历`。（即先从左往右，再从右往左进行下一层遍历，以此类推，层与层之间交替进行）。

##### 示例1

![二叉树锯齿形层序遍历示意图，节点 3/9/20/15/7](/assets/images/20220704AlgorithmNotes/ZigzagLeveOrder_1.avif)

``` sh 
输入：root = [3,9,20,null,null,15,7]
输出：[[3],[20,9],[15,7]]
```

##### 示例2

``` sh 
输入：root = [1]
输出：[[1]]
```

##### 示例3

``` sh 
输入：root = []
输出：[]
```

#### 实现代码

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

[103. 二叉树的锯齿形层序遍历](https://leetcode.cn/problems/binary-tree-zigzag-level-order-traversal/)  
[引用自codetop](https://codetop.cc/home)

### 7. 二叉树的最近公共祖先

#### 如题

给定一个二叉树, 找到该树中两个指定节点的最近公共祖先。

[百度百科](https://baike.baidu.com/item/%E6%9C%80%E8%BF%91%E5%85%AC%E5%85%B1%E7%A5%96%E5%85%88/8918834?fr=aladdin)中最近公共祖先的定义为：“对于有根树 T 的两个节点 p、q，最近公共祖先表示为一个节点 x，满足 x 是 p、q 的祖先且 x 的深度尽可能大（`一个节点也可以是它自己的祖先`）。”

##### 示例1

![二叉树最近公共祖先示意图，根 3 及左右子树](/assets/images/20220704AlgorithmNotes/CommonAncestor_1.avif)

``` sh 
输入：root = [3,5,1,6,2,0,8,null,null,7,4], p = 5, q = 1
输出：3
解释：节点 5 和节点 1 的最近公共祖先是节点 3 。

```

##### 示例2

![二叉树最近公共祖先示意图，根 3 及左右子树](/assets/images/20220704AlgorithmNotes/CommonAncestor_2.avif)

``` sh 
输入：root = [3,5,1,6,2,0,8,null,null,7,4], p = 5, q = 4
输出：5
解释：节点 5 和节点 4 的最近公共祖先是节点 5 。因为根据定义最近公共祖先节点可以为节点本身。

```

##### 示例3

``` sh 
输入：root = [1,2], p = 1, q = 2
输出：1
```

#### 实现代码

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

[236. 二叉树的最近公共祖先](https://leetcode.cn/problems/lowest-common-ancestor-of-a-binary-tree/)  
[引用自codetop](https://codetop.cc/home)

## 数组与字符串

### 8. 三数之和

#### 如题

给你一个包含`n`个整数的数组`nums`，判断`nums`中是否存在三个元素`a`，`b`，`c` ，使得 `a + b + c = 0`？请你找出所有和为`0`且不重复的三元组。

> 注意：答案中不可以包含重复的三元组。

##### 示例1

``` sh 
输入：nums = [-1,0,1,2,-1,-4]
输出：[[-1,-1,2],[-1,0,1]]
```

##### 示例2

``` sh 
输入：nums = []
输出：[]
```

##### 示例3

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

[15. 三数之和](https://leetcode.cn/problems/3sum/)  
[引用自codetop](https://codetop.cc/home)

### 9. 无重复字符的最长子串

#### 如题

给定一个字符串 `s`，请你找出其中不含有重复字符的 最长子串 的长度。

##### 示例1

``` sh
输入: s = "abcabcbb"
输出: 3 
解释: 因为无重复字符的最长子串是 "abc"，所以其长度为 3。
```

##### 示例2

``` sh
输入: s = "bbbbb"
输出: 1
解释: 因为无重复字符的最长子串是 "b"，所以其长度为 1。
```

##### 示例3

``` sh
输入: s = "pwwkew"
输出: 3
解释: 因为无重复字符的最长子串是 "wke"，所以其长度为 3。
     请注意，你的答案必须是 子串 的长度，"pwke" 是一个子序列，不是子串。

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

[3. 无重复字符的最长子串](https://leetcode.cn/problems/longest-substring-without-repeating-characters/)  
[引用自codetop](https://codetop.cc/home)

### 10. 最大子数组和

#### 如题

给你一个整数数组`nums`，请你找出一个具有最大和的连续子数组（子数组最少包含一个元素），返回其最大和。

`子数组`是数组中的一个连续部分。

##### 示例1

``` sh
输入：nums = [-2,1,-3,4,-1,2,1,-5,4]
输出：6
解释：连续子数组 [4,-1,2,1] 的和最大，为 6 。
```

##### 示例2

``` sh
输入：nums = [1]
输出：1
```

##### 示例3

``` sh
输入：nums = [5,4,-1,7,8]
输出：23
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

[53. 最大子数组和](https://leetcode.cn/problems/maximum-subarray/)  
[引用自codetop](https://codetop.cc/home)

### 11. 数组中的第K个最大元素

#### 如题

给定整数数组`nums`和整数`k`，请返回数组中第`k`个最大的元素。

请注意，你需要找的是数组排序后的第`k`个最大的元素，而不是第`k`个不同的元素。

##### 示例1

``` sh
输入: [3,2,1,5,6,4] 和 k = 2
输出: 5
```

##### 示例2

``` sh
输入: [3,2,3,1,2,4,5,5,6] 和 k = 4
输出: 4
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

    //堆化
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

[215. 数组中的第K个最大元素](https://leetcode.cn/problems/kth-largest-element-in-an-array/)  
[引用自codetop](https://codetop.cc/home)

### 12. 两数之和

#### 如题

给定一个整数数组`nums`和一个整数目标值`target`，请你在该数组中找出`和为目标值` `target`的那`两个`整数，并返回它们的数组下标。

你可以假设每种输入只会对应一个答案。但是，数组中同一个元素在答案里不能重复出现。

你可以按任意顺序返回答案。

##### 示例1

``` sh 
输入：nums = [2,7,11,15], target = 9
输出：[0,1]
解释：因为 nums[0] + nums[1] == 9 ，返回 [0, 1] 。

```

##### 示例2

``` sh 
输入：nums = [3,2,4], target = 6
输出：[1,2]
```

##### 示例3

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

[1. 两数之和](https://leetcode.cn/problems/two-sum/)  
[引用自codetop](https://codetop.cc/home)

### 13. 合并两个有序数组

#### 如题

给你两个按`非递减顺序`排列的整数数组`nums1`和`nums2`，另有两个整数`m`和`n` ，分别表示`nums1`和`nums2`中的元素数目。

请你`合并` `nums2` 到`nums1`中，使合并后的数组同样按`非递减顺序`排列。

> 注意：最终，合并后数组不应由函数返回，而是存储在数组`nums1`中。为了应对这种情况，`nums1`的初始长度为`m + n`，其中前`m`个元素表示应合并的元素，后`n`个元素为 `0`，应忽略。`nums2`的长度为`n`。

##### 示例1

``` sh 
输入：nums1 = [1,2,3,0,0,0], m = 3, nums2 = [2,5,6], n = 3
输出：[1,2,2,3,5,6]
解释：需要合并 [1,2,3] 和 [2,5,6] 。
合并结果是 [1,2,2,3,5,6] ，其中斜体加粗标注的为 nums1 中的元素。

```

##### 示例2

``` sh 
输入：nums1 = [1], m = 1, nums2 = [], n = 0
输出：[1]
解释：需要合并 [1] 和 [] 。
合并结果是 [1] 。
```

##### 示例3

``` sh 
输入：nums1 = [0], m = 0, nums2 = [1], n = 1
输出：[1]
解释：需要合并的数组是 [] 和 [1] 。
合并结果是 [1] 。
注意，因为 m = 0 ，所以 nums1 中没有元素。nums1 中仅存的 0 仅仅是为了确保合并结果可以顺利存放到 nums1 中.
```

#### 实现代码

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

[88. 合并两个有序数组](https://leetcode.cn/problems/merge-sorted-array/)  
[引用自codetop](https://codetop.cc/home)

### 14. 最长回文子串

#### 如题

给你一个字符串`s`，找到`s`中最长的回文子串。

##### 示例1

``` sh 
输入：s = "babad"
输出："bab"
解释："aba" 同样是符合题意的答案。
```

##### 示例2

``` sh 
输入：s = "cbbd"
输出："bb"
```

#### 实现代码

``` c++
//中心扩展算法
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

[5. 最长回文子串](https://leetcode.cn/problems/longest-palindromic-substring/)  
[引用自codetop](https://codetop.cc/home)

### 15. 搜索旋转排序数组

#### 如题

整数数组`nums`按升序排列，数组中的值 互不相同 。

在传递给函数之前，`nums` 在预先未知的某个下标 `k`（`0 <= k < nums.length`）上进行了 `旋转`，使数组变为 `[nums[k], nums[k+1], ..., nums[n-1], nums[0], nums[1], ..., nums[k-1]]`（下标 `从 0 开始` 计数）。例如， `[0,1,2,4,5,6,7]` 在下标 `3` 处经旋转后可能变为 `[4,5,6,7,0,1,2]` 。

给你 旋转后 的数组 `nums` 和一个整数 `target` ，如果 `nums` 中存在这个目标值 `target` ，则返回它的下标，否则返回 `-1` 。

你必须设计一个时间复杂度为 `O(log n)` 的算法解决此问题。

##### 示例1

``` sh 
输入：nums = [4,5,6,7,0,1,2], target = 0
输出：4

```

##### 示例2

``` sh 
输入：nums = [4,5,6,7,0,1,2], target = 3
输出：-1
```

##### 示例3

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

[33. 搜索旋转排序数组](https://leetcode.cn/problems/search-in-rotated-sorted-array/)  
[引用自codetop](https://codetop.cc/home)

## 总结

这组笔记把之前零散的链表、二叉树、数组与字符串题解收拢到了一起，共 15 道：反转与合并链表、环形链表、二叉树的四种遍历与最近公共祖先、三数之和、两数之和、最长子串与回文串、第 K 大元素、最大子数组、旋转数组搜索等。

它们大多是刷 LeetCode 时留下的思路记录和 C++ 实现，按数据结构分类后，比散落在各篇里更容易回看。每道题下方保留了原题链接，方便对照题面。如果之后继续刷题，新的题解可以直接按类别补进对应章节。
