"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabaseClient";

interface AuditSummary {
  id: string;
  created_at: string;
  goal: string | null;
  lookback_days: number | null;
  stats: {
    totalHours?: number;
    leakHours?: number;
    leakCost?: number;
  } | null;
}

export default function HistoryPage() {
  const [audits, setAudits] = useState<AuditSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [signedIn, setSignedIn] = useState(false);

  useEffect(() => {
    const load = async () => {
      try {
        const {
          data: { session },
        } = await supabase.auth.getSession();

        if (!session?.access_token) {
          setSignedIn(false);
          return;
        }
        setSignedIn(true);

        const res = await fetch("/api/audit?list=1", {
          headers: { Authorization: `Bearer ${session.access_token}` },
        });
        const data = (await res.json()) as { audits?: AuditSummary[] };
        setAudits(data.audits ?? []);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  if (loading) return <div className="p-8">Loading…</div>;

  return (
    <main className="p-6 max-w-4xl mx-auto min-h-screen">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-3xl font-bold text-green-800">Audit History</h1>
        <Link
          href="/audit"
          className="rounded bg-green-600 px-4 py-2 text-white hover:bg-green-700"
        >
          New audit
        </Link>
      </div>

      {!signedIn ? (
        <p className="text-gray-600">
          Please{" "}
          <Link href="/login" className="text-green-700 underline">
            sign in
          </Link>{" "}
          to view your saved audits.
        </p>
      ) : audits.length === 0 ? (
        <p className="text-gray-600">No audits yet. Run your first audit!</p>
      ) : (
        <div className="space-y-3">
          {audits.map((a) => (
            <Link
              key={a.id}
              href={`/audit/${a.id}`}
              className="block bg-white rounded-xl shadow p-4 hover:border-green-500 border border-transparent transition"
            >
              <div className="flex justify-between items-center">
                <div>
                  <div className="font-semibold text-gray-900">
                    {a.goal || "Untitled Audit"}
                  </div>
                  <div className="text-xs text-gray-500">
                    {new Date(a.created_at).toLocaleString()} ·{" "}
                    {a.lookback_days ?? 7}d lookback
                  </div>
                </div>
                <div className="text-right text-sm text-green-700 font-medium">
                  {a.stats?.totalHours?.toFixed(1) ?? "0"} hrs audited
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </main>
  );
}
