import type { Workflow, WorkflowStatus } from "../types";
import { generatePlan } from "./generator";
import { TEMPLATES } from "./templates";
import { getWorkflows, replaceAll } from "./store";

const SAMPLE_SPECS: { templateId: string; client: string; status: WorkflowStatus; daysAgo: number }[] = [
  { templateId: "missed-call-textback", client: "Summit Plumbing Co.", status: "active", daysAgo: 42 },
  { templateId: "lead-capture", client: "Brightside Realty", status: "approved", daysAgo: 18 },
  { templateId: "church-visitor-followup", client: "Grace Fellowship", status: "active", daysAgo: 30 },
  { templateId: "invoice-followup", client: "Cornerstone Legal", status: "draft", daysAgo: 4 },
  { templateId: "kpi-reporting", client: "Summit Plumbing Co.", status: "draft", daysAgo: 2 },
];

export function seedSampleWorkflows() {
  const samples: Workflow[] = SAMPLE_SPECS.flatMap((spec) => {
    const template = TEMPLATES.find((t) => t.id === spec.templateId);
    if (!template) return [];
    const intake = { ...template.intake, clientName: spec.client };
    const created = new Date(Date.now() - spec.daysAgo * 86_400_000).toISOString();
    const versions = [{ version: 1, date: created, note: "Initial workflow generated" }];
    if (spec.status !== "draft") {
      versions.push({ version: 2, date: created, note: `Status changed to ${spec.status}` });
    }
    return [
      {
        id: crypto.randomUUID(),
        status: spec.status,
        createdAt: created,
        updatedAt: created,
        intake,
        plan: generatePlan(intake),
        notes: "",
        versions,
      } satisfies Workflow,
    ];
  });
  replaceAll([...samples, ...getWorkflows()]);
}
