"use client";
/**
 * 계산 조건 바 — 회의 길이 버튼 + 최소 참석 인원 입력
 * 소유: Clobas0 (jeehwanhee 가 동작하는 초기 버전 작성 — 이 위에서 개선)
 * 계약: ConditionsBarProps (src/lib/schema.ts) — default export 유지
 * 로봇 규칙: <select> 금지 → 길이는 <button aria-pressed>, 인원은 placeholder 있는 <input> + 버튼
 */
import { useEffect, useState } from "react";
import { MEETING_LENGTH_CHOICES, type ConditionsBarProps } from "@/lib/schema";

function clamp(n: number, total: number): number {
  return Math.min(Math.max(1, Math.round(n)), Math.max(1, total));
}

export default function ConditionsBar({ value, total, onChange }: ConditionsBarProps) {
  const [draft, setDraft] = useState(String(value.minAttendees));
  useEffect(() => setDraft(String(value.minAttendees)), [value.minAttendees]);

  function commit(text: string) {
    const n = Number(text);
    if (!Number.isFinite(n) || text.trim() === "") {
      setDraft(String(value.minAttendees));
      return;
    }
    onChange({ ...value, minAttendees: clamp(n, total) });
  }

  return (
    <section className="card" aria-label="계산 조건">
      <div className="row">
        <strong>회의 길이</strong>
        {MEETING_LENGTH_CHOICES.map((m) => (
          <button
            key={m}
            type="button"
            aria-pressed={value.minMinutes === m}
            className={value.minMinutes === m ? "primary" : undefined}
            onClick={() => onChange({ ...value, minMinutes: m })}
          >
            {m < 60 ? `${m}분` : `${m / 60}시간${m % 60 ? " 30분" : ""}`}
          </button>
        ))}
      </div>
      <div className="row" style={{ marginTop: 8 }}>
        <strong>최소 참석</strong>
        <input
          type="number"
          inputMode="numeric"
          min={1}
          max={total}
          value={draft}
          style={{ width: 90 }}
          onChange={(e) => setDraft(e.target.value)}
          onBlur={(e) => commit(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") commit((e.target as HTMLInputElement).value);
          }}
          placeholder={`최소 인원 (1~${total})`}
          aria-label="최소 참석 인원"
        />
        <span className="muted">/ {total}명 이상</span>
        <button type="button" onClick={() => onChange({ ...value, minAttendees: Math.ceil(total / 2) })}>
          과반
        </button>
        <button type="button" onClick={() => onChange({ ...value, minAttendees: total })}>
          전원
        </button>
      </div>
    </section>
  );
}
