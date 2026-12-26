/** @type {import('npm-check-updates').RcOptions} */

import packJson from "./package.json" with { type: "json" };
const packManagerName = packJson.packageManager?.split("@")[0];

export default {
  workspaces: true,
  root: true,
  packageManager: packManagerName,

  filter: (packageName, semver) => {
    // 1. 保留 packageManager 欄位（如 "pnpm": "12.30.1" 或 packageManager: "pnpm@12.30.1"）
    if (packageName === packManagerName) {
      return true;
    }

    // 2. 取得 semver-utils 解析結果的第一個物件
    const parsed = Array.isArray(semver) ? semver[0] : null;
    const raw = parsed?.semver ?? "";

    // 3. 保留 workspace:* 與 catalog: 協議
    if (raw.startsWith("workspace:") || raw.startsWith("catalog:")) {
      return true;
    }

    // 4. 沒有版本區間符號（operator 為 undefined，如 "1.2.3"）的固定版本一律忽略
    return Boolean(parsed?.operator);
  },
};
