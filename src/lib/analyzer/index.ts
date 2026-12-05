import type {
  Candidate,
  ComputeSchedule,
  Conflict,
  ParsedPerson,
  SlotKind,
} from "../schema";

const SLOT_MINUTES = 30;
const DAY_MINUTES = 24 * 60;
type Mark = SlotKind | "unknown";

interface TimeRange {
  start: number;
  end: number;
}

interface EvidenceRange extends TimeRange {
  lines: number[];
}

interface Block extends TimeRange {
  date: string;
  marks: Mark[];
}

type DayAvailability = Record<SlotKind, EvidenceRange[]> & { possible: EvidenceRange[] };

interface PersonAvailability {
  name: string;
  replied: boolean;
  parsed: boolean;
  conditional: boolean;
  days: Map<string, DayAvailability>;
  conflicts: Map<string, EvidenceRange[]>;
}

export function toMinutes(time: string): number {
  if (!/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(time)) {
    return time === "24:00" ? DAY_MINUTES : Number.NaN;
  }
  return Number(time.slice(0, 2)) * 60 + Number(time.slice(3));
}

export function toHhMm(minutes: number): string {
  const hour = String(Math.floor(minutes / 60)).padStart(2, "0");
  const minute = String(minutes % 60).padStart(2, "0");
  return `${hour}:${minute}`;
}

function isDate(date: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return false;
  const time = Date.parse(`${date}T00:00:00Z`);
  return Number.isFinite(time) && new Date(time).toISOString().slice(0, 10) === date;
}

function overlaps(first: TimeRange, second: TimeRange): boolean {
  return first.start < second.end && second.start < first.end;
}

function covers(ranges: TimeRange[], meeting: TimeRange): boolean {
  let coveredUntil = meeting.start;
  for (const range of ranges) {
    if (range.start > coveredUntil) return false;
    coveredUntil = Math.max(coveredUntil, range.end);
    if (coveredUntil >= meeting.end) return true;
  }
  return false;
}

function byStart(first: TimeRange, second: TimeRange): number {
  return first.start - second.start;
}

function collectAvailability(people: ParsedPerson[]): PersonAvailability[] {
  const byName = new Map<string, PersonAvailability>();
  for (const entry of people) {
    const name = entry.name.trim();
    if (!name) continue;

    let person = byName.get(name);
    if (!person) {
      person = {
        name,
        replied: false,
        parsed: false,
        conditional: false,
        days: new Map(),
        conflicts: new Map(),
      };
      byName.set(name, person);
    }

    if (entry.status === "no_reply") continue;
    person.replied = true;
    if (entry.status === "unparsed") continue;
    person.parsed = true;
    person.conditional ||= entry.status === "conditional";
    const lines = entry.evidenceLines.filter((line) => Number.isSafeInteger(line) && line > 0);

    for (const slot of entry.slots) {
      const start = toMinutes(slot.start);
      const end = toMinutes(slot.end);
      if (!isDate(slot.date) || !(start < end)) continue;

      let day = person.days.get(slot.date);
      if (!day) {
        day = { available: [], conditional: [], unavailable: [], possible: [] };
        person.days.set(slot.date, day);
      }
      day[slot.kind].push({ start, end, lines });
      person.conditional ||= slot.kind === "conditional";
    }
  }

  for (const person of byName.values()) {
    for (const [date, day] of person.days) {
      day.available.sort(byStart);
      day.possible = [...day.available, ...day.conditional].sort(byStart);
      const conflicts: EvidenceRange[] = [];
      for (const possible of day.possible) {
        for (const unavailable of day.unavailable) {
          if (!overlaps(possible, unavailable)) continue;
          conflicts.push({
            start: Math.max(possible.start, unavailable.start),
            end: Math.min(possible.end, unavailable.end),
            lines: [...possible.lines, ...unavailable.lines],
          });
        }
      }
      if (conflicts.length > 0) person.conflicts.set(date, conflicts);
    }
  }
  return [...byName.values()];
}

