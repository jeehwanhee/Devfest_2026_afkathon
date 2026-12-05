import { defineConfig } from "@playwright/test";

/** 심사 로봇(Browser Probe) 시뮬레이션. BASE_URL 미지정 시 배포 URL 대상. 로컬 Edge 사용(브라우저 다운로드 불필요) */
export default defineConfig({
  testDir: "e2e",
  timeout: 90_000,
  retries: 0,
  reporter: [["list"]],
  outputDir: "e2e/.results",
  use: {
    baseURL: process.env.BASE_URL ?? "https://schedule-finder-188281510231.asia-northeast3.run.app",
    channel: "msedge",
    headless: true,
    locale: "ko-KR",
    timezoneId: "Asia/Seoul",
  },
});
