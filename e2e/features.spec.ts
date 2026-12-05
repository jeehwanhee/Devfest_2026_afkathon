/**
 * 기획안 기능 목록의 "브라우저 확인" 근거 (구현 대조 상한 방지)
 * - 해석 수정 → AI 재호출 없이 즉시 재계산
 * - 조건부·확인 필요 응답 분리 표시
 * - 최소 인원 조건 + 후보 없음 → [조건 완화]
 */
import { expect, test, type Page } from "@playwright/test";

async function analyze(page: Page, preset?: string) {
  await page.goto("/");
  await page.getByRole("button", { name: "예시 데이터로 체험하기" }).click();
  if (preset) await page.getByRole("button", { name: preset }).click();
  let apiCalls = 0;
  page.on("request", (r) => {
    if (r.url().includes("/api/parse")) apiCalls++;
  });
  await page.getByRole("button", { name: "가능한 시간 찾기" }).click();
  await expect(page.getByText(/명 중 \d+명 가능/).first()).toBeVisible({ timeout: 40_000 });
  return () => apiCalls;
}

test("해석 수정: 민지 목요일을 불가로 바꾸면 AI 재호출 없이 6/6 → 5/6", async ({ page }) => {
  const calls = await analyze(page);
  await expect(page.getByText("6명 중 6명 가능").first()).toBeVisible();
  const editor = page.getByLabel("사람별 해석 검수 및 수정");
  await editor.getByRole("button", { name: "해석 수정" }).first().click(); // 첫 사람 = 민지 (화·목 저녁)
  const row = page.locator("span", { hasText: /^12\/10\(목\) \d\d:\d\d~\d\d:\d\d$/ }).first().locator("xpath=..");
  await row.getByRole("button", { name: "불가", exact: true }).click();
  await page.getByRole("button", { name: "수정 반영 및 재계산" }).click();
  await expect(page.getByText("6명 중 6명 가능")).toHaveCount(0);
  await expect(page.getByText("6명 중 5명 가능").first()).toBeVisible();
  expect(calls(), "수정 후 /api/parse 재호출 없음").toBe(1);
});

test("조건부·확인 필요 응답을 따로 표시 (서연·지훈)", async ({ page }) => {
  await analyze(page);
  const panel = page.getByLabel("확인이 필요한 응답");
  await expect(panel).toContainText("서연");
  await expect(panel).toContainText("지훈");
});

test("최소 인원 전원(5명) → 후보 없음 → [조건 완화]로 다시 찾기 (스터디 예시)", async ({ page }) => {
  await analyze(page, "알고리즘 스터디 5명");
  await page.getByRole("button", { name: "전원", exact: true }).click();
  await expect(page.getByText("5명 이상 모이는 시간이 없어요")).toBeVisible();
  await page.getByRole("button", { name: /조건 완화/ }).click();
  await expect(page.getByText(/5명 중 \d+명 가능/).first()).toBeVisible();
});

test("조건 즉시 반영: 회의 길이 버튼 → 추천 회의 시간, 인원 입력 → 타이핑만으로 기준 변경", async ({ page }) => {
  const calls = await analyze(page);
  const bar = page.getByLabel("계산 조건");
  const first = page.getByLabel("추천 1순위");
  await expect(first).toContainText("추천 회의 19:00~20:00");
  await bar.getByRole("button", { name: "30분", exact: true }).click();
  await expect(first).toContainText("추천 회의 19:00~19:30");
  await bar.getByRole("button", { name: "2시간", exact: true }).click();
  await expect(first).toContainText("추천 회의 19:00~21:00");
  await bar.getByPlaceholder("예: 3").fill("6"); // blur·Enter 없이
  await expect(page.getByText("2시간 · 6명 이상").first()).toBeVisible();
  expect(calls(), "조건 변경은 /api/parse 재호출 없음").toBe(1);
});

test("시간 단서 없는 입력('ㅋ') → 네트워크 오류 없이 입력 안내", async ({ page }) => {
  const bad: string[] = [];
  page.on("response", (r) => {
    if (r.status() >= 400) bad.push(`${r.status()} ${r.url()}`);
  });
  page.on("console", (m) => {
    if (m.type() === "error") bad.push(m.text());
  });
  await page.goto("/");
  await page.getByPlaceholder(/답장/).first().fill("ㅋ");
  await page.getByRole("button", { name: "가능한 시간 찾기" }).click();
  await expect(page.getByText("날짜·시간을 찾지 못했어요", { exact: false }).first()).toBeVisible();
  expect(bad).toEqual([]);
});
