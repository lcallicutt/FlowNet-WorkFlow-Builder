import { Link } from "react-router-dom";
import { TEMPLATES } from "../lib/templates";
import { estimateSavings, recommendPlatform, scoreComplexity } from "../lib/generator";
import { ComplexityBadge, money } from "../components/ui";

export default function Templates() {
  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Template Library</h1>
        <p className="text-sm text-slate-500">
          Proven automation patterns. Pick one and the builder is pre-filled — adjust for the client
          and generate.
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {TEMPLATES.map((tpl) => {
          const savings = estimateSavings(tpl.intake);
          const platform = recommendPlatform(tpl.intake).platform;
          return (
            <div
              key={tpl.id}
              className="flex flex-col rounded-xl border border-slate-200 bg-white p-4 shadow-sm"
            >
              <p className="font-semibold text-slate-900">{tpl.name}</p>
              <p className="mt-1 text-sm text-slate-600">{tpl.description}</p>
              <p className="mt-2 text-xs text-slate-500">
                <span className="font-medium text-slate-600">Best for:</span> {tpl.bestFor}
              </p>
              <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
                <ComplexityBadge score={scoreComplexity(tpl.intake)} />
                <span className="rounded-full bg-slate-100 px-2.5 py-0.5 font-medium text-slate-600">{platform}</span>
                <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 font-medium text-emerald-700">
                  ~{money(savings.monthlyValue)}/mo typical value
                </span>
              </div>
              <div className="mt-auto pt-4">
                <Link
                  to={`/builder?template=${tpl.id}`}
                  className="inline-block rounded-lg bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700"
                >
                  Use this template →
                </Link>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
