"use client";
/**
 * 결과 화면 (초기 작성: jeehwanhee · 소유: Gkadudcks)
 * 계약: ResultViewProps (src/lib/schema.ts) — default export 유지
 */
import { useState } from "react";
import type { Candidate, ResultViewProps } from "@/lib/schema";
import { formatShort } from "@/lib/dates";
import { buildAnnouncement } from "./announcement";

async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    try {
      const ta = document.createElement("textarea");
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand("copy");
      document.body.removeChild(ta);
      return ok;
    } catch {
      return false;
    }
  }
}

function CandidateCard({ c, rank, parse }: { c: Candidate; rank: number; parse: ResultViewProps["parse"] }) {
  const [copied, setCopied] = useState<"idle" | "done" | "manual">("idle");
  const text = buildAnnouncement({ candidate: c });
  const evidence = parse.people.filter((p) => c.availableNames.includes(p.name) || c.conditionalNames.includes(p.name));

  return (
    <article className="card" aria-label={`추천 ${rank}순위`}>
      <div className="row">
        <span className="badge">{rank}순위</span>
        <h2 style={{ margin: 0 }}>
          {formatShort(c.date)} {c.start}~{c.end}
        </h2>
      </div>
      <p>
        <strong>
          {c.total}명 중 {c.availableNames.length}명 가능
        </strong>
        {c.conditionalNames.length ? <span className="badge warn"> 조건부 {c.conditionalNames.join(", ")}</span> : null}
        {c.unavailableNames.length ? <span className="badge bad"> 불가 {c.unavailableNames.join(", ")}</span> : null}
      </p>
      <ul className="muted">
        {evidence.map((p) => (
          <li key={p.name}>
            {p.name} — {p.summary}{" "}
            {p.evidenceLines.map((n) => (
              <span key={n}>
                [L{String(n).padStart(3, "0")}] “{parse.lines[n - 1]}”
              </span>
            ))}
          </li>
        ))}
      </ul>
      <button
        type="button"
        className={rank === 1 ? "primary" : undefined}
        onClick={async () => setCopied((await copyText(text)) ? "done" : "manual")}
      >
        공지 문구 복사
      </button>
      {copied !== "idle" ? (
        <div role="status">
          <p className="badge ok">{copied === "done" ? "복사됨" : "복사됨 — 자동 복사가 막혀 있어 아래 문구를 길게 눌러 복사하세요"}</p>
          <pre className="announce">{text}</pre>
        </div>
      ) : null}
    </article>
  );
}

export default function ResultView({ parse, result }: ResultViewProps) {
  return (
    <section aria-label="추천 결과">
      {parse.source === "fallback" ? (
        <p className="badge warn">예시 결과 (AI 응답 대신 사전 검증된 해석을 표시 중)</p>
      ) : (
        <p className="badge ok">AI 해석 + 코드 계산</p>
      )}
      {result.candidates.length === 0 ? (
        <p className="card">겹치는 시간이 없습니다. 사람별 해석을 확인해 주세요.</p>
      ) : (
        result.candidates.map((c, i) => <CandidateCard key={`${c.date}-${c.start}`} c={c} rank={i + 1} parse={parse} />)
      )}
      {result.unresolved.conditional.length || result.unresolved.unparsed.length || result.unresolved.noReply.length ? (
        <div className="card">
          <h2>확인이 필요한 사람</h2>
          {result.unresolved.conditional.length ? <p>조건부: {result.unresolved.conditional.join(", ")}</p> : null}
          {result.unresolved.unparsed.length ? <p>해석 불가: {result.unresolved.unparsed.join(", ")}</p> : null}
          {result.unresolved.noReply.length ? <p>답장 없음: {result.unresolved.noReply.join(", ")}</p> : null}
        </div>
      ) : null}
    </section>
  );
}
