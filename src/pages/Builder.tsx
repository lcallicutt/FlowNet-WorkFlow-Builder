import { useMemo, useState } from "react";
import { useLocation, useNavigate, useSearchParams } from "react-router-dom";
import {
  DEPARTMENTS,
  INDUSTRIES,
  WORKFLOW_TYPES,
  emptyIntake,
  type WorkflowIntake,
} from "../types";
import { estimateSavings, recommendPlatform } from "../lib/generator";
import { createWorkflow } from "../lib/store";
import { TEMPLATES } from "../lib/templates";
import { money } from "../components/ui";

const STEPS = [
  "Business Context",
  "Current Process",
  "Trigger & Frequency",
  "Applications",
  "Pain Points",
  "Future State",
  "Human Approvals",
  "Exceptions & Risks",
  "Savings",
  "Review & Generate",
];

const inputCls =
  "w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none focus:ring-1 focus:ring-brand-500";
const labelCls = "block text-sm font-medium text-slate-700";
const hintCls = "mt-1 text-xs text-slate-500";

function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <div>
      <label className={labelCls}>{label}</label>
      <div className="mt-1.5">{children}</div>
      {hint && <p className={hintCls}>{hint}</p>}
    </div>
  );
}

/** Textarea whose lines map to a string[] field. */
function LinesField({
  label,
  hint,
  value,
  onChange,
  placeholder,
  rows = 5,
}: {
  label: string;
  hint?: string;
  value: string[];
  onChange: (v: string[]) => void;
  placeholder?: string;
  rows?: number;
}) {
  const [text, setText] = useState(value.join("\n"));
  return (
    <Field label={label} hint={hint ?? "One item per line."}>
      <textarea
        className={inputCls}
        rows={rows}
        value={text}
        placeholder={placeholder}
        onChange={(e) => {
          setText(e.target.value);
          onChange(
            e.target.value
              .split("\n")
              .map((l) => l.trim())
              .filter(Boolean),
          );
        }}
      />
    </Field>
  );
}

