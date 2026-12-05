"use client";

import type { IsoDate, ParsedPerson } from "@/lib/schema";
import { formatShort } from "@/lib/dates";
import { buildEditableDates, compareTimeSlots, SLOT_KIND_META } from "./formatters";
import styles from "./ResultView.module.css";

export interface WeeklySummaryDrawerProps {
  people: ParsedPerson[];
  baseDate: IsoDate;
  rangeDays: number;
}

export default function WeeklySummaryDrawer({
  people,
  baseDate,
  rangeDays,
}: WeeklySummaryDrawerProps) {
  const dates = buildEditableDates(baseDate, rangeDays, people);

  return (
    <section className="card" aria-label="주간 응답 요약 표">
      <div className={styles.sectionHeader}>
        <h2 style={{ margin: 0 }}>주간 응답 요약 표</h2>
        <span className="muted">가로로 스크롤해 요일별 가능·불가 현황을 비교할 수 있어요</span>
      </div>
      <div className={styles.tableWrap}>
        <table className={styles.weeklyTable}>
          <thead>
            <tr>
              <th>이름</th>
              {dates.map((date) => (
                <th key={date}>{formatShort(date)}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {people.map((person) => (
              <tr key={person.name}>
                <td>
                  <strong>{person.name}</strong>
                </td>
                {dates.map((date) => {
                  const daySlots = person.slots.filter((s) => s.date === date).sort(compareTimeSlots);
                  if (daySlots.length === 0) {
                    return (
                      <td key={date} className="muted">
                        -
                      </td>
                    );
                  }
                  return (
                    <td key={date}>
                      <div className={styles.weeklyCellSlots}>
                        {daySlots.map((slot, idx) => {
                          const slotClass =
                            slot.kind === "available"
                              ? styles.weeklySlotAvailable
                              : slot.kind === "conditional"
                                ? styles.weeklySlotConditional
                                : styles.weeklySlotUnavailable;
                          return (
                            <div
                              key={`${slot.start}-${slot.end}-${idx}`}
                              className={`${styles.weeklySlot} ${slotClass}`}
                            >
                              {SLOT_KIND_META[slot.kind].shortLabel} {slot.start}~{slot.end}
                            </div>
                          );
                        })}
                      </div>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
