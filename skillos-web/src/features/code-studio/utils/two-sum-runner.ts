import type { SupportedLanguage } from "../types/problem-solving";

/**
 * Wraps the LeetCode-style `Solution.twoSum` template with a stdin/stdout driver
 * so JudgeBox can run it against JSON test cases without changing the editor UX.
 */
export function wrapTwoSumForJudgeBox(
  code: string,
  language: SupportedLanguage,
): string {
  switch (language) {
    case "python":
      return `from typing import List
import json, sys

${code}

if __name__ == "__main__":
    data = json.loads(sys.stdin.read())
    res = Solution().twoSum(data["nums"], data["target"])
    print(json.dumps(res, separators=(",", ":")))
`;

    case "javascript":
      return `const fs = require("fs");
${code}

const data = JSON.parse(fs.readFileSync(0, "utf8"));
const res = twoSum(data.nums, data.target);
console.log(JSON.stringify(res));
`;

    case "typescript":
      return `import * as fs from "fs";
${code}

const data = JSON.parse(fs.readFileSync(0, "utf8"));
const res = twoSum(data.nums, data.target);
console.log(JSON.stringify(res));
`;

    case "cpp":
      return `#include <iostream>
#include <vector>
#include <unordered_map>
#include <string>
#include <sstream>
using namespace std;

${code}

int main() {
    string raw((istreambuf_iterator<char>(cin)), istreambuf_iterator<char>());
    auto parseArr = [&](const string& s) {
        vector<int> out;
        auto l = s.find('['), r = s.find(']');
        if (l == string::npos || r == string::npos) return out;
        stringstream ss(s.substr(l + 1, r - l - 1));
        string item;
        while (getline(ss, item, ',')) {
            if (!item.empty()) out.push_back(stoi(item));
        }
        return out;
    };
    auto tPos = raw.find("\\"target\\"");
    int target = 0;
    if (tPos != string::npos) {
        auto colon = raw.find(':', tPos);
        target = stoi(raw.substr(colon + 1));
    }
    vector<int> nums = parseArr(raw);
    vector<int> ans = Solution().twoSum(nums, target);
    cout << "[";
    for (size_t i = 0; i < ans.size(); ++i) {
        if (i > 0) cout << ",";
        cout << ans[i];
    }
    cout << "]\\n";
    return 0;
}
`;

    case "java":
      return `import java.util.*;

${code}

class Main {
    public static void main(String[] args) throws Exception {
        Scanner sc = new Scanner(System.in);
        StringBuilder sb = new StringBuilder();
        while (sc.hasNextLine()) sb.append(sc.nextLine());
        String raw = sb.toString();
        int l = raw.indexOf('['), r = raw.indexOf(']');
        String[] parts = raw.substring(l + 1, r).trim().split(",");
        int[] nums = new int[parts.length];
        for (int i = 0; i < parts.length; i++) nums[i] = Integer.parseInt(parts[i].trim());
        int tIdx = raw.indexOf("\\"target\\"");
        int colon = raw.indexOf(':', tIdx);
        int end = raw.indexOf('}', colon);
        int target = Integer.parseInt(raw.substring(colon + 1, end).trim());
        int[] ans = new Solution().twoSum(nums, target);
        StringBuilder out = new StringBuilder("[");
        for (int i = 0; i < ans.length; i++) {
            if (i > 0) out.append(",");
            out.append(ans[i]);
        }
        out.append("]");
        System.out.println(out);
    }
}
`;
  }
}
