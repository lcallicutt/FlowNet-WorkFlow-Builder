import { useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useWorkflows } from "../lib/store";
import { ComplexityBadge, money, StatusBadge } from "../components/ui";
import { WORKFLOW_STATUSES } from "../types";

function uniq(values: string[]): string[] {
  return [...new Set(values.filter(Boolean))].sort();
}

export default function Library() {
  const workflows = useWorkflows();
  const [params, setParams] = useSearchParams();
  const [search, setSearch] = useState("");

  const filters = {
    client: params.get("client") ?? "",
    department: params.get("department") ?? "",
    industry: params.get("industry") ?? "",
    status: params.get("status") ?? "",
    complexity: params.get("complexity") ?? "",
    platform: params.get("platform") ?? "",
    type: params.get("type") ?? "",
  };

  const setFilter = (key: string, value: string) => {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    setParams(next, { replace: true });
  };

  const options = useMemo(
    () => ({
      client: uniq(workflows.map((w) => w.intake.clientName)),
      department: uniq(workflows.map((w) => w.intake.department)),
      industry: uniq(workflows.map((w) => w.intake.industry)),
      platform: uniq(workflows.map((w) => w.plan.recommendedPlatform)),
      type: uniq(workflows.map((w) => w.intake.workflowType)),
    }),
    [workflows],
  );

  const filtered = workflows.filter((w) => {
    if (filters.client && w.intake.clientName !== filters.client) return false;
    if (filters.department && w.intake.department !== filters.department) return false;
    if (filters.industry && w.intake.industry !== filters.industry) return false;
    if (filters.status && w.status !== filters.status) return false;
    if (filters.platform && w.plan.recommendedPlatform !== filters.platform) return false;
    if (filters.type && w.intake.workflowType !== filters.type) return false;
    if (filters.complexity) {
      const s = w.plan.complexityScore;
      const band = s <= 3 ? "simple" : s <= 6 ? "moderate" : "complex";
      if (band !== filters.complexity) return false;
    }
    if (search) {
      const haystack = [
        w.intake.clientName,
        w.intake.workflowType,
        w.intake.currentProcess,
        w.intake.trigger,
        w.intake.desiredOutcome,
        w.plan.executiveSummary,
      ]
        .join(" ")
        .toLowerCase();
      if (!haystack.includes(search.toLowerCase())) return false;
    }
    return true;
  });

  const selectCls =
    "rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm text-slate-700 focus:border-brand-500 focus:outline-none";

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Workflow Library</h1>
          <p className="text-sm text-slate-500">
            {filtered.length} of {workflows.length} workflows
          </p>
        </div>
        <Link
          to="/builder"
          className="rounded-lg bg-brand-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-brand-700"
        >
          + New Workflow
        </Link>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search workflows by client, process, trigger, or outcome…"
          className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
        />
        <div className="mt-3 flex flex-wrap gap-2">
          <select value={filters.client} onChange={(e) => setFilter("client", e.target.value)} className={selectCls}>
            <option value="">All clients</option>
            {options.client.map((o) => (
              <option key={o}>{o}</option>
            ))}
          </select>
          <select
            value={filters.department}
            onChange={(e) => setFilter("department", e.target.value)}
            className={selectCls}
          >
            <option value="">All departments</option>
            {options.department.map((o) => (
              <option key={o}>{o}</option>
            ))}
          </select>
          <select
            value={filters.industry}
            onChange={(e) => setFilter("industry", e.target.value)}
            className={selectCls}
          >
            <option value="">All industries</option>
            {options.industry.map((o) => (
              <option key={o}>{o}</option>
            ))}
          </select>
          <select value={filters.status} onChange={(e) => setFilter("status", e.target.value)} className={selectCls}>
            <option value="">All statuses</option>
            {WORKFLOW_STATUSES.map((s) => (
              <option key={s} value={s} className="capitalize">
                {s}
              </option>
            ))}
          </select>
          <select
            value={filters.complexity}
            onChange={(e) => setFilter("complexity", e.target.value)}
            className={selectCls}
          >
            <option value="">Any complexity</option>
            <option value="simple">Simple (1–3)</option>
            <option value="moderate">Moderate (4–6)</option>
            <option value="complex">Complex (7–10)</option>
          </select>
          <select
            value={filters.platform}
            onChange={(e) => setFilter("platform", e.target.value)}
            className={selectCls}
          >
            <option value="">All platforms</option>
            {options.platform.map((o) => (
              <option key={o}>{o}</option>
            ))}
          </select>
          <select value={filters.type} onChange={(e) => setFilter("type", e.target.value)} className={selectCls}>
            <option value="">All workflow types</option>
            {options.type.map((o) => (
              <option key={o}>{o}</option>
            ))}
          </select>
          {(search || [...params.keys()].length > 0) && (
            <button
              onClick={() => {
                setSearch("");
                setParams(new URLSearchParams(), { replace: true });
              }}
              className="rounded-lg px-2.5 py-1.5 text-sm font-medium text-brand-600 hover:bg-brand-50"
            >
              Clear filters
            </button>
          )}
        </div>
      </div>

      {filtered.length === 0 ? (
        <p className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
          No workflows match. Adjust filters or{" "}
          <Link to="/builder" className="font-medium text-brand-600">
            build a new one
          </Link>
          .
        </p>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {filtered.map((w) => (
            <Link
              key={w.id}
              to={`/workflow/${w.id}`}
              className="group rounded-xl border border-slate-200 bg-white p-4 shadow-sm transition hover:border-brand-300 hover:shadow"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="truncate font-semibold text-slate-900 group-hover:text-brand-700">
                    {w.intake.workflowType || "Workflow"}
                  </p>
                  <p className="text-sm text-slate-500">
                    {w.intake.clientName || "(No client)"} · {w.intake.department}
                  </p>
                </div>
                <StatusBadge status={w.status} />
              </div>
              <p className="mt-2 line-clamp-2 text-sm text-slate-600">{w.intake.desiredOutcome}</p>
              <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                <ComplexityBadge score={w.plan.complexityScore} />
                <span className="rounded-full bg-slate-100 px-2.5 py-0.5 font-medium text-slate-600">
                  {w.plan.recommendedPlatform}
                </span>
                <span className="ml-auto font-medium text-slate-700">
                  {w.plan.hoursSavedPerMonth} hrs · {money(w.plan.monthlyValue)}/mo
                </span>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
