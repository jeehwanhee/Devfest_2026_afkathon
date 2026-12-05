"use client";
/**
 * 계산 조건 바 — 회의 길이 버튼 + 최소 참석 인원 입력
 * 소유: Clobas0 (jeehwanhee 가 동작하는 초기 버전 작성 — 이 위에서 개선)
 * 계약: ConditionsBarProps (src/lib/schema.ts) — default export 유지
 * 로봇 규칙: <select> 금지 → 길이는 <button aria-pressed>, 인원은 placeholder 있는 <input> + 버튼
 */
import { useId, useState } from "react";
import { MEETING_LENGTH_CHOICES, type ConditionsBarProps } from "@/lib/schema";
import styles from "./ConditionsBar.module.css";

export default function ConditionsBar({ value, total, onChange }: ConditionsBarProps) {
  const attendeeInputId = useId();
  const [draft, setDraft] = useState<string | null>(null);
  const majority = Math.ceil(total / 2);

  function selectAttendees(minAttendees: number) {
    setDraft(null);
    if (minAttendees !== value.minAttendees) onChange({ ...value, minAttendees });
  }

  function commit(text: string) {
    setDraft(null);
    const number = Number(text);
    if (text.trim() && Number.isFinite(number)) {
      selectAttendees(Math.min(total, Math.max(1, Math.round(number))));
    }
  }

  return (
    <section className={`card ${styles.conditions}`} aria-label="계산 조건">
      <fieldset className={styles.group}>
        <legend>회의 길이</legend>
        <div className={styles.lengthChoices}>
          {MEETING_LENGTH_CHOICES.map((minutes) => (
            <button
              key={minutes}
              type="button"
              aria-pressed={value.minMinutes === minutes}
              onClick={() => onChange({ ...value, minMinutes: minutes })}
            >
              {minutes < 60 ? `${minutes}분` : `${Math.floor(minutes / 60)}시간`}
              {minutes > 60 && minutes % 60 ? ` ${minutes % 60}분` : ""}
            </button>
          ))}
        </div>
      </fieldset>
      <div className={styles.group}>
        <label htmlFor={attendeeInputId}>최소 참석 인원</label>
        <div className={styles.attendees}>
          <div className={styles.attendeeInput}>
            <input
              id={attendeeInputId}
              type="number"
              inputMode="numeric"
              min={1}
              max={total}
              value={draft ?? value.minAttendees}
              onChange={(event) => {
                // 유효한 숫자면 타이핑 즉시 반영, 빈칸·범위 밖은 입력 중으로 두고 blur 때 보정
                const text = event.target.value;
                const number = Number(text);
                if (text.trim() && Number.isInteger(number) && number >= 1 && number <= total) {
                  selectAttendees(number);
                } else {
                  setDraft(text);
                }
              }}
              onBlur={(event) => commit(event.currentTarget.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter") event.currentTarget.blur();
              }}
              placeholder="예: 3"
              aria-describedby={`${attendeeInputId}-total`}
            />
            <span id={`${attendeeInputId}-total`} className="muted">/ {total}명 이상</span>
          </div>
          <button type="button" aria-pressed={value.minAttendees === majority} onClick={() => selectAttendees(majority)}>
            과반
          </button>
          <button type="button" aria-pressed={value.minAttendees === total} onClick={() => selectAttendees(total)}>
            전원
          </button>
        </div>
      </div>
    </section>
  );
}
