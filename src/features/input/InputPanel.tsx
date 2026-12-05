"use client";
/**
 * 입력 화면 — 소유: Clobas0 (사람 지시로 jeehwanhee 작성)
 * 계약: InputPanelProps (src/lib/schema.ts) — default export 유지
 * 심사 로봇 규칙: 클릭은 <button>만, 입력은 placeholder 필수, <select> 없음, 첫 버튼 = 예시 데이터로 체험하기
 */
import { useEffect, useState } from "react";
import type { InputPanelProps } from "@/lib/schema";
import { PRESETS, type Preset } from "@/data/samples/presets";
import styles from "./InputPanel.module.css";

const MAX_CHARS = 6000;
const LOADING_STEPS = ["답장을 사람별로 해석하는 중… (AI)", "근거 줄을 확인하는 중…", "모두 가능한 시간을 계산하는 중…"] as const;
const STEP_MS = 2000;

function parseMembers(text: string): string[] {
  return [...new Set(text.split(/[,，、\n]/).map((s) => s.trim()).filter(Boolean))].slice(0, 30);
}

export default function InputPanel({ onSubmit, loading, errorMessage }: InputPanelProps) {
  const [messages, setMessages] = useState("");
  const [membersText, setMembersText] = useState("");
  const [activePreset, setActivePreset] = useState<string | null>(null);
  const [step, setStep] = useState(0);

  useEffect(() => {
    if (!loading) {
      setStep(0);
      return;
    }
    const timer = setInterval(() => setStep((s) => Math.min(s + 1, LOADING_STEPS.length - 1)), STEP_MS);
    return () => clearInterval(timer);
  }, [loading]);

  function applyPreset(preset: Preset) {
    setMessages(preset.messages);
    setMembersText(preset.members?.join(", ") ?? "");
    setActivePreset(preset.id);
  }

  const [mainPreset, ...otherPresets] = PRESETS;
  const lineCount = messages.split("\n").filter((l) => l.trim()).length;
  const canSubmit = !loading && messages.trim().length > 0;

  return (
    <section aria-label="답장 입력" className={styles.panel}>
      <button type="button" className={`primary ${styles.tryButton}`} onClick={() => applyPreset(mainPreset)}>
        예시 데이터로 체험하기
      </button>
      <p className="muted">
        로그인 없이 바로 써 보세요. 팀플 단톡방 답장 6명분이 채워집니다.
      </p>

      <div className={styles.otherPresets}>
        <span className="muted">다른 예시</span>
        {otherPresets.map((p) => (
          <button
            key={p.id}
            type="button"
            className={styles.chip}
            aria-pressed={activePreset === p.id}
            onClick={() => applyPreset(p)}
          >
            {p.label}
          </button>
        ))}
      </div>

      <div className="card">
        <label className={styles.label} htmlFor="messages">
          단톡방 답장 붙여넣기
        </label>
        <textarea
          id="messages"
          value={messages}
          maxLength={MAX_CHARS}
          onChange={(e) => {
            setMessages(e.target.value);
            setActivePreset(null);
          }}
          placeholder={"단톡방 답장을 그대로 붙여넣으세요 (한 줄에 한 명)\n예) 민지: 화목 저녁 7시 이후 가능"}
          aria-label="단톡방 답장"
        />
        <p className={`muted ${styles.counter}`}>
          {lineCount}줄 · {messages.length.toLocaleString()} / {MAX_CHARS.toLocaleString()}자
        </p>

        <label className={styles.label} htmlFor="members">
          단톡방 인원 이름 <span className="muted">(선택 — 답장 안 한 사람을 찾아줘요)</span>
        </label>
        <input
          id="members"
          type="text"
          value={membersText}
          onChange={(e) => setMembersText(e.target.value)}
          placeholder="예) 지수, 민호, 서진 (쉼표로 구분)"
          aria-label="단톡방 인원 이름"
        />

        <button
          type="button"
          className={`primary ${styles.submit}`}
          disabled={!canSubmit}
          onClick={() => onSubmit(messages, parseMembers(membersText))}
        >
          {loading ? "계산 중…" : "가능한 시간 찾기"}
        </button>

        {loading ? (
          <p className={styles.progress} role="status" aria-live="polite">
            {LOADING_STEPS[step]}
          </p>
        ) : null}
        {errorMessage ? (
          <p className="error" role="alert">
            {errorMessage}
          </p>
        ) : null}
      </div>
    </section>
  );
}