function describeConflict(person: PersonAvailability): Conflict | undefined {
  const days = [...person.conflicts].sort(([first], [second]) => first.localeCompare(second));
  const firstDay = days[0];
  if (!firstDay) return;

  const [date, ranges] = firstDay;
  const firstRange = ranges.reduce((earliest, range) => range.start < earliest.start ? range : earliest);
  const lines = new Set<number>();
  for (const [, conflicts] of days) {
    for (const { lines: sourceLines } of conflicts) {
      for (const line of sourceLines) lines.add(line);
    }
  }
  return {
    name: person.name,
    lines: [...lines].sort((first, second) => first - second),
    reason: `가능과 불가 응답이 겹칩니다. 첫 상충 시간은 ${date} ${toHhMm(firstRange.start)}~${toHhMm(firstRange.end)}입니다.`,
  };
}

function classify(person: PersonAvailability, date: string, meeting: TimeRange): Mark {
  const day = person.days.get(date);
  if (!day || person.conflicts.get(date)?.some((range) => overlaps(range, meeting))) {
    return "unknown";
  }
  if (day.unavailable.some((range) => overlaps(range, meeting))) return "unavailable";
  if (covers(day.available, meeting)) return "available";
  if (covers(day.possible, meeting)) return "conditional";
  return "unknown";
}

function makeCandidate(people: PersonAvailability[], block: Block): Candidate {
  const names: Record<Mark, string[]> = {
    available: [], conditional: [], unavailable: [], unknown: [],
  };
  people.forEach((person, index) => names[block.marks[index]].push(person.name));
  return {
    date: block.date,
    start: toHhMm(block.start),
    end: toHhMm(block.end),
    availableNames: names.available,
    conditionalNames: names.conditional,
    unavailableNames: names.unavailable,
    unknownNames: names.unknown,
    total: people.length,
  };
}

export const computeSchedule: ComputeSchedule = (people, opts = {}) => {
  const { minMinutes = 60, dayStart = "09:00", dayEnd = "23:00", topK = 3, minAttendees = 1 } = opts;
  const start = toMinutes(dayStart);
  const end = toMinutes(dayEnd);
  if (!(start < end) || !Number.isFinite(minMinutes) || minMinutes <= 0
      || !Number.isSafeInteger(topK) || topK < 0) {
    throw new RangeError("Invalid schedule options");
  }
  const duration = Math.ceil(minMinutes / SLOT_MINUTES) * SLOT_MINUTES;
  const firstStart = Math.ceil(start / SLOT_MINUTES) * SLOT_MINUTES;
  const participants = collectAvailability(people);
  const requestedAttendees = Number.isFinite(minAttendees) ? Math.round(minAttendees) : 1;
  const attendanceThreshold = Math.min(Math.max(1, requestedAttendees), Math.max(1, participants.length));
  const dates = new Set<string>();
  const conflicts: Conflict[] = [];
  for (const person of participants) {
    for (const date of person.days.keys()) dates.add(date);
    const conflict = describeConflict(person);
    if (conflict) conflicts.push(conflict);
  }

  const blocks: Block[] = [];
  for (const date of [...dates].sort()) {
    let current: Block | undefined;
    for (let start = firstStart; start + duration <= end; start += SLOT_MINUTES) {
      const meeting = { start, end: start + duration };
      const marks = participants.map((person) => classify(person, date, meeting));
      const attendance = marks.filter((mark) => mark === "available" || mark === "conditional").length;
      const usable = attendance >= attendanceThreshold;
      if (usable && current && current.marks.every((mark, index) => mark === marks[index])) {
        current.end = meeting.end;
        continue;
      }
      if (current) blocks.push(current);
      current = usable ? { date, ...meeting, marks } : undefined;
    }
    if (current) blocks.push(current);
  }
  const candidates = blocks.map((block) => makeCandidate(participants, block));
  // Candidates are generated chronologically. Stable sorting preserves that order for equal counts.
  candidates.sort((first, second) =>
    second.availableNames.length - first.availableNames.length
    || second.conditionalNames.length - first.conditionalNames.length,
  );

  return {
    candidates: candidates.slice(0, topK),
    unresolved: {
      noReply: participants.filter((person) => !person.replied).map((person) => person.name),
      unparsed: participants.filter((person) => person.replied && !person.parsed).map((person) => person.name),
      conditional: participants.filter((person) => person.conditional).map((person) => person.name),
      conflicts,
    },
  };
};

export default computeSchedule;
