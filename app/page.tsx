"use client";
/**
 * 루트 페이지 — 4명 컴포넌트 조립 (소유: jeehwanhee)
 * InputPanel(Clobas0) → /api/parse → computeSchedule(wjdan6) → ResultView(Gkadudcks)
 */
import { useEffect, useMemo, useRef, useState } from "react";
import InputPanel from "@/features/input/InputPanel";
import ResultView from "@/features/result/ResultView";
import { computeSchedule } from "@/lib/analyzer";
import type { ParsedPerson, ParseResponse } from "@/lib/schema";

export default function Home() {
  const [parse, setParse] = useState<ParseResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | undefined>();
  const resultRef = useRef<HTMLDivElement>(null);

  const result = useMemo(() => (parse ? computeSchedule(parse.people) : null), [parse]);

  useEffect(() => {
    if (result) resultRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [result]);

  async function handleSubmit(messages: string, members?: string[]) {
    setLoading(true);
    setErrorMessage(undefined);
    try {
      const res = await fetch("/api/parse", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(members?.length ? { messages, members } : { messages }),
      });
      const data: unknown = await res.json();
      if (!res.ok) {
        const msg = (data as { error?: string }).error ?? "잠시 후 다시 시도해 주세요.";
        setErrorMessage(msg);
        return;
      }
      setParse(data as ParseResponse);
    } catch {
      setErrorMessage("네트워크 오류가 발생했습니다. 잠시 후 다시 시도해 주세요.");
    } finally {
      setLoading(false);
    }
  }

  function handleEditPerson(updated: ParsedPerson) {
    setParse((prev) =>
      prev ? { ...prev, people: prev.people.map((p) => (p.name === updated.name ? updated : p)) } : prev,
    );
  }

  return (
    <main>
      <header style={{ marginBottom: 12 }}>
        <h1>팀플·스터디 일정 확정기</h1>
        <p className="muted">단톡방 답장을 붙여넣으면, 아무도 표를 채우지 않아도 전원 가능한 회의 시간을 계산해 드려요.</p>
      </header>
      <InputPanel onSubmit={handleSubmit} loading={loading} errorMessage={errorMessage} />
      <div ref={resultRef}>
        {parse && result ? <ResultView parse={parse} result={result} onEditPerson={handleEditPerson} /> : null}
      </div>
    </main>
  );
}
