"use client";

import {
  AiAvatarIcon,
  AiBulbIcon,
  AiSettingsIcon,
  AiRocketIcon,
  AiSearchIcon,
  AiDocIcon,
} from "./ai-assistant-icons";
import type { QuickActionItem } from "./ai-assistant-types";

export const QUICK_ACTIONS: QuickActionItem[] = [
  {
    id: "explain",
    Icon: AiBulbIcon,
    label: "Explain the problem",
    prompt:
      "Can you explain the Two Sum problem in simple terms and clarify what the inputs, outputs, and constraints mean?",
    response:
      "💡 Problem Summary:\nGiven an array of integers `nums` and an integer `target`, return the indices of two numbers such that they add up to `target`.\n\nKey Rules:\n• Exactly one valid solution exists.\n• You may not use the same element twice.\n• Return the answer in any order (e.g. `[0, 1]`).",
  },
  {
    id: "approach",
    Icon: AiSettingsIcon,
    label: "Suggest an approach",
    prompt: "What is the best approach or algorithm to solve Two Sum efficiently?",
    response:
      "⚙️ Recommended Approach (One-Pass Hash Map):\n1. Use a hash map (dictionary) to store numbers and their indices: `{ number: index }`.\n2. Iterate through `nums` with index `i`.\n3. For each element `num`, calculate `complement = target - num`.\n4. If `complement` is already in the map, return `[map[complement], i]`.\n5. Otherwise, record `map[num] = i`.\n\nEfficiency: O(n) Time, O(n) Space.",
  },
  {
    id: "optimize",
    Icon: AiRocketIcon,
    label: "Optimize my code",
    prompt:
      "How can I optimize my Two Sum solution for better performance and memory usage?",
    response:
      "🚀 Optimization Insights:\n• Brute Force: Two nested loops takes O(n²) time and O(1) space.\n• Optimized Hash Map: Single loop takes O(n) time and O(n) space.\n• Python Tip: Using `enumerate(nums)` provides clean iteration without manual indexing.\n• Early Return: Returning as soon as the complement is found saves unnecessary iterations.",
  },
  {
    id: "bugs",
    Icon: AiSearchIcon,
    label: "Find issues / bugs",
    prompt: "Can you review my solution for potential edge cases or bugs?",
    response:
      "🔍 Code Health Review:\n• Self-pairing bug: Avoid using the same element twice (e.g., if target is 6 and nums has [3, 4], don't pair 3 with itself).\n• Negative numbers: Python handles negative targets properly (e.g., target = -8).\n• Duplicate numbers: If duplicates exist that sum to target (e.g. [3, 3] for target 6), checking `complement in seen` before inserting ensures correct pairing.",
  },
  {
    id: "testcases",
    Icon: AiDocIcon,
    label: "Generate test cases",
    prompt: "Can you generate tricky test cases for Two Sum?",
    response:
      "📄 Additional Test Cases:\n1. Negatives: nums = [-1, -2, -3, -4, -5], target = -8 → Output: [2, 4]\n2. Zeroes: nums = [0, 4, 3, 0], target = 0 → Output: [0, 3]\n3. Adjacent: nums = [3, 2, 4], target = 6 → Output: [1, 2]\n4. Duplicates: nums = [3, 3], target = 6 → Output: [0, 1]",
  },
];

interface AiQuickActionsProps {
  onSelectAction: (prompt: string, response: string) => void;
}

/**
 * Quick Action Prompts & Welcome Card matching Figma Node #452:2176 & #452:2191:
 * - Header banner with greeting and subtle visual demo indicator
 * - 5 clickable quick action buttons with icons
 */
export function AiQuickActions({ onSelectAction }: AiQuickActionsProps) {
  return (
    <div className="flex flex-col space-y-4">
      {/* Bot Greeting Message (#452:2176) */}
      <div className="flex items-start">
        {/* Avatar Icon Box (#452:2177) */}
        <div className="relative flex size-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-tr from-ai-accent to-purple-400 shadow-md">
          <AiAvatarIcon className="size-5 text-white" />
        </div>

        {/* Greeting Text (#452:2182) */}
        <div className="pl-3 flex flex-col min-w-0">
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="text-sm sm:text-[15px] font-bold text-white">
              Hi Sahil !
            </span>
            <span className="text-sm">👋</span>
            <span className="rounded-full bg-purple-950/80 px-2 py-0.5 text-[10px] font-semibold text-purple-300 border border-purple-800/60">
              Demo Assistant
            </span>
          </div>
          <p className="text-xs sm:text-[13px] text-slate-300 mt-0.5 leading-normal">
            How can I help you with this problem?
          </p>
        </div>
      </div>

      {/* Prompt Suggestions / Quick Actions (#452:2191) */}
      <div className="flex flex-col gap-2 pt-1">
        {QUICK_ACTIONS.map((item) => {
          const ItemIcon = item.Icon;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectAction(item.prompt, item.response)}
              className="group flex w-full items-center rounded-xl border border-ai-border bg-ai-card px-3.5 py-2.5 text-left text-xs sm:text-[13px] font-medium leading-5 text-slate-200 transition-all hover:border-ai-accent hover:bg-ai-pill-hover hover:text-white cursor-pointer shadow-xs"
            >
              <div className="flex size-4.5 shrink-0 items-center justify-center text-slate-300 group-hover:text-white transition-colors">
                <ItemIcon />
              </div>
              <span className="pl-2.5 truncate">{item.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

