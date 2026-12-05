"use client";

import { useState } from "react";
import type { Candidate, ParsedPerson } from "@/lib/schema";
import { formatShort } from "@/lib/dates";
import Badge from "@/components/ui/Badge";
import CopyButton, { type CopyStatus } from "@/components/ui/CopyButton";
import { buildAnnouncement } from "./announcement";
import { describeMeetingSlot, formatMeetingDuration, resolveEvidenceLines } from "./formatters";
import styles from "./ResultView.module.css";

export interface CandidateCardProps {
  candidate: Candidate;
  rank: number;
  people: ParsedPerson[];
  lines: string[];
  title: string;
  minMinutes?: number;
  shareUrl?: string;
}

type AttendanceBucket = "available" | "conditional" | "unavailable" | "unknown";

const BUCKET_META: Record<AttendanceBucket, { label: string; tone: "ok" | "warn" | "bad" | "neutral" }> = {
  available: { label: "가능", tone: "ok" },
  conditional: { label: "조건부", tone: "warn" },
  unavailable: { label: "불가", tone: "bad" },
  unknown: { label: "확인 필요", tone: "neutral" },
};

export default function CandidateCard({
  candidate,
  rank,
  people,
  lines,
  title,
  minMinutes,
  shareUrl,
}: CandidateCardProps) {
  const [copiedState, setCopiedState] = useState<{ status: Exclude<CopyStatus, "idle">; text: string } | null>(null);
  const meetingSlot = minMinutes ? describeMeetingSlot(candidate.start, candidate.end, minMinutes) : null;
  const announcementText = buildAnnouncement({ candidate, title }, { shareUrl, minMinutes });
  const copyStatus: CopyStatus = copiedState?.text === announcementText ? copiedState.status : "idle";

  const peopleByName = new Map<string, ParsedPerson>();
  for (const person of people) {
    if (!peopleByName.has(person.name)) peopleByName.set(person.name, person);
  }

  const orderedEntries: Array<{ name: string; bucket: AttendanceBucket }> = [
    ...candidate.availableNames.map((name) => ({ name, bucket: "available" as const })),
    ...candidate.conditionalNames.map((name) => ({ name, bucket: "conditional" as const })),
    ...candidate.unavailableNames.map((name) => ({ name, bucket: "unavailable" as const })),
    ...candidate.unknownNames.map((name) => ({ name, bucket: "unknown" as const })),
  ];

  const isUnanimous = candidate.total > 0 && candidate.availableNames.length === candidate.total;

  return (
    <article
      className={`card ${styles.candidateCard} ${rank === 1 ? styles.candidatePrimary : ""}`}
      aria-label={`추천 ${rank}순위`}
    >
      <div className={styles.candidateHeader}>
        <div className="row">
          <Badge tone={rank === 1 ? "info" : "neutral"}>{rank}순위</Badge>
          {isUnanimous ? <Badge tone="ok">전원 가능</Badge> : null}
        </div>
        <h2 className={styles.candidateTime}>
          {formatShort(candidate.date)} {candidate.start}~{candidate.end}
        </h2>
      </div>
      {meetingSlot && minMinutes ? (
        <p className={styles.meetingSlot} aria-live="polite">
          추천 회의 <strong>{meetingSlot.start}~{meetingSlot.end}</strong> ({formatMeetingDuration(minMinutes)})
          {meetingSlot.latestStart ? (
            <span className="muted"> · {meetingSlot.latestStart}까지 늦춰 시작 가능</span>
          ) : null}
        </p>
      ) : null}

      <p className={styles.countSummary}>
        <strong>
          {candidate.total}명 중 {candidate.availableNames.length}명 가능
        </strong>
        {candidate.conditionalNames.length > 0 ? (
          <span className="muted"> (조건부 포함 {candidate.availableNames.length + candidate.conditionalNames.length}명)</span>
        ) : null}
      </p>

      <div className={styles.statusGroups}>
        {candidate.availableNames.length > 0 ? (
          <Badge tone="ok" className={styles.statusPill}>확정 가능: {candidate.availableNames.join(", ")}</Badge>
        ) : null}
        {candidate.conditionalNames.length > 0 ? (
          <Badge tone="warn" className={styles.statusPill}>조건부: {candidate.conditionalNames.join(", ")}</Badge>
        ) : null}
        {candidate.unavailableNames.length > 0 ? (
          <Badge tone="bad" className={styles.statusPill}>불가: {candidate.unavailableNames.join(", ")}</Badge>
        ) : null}
        {candidate.unknownNames.length > 0 ? (
          <Badge tone="neutral" className={styles.statusPill}>확인 필요(미응답·근거 부족·상충): {candidate.unknownNames.join(", ")}</Badge>
        ) : null}
      </div>

      <ul className={styles.evidenceList} aria-label="사람별 근거 답장">
        {orderedEntries.map(({ name, bucket }) => {
          const person = peopleByName.get(name);
          const resolved = person ? resolveEvidenceLines(person.evidenceLines, lines) : [];
          const meta = BUCKET_META[bucket];

          return (
            <li key={`${bucket}-${name}`} className={styles.evidenceItem}>
              <div className={styles.evidenceMeta}>
                <strong>{name}</strong>
                <Badge tone={meta.tone}>{meta.label}</Badge>
                {person?.summary ? <span className="muted">{person.summary}</span> : null}
              </div>

              {resolved.length > 0 ? (
                resolved.map((ev) => (
                  <span key={ev.lineNumber} className={styles.evidenceQuote}>
                    <span className={styles.lineTag}>[{ev.tag}]</span>{" "}
                    {ev.valid ? `“${ev.text}”` : "근거 미확인 (원문 줄을 찾을 수 없음)"}
                  </span>
                ))
              ) : (
                <span className={styles.evidenceQuote}>
                  {person?.status === "no_reply"
                    ? "답장 없음 — 가능 시간 확인 필요"
                    : "해당 시간대에 직접 연결된 원문 근거 없음"}
                </span>
              )}
            </li>
          );
        })}
      </ul>

      <div className={`row ${styles.copyAction}`}>
        <CopyButton
          text={announcementText}
          label="공지 문구 복사"
          primary={rank === 1}
          onCopied={(status) => setCopiedState({ status, text: announcementText })}
        />
      </div>

      {copyStatus !== "idle" ? (
        <div role="status" className={styles.copyResult}>
          <Badge tone="ok" className={styles.statusPill}>
            {copyStatus === "done"
              ? "복사됨"
              : "복사됨 — 자동 복사가 제한된 환경이라 아래 공지 문구를 직접 복사하세요"}
          </Badge>
          <pre className={`announce ${styles.announcePreview}`}>{announcementText}</pre>
        </div>
      ) : null}
    </article>
  );
}
