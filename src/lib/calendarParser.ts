import { readFileSync } from "fs";
import ical, { CalendarComponent, VEvent } from "node-ical";
import { ParsedBlock } from "./types";

function getSummaryText(summary: VEvent["summary"] | undefined): string {
  if (!summary) return "Untitled";
  if (typeof summary === "string") return summary || "Untitled";
  return summary.val || "Untitled";
}

/**
 * Parse raw .ics content and return expanded blocks within lookbackDays.
 */
export function parseIcsString(
  raw: string,
  lookbackDays: number = 7
): ParsedBlock[] {
  const data = ical.sync.parseICS(raw);

  const now = new Date();
  const startWindow = new Date(now);
  startWindow.setDate(startWindow.getDate() - lookbackDays);

  const blocks: ParsedBlock[] = [];

  for (const key in data) {
    const comp = data[key] as CalendarComponent | undefined;
    if (!comp || comp.type !== "VEVENT") continue;
    const event = comp as VEvent;

    if (!event.start || !event.end) continue;
    // Skip all-day events (both dates at midnight)
    if (
      event.start instanceof Date &&
      event.end instanceof Date &&
      event.start.getHours() === 0 &&
      event.start.getMinutes() === 0 &&
      event.end.getHours() === 0 &&
      event.end.getMinutes() === 0
    ) {
      continue;
    }

    const pushIfInWindow = (s: Date, e: Date) => {
      if (e < startWindow || s > now) return;
      const start = s < startWindow ? startWindow : s;
      const end = e > now ? now : e;
      const hours = (end.getTime() - start.getTime()) / 1000 / 3600;
      if (hours <= 0) return;
      blocks.push({
        title: getSummaryText(event.summary),
        start,
        end,
        hours,
      });
    };

    if (event.rrule) {
      const between = event.rrule.between(startWindow, now, true);
      const durationMs =
        (event.end?.getTime() ?? 0) - (event.start?.getTime() ?? 0);
      for (const occ of between) {
        const occStart = new Date(occ);
        const occEnd = new Date(occStart.getTime() + durationMs);
        pushIfInWindow(occStart, occEnd);
      }
    } else {
      pushIfInWindow(event.start as Date, event.end as Date);
    }
  }

  return blocks;
}

/**
 * Parse an uploaded .ics file from disk and return expanded blocks.
 */
export function parseIcsFile(
  icsPath: string,
  lookbackDays: number = 7
): ParsedBlock[] {
  const raw = readFileSync(icsPath, "utf-8");
  return parseIcsString(raw, lookbackDays);
}

/**
 * Parse plain-text where each line is `<title> | <start ISO> | <end ISO>`.
 */
export function parsePlainText(
  text: string,
  lookbackDays: number = 7
): ParsedBlock[] {
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  const now = new Date();
  const startWindow = new Date(now);
  startWindow.setDate(startWindow.getDate() - lookbackDays);

  const blocks: ParsedBlock[] = [];

  for (const line of lines) {
    const parts = line.split(/[|,]/).map((p) => p.trim());
    if (parts.length < 3) continue;
    const [title, startStr, endStr] = parts;
    const start = new Date(startStr);
    const end = new Date(endStr);
    if (isNaN(start.getTime()) || isNaN(end.getTime())) continue;
    if (end < startWindow || start > now) continue;
    const clampedStart = start < startWindow ? startWindow : start;
    const clampedEnd = end > now ? now : end;
    const hours =
      (clampedEnd.getTime() - clampedStart.getTime()) / 1000 / 3600;
    if (hours <= 0) continue;
    blocks.push({
      title: title || "Untitled",
      start: clampedStart,
      end: clampedEnd,
      hours,
    });
  }

  return blocks;
}
