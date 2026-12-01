import { callGroq } from "./groq";
import { AuditBlocksArraySchema } from "./auditSchema";
import { ClassifiedBlock, ParsedBlock } from "./types";

const CLASSIFY_SYSTEM_PROMPT = `You are a time-audit classifier using Dan Martell's Buyback Principle (DRIP Matrix: Delegate, Replace, Invest, Produce) and Energy Audit (green = energizing, yellow = neutral, red = draining).
Given the user's goal, strengths, and a JSON array of calendar time blocks (title, hours), return ONLY a JSON array with the exact same length and order.
Each element must be an object with:
- "title": string (matching the input block)
- "hours": number (matching the input block)
- "category": one of "Meeting" | "Admin" | "Deep Work" | "Sales" | "Content" | "Family-Personal" | "Recharge" | "Travel" | "Reactive"
- "energy": one of "green" | "yellow" | "red"
- "drip": one of "Delegate" | "Replace" | "Invest" | "Produce"
- "right_direction": boolean
- "right_person": boolean
- "verdict": one of "keep" | "stop" | "delegate" | "eliminate"

Output ONLY valid JSON (a JSON array), with no markdown code fences or commentary.`;

function extractJsonArray(raw: string): unknown {
  const trimmed = raw.trim();
  const withoutFences = trimmed
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/, "")
    .trim();
  return JSON.parse(withoutFences);
}

function fallbackClassify(blocks: ParsedBlock[]): ClassifiedBlock[] {
  return blocks.map((b) => ({
    ...b,
    category: "Deep Work",
    energy: "yellow",
    drip: "Produce",
    right_direction: true,
    right_person: true,
    verdict: "keep",
  }));
}

export async function classifyBlocks(
  blocks: ParsedBlock[],
  goal: string,
  strengths: string
): Promise<ClassifiedBlock[]> {
  if (blocks.length === 0) return [];

  const payload = {
    goal,
    strengths,
    blocks: blocks.map((b) => ({
      title: b.title,
      hours: Number(b.hours.toFixed(2)),
    })),
  };

  try {
    const raw = await callGroq(
      [
        { role: "system", content: CLASSIFY_SYSTEM_PROMPT },
        { role: "user", content: JSON.stringify(payload) },
      ],
      "llama-3.3-70b-versatile"
    );

    const parsedJson = extractJsonArray(raw);
    const validated = AuditBlocksArraySchema.parse(parsedJson);

    return blocks.map((orig, idx) => {
      const classified = validated[idx];
      if (!classified) {
        return fallbackClassify([orig])[0];
      }
      return {
        ...orig,
        category: classified.category,
        energy: classified.energy,
        drip: classified.drip,
        right_direction: classified.right_direction,
        right_person: classified.right_person,
        verdict: classified.verdict,
      };
    });
  } catch (err) {
    console.error("Block classification fallback triggered:", err);
    return fallbackClassify(blocks);
  }
}
