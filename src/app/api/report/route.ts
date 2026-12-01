import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabaseAdmin";
import { callGroq } from "@/lib/groq";
import { reportSystemPrompt } from "@/lib/reportPrompt";
import { computeStats } from "@/lib/stats";
import { ClassifiedBlock } from "@/lib/types";
import { checkRate } from "@/lib/checkRate";

/** POST – generate a markdown audit report */
export async function POST(req: Request) {
  const {
    auditId,
    blocks: incomingBlocks,
    income: incomingIncome,
  } = (await req.json()) as {
    auditId?: string;
    blocks?: ClassifiedBlock[];
    income?: number;
  };
  if (!auditId) {
    return NextResponse.json({ error: "auditId required" }, { status: 400 });
  }

  const supabaseAdmin = getSupabaseAdmin();

  // 1. Get user ID for rate-limiting
  const { data: owner, error: ownerErr } = await supabaseAdmin
    .from("audits")
    .select("user_id")
    .eq("id", auditId)
    .single();

  if (ownerErr) {
    return NextResponse.json(
      { error: "Audit not found", details: ownerErr.message },
      { status: 404 }
    );
  }
  const userId = owner.user_id as string;
  if (!checkRate(userId)) {
    return NextResponse.json(
      { error: "Rate limit exceeded (5/h)" },
      { status: 429 }
    );
  }

  // 2. Load full audit row if blocks/income not supplied
  let auditRow: { blocks?: ClassifiedBlock[]; income?: number } = {};
  if (!incomingBlocks || incomingIncome === undefined) {
    const { data, error } = await supabaseAdmin
      .from("audits")
      .select("blocks, income")
      .eq("id", auditId)
      .single();

    if (error) {
      return NextResponse.json(
        { error: "Audit not found", details: error.message },
        { status: 404 }
      );
    }
    auditRow = data as { blocks?: ClassifiedBlock[]; income?: number };
  }

  const blocks: ClassifiedBlock[] = incomingBlocks ?? auditRow.blocks ?? [];
  const income: number = incomingIncome ?? auditRow.income ?? 0;

  // 3. Compute statistics for the model
  const stats = computeStats(blocks, income);

  // 4. Build Groq prompt (system + JSON payload)
  const userMessage = JSON.stringify({ stats, blocks }, null, 2);
  const reportMd = await callGroq(
    [
      { role: "system", content: reportSystemPrompt },
      { role: "user", content: userMessage },
    ],
    "llama-3.3-70b-versatile"
  );

  // 5. Persist the markdown report
  const { error: saveErr } = await supabaseAdmin
    .from("audits")
    .update({ report_md: reportMd })
    .eq("id", auditId);

  if (saveErr) {
    return NextResponse.json(
      { error: "Failed to store report", details: saveErr.message },
      { status: 500 }
    );
  }
  return NextResponse.json({ report_md: reportMd, stats });
}