export default function Builder() {
  const navigate = useNavigate();
  const location = useLocation();
  const [params] = useSearchParams();

  const initial = useMemo<WorkflowIntake>(() => {
    const fromState = (location.state as { intake?: WorkflowIntake } | null)?.intake;
    if (fromState) return { ...emptyIntake(), ...fromState };
    const templateId = params.get("template");
    const template = TEMPLATES.find((t) => t.id === templateId);
    return template ? { ...template.intake } : emptyIntake();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const [intake, setIntake] = useState<WorkflowIntake>(initial);
  const [step, setStep] = useState(0);

  const set = <K extends keyof WorkflowIntake>(key: K, value: WorkflowIntake[K]) =>
    setIntake((prev) => ({ ...prev, [key]: value }));

  const savings = estimateSavings(intake);
  const platform = recommendPlatform(intake);

  const stepValid = (): string | null => {
    if (step === 0 && !intake.clientName.trim()) return "Enter a business or client name to continue.";
    if (step === 1 && !intake.currentProcess.trim() && intake.currentSteps.length === 0)
      return "Describe the current process or list its steps.";
    if (step === 2 && !intake.trigger.trim()) return "Describe what starts this process.";
    if (step === 5 && !intake.desiredOutcome.trim()) return "Describe the desired outcome.";
    return null;
  };
  const [error, setError] = useState<string | null>(null);

  const next = () => {
    const problem = stepValid();
    if (problem) {
      setError(problem);
      return;
    }
    setError(null);
    setStep((s) => Math.min(s + 1, STEPS.length - 1));
  };
  const back = () => {
    setError(null);
    setStep((s) => Math.max(s - 1, 0));
  };

  const [saving, setSaving] = useState(false);
  const generate = async () => {
    const problem = stepValid();
    if (problem) {
      setError(problem);
      return;
    }
    setSaving(true);
    try {
      const wf = await createWorkflow(intake);
      navigate(`/workflow/${wf.id}`);
    } catch {
      setError("Could not save the workflow — is the API server running?");
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Workflow Builder</h1>
        <p className="text-sm text-slate-500">
          A guided intake — answer what you know; everything can be revised later.
        </p>
      </div>

      {/* Progress */}
      <div>
        <div className="flex items-center justify-between text-xs font-medium text-slate-500">
          <span>
            Step {step + 1} of {STEPS.length}: <span className="text-slate-800">{STEPS[step]}</span>
          </span>
          <span>{Math.round(((step + 1) / STEPS.length) * 100)}%</span>
        </div>
        <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-slate-200">
          <div
            className="h-full rounded-full bg-brand-500 transition-all"
            style={{ width: `${((step + 1) / STEPS.length) * 100}%` }}
          />
        </div>
      </div>

      <div className="space-y-5 rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        {step === 0 && (
          <>
            <Field label="Business or client name *">
              <input
                className={inputCls}
                value={intake.clientName}
                onChange={(e) => set("clientName", e.target.value)}
                placeholder="e.g., Summit Plumbing Co."
              />
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Department">
                <select className={inputCls} value={intake.department} onChange={(e) => set("department", e.target.value)}>
                  <option value="">Select…</option>
                  {DEPARTMENTS.map((d) => (
                    <option key={d}>{d}</option>
                  ))}
                </select>
              </Field>
              <Field label="Industry">
                <select className={inputCls} value={intake.industry} onChange={(e) => set("industry", e.target.value)}>
                  <option value="">Select…</option>
                  {INDUSTRIES.map((d) => (
                    <option key={d}>{d}</option>
                  ))}
                </select>
              </Field>
            </div>
            <Field label="Workflow type" hint="Used for filtering and platform recommendations.">
              <select className={inputCls} value={intake.workflowType} onChange={(e) => set("workflowType", e.target.value)}>
                <option value="">Select…</option>
                {WORKFLOW_TYPES.map((d) => (
                  <option key={d}>{d}</option>
                ))}
              </select>
            </Field>
          </>
        )}

        {step === 1 && (
          <>
            <Field label="Describe the current process *" hint="Plain language — how does this work today?">
              <textarea
                className={inputCls}
                rows={4}
                value={intake.currentProcess}
                onChange={(e) => set("currentProcess", e.target.value)}
                placeholder="e.g., Leads arrive by email; someone copies them into a spreadsheet and follows up when they can."
              />
            </Field>
            <LinesField
              label="Steps currently performed"
              value={intake.currentSteps}
              onChange={(v) => set("currentSteps", v)}
              placeholder={"Notice the notification email\nCopy details into the spreadsheet\nSend a follow-up email\n…"}
              rows={7}
            />
            <LinesField
              label="People involved"
              value={intake.peopleInvolved}
              onChange={(v) => set("peopleInvolved", v)}
              placeholder={"Office admin\nSales rep"}
              rows={3}
            />
          </>
        )}

        {step === 2 && (
          <>
            <Field label="Trigger — what starts this process? *">
              <input
                className={inputCls}
                value={intake.trigger}
                onChange={(e) => set("trigger", e.target.value)}
                placeholder="e.g., New lead submits the website contact form"
              />
            </Field>
            <Field label="How many times per month does this happen?">
              <input
                type="number"
                min={1}
                className={inputCls}
                value={intake.frequencyPerMonth}
                onChange={(e) => set("frequencyPerMonth", Math.max(0, Number(e.target.value)))}
              />
            </Field>
          </>
        )}

        {step === 3 && (
          <LinesField
            label="Applications used today"
            hint="One per line — CRMs, inboxes, spreadsheets, phone systems, anything touched during the process."
            value={intake.applicationsUsed}
            onChange={(v) => set("applicationsUsed", v)}
            placeholder={"Gmail\nGoogle Sheets\nQuickBooks"}
            rows={6}
          />
        )}

        {step === 4 && (
          <>
            <LinesField
              label="Repetitive tasks"
              hint="The steps someone does the same way every time — these are prime automation targets."
              value={intake.repetitiveTasks}
              onChange={(v) => set("repetitiveTasks", v)}
              rows={4}
            />
            <LinesField
              label="Delays and bottlenecks"
              value={intake.delaysBottlenecks}
              onChange={(v) => set("delaysBottlenecks", v)}
              rows={3}
            />
            <LinesField
              label="Errors or risks in the current process"
              value={intake.errorsRisks}
              onChange={(v) => set("errorsRisks", v)}
              rows={3}
            />
          </>
        )}

        {step === 5 && (
          <Field
            label="Desired outcome *"
            hint="If this ran perfectly with no human effort, what would happen?"
          >
            <textarea
              className={inputCls}
              rows={4}
              value={intake.desiredOutcome}
              onChange={(e) => set("desiredOutcome", e.target.value)}
              placeholder="e.g., Every lead gets a CRM record, an instant reply, an owner, and a follow-up task within 5 minutes."
            />
          </Field>
        )}

        {step === 6 && (
          <LinesField
            label="Human approval points"
            hint="Steps where a person must review or approve before the workflow continues. Leave empty if none."
            value={intake.approvalPoints}
            onChange={(v) => set("approvalPoints", v)}
            placeholder={"Owner approves the escalation email before it sends"}
            rows={4}
          />
        )}

        {step === 7 && (
          <LinesField
            label="Exceptions and edge cases"
            hint="Situations the automation should NOT handle automatically — they'll be routed to a manual-review queue."
            value={intake.exceptions}
            onChange={(v) => set("exceptions", v)}
            placeholder={"Lead is an existing customer\nDisputed invoice"}
            rows={5}
          />
        )}

        {step === 8 && (
          <>
            <div className="grid gap-4 sm:grid-cols-3">
              <Field label="Occurrences / month">
                <input
                  type="number"
                  min={0}
                  className={inputCls}
                  value={intake.frequencyPerMonth}
                  onChange={(e) => set("frequencyPerMonth", Math.max(0, Number(e.target.value)))}
                />
              </Field>
              <Field label="Minutes per occurrence">
                <input
                  type="number"
                  min={0}
                  className={inputCls}
                  value={intake.minutesPerOccurrence}
                  onChange={(e) => set("minutesPerOccurrence", Math.max(0, Number(e.target.value)))}
                />
              </Field>
              <Field label="Hourly labor value ($)">
                <input
                  type="number"
                  min={0}
                  className={inputCls}
                  value={intake.hourlyRate}
                  onChange={(e) => set("hourlyRate", Math.max(0, Number(e.target.value)))}
                />
              </Field>
            </div>
            <div className="rounded-lg bg-brand-50 p-4 text-sm">
              <p className="font-semibold text-brand-900">Live savings estimate</p>
              <div className="mt-2 grid grid-cols-2 gap-2 text-brand-900 sm:grid-cols-4">
                <div>
                  <p className="text-xs text-brand-700">Manual effort</p>
                  <p className="font-semibold">
                    {Math.round(((intake.frequencyPerMonth * intake.minutesPerOccurrence) / 60) * 10) / 10} hrs/mo
                  </p>
                </div>
                <div>
                  <p className="text-xs text-brand-700">Est. automatable</p>
                  <p className="font-semibold">{Math.round(savings.automationCoverage * 100)}%</p>
                </div>
                <div>
                  <p className="text-xs text-brand-700">Hours saved</p>
                  <p className="font-semibold">{savings.hoursSavedPerMonth} hrs/mo</p>
                </div>
                <div>
                  <p className="text-xs text-brand-700">Monthly value</p>
                  <p className="font-semibold">{money(savings.monthlyValue)}</p>
                </div>
              </div>
            </div>
          </>
        )}

        {step === 9 && (
          <div className="space-y-4 text-sm">
            <p className="text-slate-600">
              Review the intake below, then generate the implementation-ready workflow plan.
            </p>
            <dl className="grid gap-x-6 gap-y-2 sm:grid-cols-2">
              {(
                [
                  ["Client", intake.clientName],
                  ["Department", intake.department || "—"],
                  ["Industry", intake.industry || "—"],
                  ["Type", intake.workflowType || "—"],
                  ["Trigger", intake.trigger],
                  ["Frequency", `${intake.frequencyPerMonth}×/month`],
                  ["Current steps", `${intake.currentSteps.length} listed`],
                  ["Applications", intake.applicationsUsed.join(", ") || "—"],
                  ["Approvals", `${intake.approvalPoints.length} gate(s)`],
                  ["Exceptions", `${intake.exceptions.length} rule(s)`],
                ] as const
              ).map(([k, v]) => (
                <div key={k} className="flex justify-between gap-3 border-b border-slate-100 pb-1.5">
                  <dt className="text-slate-500">{k}</dt>
                  <dd className="text-right font-medium text-slate-800">{v}</dd>
                </div>
              ))}
            </dl>
            <div className="rounded-lg bg-slate-50 p-4">
              <p className="font-semibold text-slate-800">What will be generated</p>
              <p className="mt-1 text-slate-600">
                Recommended platform: <span className="font-semibold">{platform.platform}</span> · Complexity{" "}
                {savings.complexityScore}/10 · ~{savings.hoursSavedPerMonth} hrs/mo saved ({money(savings.monthlyValue)}
                /mo) · Suggested pricing {money(savings.setupFee)} setup + {money(savings.monthlyFee)}/mo support — plus
                the full future-state diagram, integrations, approval points, exception rules, security notes, and
                implementation & testing checklists.
              </p>
            </div>
          </div>
        )}

        {error && <p className="text-sm font-medium text-rose-600">{error}</p>}

        <div className="flex items-center justify-between border-t border-slate-100 pt-4">
          <button
            onClick={back}
            disabled={step === 0}
            className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40"
          >
            ← Back
          </button>
          {step < STEPS.length - 1 ? (
            <button
              onClick={next}
              className="rounded-lg bg-brand-600 px-5 py-2 text-sm font-semibold text-white shadow-sm hover:bg-brand-700"
            >
              Continue →
            </button>
          ) : (
            <button
              onClick={generate}
              disabled={saving}
              className="rounded-lg bg-emerald-600 px-5 py-2 text-sm font-semibold text-white shadow-sm hover:bg-emerald-700 disabled:opacity-60"
            >
              {saving ? "Saving…" : "⚡ Generate Workflow"}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
