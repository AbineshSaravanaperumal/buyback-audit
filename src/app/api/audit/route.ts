import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabaseAdmin";
import { parseIcsString, parsePlainText } from "@/lib/calendarParser";
import { classifyBlocks } from "@/lib/classifyBlocks";
import { computeStats } from "@/lib/stats";
import { callGroq } from "@/lib/groq";
import { reportSystemPrompt } from "@/lib/reportPrompt";
import { checkRate } from "@/lib/checkRate";
import { ClassifiedBlock, ParsedBlock } from "@/lib/types";

const GUEST_USER_ID = "00000000-0000-0000-0000-000000000000";

async function resolveUserId(req: Request): Promise<string> {
  const authHeader = req.headers.get("authorization");
  const token = authHeader?.startsWith("Bearer ")
    ? authHeader.slice(7).trim()
    : null;

  if (!token) return GUEST_USER_ID;

  try {
    const supabaseAdmin = getSupabaseAdmin();
    const { data, error } = await supabaseAdmin.auth.getUser(token);
    if (!error && data.user?.id) {
      return data.user.id;
    }
  } catch {
    // Fall back to guest user id when token validation fails
  }
  return GUEST_USER_ID;
}

/** GET ?id=<auditId> or ?list=1 – return single audit row or authenticated user's history */
export async function GET(req: Request) {
  const url = new URL(req.url);
  const auditId = url.searchParams.get("id");
  const list = url.searchParams.get("list");
  const supabaseAdmin = getSupabaseAdmin();

  if (list === "1") {
    const userId = await resolveUserId(req);
    if (userId === GUEST_USER_ID) {
      return NextResponse.json({ audits: [] });
    }
    const { data, error } = await supabaseAdmin
      .from("audits")
      .select("id, created_at, goal, income, lookback_days, stats")
      .eq("user_id", userId)
      .order("created_at", { ascending: false });

    if (error) {
      return NextResponse.json(
        { error: "Failed to fetch history", details: error.message },
        { status: 500 }
      );
    }
    return NextResponse.json({ audits: data ?? [] });
  }

  if (!auditId) {
    return NextResponse.json({ error: "auditId required" }, { status: 400 });
  }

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

/** POST – parse calendar/text, classify blocks, compute stats, store audit, and return { id } */
export async function POST(req: Request) {
  const body = (await req.json()) as {
    icsText?: string;
    plainText?: string;
    goal?: string;
    strengths?: string;
    income?: number;
    lookbackDays?: number;
  };

  const lookbackDays = Number(body.lookbackDays) || 7;
  const income = Number(body.income) || 0;
  const goal = body.goal?.trim() || "";
  const strengths = body.strengths?.trim() || "";

  const userId = await resolveUserId(req);
  if (!checkRate(userId, 10)) {
    return NextResponse.json(
      { error: "Rate limit exceeded. Please try again later." },
      { status: 429 }
    );
  }

  let parsed: ParsedBlock[] = [];
  if (body.icsText?.trim()) {
    parsed = parsed.concat(parseIcsString(body.icsText, lookbackDays));
  }
  if (body.plainText?.trim()) {
    parsed = parsed.concat(parsePlainText(body.plainText, lookbackDays));
  }

  if (parsed.length === 0) {
    return NextResponse.json(
      {
        error:
          "No valid calendar events found within the selected lookback window.",
      },
      { status: 400 }
    );
  }

  const classified = await classifyBlocks(parsed, goal, strengths);
  const stats = computeStats(classified, income);

  let reportMd = "";
  try {
    reportMd = await callGroq(
      [
        { role: "system", content: reportSystemPrompt },
        {
          role: "user",
          content: JSON.stringify(
            { goal, strengths, stats, blocks: classified },
            null,
            2
          ),
        },
      ],
      "llama-3.3-70b-versatile"
    );
  } catch (err) {
    console.error("Initial report generation failed:", err);
  }

  const supabaseAdmin = getSupabaseAdmin();
  const { data, error } = await supabaseAdmin
    .from("audits")
    .insert({
      user_id: userId,
      goal,
      strengths,
      income,
      lookback_days: lookbackDays,
      stats,
      blocks: classified,
      report_md: reportMd,
    })
    .select("id")
    .single();

  if (error || !data) {
    return NextResponse.json(
      {
        error: "Failed to save audit",
        details: error?.message ?? "Unknown error",
      },
      { status: 500 }
    );
  }

  return NextResponse.json({ id: data.id });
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
