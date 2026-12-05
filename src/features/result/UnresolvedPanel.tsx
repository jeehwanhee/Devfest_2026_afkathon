"use client";

import { useState } from "react";
import type { ParsedPerson, ScheduleResult } from "@/lib/schema";
import Badge from "@/components/ui/Badge";
import CopyButton, { type CopyStatus } from "@/components/ui/CopyButton";
import { buildRemindMessage } from "./announcement";
import { resolveEvidenceLines } from "./formatters";
import styles from "./ResultView.module.css";

export interface UnresolvedPanelProps {
  unresolved: ScheduleResult["unresolved"];
  people: ParsedPerson[];
  lines: string[];
  title: string;
  shareUrl?: string;
  onStartEdit: (name: string) => void;
}

export default function UnresolvedPanel({
  unresolved,
  people,
  lines,
  title,
  shareUrl,
  onStartEdit,
}: UnresolvedPanelProps) {
  const [copiedState, setCopiedState] = useState<{ status: Exclude<CopyStatus, "idle">; text: string } | null>(null);
  const { conflicts, noReply, unparsed, conditional } = unresolved;

  const totalCount = conflicts.length + noReply.length + unparsed.length + conditional.length;
  if (totalCount === 0) return null;

  const peopleByName = new Map<string, ParsedPerson>();
  for (const person of people) {
    if (!peopleByName.has(person.name)) peopleByName.set(person.name, person);
  }

  const remindText = buildRemindMessage({
    noReply,
    unparsed,
    conditional,
    conflicts,
    title,
    shareUrl,
  });
  const copyStatus: CopyStatus = copiedState?.text === remindText ? copiedState.status : "idle";

  return (
    <section className={`card ${styles.unresolvedSection}`} aria-label="확인이 필요한 응답">
      <div className={styles.sectionHeader}>
        <h2 style={{ margin: 0 }}>확인이 필요한 사람</h2>
        <span className="muted">코드가 미확정·상충 응답을 따로 분리했습니다</span>
      </div>

      {conflicts.length > 0 ? (
        <div className={`${styles.unresolvedGroup} ${styles.conflictGroup}`}>
          <p className={styles.unresolvedTitle}>
            <Badge tone="bad">상충 응답 {conflicts.length}명</Badge>
          </p>
          <ul className={styles.unresolvedList}>
            {conflicts.map((conflict) => {
              const resolved = resolveEvidenceLines(conflict.lines, lines);
              return (
                <li key={conflict.name} className={styles.unresolvedItem}>
                  <div className="row" style={{ justifyContent: "space-between" }}>
                    <span>
                      <strong>{conflict.name}</strong> — {conflict.reason}
                    </span>
                    <button
                      type="button"
                      className={styles.smallButton}
                      onClick={() => onStartEdit(conflict.name)}
                    >
                      {conflict.name} 해석 수정
                    </button>
                  </div>
                  {resolved.length > 0 ? (
                    resolved.map((ev) => (
                      <span key={ev.lineNumber} className={styles.evidenceQuote}>
                        <span className={styles.lineTag}>[{ev.tag}]</span>{" "}
                        {ev.valid ? `“${ev.text}”` : "근거 미확인"}
                      </span>
                    ))
                  ) : (
                    <span className={styles.evidenceQuote}>근거 줄 정보 없음</span>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      ) : null}

      {noReply.length > 0 ? (
        <div className={styles.unresolvedGroup}>
          <p className={styles.unresolvedTitle}>
            <Badge tone="neutral">답장 없음 {noReply.length}명</Badge>
          </p>
          <ul className={styles.unresolvedList}>
            {noReply.map((name) => (
              <li key={name} className={styles.unresolvedItem}>
                <div className="row" style={{ justifyContent: "space-between" }}>
                  <span>
                    <strong>{name}</strong> — 아직 답장이 없어 후보 계산에서 제외됨
                  </span>
                  <button
                    type="button"
                    className={styles.smallButton}
                    onClick={() => onStartEdit(name)}
                  >
                    {name} 해석 수정
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {unparsed.length > 0 ? (
        <div className={styles.unresolvedGroup}>
          <p className={styles.unresolvedTitle}>
            <Badge tone="bad">해석 불가 {unparsed.length}명</Badge>
          </p>
          <ul className={styles.unresolvedList}>
            {unparsed.map((name) => {
              const person = peopleByName.get(name);
              const resolved = person ? resolveEvidenceLines(person.evidenceLines, lines) : [];
              return (
                <li key={name} className={styles.unresolvedItem}>
                  <div className="row" style={{ justifyContent: "space-between" }}>
                    <span>
                      <strong>{name}</strong>
                      {person?.summary ? ` — ${person.summary}` : ""}
                    </span>
                    <button
                      type="button"
                      className={styles.smallButton}
                      onClick={() => onStartEdit(name)}
                    >
                      {name} 해석 수정
                    </button>
                  </div>
                  {resolved.map((ev) => (
                    <span key={ev.lineNumber} className={styles.evidenceQuote}>
                      <span className={styles.lineTag}>[{ev.tag}]</span>{" "}
                      {ev.valid ? `“${ev.text}”` : "근거 미확인"}
                    </span>
                  ))}
                </li>
              );
            })}
          </ul>
        </div>
      ) : null}

      {conditional.length > 0 ? (
        <div className={styles.unresolvedGroup}>
          <p className={styles.unresolvedTitle}>
            <Badge tone="warn">조건부 응답 {conditional.length}명</Badge>
          </p>
          <ul className={styles.unresolvedList}>
            {conditional.map((name) => {
              const person = peopleByName.get(name);
              const resolved = person ? resolveEvidenceLines(person.evidenceLines, lines) : [];
              return (
                <li key={name} className={styles.unresolvedItem}>
                  <div className="row" style={{ justifyContent: "space-between" }}>
                    <span>
                      <strong>{name}</strong>
                      {person?.summary ? ` — ${person.summary}` : ""}
                    </span>
                    <button
                      type="button"
                      className={styles.smallButton}
                      onClick={() => onStartEdit(name)}
                    >
                      {name} 해석 수정
                    </button>
                  </div>
                  {resolved.map((ev) => (
                    <span key={ev.lineNumber} className={styles.evidenceQuote}>
                      <span className={styles.lineTag}>[{ev.tag}]</span>{" "}
                      {ev.valid ? `“${ev.text}”` : "근거 미확인"}
                    </span>
                  ))}
                </li>
              );
            })}
          </ul>
        </div>
      ) : null}

      <div className={`row ${styles.copyAction}`} style={{ marginTop: 10 }}>
        <CopyButton
          text={remindText}
          label="확인 리마인드 복사"
          onCopied={(status) => setCopiedState({ status, text: remindText })}
        />
      </div>

      {copyStatus !== "idle" ? (
        <div role="status" className={styles.copyResult}>
          <Badge tone="ok" className={styles.statusPill}>
            {copyStatus === "done"
              ? "복사됨"
              : "복사됨 — 자동 복사가 제한된 환경이라 아래 리마인드 문구를 직접 복사하세요"}
          </Badge>
          <pre className={`announce ${styles.announcePreview}`}>{remindText}</pre>
        </div>
      ) : null}
    </section>
  );
}
