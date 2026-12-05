"use client";
/**
 * 입력 화면 (초기 작성: jeehwanhee · 소유: Clobas0)
 * 계약: InputPanelProps (src/lib/schema.ts) — default export 유지
 */
import { useState } from "react";
import type { InputPanelProps } from "@/lib/schema";
import { TEAM_PROJECT_PRESET } from "@/data/presets";

export default function InputPanel({ onSubmit, loading, errorMessage }: InputPanelProps) {
  const [messages, setMessages] = useState("");

  return (
    <section aria-label="답장 입력">
      <div className="row">
        <button type="button" className="primary" onClick={() => setMessages(TEAM_PROJECT_PRESET.messages)}>
          예시 데이터로 체험하기
        </button>
        <span className="muted">팀플 단톡방 답장 6명분이 채워집니다</span>
      </div>

      <div className="card">
        <textarea
          value={messages}
          onChange={(e) => setMessages(e.target.value)}
          placeholder={"단톡방 답장을 그대로 붙여넣으세요\n예) 민지: 화목 저녁 7시 이후 가능"}
          aria-label="단톡방 답장"
        />
        <div className="row" style={{ marginTop: 8 }}>
          <button
            type="button"
            className="primary"
            disabled={loading || messages.trim().length === 0}
            onClick={() => onSubmit(messages)}
          >
            {loading ? "계산 중…" : "가능한 시간 찾기"}
          </button>
        </div>
        {errorMessage ? <p className="error" role="alert">{errorMessage}</p> : null}
      </div>
    </section>
  );
}
