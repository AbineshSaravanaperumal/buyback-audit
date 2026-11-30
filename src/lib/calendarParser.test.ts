import { describe, expect, test } from "vitest";
import { parseIcsFile, parsePlainText } from "./calendarParser";
import { join } from "path";
import { writeFileSync, unlinkSync } from "fs";

describe("ICS parser", () => {
  const tmpIcs = join(__dirname, "tmp_test.ics");

  test("single event", () => {
    const now = new Date();
    const start = new Date(now);
    start.setHours(start.getHours() - 2);
    const end = new Date(start);
    end.setHours(end.getHours() + 1);

    const formatDate = (d: Date) => {
      const pad = (n: number) => String(n).padStart(2, "0");
      return (
        d.getUTCFullYear().toString() +
        pad(d.getUTCMonth() + 1) +
        pad(d.getUTCDate()) +
        "T" +
        pad(d.getUTCHours()) +
        pad(d.getUTCMinutes()) +
        pad(d.getUTCSeconds()) +
        "Z"
      );
    };

    const icsContent = `BEGIN:VCALENDAR\nVERSION:2.0\nBEGIN:VEVENT\nUID:test1\nDTSTART:${formatDate(start)}\nDTEND:${formatDate(end)}\nSUMMARY:Single Event\nEND:VEVENT\nEND:VCALENDAR`;
    writeFileSync(tmpIcs, icsContent);
    const blocks = parseIcsFile(tmpIcs, 7);
    unlinkSync(tmpIcs);
    expect(blocks).toHaveLength(1);
    expect(blocks[0].title).toBe("Single Event");
    expect(blocks[0].hours).toBeCloseTo(1);
  });

  test("recurring event expands", () => {
    const now = new Date();
    const start = new Date(now);
    start.setDate(start.getDate() - 5);
    start.setHours(9, 0, 0, 0);
    const end = new Date(start);
    end.setHours(10);

    const formatDate = (d: Date) => {
      const pad = (n: number) => String(n).padStart(2, "0");
      return (
        d.getUTCFullYear().toString() +
        pad(d.getUTCMonth() + 1) +
        pad(d.getUTCDate()) +
        "T" +
        pad(d.getUTCHours()) +
        pad(d.getUTCMinutes()) +
        pad(d.getUTCSeconds()) +
        "Z"
      );
    };

    const icsContent = `BEGIN:VCALENDAR\nVERSION:2.0\nBEGIN:VEVENT\nUID:rec1\nDTSTART:${formatDate(start)}\nDTEND:${formatDate(end)}\nRRULE:FREQ=DAILY;COUNT=5\nSUMMARY:Daily Standup\nEND:VEVENT\nEND:VCALENDAR`;
    writeFileSync(tmpIcs, icsContent);
    const blocks = parseIcsFile(tmpIcs, 7);
    unlinkSync(tmpIcs);
    expect(blocks).toHaveLength(5);
    expect(blocks[0].hours).toBeCloseTo(1);
  });

  test("all‑day events are ignored", () => {
    const icsContent = `BEGIN:VCALENDAR\nVERSION:2.0\nBEGIN:VEVENT\nUID:all1\nDTSTART;VALUE=DATE:20231101\nDTEND;VALUE=DATE:20231102\nSUMMARY:All Day Event\nEND:VEVENT\nEND:VCALENDAR`;
    writeFileSync(tmpIcs, icsContent);
    const blocks = parseIcsFile(tmpIcs, 7);
    unlinkSync(tmpIcs);
    expect(blocks).toHaveLength(0);
  });
});

describe("Plain‑text parser", () => {
  test("valid lines are parsed", () => {
    const now = new Date();
    const start = new Date(now);
    start.setHours(start.getHours() - 3);
    const end = new Date(start);
    end.setHours(end.getHours() + 2);
    const txt = `Work Session | ${start.toISOString()} | ${end.toISOString()}\nBad line without dates\nAnother | 2023-01-01T00:00:00Z | 2023-01-01T01:00:00Z`;
    const blocks = parsePlainText(txt, 7);
    expect(blocks).toHaveLength(1);
    expect(blocks[0].title).toBe("Work Session");
    expect(blocks[0].hours).toBeCloseTo(2);
  });
});
