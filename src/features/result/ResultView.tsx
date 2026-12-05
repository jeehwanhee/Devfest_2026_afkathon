"use client";
/**
 * 결과 화면 (소유: Gkadudcks)
 * 계약: ResultViewProps (src/lib/schema.ts) — default export 유지
 *
 * 포함 기능:
 * - 추천 시간 Top 3 세로 카드 (확정/조건부/불가/확인 필요 + 사람별 [Lxxx] 원문 근거 + 공지 문구 복사)
 * - 미확정·상충 응답 분리 패널 + 확인 리마인드 문구 복사
 * - 사람별 해석 검수 및 인라인 수정 (onEditPerson → LLM 재호출 없이 즉시 재계산)
 * - 접이식 원문 답장 줄 번호 대조 & 주간 요약 표
 */
import { useEffect, useMemo, useRef, useState } from "react";
import type { ParsedPerson, ResultViewProps } from "@/lib/schema";
import Badge from "@/components/ui/Badge";
import CandidateCard from "./CandidateCard";
import UnresolvedPanel from "./UnresolvedPanel";
import PersonEditorList from "./PersonEditorList";
import TranscriptDrawer from "./TranscriptDrawer";
import WeeklySummaryDrawer from "./WeeklySummaryDrawer";
import { formatMeetingDuration } from "./formatters";
import styles from "./ResultView.module.css";

