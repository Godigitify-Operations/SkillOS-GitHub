import type {
  ProblemDetail,
  TestCaseItem,
  ExecutionResult,
  AIChatMessage,
} from "../types/problem-solving";

/**
 * Exact Two Sum Problem Data matching Figma Frame #452:1752 / Node #452:1923
 */
export const MOCK_PROBLEM_TWO_SUM: ProblemDetail = {
  id: "two-sum",
  number: 1,
  title: "1. Two Sum",
  difficulty: "Easy",
  tags: ["Array", "Hash Table", "2 Pointers"],
  description: [
    "You are given an array of integers `nums` and an integer `target`, return *indices of the two numbers such that they add up to* `target`.",
    "You may assume that each input would have **exactly one solution**, and you may not use the *same* element twice.",
    "You can return the answer in any order.",
  ],
  examples: [
    {
      id: 1,
      input: "nums = [2,7,11,15], target = 9",
      output: "[0,1]",
      explanation:
        "The sum of `nums[0]` and `nums[1]` is `2 + 7 = 9`, which equals the target. Therefore, the indices `[0, 1]` are returned.",
    },
    {
      id: 2,
      input: "nums = [3,2,4], target = 6",
      output: "[1,2]",
      explanation: "Because `nums[1] + nums[2] == 6`, we return `[1, 2]`.",
    },
    {
      id: 3,
      input: "nums = [3,3], target = 6",
      output: "[0,1]",
    },
  ],
  constraints: [
    "`2 <= nums.length <= 10⁴`",
    "`-10⁹ <= nums[i] <= 10⁹`",
    "`-10⁹ <= target <= 10⁹`",
    "Only one valid answer exists.",
  ],
  likesCount: 1240,
  dislikesCount: 42,
  commentsCount: 386,
};

/**
 * Exact Python Solution code matching Figma Node #452:2087
 */
export const CODE_TEMPLATES: Record<string, string> = {
  python: `class Solution:
    def twoSum(self, nums: List[int], target: int) -> List[int]:
        # Use a hash map to store number indices
        seen = {}
        for i, num in enumerate(nums):
            complement = target - num
            if complement in seen:
                return [seen[complement], i]
            seen[num] = i
`,
  javascript: `/**
 * @param {number[]} nums
 * @param {number} target
 * @return {number[]}
 */
var twoSum = function(nums, target) {
    const seen = new Map();
    for (let i = 0; i < nums.length; i++) {
        const complement = target - nums[i];
        if (seen.has(complement)) {
            return [seen.get(complement), i];
        }
        seen.set(nums[i], i);
    }
};
`,
  typescript: `function twoSum(nums: number[], target: number): number[] {
    const seen = new Map<number, number>();
    for (let i = 0; i < nums.length; i++) {
        const complement = target - nums[i];
        if (seen.has(complement)) {
            return [seen.get(complement)!, i];
        }
        seen.set(nums[i], i);
    }
    return [];
}
`,
  cpp: `class Solution {
public:
    vector<int> twoSum(vector<int>& nums, int target) {
        unordered_map<int, int> seen;
        for (int i = 0; i < nums.size(); ++i) {
            int complement = target - nums[i];
            if (seen.count(complement)) {
                return {seen[complement], i};
            }
            seen[nums[i]] = i;
        }
        return {};
    }
};
`,
  java: `class Solution {
    public int[] twoSum(int[] nums, int target) {
        Map<Integer, Integer> seen = new HashMap<>();
        for (int i = 0; i < nums.length; i++) {
            int complement = target - nums[i];
            if (seen.containsKey(complement)) {
                return new int[] { seen.get(complement), i };
            }
            seen.put(nums[i], i);
        }
        return new int[0];
    }
}
`,
};

/**
 * 4 Test Cases matching Figma Node #452:2114
 */
export const MOCK_TEST_CASES: TestCaseItem[] = [
  {
    id: 1,
    label: "Case 1",
    name: "Case 1",
    input: { nums: [2, 7, 11, 15], target: 9 },
    expectedOutput: [0, 1],
    actualOutput: [0, 1],
    passed: true,
  },
  {
    id: 2,
    label: "Case 2",
    name: "Case 2",
    input: { nums: [3, 2, 4], target: 6 },
    expectedOutput: [1, 2],
    actualOutput: [1, 2],
    passed: true,
  },
  {
    id: 3,
    label: "Case 3",
    name: "Case 3",
    input: { nums: [3, 3], target: 6 },
    expectedOutput: [0, 1],
    actualOutput: [0, 1],
    passed: true,
  },
  {
    id: 4,
    label: "Case 4",
    name: "Case 4",
    input: { nums: [-1, -2, -3, -4, -5], target: -8 },
    expectedOutput: [2, 4],
    actualOutput: [2, 4],
    passed: true,
  },
];

/**
 * Exact Accepted Performance Metrics matching Figma Node #452:2132 - #452:2145
 */
export const MOCK_EXECUTION_RESULT: ExecutionResult = {
  status: "Accepted",
  runtimeMs: 56,
  runtimeBeatsPercent: 92,
  memoryMb: 16.4,
  memoryBeatsPercent: 88,
  totalTestCases: 4,
  passedTestCases: 4,
};

/**
 * Initial AI Assistant Chat Messages matching Figma Node #452:2165
 */
export const MOCK_AI_MESSAGES: AIChatMessage[] = [
  {
    id: "m-1",
    sender: "bot",
    text: "Hello! I am your AI Coding Assistant. I can help explain the problem, provide hints, analyze time & space complexity, or debug errors. What would you like help with?",
    timestamp: "Just now",
  },
];

