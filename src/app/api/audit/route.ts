import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabaseAdmin";
import { computeStats } from "@/lib/stats";
import { ClassifiedBlock } from "@/lib/types";

/** GET ?id=<auditId> – return audit row */
export async function GET(req: Request) {
  const url = new URL(req.url);
  const auditId = url.searchParams.get("id");
  if (!auditId) {
    return NextResponse.json({ error: "auditId required" }, { status: 400 });
  }

  const supabaseAdmin = getSupabaseAdmin();
  const { data, error } = await supabaseAdmin
    .from("audits")
    .select(
      "id, user_id, created_at, goal, strengths, income, lookback_days, stats, blocks, report_md, share_slug, is_public"
    )
    .eq("id", auditId)
    .single();

  if (error) {
    return NextResponse.json(
      { error: "Audit not found", details: error.message },
      { status: 404 }
    );
  }
  return NextResponse.json(data);
}

/** PUT – update blocks & recompute stats */
export async function PUT(req: Request) {
  const {
    auditId,
    blocks: updatedBlocks,
    income,
  } = (await req.json()) as {
    auditId?: string;
    blocks?: ClassifiedBlock[];
    income?: number;
  };
  if (!auditId || !updatedBlocks) {
    return NextResponse.json(
      { error: "auditId and blocks required" },
      { status: 400 }
    );
  }

  const stats = computeStats(updatedBlocks, income ?? 0);
  const supabaseAdmin = getSupabaseAdmin();
  const { error } = await supabaseAdmin
    .from("audits")
    .update({ blocks: updatedBlocks, stats })
    .eq("id", auditId);

  if (error) {
    return NextResponse.json(
      { error: "Failed to update audit", details: error.message },
      { status: 500 }
    );
  }
  return NextResponse.json({ stats, blocks: updatedBlocks });
}
