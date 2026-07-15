import type { FlowStep, StepType } from "../types";

const TYPE_META: Record<StepType, { label: string; node: string; badge: string }> = {
  trigger: {
    label: "Trigger",
    node: "border-brand-300 bg-brand-50",
    badge: "bg-brand-600 text-white",
  },
  condition: {
    label: "Condition",
    node: "border-sky-300 bg-sky-50",
    badge: "bg-sky-600 text-white",
  },
  action: {
    label: "Action",
    node: "border-slate-300 bg-white",
    badge: "bg-slate-700 text-white",
  },
  decision: {
    label: "Decision",
    node: "border-violet-300 bg-violet-50",
    badge: "bg-violet-600 text-white",
  },
  human: {
    label: "Human Review",
    node: "border-amber-300 bg-amber-50",
    badge: "bg-amber-500 text-white",
  },
  output: {
    label: "Output",
    node: "border-emerald-300 bg-emerald-50",
    badge: "bg-emerald-600 text-white",
  },
  logging: {
    label: "Logging",
    node: "border-slate-300 bg-slate-50",
    badge: "bg-slate-500 text-white",
  },
  error: {
    label: "Error Handling",
    node: "border-rose-300 bg-rose-50",
    badge: "bg-rose-600 text-white",
  },
};

export default function WorkflowDiagram({ steps }: { steps: FlowStep[] }) {
  return (
    <div>
      <div className="mb-4 flex flex-wrap gap-2">
        {(Object.keys(TYPE_META) as StepType[]).map((t) => (
          <span key={t} className="inline-flex items-center gap-1.5 text-xs text-slate-600">
            <span className={`h-2.5 w-2.5 rounded-sm ${TYPE_META[t].badge}`} />
            {TYPE_META[t].label}
          </span>
        ))}
      </div>
      <ol className="relative">
        {steps.map((step, i) => {
          const meta = TYPE_META[step.type];
          const isDecision = step.type === "decision";
          return (
            <li key={step.id} className="relative pb-2 last:pb-0">
              {i < steps.length - 1 && (
                <span className="absolute left-1/2 top-full z-0 -mt-2 h-4 -translate-x-1/2 border-l-2 border-slate-300" />
              )}
              <div
                className={`relative z-10 mx-auto max-w-lg rounded-lg border-2 px-4 py-2.5 shadow-sm ${meta.node} ${
                  isDecision ? "rounded-3xl" : ""
                }`}
              >
                <div className="flex items-start gap-2">
                  <span
                    className={`mt-0.5 shrink-0 rounded px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${meta.badge}`}
                  >
                    {meta.label}
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-slate-900">{step.label}</p>
                    {step.detail && <p className="mt-0.5 text-xs text-slate-500">{step.detail}</p>}
                  </div>
                </div>
              </div>
              {i < steps.length - 1 && (
                <div className="relative z-10 py-0.5 text-center text-slate-400" aria-hidden>
                  ↓
                </div>
              )}
            </li>
          );
        })}
      </ol>
    </div>
  );
}
