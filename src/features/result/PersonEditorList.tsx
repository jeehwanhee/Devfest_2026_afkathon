"use client";

import { useState } from "react";
import type { IsoDate, ParsedPerson, PersonStatus, SlotKind, TimeSlot } from "@/lib/schema";
import { formatShort, isIsoDate } from "@/lib/dates";
import Badge from "@/components/ui/Badge";
import {
  buildEditableDates,
  compareTimeSlots,
  formatSlotRange,
  isValidHhMm,
  normalizeHhMm,
  resolveEvidenceLines,
  SLOT_KIND_META,
  STATUS_META,
  summarizeSlots,
} from "./formatters";
import styles from "./ResultView.module.css";

export interface PersonEditorListProps {
  people: ParsedPerson[];
  lines: string[];
  baseDate: IsoDate;
  rangeDays: number;
  conflictNames: Set<string>;
  editingName: string | null;
  onSelectEdit: (name: string | null) => void;
  onEditPerson: (updated: ParsedPerson) => void;
}

const ALL_STATUSES: PersonStatus[] = ["confirmed", "conditional", "unparsed", "no_reply"];
const ALL_KINDS: SlotKind[] = ["available", "conditional", "unavailable"];

const TIME_PRESETS: Array<{ label: string; start: string; end: string }> = [
  { label: "오전 09~12", start: "09:00", end: "12:00" },
  { label: "오후 13~18", start: "13:00", end: "18:00" },
  { label: "저녁 18~22", start: "18:00", end: "22:00" },
  { label: "저녁 19~23", start: "19:00", end: "23:00" },
  { label: "종일 09~23", start: "09:00", end: "23:00" },
];

interface InlineEditorProps {
  person: ParsedPerson;
  editableDates: IsoDate[];
  onSave: (updated: ParsedPerson) => void;
  onCancel: () => void;
}

