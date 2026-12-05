/**
 * 제출 Core flow 3단계를 심사 로봇 조건 그대로 실행한다.
 * - 클릭 가능한 요소: a, button, [role=button] / 입력: input, textarea (앞에서부터 60개만 인식, 숨김 포함)
 * - 클립보드 권한 없음(헤드리스) → "복사됨" 표시가 떠야 함
 * - 콘솔 에러 0건, 모바일 가로 넘침 없음
 */
import { expect, test, type Page } from "@playwright/test";

const INTERACTIVE = "a, button, [role='button'], input, textarea, select";

async function interactiveIndex(page: Page, name: RegExp): Promise<number> {
  const labels = await page.locator(INTERACTIVE).evaluateAll((els) =>
    els.map((el) => (el.textContent ?? "").trim() || el.getAttribute("placeholder") || ""),
  );
  return labels.findIndex((l) => name.test(l));
}

function trackErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(`console: ${m.text()}`);
  });
  page.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`));
  page.on("response", (r) => {
    if (r.status() >= 400) errors.push(`http ${r.status()}: ${r.url()}`);
  });
  return errors;
}

async function runCoreFlow(page: Page) {
  await page.goto("/");
  // 1단계
  expect(await interactiveIndex(page, /^예시 데이터로 체험하기$/)).toBe(0);
  await page.getByRole("button", { name: "예시 데이터로 체험하기" }).click();
  await expect(page.locator("textarea").first()).toHaveValue(/민지:/);
  // 2단계
  await page.getByRole("button", { name: "가능한 시간 찾기" }).click();
  await expect(page.getByText(/6명 중 6명 가능/).first()).toBeVisible({ timeout: 40_000 });
  // 3단계
  const copyIdx = await interactiveIndex(page, /공지 문구 복사/);
  expect(copyIdx, "첫 [공지 문구 복사]는 앞에서 60개 이내").toBeGreaterThanOrEqual(0);
  expect(copyIdx).toBeLessThan(60);
  await page.getByRole("button", { name: /공지 문구 복사/ }).first().click();
  await expect(page.getByText(/복사됨/).first()).toBeVisible();
  return copyIdx;
}

test("데스크톱: Core flow 3단계 + 콘솔 에러 0건", async ({ page }) => {
  const errors = trackErrors(page);
  const started = Date.now();
  const copyIdx = await runCoreFlow(page);
  const total = await page.locator(INTERACTIVE).count();
  console.log(`[probe] 완주 ${((Date.now() - started) / 1000).toFixed(1)}초, 복사 버튼 위치 ${copyIdx + 1}번째, 인터랙티브 총 ${total}개`);
  const placeholders = await page.locator("input, textarea").evaluateAll((els) =>
    els.filter((el) => !el.getAttribute("placeholder")).map((el) => el.outerHTML.slice(0, 80)),
  );
  expect(placeholders, "placeholder 없는 입력칸").toEqual([]);
  expect(await page.locator("select").count(), "<select> 사용 금지").toBe(0);
  expect(errors).toEqual([]);
});

test("모바일(390px): 결과 화면 가로 넘침 없음 + 스크린샷", async ({ browser }) => {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  const page = await ctx.newPage();
  const errors = trackErrors(page);
  await page.goto("/");
  await page.screenshot({ path: "e2e/.results/mobile-home.png" });
  await runCoreFlow(page);
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  await page.screenshot({ path: "e2e/.results/mobile-result.png", fullPage: true });
  expect(overflow, "가로 스크롤 발생(px)").toBeLessThanOrEqual(0);
  expect(errors).toEqual([]);
  await ctx.close();
});

test("조건 변경: 회의 길이 2시간이어도 1순위 목 19:00~21:00 유지", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "예시 데이터로 체험하기" }).click();
  await page.getByRole("button", { name: "가능한 시간 찾기" }).click();
  await expect(page.getByText(/6명 중 6명 가능/).first()).toBeVisible({ timeout: 40_000 });
  await page.getByRole("button", { name: "2시간", exact: true }).click();
  await expect(page.getByText(/19:00\s*[~–-]\s*21:00/).first()).toBeVisible();
});
