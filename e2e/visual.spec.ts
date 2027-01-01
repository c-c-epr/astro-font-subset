import { test, expect } from "@playwright/test";

test("首頁視覺比對", async ({ page }) => {
  // 固定視窗大小，避免解析度浮動導致誤判
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto("http://localhost:4321", { waitUntil: "networkidle" });

  // 自動截圖並與基準圖比對（允許 1% 內的微小抗鋸齒誤差）
  await expect(page).toHaveScreenshot("homepage.png", {
    fullPage: true,
    maxDiffPixelRatio: 0.01,
  });
});