function InlinePersonEditor({ person, editableDates, onSave, onCancel }: InlineEditorProps) {
  const [status, setStatus] = useState<PersonStatus>(person.status);
  const [slots, setSlots] = useState<TimeSlot[]>(() => [...person.slots].sort(compareTimeSlots));
  const [summary, setSummary] = useState(person.summary);
  const [newDate, setNewDate] = useState<string>(person.slots[0]?.date ?? editableDates[0] ?? "");
  const [newStart, setNewStart] = useState("19:00");
  const [newEnd, setNewEnd] = useState("22:00");
  const [newKind, setNewKind] = useState<SlotKind>("available");
  const [error, setError] = useState<string | null>(null);

  function handleAddSlot() {
    setError(null);
    const trimmedDate = newDate.trim();
    const start = normalizeHhMm(newStart);
    const end = normalizeHhMm(newEnd);

    if (!isIsoDate(trimmedDate)) {
      setError("날짜는 YYYY-MM-DD 형식(예: 2026-12-10)으로 입력해 주세요.");
      return;
    }
    if (!isValidHhMm(start) || !isValidHhMm(end)) {
      setError("시간은 HH:MM 24시간 형식(예: 19:00, 22:00)으로 입력해 주세요.");
      return;
    }
    if (start >= end) {
      setError("종료 시간은 시작 시간보다 늦어야 합니다.");
      return;
    }

    const nextSlots = [...slots, { date: trimmedDate, start, end, kind: newKind }].sort(compareTimeSlots);
    setSlots(nextSlots);

    if (status === "unparsed" || status === "no_reply") {
      setStatus(newKind === "conditional" ? "conditional" : "confirmed");
    } else if (newKind === "conditional" && status === "confirmed") {
      setStatus("conditional");
    }
  }

  function handleChangeSlotKind(index: number, kind: SlotKind) {
    const nextSlots = slots.map((slot, i) => (i === index ? { ...slot, kind } : slot));
    setSlots(nextSlots);
    const hasConditional = nextSlots.some((slot) => slot.kind === "conditional");
    if (status === "conditional" && !hasConditional) setStatus("confirmed");
    if (status === "confirmed" && hasConditional) setStatus("conditional");
  }

  function handleRemoveSlot(index: number) {
    const nextSlots = slots.filter((_, i) => i !== index);
    setSlots(nextSlots);
    const hasConditional = nextSlots.some((slot) => slot.kind === "conditional");
    if (status === "conditional" && !hasConditional) setStatus("confirmed");
  }

  function handleFillAllDatesAvailable() {
    setError(null);
    const filled: TimeSlot[] = editableDates.map((date) => ({
      date,
      start: "09:00",
      end: "23:00",
      kind: "available",
    }));
    setSlots(filled);
    setStatus("confirmed");
    if (!summary.trim() || summary.includes("아무 때나") || summary === "답장 없음") {
      setSummary("후보 기간 전체 09:00~23:00 가능 (직접 반영)");
    }
  }

  function handleSave() {
    setError(null);
    const cleanedSlots = status === "no_reply" || status === "unparsed" ? [] : [...slots].sort(compareTimeSlots);
    if ((status === "confirmed" || status === "conditional") && cleanedSlots.length === 0) {
      setError("확정·조건부 상태는 시간대를 1개 이상 추가해야 추천 계산에 반영됩니다.");
      return;
    }
    const nextSummary = summary.trim() || summarizeSlots(cleanedSlots, status);

    onSave({
      ...person,
      status,
      slots: cleanedSlots,
      summary: nextSummary,
    });
  }

  return (
    <div className={styles.editorBox} aria-label={`${person.name} 해석 수정`}>
      <div>
        <p className={styles.editorBlockTitle}>1. 응답 상태</p>
        <div className={styles.chipRow}>
          {ALL_STATUSES.map((candidateStatus) => (
            <button
              key={candidateStatus}
              type="button"
              className={`${styles.chipButton} ${status === candidateStatus ? styles.chipActive : ""}`}
              onClick={() => setStatus(candidateStatus)}
            >
              {STATUS_META[candidateStatus].label}
            </button>
          ))}
        </div>
      </div>

      <div>
        <p className={styles.editorBlockTitle}>2. 등록된 시간대 ({slots.length}건)</p>
        {slots.length === 0 ? (
          <p className="muted" style={{ margin: 0 }}>
            등록된 시간대가 없습니다. 아래에서 날짜와 시간을 추가할 수 있어요.
          </p>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
            {slots.map((slot, index) => (
              <div key={`${slot.date}-${slot.start}-${slot.end}-${index}`} className={styles.editableSlotRow}>
                <span>{formatSlotRange(slot)}</span>
                <div className={styles.chipRow}>
                  {ALL_KINDS.map((kind) => (
                    <button
                      key={kind}
                      type="button"
                      className={`${styles.chipButton} ${slot.kind === kind ? styles.chipActive : ""}`}
                      onClick={() => handleChangeSlotKind(index, kind)}
                    >
                      {SLOT_KIND_META[kind].shortLabel}
                    </button>
                  ))}
                  <button
                    type="button"
                    className={`${styles.chipButton} ${styles.dangerButton}`}
                    onClick={() => handleRemoveSlot(index)}
                  >
                    삭제
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div>
        <p className={styles.editorBlockTitle}>3. 시간대 추가</p>
        <div className={styles.chipRow} style={{ marginBottom: 8 }}>
          {editableDates.map((date) => (
            <button
              key={date}
              type="button"
              className={`${styles.chipButton} ${newDate === date ? styles.chipActive : ""}`}
              onClick={() => setNewDate(date)}
            >
              {formatShort(date)}
            </button>
          ))}
        </div>
        <input
          type="text"
          value={newDate}
          onChange={(e) => setNewDate(e.target.value)}
          placeholder="날짜 입력 예: 2026-12-10"
          aria-label="추가할 날짜"
        />

        <div className={styles.chipRow} style={{ marginTop: 8 }}>
          {TIME_PRESETS.map((preset) => (
            <button
              key={preset.label}
              type="button"
              className={styles.chipButton}
              onClick={() => {
                setNewStart(preset.start);
                setNewEnd(preset.end);
              }}
            >
              {preset.label}
            </button>
          ))}
        </div>

        <div className={styles.timeInputGrid}>
          <input
            type="text"
            value={newStart}
            onChange={(e) => setNewStart(e.target.value)}
            placeholder="시작 시간 예: 19:00"
            aria-label="시작 시간"
          />
          <input
            type="text"
            value={newEnd}
            onChange={(e) => setNewEnd(e.target.value)}
            placeholder="종료 시간 예: 22:00"
            aria-label="종료 시간"
          />
        </div>

        <div className="row" style={{ marginTop: 8 }}>
          {ALL_KINDS.map((kind) => (
            <button
              key={kind}
              type="button"
              className={`${styles.chipButton} ${newKind === kind ? styles.chipActive : ""}`}
              onClick={() => setNewKind(kind)}
            >
              {SLOT_KIND_META[kind].label}
            </button>
          ))}
          <button type="button" className={styles.smallButton} onClick={handleAddSlot}>
            시간 추가
          </button>
          <button type="button" className={styles.smallButton} onClick={handleFillAllDatesAvailable}>
            전체 기간 가능(09~23시)
          </button>
        </div>
      </div>

      <div>
        <p className={styles.editorBlockTitle}>4. 해석 요약 메모</p>
        <input
          type="text"
          value={summary}
          onChange={(e) => setSummary(e.target.value)}
          placeholder="해석 요약 입력 예: 화·목 19시 이후 가능"
          aria-label="해석 요약"
        />
      </div>

      {error ? (
        <p className="error" role="alert" style={{ margin: 0 }}>
          {error}
        </p>
      ) : null}

      <div className="row">
        <button type="button" className="primary" onClick={handleSave}>
          수정 반영 및 재계산
        </button>
        <button type="button" onClick={onCancel}>
          취소
        </button>
      </div>
    </div>
  );
}

export default function PersonEditorList({
  people,
  lines,
  baseDate,
  rangeDays,
  conflictNames,
  editingName,
  onSelectEdit,
  onEditPerson,
}: PersonEditorListProps) {
  const editableDates = buildEditableDates(baseDate, rangeDays, people);

  return (
    <section className="card" aria-label="사람별 해석 검수 및 수정">
      <div className={styles.sectionHeader}>
        <h2 style={{ margin: 0 }}>사람별 해석 검수 · 수정 ({people.length}명)</h2>
        <span className="muted">해석을 수정하면 AI 재호출 없이 코드가 즉시 재계산합니다</span>
      </div>

      <div className={styles.personList}>
        {people.map((person) => {
          const isEditing = editingName === person.name;
          const statusMeta = STATUS_META[person.status];
          const resolved = resolveEvidenceLines(person.evidenceLines, lines);
          const hasConflict = conflictNames.has(person.name);
          const sortedSlots = [...person.slots].sort(compareTimeSlots);

          return (
            <div
              key={person.name}
              className={`${styles.personCard} ${isEditing ? styles.personCardEditing : ""}`}
            >
              <div className={styles.personHeader}>
                <div className={styles.personIdentity}>
                  <strong>{person.name}</strong>
                  <Badge tone={statusMeta.tone}>{statusMeta.label}</Badge>
                  {hasConflict ? <Badge tone="bad">시간 상충</Badge> : null}
                </div>
                <button
                  type="button"
                  className={styles.smallButton}
                  onClick={() => onSelectEdit(isEditing ? null : person.name)}
                >
                  {isEditing ? "수정 닫기" : "해석 수정"}
                </button>
              </div>

              {person.summary ? (
                <p style={{ margin: "6px 0 4px", fontSize: "0.92rem" }}>{person.summary}</p>
              ) : null}

              {sortedSlots.length > 0 ? (
                <div className={styles.slotChips}>
                  {sortedSlots.map((slot, index) => {
                    const kindClass =
                      slot.kind === "available"
                        ? styles.slotTagOk
                        : slot.kind === "conditional"
                          ? styles.slotTagWarn
                          : styles.slotTagBad;
                    return (
                      <span
                        key={`${slot.date}-${slot.start}-${slot.end}-${slot.kind}-${index}`}
                        className={`${styles.slotTag} ${kindClass}`}
                      >
                        {formatSlotRange(slot)} · {SLOT_KIND_META[slot.kind].shortLabel}
                      </span>
                    );
                  })}
                </div>
              ) : null}

              <div>
                {resolved.length > 0 ? (
                  resolved.map((ev) => (
                    <span key={ev.lineNumber} className={styles.evidenceQuote}>
                      <span className={styles.lineTag}>[{ev.tag}]</span>{" "}
                      {ev.valid ? `“${ev.text}”` : "근거 미확인 (원문 줄을 찾을 수 없음)"}
                    </span>
                  ))
                ) : (
                  <span className={styles.evidenceQuote}>
                    {person.status === "no_reply" ? "답장 기록 없음" : "근거 미확인 (연결된 원문 줄 없음)"}
                  </span>
                )}
              </div>

              {isEditing ? (
                <InlinePersonEditor
                  person={person}
                  editableDates={editableDates}
                  onSave={(updated) => {
                    onEditPerson(updated);
                    onSelectEdit(null);
                  }}
                  onCancel={() => onSelectEdit(null)}
                />
              ) : null}
            </div>
          );
        })}
      </div>
    </section>
  );
}
