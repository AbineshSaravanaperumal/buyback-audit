// src/app/api/audit/route.ts
import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabaseAdmin";

/**
 * Supports:
 *   GET  ?id=<auditId>   – returns audit row (stats, blocks, report_md, public flag)
 *   DELETE ?id=<auditId> – (future) not used now
 */
export async function GET(req: Request) {
  const url = new URL(req.url);
  const auditId = url.searchParams.get("id");
  if (!auditId) return NextResponse.json({ error: "auditId required" }, { status: 400 });

  const { data, error } = await supabaseAdmin
    .from("audits")
    .select("id, user_id, created_at, goal, strengths, income, lookback_days, stats, blocks, report_md, share_slug, is_public")
    .eq("id", auditId)
    .single();

  if (error) return NextResponse.json({ error: "Audit not found", details: error.message }, { status: 404 });

  return NextResponse.json(data);
}

export async function PUT(req: Request) {
  const { auditId, blocks: updatedBlocks, income } = await req.json();
  if (!auditId || !updatedBlocks) return NextResponse.json({ error: "auditId and blocks required" }, { status: 400 });

  // Re‑compute stats locally
  const { computeStats } = await import("@/lib/stats");
  const stats = computeStats(updatedBlocks as any, income);

  const { error } = await supabaseAdmin
    .from("audits")
    .update({ blocks: updatedBlocks, stats })
    .eq("id", auditId);
  if (error) return NextResponse.json({ error: "Failed to update audit", details: error.message }, { status: 500 });

  return NextResponse.json({ stats, blocks: updatedBlocks });
}
  const url = new URL(req.url);
  const auditId = url.searchParams.get("id");
  if (!auditId) return NextResponse.json({ error: "auditId required" }, { status: 400 });

  const { data, error } = await supabaseAdmin
    .from("audits")
    .select("id, user_id, created_at, goal, strengths, income, lookback_days, stats, blocks, report_md, share_slug, is_public")
    .eq("id", auditId)
    .single();

  if (error) return NextResponse.json({ error: "Audit not found", details: error.message }, { status: 404 });

  return NextResponse.json(data);
}