export default function ResultView({
  parse,
  result,
  onEditPerson,
  conditions,
  onRelaxConditions,
}: ResultViewProps) {
  const [meetingTitle, setMeetingTitle] = useState("팀플 회의");
  const [editingName, setEditingName] = useState<string | null>(null);
  const [recalcNotice, setRecalcNotice] = useState<string | null>(null);
  const [showTranscript, setShowTranscript] = useState(false);
  const [showWeekly, setShowWeekly] = useState(false);
  const [shareUrl, setShareUrl] = useState<string | undefined>(undefined);
  const editorSectionRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (typeof window !== "undefined" && window.location?.origin) {
      setShareUrl(window.location.origin);
    }
  }, []);

  useEffect(() => {
    setEditingName(null);
    setRecalcNotice(null);
  }, [parse.lines]);

  const conflictNames = useMemo(
    () => new Set(result.unresolved.conflicts.map((conflict) => conflict.name)),
    [result.unresolved.conflicts],
  );

  const { highlightedLines, highlightLabel } = useMemo(() => {
    if (editingName) {
      const target = parse.people.find((person) => person.name === editingName);
      return {
        highlightedLines: new Set(target?.evidenceLines ?? []),
        highlightLabel: editingName,
      };
    }
    if (result.unresolved.conflicts.length > 0) {
      const conflictLines = new Set<number>();
      for (const conflict of result.unresolved.conflicts) {
        for (const line of conflict.lines) conflictLines.add(line);
      }
      return {
        highlightedLines: conflictLines,
        highlightLabel: "상충 응답",
      };
    }
    return { highlightedLines: new Set<number>(), highlightLabel: undefined };
  }, [editingName, parse.people, result.unresolved.conflicts]);

  function handleStartEdit(name: string) {
    setEditingName(name);
    editorSectionRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function handleEditPerson(updated: ParsedPerson) {
    onEditPerson(updated);
    setRecalcNotice(`${updated.name}님의 해석을 반영해 추천 시간을 다시 계산했습니다.`);
  }

  return (
    <section className={styles.root} aria-label="추천 결과">
      <div className={styles.topBar}>
        <div className={styles.topBadges}>
          {parse.source === "fallback" ? (
            <Badge tone="warn">예시 결과 (AI 응답 대신 사전 검증된 해석을 표시 중)</Badge>
          ) : (
            <Badge tone="ok">AI 해석 + 코드 계산</Badge>
          )}
          {conditions ? (
            <Badge tone="info">
              {formatMeetingDuration(conditions.minMinutes)} · {conditions.minAttendees}명 이상
            </Badge>
          ) : null}
        </div>
        <span className="muted">기준일 {parse.baseDate} · {parse.people.length}명 분석</span>
      </div>
      <p className={styles.engineNote}>
        AI가 단톡 답장을 사람별 시간으로 해석하고, 코드가 30분 단위 교집합·상충·미응답을 직접 계산했습니다. 해석이 다르면 아래에서 수정해 AI 재호출 없이 즉시 다시 계산할 수 있어요.
      </p>

      {parse.warnings.length > 0 ? (
        <div className={styles.warningBox} role="status">
          <strong>검증 안내 ({parse.warnings.length}건)</strong>
          <ul className={styles.warningList}>
            {parse.warnings.map((warning, index) => (
              <li key={`${warning}-${index}`}>{warning}</li>
            ))}
          </ul>
        </div>
      ) : null}

      {recalcNotice ? (
        <p className={styles.noticeBanner} role="status">
          {recalcNotice}
        </p>
      ) : null}

      <div className={styles.titleRow}>
        <span className={styles.titleLabel}>회의 이름</span>
        <input
          type="text"
          className={styles.titleInput}
          value={meetingTitle}
          onChange={(e) => setMeetingTitle(e.target.value)}
          placeholder="회의 제목 입력 (기본: 팀플 회의)"
          aria-label="회의 제목"
        />
      </div>

      {result.candidates.length === 0 ? (
        <div className="card" role="status">
          <h2>
            {conditions
              ? `${conditions.minAttendees}명 이상 모이는 시간이 없어요`
              : "겹치는 회의 시간이 없습니다"}
          </h2>
          <p className="muted" style={{ margin: 0 }}>
            {conditions
              ? `현재 조건(${formatMeetingDuration(conditions.minMinutes)} · ${conditions.minAttendees}명 이상)을 만족하는 시간이 없습니다. `
              : ""}
            {conditions && conditions.minAttendees <= 1
              ? "회의 길이를 줄이거나 아래 ‘사람별 해석 검수 · 수정’에서 시간대를 조정해 주세요."
              : "최소 참석 인원을 낮추거나 아래 ‘사람별 해석 검수 · 수정’에서 시간대를 조정하면 즉시 다시 계산됩니다."}
          </p>
          {onRelaxConditions && (!conditions || conditions.minAttendees > 1) ? (
            <div className={`row ${styles.emptyActions}`}>
              <button type="button" className="primary" onClick={onRelaxConditions}>
                조건 완화
              </button>
              {conditions ? (
                <span className="muted">
                  최소 참석 인원을 {conditions.minAttendees - 1}명으로 낮춰 다시 찾아요
                </span>
              ) : null}
            </div>
          ) : null}
        </div>
      ) : (
        result.candidates.map((candidate, index) => (
          <CandidateCard
            key={`${candidate.date}-${candidate.start}-${candidate.end}`}
            candidate={candidate}
            rank={index + 1}
            people={parse.people}
            lines={parse.lines}
            title={meetingTitle}
            minMinutes={conditions?.minMinutes}
            shareUrl={shareUrl}
          />
        ))
      )}

      <UnresolvedPanel
        unresolved={result.unresolved}
        people={parse.people}
        lines={parse.lines}
        title={meetingTitle}
        shareUrl={shareUrl}
        onStartEdit={handleStartEdit}
      />

      <div ref={editorSectionRef}>
        <PersonEditorList
          people={parse.people}
          lines={parse.lines}
          baseDate={parse.baseDate}
          rangeDays={parse.rangeDays}
          conflictNames={conflictNames}
          editingName={editingName}
          onSelectEdit={setEditingName}
          onEditPerson={handleEditPerson}
        />
      </div>

      <div className={styles.drawerControls}>
        <button type="button" onClick={() => setShowTranscript((prev) => !prev)}>
          {showTranscript
            ? "원문 답장 줄 번호 접기"
            : `원문 답장 줄 번호 보기 (${parse.lines.length}줄)`}
        </button>
        <button type="button" onClick={() => setShowWeekly((prev) => !prev)}>
          {showWeekly ? "주간 응답 요약 표 접기" : "주간 응답 요약 표 보기"}
        </button>
      </div>

      {showTranscript ? (
        <TranscriptDrawer
          lines={parse.lines}
          highlightedLines={highlightedLines}
          highlightLabel={highlightLabel}
        />
      ) : null}

      {showWeekly ? (
        <WeeklySummaryDrawer
          people={parse.people}
          baseDate={parse.baseDate}
          rangeDays={parse.rangeDays}
        />
      ) : null}
    </section>
  );
}
