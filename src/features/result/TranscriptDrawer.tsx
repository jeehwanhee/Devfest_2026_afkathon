"use client";

import Badge from "@/components/ui/Badge";
import { formatLineNumber } from "./formatters";
import styles from "./ResultView.module.css";

export interface TranscriptDrawerProps {
  lines: string[];
  highlightedLines: Set<number>;
  highlightLabel?: string;
}

export default function TranscriptDrawer({
  lines,
  highlightedLines,
  highlightLabel,
}: TranscriptDrawerProps) {
  return (
    <section className="card" aria-label="원문 답장 줄 번호 대조">
      <div className={styles.sectionHeader}>
        <h2 style={{ margin: 0 }}>원문 답장 대조 ({lines.length}줄)</h2>
        {highlightLabel ? <Badge tone="info">{highlightLabel} 근거 강조 중</Badge> : null}
      </div>
      <ol className={styles.transcriptList}>
        {lines.map((line, index) => {
          const lineNumber = index + 1;
          const highlighted = highlightedLines.has(lineNumber);
          return (
            <li
              key={lineNumber}
              className={`${styles.transcriptRow} ${highlighted ? styles.transcriptHighlighted : ""}`}
            >
              <span className={styles.lineTag}>[{formatLineNumber(lineNumber)}]</span>
              <span>{line || "(빈 줄)"}</span>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
