"use client";
/**
 * 루트 페이지 — 4명 컴포넌트 조립 (소유: jeehwanhee)
 * InputPanel(Clobas0) → /api/parse → computeSchedule(wjdan6) → ResultView(Gkadudcks)
 */
import { useEffect, useMemo, useRef, useState } from "react";
import InputPanel from "@/features/input/InputPanel";
import ResultView from "@/features/result/ResultView";
import ConditionsBar from "@/features/options/ConditionsBar";
import { computeSchedule } from "@/lib/analyzer";
import { DEFAULT_MEETING_MINUTES, type MeetingConditions, type ParsedPerson, type ParseResponse } from "@/lib/schema";

export default function Home() {
  const [parse, setParse] = useState<ParseResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | undefined>();
  const resultRef = useRef<HTMLDivElement>(null);

  /** null = 아직 사용자가 안 바꿈 → 인원수 기준 기본값(과반) 사용 */
  const [userConditions, setUserConditions] = useState<MeetingConditions | null>(null);

  const total = parse?.people.length ?? 0;
  const conditions: MeetingConditions = userConditions ?? {
    minMinutes: DEFAULT_MEETING_MINUTES,
    minAttendees: Math.max(1, Math.ceil(total / 2)),
  };

  const result = useMemo(
    () =>
      parse
        ? computeSchedule(parse.people, { minMinutes: conditions.minMinutes, minAttendees: conditions.minAttendees })
        : null,
    [parse, conditions.minMinutes, conditions.minAttendees],
  );

  // 새 분석 결과가 도착했을 때만 결과로 스크롤 (조건 변경 시에는 스크롤하지 않음)
  useEffect(() => {
    if (parse) resultRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [parse?.lines]); // eslint-disable-line react-hooks/exhaustive-deps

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
      const parsed = data as ParseResponse;
      if (!parsed.people.some((p) => p.slots.length > 0)) {
        // 시간을 하나도 못 찾으면 빈 결과 대신 입력 안내
        setErrorMessage(parsed.warnings[0] ?? "답장에서 날짜·시간을 찾지 못했어요. 이름과 가능한 시간이 들어간 답장을 붙여넣어 주세요.");
        return;
      }
      setUserConditions(null);
      setParse(parsed);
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
        {parse && result ? (
          <>
            <ConditionsBar value={conditions} total={total} onChange={setUserConditions} />
            <ResultView
              parse={parse}
              result={result}
              onEditPerson={handleEditPerson}
              conditions={conditions}
              onRelaxConditions={() =>
                setUserConditions({ ...conditions, minAttendees: Math.max(1, conditions.minAttendees - 1) })
              }
            />
          </>
        ) : null}
      </div>
    </main>
  );
}
