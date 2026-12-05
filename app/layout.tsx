import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "팀플·스터디 일정 확정기",
  description: "단톡방 답장을 붙여넣으면 전원 가능한 회의 시간을 계산하고 확정 공지까지 만들어 줍니다.",
};

export const viewport: Viewport = { width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko">
      <body>{children}</body>
    </html>
  );
}
