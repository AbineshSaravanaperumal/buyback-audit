// src/app/api/report/route.ts
import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { callGroq } from "@/lib/groq";
import { reportSystemPrompt } from "@/lib/reportPrompt";
import { computeStats } from "@/lib/stats";
import { ClassifiedBlock } from "@/lib/types";

/** POST /api/report
 * Body:
 * {
 *   "auditId": string,
 *   "blocks": ClassifiedBlock[],   // optional – if omitted we load from DB
 *   "income": number               // needed for stats (may be omitted if DB has it)
 * }
 */
export async function POST(req: Request) {
  // Simple in‑memory rate limit (5 per hour per user)
  const { auditId } = await req.json();
  // The auditId is enough to identify the user via the audit row later
  // We'll fetch the audit to get its user_id
  const { data: audit, error: fetchErr } = await supabaseAdmin
    .from("audits")
    .select("user_id")
    .eq("id", auditId)
    .single();
  if (fetchErr) return NextResponse.json({ error: "Audit not found", details: fetchErr.message }, { status: 404 });

  const userId = audit.user_id as string;
  if (!checkRate(userId)) return NextResponse.json({ error: "Rate limit exceeded (5/h)" }, { status: 429 });

  // existing logic follows …
  const { auditId, blocks: incomingBlocks, income: incomingIncome } = await req.json();

  if (!auditId) return NextResponse.json({ error: "auditId required" }, { status: 400 });

  // Load audit row (blocks & income) if not provided
  let auditRow: any;
  if (!incomingBlocks || incomingIncome === undefined) {
    const { data, error } = await supabaseAdmin
      .from("audits")
      .select("id, income, blocks")
      .eq("id", auditId)
      .single();
    if (error) return NextResponse.json({ error: "Audit not found", details: error.message }, { status: 404 });
    auditRow = data;
  }

  const blocks: ClassifiedBlock[] = incomingBlocks ?? auditRow.blocks;
  const income = incomingIncome ?? auditRow.income;

  // Re‑compute stats (in case blocks changed)
  const stats = computeStats(blocks as any, income);

  // Build the second Groq prompt – we embed the stats and blocks as JSON for the model to use.
  const userMessage = JSON.stringify({ stats, blocks }, null, 2);

  const response = await callGroq(
    [
      { role: "system", content: reportSystemPrompt },
      { role: "user", content: userMessage },
    ],
    "llama-3.3-70b-versatile"
  );

  // Store markdown report in the audit row
  const { error } = await supabaseAdmin
    .from("audits")
    .update({ report_md: response })
    .eq("id", auditId);
  if (error) {
    return NextResponse.json({ error: "Failed to store report", details: error.message }, { status: 500 });
  }

  return NextResponse.json({ report_md: response, stats });
}
