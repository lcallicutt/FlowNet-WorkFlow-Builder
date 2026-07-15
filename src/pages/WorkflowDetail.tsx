import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  deleteWorkflow,
  setWorkflowStatus,
  updateWorkflow,
  useWorkflows,
} from "../lib/store";
import WorkflowDiagram from "../components/WorkflowDiagram";
import {
  BulletList,
  CheckList,
  ComplexityBadge,
  money,
  Section,
  StatCard,
  StatusBadge,
} from "../components/ui";
import { WORKFLOW_STATUSES } from "../types";

export default function WorkflowDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const workflows = useWorkflows();
  const wf = workflows.find((w) => w.id === id);
  const [notesDraft, setNotesDraft] = useState<string | null>(null);

  if (!wf) {
    return (
      <div className="py-16 text-center">
        <p className="text-slate-600">Workflow not found.</p>
        <Link to="/library" className="mt-2 inline-block text-sm font-medium text-brand-600">
          ← Back to library
        </Link>
      </div>
    );
  }

  const { intake, plan } = wf;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              {intake.workflowType || "Workflow"} — {intake.clientName}
            </h1>
            <StatusBadge status={wf.status} />
          </div>
          <p className="mt-1 text-sm text-slate-500">
            {intake.department}
            {intake.industry ? ` · ${intake.industry}` : ""} · created{" "}
            {new Date(wf.createdAt).toLocaleDateString()} · v{wf.versions.length}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={wf.status}
            onChange={(e) => setWorkflowStatus(wf.id, e.target.value as (typeof WORKFLOW_STATUSES)[number])}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium capitalize"
          >
            {WORKFLOW_STATUSES.map((s) => (
              <option key={s} value={s} className="capitalize">
                {s}
              </option>
            ))}
          </select>
          <button
            onClick={() => navigate("/builder", { state: { intake } })}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            Revise inputs
          </button>
          <button
            onClick={() => {
              if (confirm("Delete this workflow? This cannot be undone.")) {
                deleteWorkflow(wf.id);
                navigate("/library");
              }
            }}
            className="rounded-lg border border-rose-200 bg-white px-3 py-2 text-sm font-semibold text-rose-600 hover:bg-rose-50"
          >
            Delete
          </button>
        </div>
      </div>

      {/* Key numbers */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        <StatCard label="Hours Saved" value={`${plan.hoursSavedPerMonth}/mo`} sub={`~${Math.round(plan.automationCoverage * 100)}% of manual effort`} />
        <StatCard label="Monthly Value" value={money(plan.monthlyValue)} sub={`at $${intake.hourlyRate}/hr`} />
        <StatCard label="Complexity" value={<ComplexityBadge score={plan.complexityScore} />} />
        <StatCard label="Platform" value={plan.recommendedPlatform} />
        <StatCard label="Setup Fee" value={money(plan.setupFee)} sub="suggested" />
        <StatCard label="Monthly Support" value={money(plan.monthlyFee)} sub="suggested" />
      </div>

      <Section title="Executive summary">
        <p className="text-sm leading-6 text-slate-700">{plan.executiveSummary}</p>
      </Section>

      <div className="grid gap-6 lg:grid-cols-2">
        <Section title="Current-state process" subtitle="How it works today">
          {plan.currentState.length > 0 ? (
            <ol className="space-y-2">
              {plan.currentState.map((s, i) => (
                <li key={i} className="flex gap-3 text-sm text-slate-700">
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-slate-200 text-xs font-semibold text-slate-600">
                    {i + 1}
                  </span>
                  {s}
                </li>
              ))}
            </ol>
          ) : (
            <p className="text-sm text-slate-500">{intake.currentProcess || "Not documented."}</p>
          )}
          {intake.delaysBottlenecks.length > 0 && (
            <div className="mt-4 rounded-lg bg-amber-50 p-3">
              <p className="text-xs font-semibold uppercase tracking-wide text-amber-800">Bottlenecks</p>
              <ul className="mt-1 list-disc pl-4 text-sm text-amber-900">
                {intake.delaysBottlenecks.map((d, i) => (
                  <li key={i}>{d}</li>
                ))}
              </ul>
            </div>
          )}
        </Section>

        <Section title="Future-state workflow map" subtitle="Trigger → Conditions → Actions → Decisions → Human Review → Output → Logging → Error Handling">
          <WorkflowDiagram steps={plan.futureState} />
        </Section>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Section title="Recommended technology stack">
          <BulletList items={plan.techStack} />
        </Section>
        <Section title="Required integrations">
          {plan.integrations.length > 0 ? (
            <BulletList items={plan.integrations} />
          ) : (
            <p className="text-sm text-slate-500">No external applications recorded — confirm during discovery.</p>
          )}
        </Section>
        <Section title="Human approval points">
          <BulletList items={plan.humanApprovalPoints} />
        </Section>
        <Section title="Exception-handling rules">
          <BulletList items={plan.exceptionRules} />
        </Section>
      </div>

      <Section title="Data & security considerations">
        <BulletList items={plan.dataSecurity} />
      </Section>

      <Section title="Implementation plan" subtitle="Phased checklist from kickoff to handoff">
        <div className="grid gap-5 md:grid-cols-2">
          {plan.implementationPhases.map((phase) => (
            <div key={phase.name}>
              <p className="text-sm font-semibold text-slate-800">{phase.name}</p>
              <div className="mt-2">
                <CheckList items={phase.tasks} />
              </div>
            </div>
          ))}
        </div>
      </Section>

      <Section title="Testing checklist" subtitle="Every scenario must pass in sandbox before cutover">
        <CheckList items={plan.testingChecklist} />
      </Section>

      <Section title="Risks">
        <BulletList items={plan.risks} />
      </Section>

      <Section title="Pricing recommendation">
        <div className="grid gap-4 sm:grid-cols-3">
          <div className="rounded-lg border border-slate-200 p-4">
            <p className="text-xs uppercase tracking-wide text-slate-500">One-time setup</p>
            <p className="mt-1 text-xl font-bold text-slate-900">{money(plan.setupFee)}</p>
            <p className="mt-1 text-xs text-slate-500">
              Based on complexity {plan.complexityScore}/10 and {plan.integrations.length || 1} integration(s).
            </p>
          </div>
          <div className="rounded-lg border border-slate-200 p-4">
            <p className="text-xs uppercase tracking-wide text-slate-500">Monthly support</p>
            <p className="mt-1 text-xl font-bold text-slate-900">{money(plan.monthlyFee)}</p>
            <p className="mt-1 text-xs text-slate-500">≈12% of monthly value delivered (min $97).</p>
          </div>
          <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-4">
            <p className="text-xs uppercase tracking-wide text-emerald-700">Client ROI</p>
            <p className="mt-1 text-xl font-bold text-emerald-800">
              {plan.monthlyFee > 0 ? `${Math.round((plan.monthlyValue / plan.monthlyFee) * 10) / 10}×` : "—"}
            </p>
            <p className="mt-1 text-xs text-emerald-700">
              {money(plan.monthlyValue)} value vs {money(plan.monthlyFee)} support fee.
            </p>
          </div>
        </div>
      </Section>

      <div className="grid gap-6 lg:grid-cols-2">
        <Section title="Notes">
          <textarea
            rows={5}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
            placeholder="Discovery notes, client feedback, open questions…"
            value={notesDraft ?? wf.notes}
            onChange={(e) => setNotesDraft(e.target.value)}
          />
          {notesDraft !== null && notesDraft !== wf.notes && (
            <button
              onClick={() => {
                updateWorkflow(wf.id, { notes: notesDraft });
                setNotesDraft(null);
              }}
              className="mt-2 rounded-lg bg-brand-600 px-4 py-1.5 text-sm font-semibold text-white hover:bg-brand-700"
            >
              Save notes
            </button>
          )}
        </Section>

        <Section title="Version history">
          <ol className="space-y-2">
            {[...wf.versions].reverse().map((v) => (
              <li key={v.version} className="flex items-baseline gap-3 text-sm">
                <span className="shrink-0 rounded bg-slate-100 px-1.5 py-0.5 text-xs font-semibold text-slate-600">
                  v{v.version}
                </span>
                <span className="text-slate-700">{v.note}</span>
                <span className="ml-auto shrink-0 text-xs text-slate-400">
                  {new Date(v.date).toLocaleDateString()}
                </span>
              </li>
            ))}
          </ol>
        </Section>
      </div>
    </div>
  );
}
