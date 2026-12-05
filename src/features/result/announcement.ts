/** 확정 공지 / 미응답자 리마인드 문구 템플릿 (코드 생성, LLM 없음) — 소유: Gkadudcks */
import type { AnnouncementInput, Conflict } from "@/lib/schema";
import { formatShort } from "@/lib/dates";
import { formatMeetingDuration, hhMmToMinutes } from "./formatters";

export interface AnnouncementOptions {
  shareUrl?: string;
  minMinutes?: number;
}

export function buildAnnouncement(
  { candidate, title = "팀플 회의" }: AnnouncementInput,
  options?: AnnouncementOptions,
): string {
  const cleanTitle = title.trim() || "팀플 회의";
  const attendees = [...candidate.availableNames, ...candidate.conditionalNames];

  let durationSuffix = "";
  if (options?.minMinutes && options.minMinutes > 0) {
    const startMin = hhMmToMinutes(candidate.start);
    const endMin = hhMmToMinutes(candidate.end);
    const span = startMin !== null && endMin !== null && endMin > startMin ? endMin - startMin : null;
    const durationLabel = formatMeetingDuration(options.minMinutes);
    durationSuffix = span === options.minMinutes ? ` (${durationLabel})` : ` (회의 길이 ${durationLabel} 기준)`;
  }

  const lines = [
    `📌 ${cleanTitle} 일정 확정`,
    `🗓 ${formatShort(candidate.date)} ${candidate.start}~${candidate.end}${durationSuffix}`,
    `✅ 참석 가능 ${candidate.availableNames.length}/${candidate.total}명: ${candidate.availableNames.join(", ") || "없음"}`,
  ];

  if (candidate.conditionalNames.length > 0) {
    lines.push(`🤔 조건부 확인 필요: ${candidate.conditionalNames.join(", ")} (가능 여부 답장 부탁해요!)`);
  }
  if (candidate.unavailableNames.length > 0) {
    lines.push(`⛔ 참석 불가: ${candidate.unavailableNames.join(", ")}`);
  }
  if (candidate.unknownNames.length > 0) {
    lines.push(`❔ 일정 확인 필요(미응답·근거 부족): ${candidate.unknownNames.join(", ")}`);
  }

  lines.push(`총 ${attendees.length}명 기준으로 잡았어요. 변동 있으면 오늘 중 알려주세요!`);

  const shareUrl = options?.shareUrl?.trim();
  if (shareUrl) {
    lines.push(`🔗 팀플·스터디 일정 확정기: ${shareUrl}`);
  }

  return lines.join("\n");
}

export interface RemindInput {
  noReply: string[];
  unparsed?: string[];
  conditional?: string[];
  conflicts?: Conflict[];
  title?: string;
  shareUrl?: string;
}

export function buildRemindMessage({
  noReply,
  unparsed = [],
  conditional = [],
  conflicts = [],
  title = "팀플 회의",
  shareUrl,
}: RemindInput): string {
  const cleanTitle = title.trim() || "팀플 회의";
  const lines = [`📢 ${cleanTitle} 일정 최종 확인 부탁드려요!`];

  if (noReply.length > 0) {
    lines.push(`• 아직 답장 없음: ${noReply.join(", ")} → 가능한 요일과 시간대 남겨 주세요.`);
  }
  if (unparsed.length > 0) {
    lines.push(`• 구체적 시간 확인 필요: ${unparsed.join(", ")} → 가능한 요일/시간을 조금만 더 구체적으로 알려주세요.`);
  }
  if (conditional.length > 0) {
    lines.push(`• 조건부 응답 확인: ${conditional.join(", ")} → 확정 가능 여부 체크 부탁해요.`);
  }
  if (conflicts.length > 0) {
    const names = conflicts.map((c) => c.name).join(", ");
    lines.push(`• 상충 응답 확인: ${names} → 가능/불가 시간이 겹쳐서 한 번만 다시 확인해 주세요.`);
  }

  lines.push("답장 주시면 바로 시간 확정해서 공지 올릴게요!");

  const cleanUrl = shareUrl?.trim();
  if (cleanUrl) {
    lines.push(`🔗 팀플·스터디 일정 확정기: ${cleanUrl}`);
  }

  return lines.join("\n");
}
