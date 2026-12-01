"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabaseClient";

function buildSampleSchedule(): string {
  const iso = (daysAgo: number, hour: number, durationHrs: number) => {
    const start = new Date();
    start.setDate(start.getDate() - daysAgo);
    start.setHours(hour, 0, 0, 0);
    const end = new Date(start.getTime() + durationHrs * 3600 * 1000);
    return `${start.toISOString()} | ${end.toISOString()}`;
  };

  return [
    `Deep Product Strategy | ${iso(1, 9, 2)}`,
    `Inbox & Admin Cleanup | ${iso(1, 11, 1.5)}`,
    `Customer Discovery Calls | ${iso(2, 14, 2)}`,
    `Ad-hoc Slack & Reactive Fixes | ${iso(2, 16, 1.5)}`,
    `Weekly Team Sync | ${iso(3, 10, 1)}`,
  ].join("\n");
}

export default function NewAuditPage() {
  const router = useRouter();
  const [goal, setGoal] = useState("");
  const [strengths, setStrengths] = useState("");
  const [income, setIncome] = useState("150000");
  const [lookbackDays, setLookbackDays] = useState("7");
  const [icsText, setIcsText] = useState("");
  const [fileName, setFileName] = useState("");
  const [plainText, setPlainText] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) {
      setIcsText("");
      setFileName("");
      return;
    }
    setFileName(file.name);
    const text = await file.text();
    setIcsText(text);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!icsText.trim() && !plainText.trim()) {
      setError("Please upload an .ics calendar file or paste schedule blocks.");
      return;
    }

    setSubmitting(true);
    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();

      const headers: Record<string, string> = {
        "Content-Type": "application/json",
      };
      if (session?.access_token) {
        headers.Authorization = `Bearer ${session.access_token}`;
      }

      const res = await fetch("/api/audit", {
        method: "POST",
        headers,
        body: JSON.stringify({
          goal,
          strengths,
          income: Number(income) || 0,
          lookbackDays: Number(lookbackDays) || 7,
          icsText,
          plainText,
        }),
      });

      const data = (await res.json()) as { id?: string; error?: string };
      if (!res.ok || !data.id) {
        setError(data.error || "Failed to run audit.");
        return;
      }

      router.push(`/audit/${data.id}`);
    } catch (err) {
      console.error(err);
      setError("Something went wrong while running your audit.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="p-6 max-w-2xl mx-auto min-h-screen">
      <Link
        href="/"
        className="text-green-600 hover:underline mb-4 inline-block"
      >
        ← Back to home
      </Link>
      <h1 className="text-3xl font-bold text-green-800 mb-2">
        Run Buyback Audit
      </h1>
      <p className="text-gray-600 mb-6">
        Upload an exported <code>.ics</code> calendar or paste time blocks to
        identify energy drains and buyback opportunities.
      </p>

      <form
        onSubmit={handleSubmit}
        className="bg-white rounded-xl shadow p-6 space-y-4"
      >
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Primary Goal
          </label>
          <input
            type="text"
            placeholder="e.g., Focus on high-leverage product & sales work"
            value={goal}
            onChange={(e) => setGoal(e.target.value)}
            className="w-full border rounded px-3 py-2 text-gray-900"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Core Strengths
          </label>
          <input
            type="text"
            placeholder="e.g., Strategy, coding, closing enterprise deals"
            value={strengths}
            onChange={(e) => setStrengths(e.target.value)}
            className="w-full border rounded px-3 py-2 text-gray-900"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Annual Income (USD)
            </label>
            <input
              type="number"
              min="0"
              value={income}
              onChange={(e) => setIncome(e.target.value)}
              className="w-full border rounded px-3 py-2 text-gray-900"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Lookback Window (days)
            </label>
            <input
              type="number"
              min="1"
              max="90"
              value={lookbackDays}
              onChange={(e) => setLookbackDays(e.target.value)}
              className="w-full border rounded px-3 py-2 text-gray-900"
            />
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Upload Calendar (.ics)
          </label>
          <input
            type="file"
            accept=".ics,text/calendar"
            onChange={handleFileChange}
            className="block w-full text-sm text-gray-700"
          />
          {fileName && (
            <p className="text-xs text-green-700 mt-1">Loaded: {fileName}</p>
          )}
        </div>

        <div>
          <div className="flex items-center justify-between mb-1">
            <label className="block text-sm font-medium text-gray-700">
              Or Paste Schedule Blocks (Title | Start ISO | End ISO)
            </label>
            <button
              type="button"
              onClick={() => setPlainText(buildSampleSchedule())}
              className="text-xs text-green-700 hover:underline"
            >
              Fill sample schedule
            </button>
          </div>
          <textarea
            rows={5}
            placeholder="Deep Work | 2026-11-30T09:00:00Z | 2026-11-30T11:00:00Z"
            value={plainText}
            onChange={(e) => setPlainText(e.target.value)}
            className="w-full border rounded px-3 py-2 text-sm font-mono text-gray-900"
          />
        </div>

        {error && (
          <p className="text-sm text-red-600 bg-red-50 p-3 rounded">{error}</p>
        )}

        <button
          type="submit"
          disabled={submitting}
          className="w-full bg-green-600 text-white rounded py-2.5 font-medium hover:bg-green-700 disabled:opacity-60 transition"
        >
          {submitting ? "Analyzing schedule…" : "Generate Audit"}
        </button>
      </form>
    </main>
  );
}
