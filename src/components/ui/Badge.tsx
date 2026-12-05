import type { ReactNode } from "react";

export type BadgeTone = "neutral" | "ok" | "warn" | "bad" | "info";

export interface BadgeProps {
  tone?: BadgeTone;
  children: ReactNode;
  className?: string;
}

const TONE_CLASS: Record<BadgeTone, string> = {
  neutral: "badge",
  ok: "badge ok",
  warn: "badge warn",
  bad: "badge bad",
  info: "badge",
};

export default function Badge({ tone = "neutral", children, className }: BadgeProps) {
  const infoStyle =
    tone === "info"
      ? { color: "var(--primary)", borderColor: "var(--primary)", background: "rgba(47, 91, 234, 0.08)" }
      : undefined;

  return (
    <span className={className ? `${TONE_CLASS[tone]} ${className}` : TONE_CLASS[tone]} style={infoStyle}>
      {children}
    </span>
  );
}
