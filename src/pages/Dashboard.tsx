import { Link } from "react-router-dom";
import { useWorkflows, useWorkflowsLoaded } from "../lib/store";
import { seedSampleWorkflows } from "../lib/samples";
import { money, Section, StatCard, StatusBadge } from "../components/ui";
import { WORKFLOW_STATUSES, type WorkflowStatus } from "../types";

export default function Dashboard() {
  const workflows = useWorkflows();
  const loaded = useWorkflowsLoaded();

  const byStatus = (s: WorkflowStatus) => workflows.filter((w) => w.status === s);
  const countable = workflows.filter((w) => w.status !== "archived");
  const hoursSaved = countable.reduce((sum, w) => sum + w.plan.hoursSavedPerMonth, 0);
  const clientValue = countable.reduce((sum, w) => sum + w.plan.monthlyValue, 0);

  const byClient = new Map<string, typeof workflows>();
  for (const w of workflows) {
    const key = w.intake.clientName || "(No client)";
    byClient.set(key, [...(byClient.get(key) ?? []), w]);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Dashboard</h1>
          <p className="text-sm text-slate-500">Your automation pipeline at a glance.</p>
        </div>
        <Link
          to="/builder"
          className="rounded-lg bg-brand-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-brand-700"
        >
          + New Workflow
        </Link>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        <StatCard label="Total Workflows" value={workflows.length} />
        <StatCard label="Draft" value={byStatus("draft").length} />
        <StatCard label="Approved" value={byStatus("approved").length} />
        <StatCard label="Active" value={byStatus("active").length} />
        <StatCard label="Est. Hours Saved" value={`${Math.round(hoursSaved * 10) / 10}`} sub="per month, all non-archived" />
        <StatCard label="Est. Client Value" value={money(clientValue)} sub="per month, all non-archived" />
      </div>

      {!loaded && workflows.length === 0 ? (
        <p className="rounded-xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
          Loading workflows…
        </p>
      ) : workflows.length === 0 ? (
        <Section title="Get started">
          <p className="text-sm text-slate-600">
            No workflows yet. Build one from scratch, start from a template, or load sample data to
            explore the app.
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <Link
              to="/builder"
              className="rounded-lg bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700"
            >
              Open the Builder
            </Link>
            <Link
              to="/templates"
              className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              Browse Templates
            </Link>
            <button
              onClick={seedSampleWorkflows}
              className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              Load Sample Workflows
            </button>
          </div>
        </Section>
      ) : (
        <div className="grid gap-6 lg:grid-cols-2">
          <Section title="Workflows by status">
            <div className="space-y-2">
              {WORKFLOW_STATUSES.map((s) => {
                const list = byStatus(s);
                const pct = workflows.length ? Math.round((list.length / workflows.length) * 100) : 0;
                return (
                  <div key={s} className="flex items-center gap-3">
                    <span className="w-20 text-sm capitalize text-slate-600">{s}</span>
                    <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-100">
                      <div className="h-full rounded-full bg-brand-500" style={{ width: `${pct}%` }} />
                    </div>
                    <span className="w-8 text-right text-sm font-medium text-slate-700">{list.length}</span>
                  </div>
                );
              })}
            </div>
          </Section>

          <Section title="Workflows by client">
            <ul className="divide-y divide-slate-100">
              {[...byClient.entries()]
                .sort((a, b) => b[1].length - a[1].length)
                .map(([client, list]) => (
                  <li key={client} className="flex items-center justify-between py-2">
                    <div>
                      <p className="text-sm font-medium text-slate-800">{client}</p>
                      <p className="text-xs text-slate-500">
                        {list.length} workflow{list.length === 1 ? "" : "s"} ·{" "}
                        {money(list.reduce((s, w) => s + w.plan.monthlyValue, 0))}/mo est. value
                      </p>
                    </div>
                    <Link
                      to={`/library?client=${encodeURIComponent(client)}`}
                      className="text-sm font-medium text-brand-600 hover:text-brand-700"
                    >
                      View →
                    </Link>
                  </li>
                ))}
            </ul>
          </Section>

          <div className="lg:col-span-2">
            <Section title="Recent workflows">
              <ul className="divide-y divide-slate-100">
                {[...workflows]
                  .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
                  .slice(0, 6)
                  .map((w) => (
                    <li key={w.id} className="flex items-center justify-between gap-3 py-2.5">
                      <div className="min-w-0">
                        <Link
                          to={`/workflow/${w.id}`}
                          className="truncate text-sm font-medium text-slate-900 hover:text-brand-700"
                        >
                          {w.intake.workflowType || "Workflow"} — {w.intake.clientName || "(No client)"}
                        </Link>
                        <p className="text-xs text-slate-500">
                          {w.intake.department} · updated {new Date(w.updatedAt).toLocaleDateString()}
                        </p>
                      </div>
                      <div className="flex shrink-0 items-center gap-3">
                        <span className="hidden text-sm text-slate-600 sm:block">
                          {money(w.plan.monthlyValue)}/mo
                        </span>
                        <StatusBadge status={w.status} />
                      </div>
                    </li>
                  ))}
              </ul>
            </Section>
          </div>
        </div>
      )}
    </div>
  );
}
