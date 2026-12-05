/** 확정 공지 / 미응답자 리마인드 문구 템플릿 (코드 생성, LLM 없음) — 소유: Gkadudcks */
import type { AnnouncementInput } from "@/lib/schema";
import { formatShort } from "@/lib/dates";

export function buildAnnouncement({ candidate, title = "팀플 회의" }: AnnouncementInput): string {
  const attendees = [...candidate.availableNames, ...candidate.conditionalNames];
  const lines = [
    `📌 ${title} 일정 확정`,
    `🗓 ${formatShort(candidate.date)} ${candidate.start}~${candidate.end}`,
    `✅ 참석 가능 ${candidate.availableNames.length}/${candidate.total}명: ${candidate.availableNames.join(", ")}`,
  ];
  if (candidate.conditionalNames.length) lines.push(`🤔 확인 필요: ${candidate.conditionalNames.join(", ")} (가능하면 답장 부탁!)`);
  if (candidate.unknownNames.length) lines.push(`❔ 아직 답장 없음: ${candidate.unknownNames.join(", ")}`);
  lines.push(`총 ${attendees.length}명 기준으로 잡았어요. 안 되면 오늘 중 알려주세요!`);
  return lines.join("\n");
}
