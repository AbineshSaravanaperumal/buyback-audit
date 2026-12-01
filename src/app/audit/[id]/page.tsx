"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import ReactMarkdown from "react-markdown";
import {
  PieChart,
  Pie,
  Cell,
  Tooltip as ReTooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Legend,
} from "recharts";
import { ClassifiedBlock } from "@/lib/types";

function StatCard({ title, value }: { title: string; value: string | number }) {
  return (
    <div className="rounded-xl bg-white shadow p-4 flex flex-col items-center">
      <span className="text-sm text-gray-500 mb-1">{title}</span>
      <span className="text-xl font-medium text-green-700">{value}</span>
    </div>
  );
}

const ENERGY_COLORS = { green: "#22c55e", yellow: "#eab308", red: "#ef4444" };
const DRIP_COLORS = {
  Delegate: "#6366f1",
  Replace: "#10b981",
  Invest: "#f59e0b",
  Produce: "#3b82f6",
};

interface AuditRecord {
  id: string;
  income?: number;
  blocks: ClassifiedBlock[];
  stats: {
    totalHours?: number;
    leakHours?: number;
    buybackRate?: number;
    leakCost?: number;
    energy?: Record<string, number>;
    drip?: Record<string, number>;
  };
  report_md?: string;
}

function AuditResultContent() {
  const params = useParams<{ id: string }>();
  const id = params?.id;

  const [loading, setLoading] = useState(true);
  const [audit, setAudit] = useState<AuditRecord | null>(null);
  const [blocks, setBlocks] = useState<ClassifiedBlock[]>([]);
  const [stats, setStats] = useState<AuditRecord["stats"]>({});
  const [report, setReport] = useState<string>("");

  useEffect(() => {
    if (!id) return;
    const fetchAudit = async () => {
      try {
        const res = await fetch(`/api/audit?id=${id}`);
        const data = await res.json();
        if (data.error) {
          console.error(data);
          return;
        }
        setAudit(data);
        setBlocks(data.blocks ?? []);
        setStats(data.stats ?? {});
        setReport(data.report_md || "");
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    };
    fetchAudit();
  }, [id]);

  const handleBlockChange = <K extends keyof ClassifiedBlock>(
    index: number,
    field: K,
    value: ClassifiedBlock[K]
  ) => {
    setBlocks((prev) =>
      prev.map((block, i) => (i === index ? { ...block, [field]: value } : block))
    );
  };

  const saveEdits = async () => {
    if (!id) return;
    const payload = { auditId: id, blocks, income: audit?.income };
    const res = await fetch("/api/audit", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (data.error) {
      alert("Failed to save edits: " + data.error);
    } else {
      setStats(data.stats);
      setBlocks(data.blocks);
    }
  };

  const runReport = async () => {
    if (!id) return;
    const res = await fetch("/api/report", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ auditId: id }),
    });
    const data = await res.json();
    if (data.error) {
      alert("Report generation failed: " + data.error);
    } else {
      setReport(data.report_md);
      setStats(data.stats);
    }
  };

  if (loading) return <div className="p-8">Loading…</div>;
  if (!audit) return <div className="p-8 text-red-600">Audit not found.</div>;

  const energyData = Object.entries(stats.energy || {}).map(([key, val]) => ({
    name: key,
    value: val,
  }));
  const dripData = Object.entries(stats.drip || {}).map(([key, val]) => ({
    name: key,
    value: val,
  }));

  return (
    <main className="p-6 max-w-5xl mx-auto bg-gray-50 min-h-screen">
      <Link href="/" className="text-green-600 hover:underline mb-4 inline-block">
        ← Back to home
      </Link>
      <h1 className="text-3xl font-bold text-green-800 mb-6">Audit Results</h1>

      {/* Metric cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <StatCard
          title="Hours Audited"
          value={stats.totalHours?.toFixed(1) ?? "-"}
        />
        <StatCard title="Drain Hours" value={stats.leakHours ?? "-"} />
        <StatCard
          title="Buyback Rate"
          value={`$${stats.buybackRate?.toFixed(2) ?? "-"}`}
        />
        <StatCard
          title="Leak Cost"
          value={`$${stats.leakCost?.toFixed(2) ?? "-"}`}
        />
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-8">
        <div className="bg-white rounded-xl p-4 shadow">
          <h2 className="text-lg font-medium text-gray-800 mb-2">
            Energy Split
          </h2>
          <ResponsiveContainer width="100%" height={250}>
            <PieChart>
              <Pie
                data={energyData}
                dataKey="value"
                nameKey="name"
                outerRadius={80}
                label
              >
                {energyData.map((entry, i) => (
                  <Cell
                    key={`cell-${i}`}
                    fill={
                      ENERGY_COLORS[entry.name as keyof typeof ENERGY_COLORS] ??
                      "#94a3b8"
                    }
                  />
                ))}
              </Pie>
              <ReTooltip />
            </PieChart>
          </ResponsiveContainer>
        </div>
        <div className="bg-white rounded-xl p-4 shadow">
          <h2 className="text-lg font-medium text-gray-800 mb-2">DRIP Hours</h2>
          <ResponsiveContainer width="100%" height={250}>
            <BarChart data={dripData} layout="vertical" barCategoryGap="20%">
              <XAxis type="number" hide />
              <YAxis dataKey="name" type="category" width={80} />
              <Bar dataKey="value" fill="#22c55e">
                {dripData.map((entry, i) => (
                  <Cell
                    key={`cell-${i}`}
                    fill={
                      DRIP_COLORS[entry.name as keyof typeof DRIP_COLORS] ??
                      "#22c55e"
                    }
                  />
                ))}
              </Bar>
              <ReTooltip />
              <Legend />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Editable block table */}
      <section className="mb-8">
        <h2 className="text-xl font-semibold text-gray-800 mb-3">
          Classified Blocks (editable)
        </h2>
        <div className="overflow-x-auto">
          <table className="min-w-full bg-white rounded-lg shadow border border-gray-200">
            <thead className="bg-green-50">
              <tr>
                <th className="p-2 text-left font-medium">Title</th>
                <th className="p-2 text-left font-medium">Hours</th>
                <th className="p-2 text-left font-medium">Category</th>
                <th className="p-2 text-left font-medium">Energy</th>
                <th className="p-2 text-left font-medium">DRIP</th>
                <th className="p-2 text-left font-medium">Verdict</th>
              </tr>
            </thead>
            <tbody>
              {blocks.map((b, idx) => (
                <tr key={idx} className="border-t">
                  <td className="p-2">{b.title}</td>
                  <td className="p-2">{Number(b.hours).toFixed(2)}</td>
                  <td className="p-2">
                    <select
                      value={b.category}
                      onChange={(e) =>
                        handleBlockChange(idx, "category", e.target.value)
                      }
                      className="border rounded w-full"
                    >
                      {[
                        "Meeting",
                        "Admin",
                        "Deep Work",
                        "Sales",
                        "Content",
                        "Family-Personal",
                        "Recharge",
                        "Travel",
                        "Reactive",
                      ].map((opt) => (
                        <option key={opt} value={opt}>
                          {opt}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="p-2">
                    <select
                      value={b.energy}
                      onChange={(e) =>
                        handleBlockChange(
                          idx,
                          "energy",
                          e.target.value as ClassifiedBlock["energy"]
                        )
                      }
                      className="border rounded w-full"
                    >
                      {["green", "yellow", "red"].map((opt) => (
                        <option key={opt} value={opt}>
                          {opt}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="p-2">
                    <select
                      value={b.drip}
                      onChange={(e) =>
                        handleBlockChange(
                          idx,
                          "drip",
                          e.target.value as ClassifiedBlock["drip"]
                        )
                      }
                      className="border rounded w-full"
                    >
                      {["Delegate", "Replace", "Invest", "Produce"].map(
                        (opt) => (
                          <option key={opt} value={opt}>
                            {opt}
                          </option>
                        )
                      )}
                    </select>
                  </td>
                  <td className="p-2">
                    <select
                      value={b.verdict}
                      onChange={(e) =>
                        handleBlockChange(
                          idx,
                          "verdict",
                          e.target.value as ClassifiedBlock["verdict"]
                        )
                      }
                      className="border rounded w-full"
                    >
                      {["keep", "stop", "delegate", "eliminate"].map((opt) => (
                        <option key={opt} value={opt}>
                          {opt}
                        </option>
                      ))}
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="mt-4 flex space-x-3">
          <button
            onClick={saveEdits}
            className="px-4 py-2 bg-green-600 text-white rounded hover:bg-green-700"
          >
            Save edits (re‑calc stats)
          </button>
          <button
            onClick={runReport}
            className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
          >
            Re‑run report
          </button>
        </div>
      </section>

      {/* Markdown report */}
      <section className="bg-white rounded-xl p-6 shadow">
        <h2 className="text-xl font-semibold text-gray-800 mb-4">
          Audit Report
        </h2>
        {report ? (
          <div className="prose max-w-none">
            <ReactMarkdown>{report}</ReactMarkdown>
          </div>
        ) : (
          <p className="text-gray-500">Report not yet generated.</p>
        )}
      </section>
    </main>
  );
}

export default function AuditResultPage() {
  return (
    <Suspense fallback={<div className="p-8">Loading…</div>}>
      <AuditResultContent />
    </Suspense>
  );
}
