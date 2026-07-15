import { useSyncExternalStore } from "react";
import type { Workflow, WorkflowIntake, WorkflowStatus } from "../types";
import { generatePlan } from "./generator";

const STORAGE_KEY = "flownet.workflows.v1";

let cache: Workflow[] | null = null;
const listeners = new Set<() => void>();

function load(): Workflow[] {
  if (cache) return cache;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    cache = raw ? (JSON.parse(raw) as Workflow[]) : [];
  } catch {
    cache = [];
  }
  return cache;
}

function persist(next: Workflow[]) {
  cache = next;
  localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  listeners.forEach((l) => l());
}

export function getWorkflows(): Workflow[] {
  return load();
}

export function getWorkflow(id: string): Workflow | undefined {
  return load().find((w) => w.id === id);
}

export function createWorkflow(intake: WorkflowIntake): Workflow {
  const now = new Date().toISOString();
  const wf: Workflow = {
    id: crypto.randomUUID(),
    status: "draft",
    createdAt: now,
    updatedAt: now,
    intake,
    plan: generatePlan(intake),
    notes: "",
    versions: [{ version: 1, date: now, note: "Initial workflow generated" }],
  };
  persist([wf, ...load()]);
  return wf;
}

export function updateWorkflow(id: string, patch: Partial<Workflow>, versionNote?: string): Workflow | undefined {
  let updated: Workflow | undefined;
  const next = load().map((w) => {
    if (w.id !== id) return w;
    updated = {
      ...w,
      ...patch,
      updatedAt: new Date().toISOString(),
      versions: versionNote
        ? [
            ...w.versions,
            { version: w.versions.length + 1, date: new Date().toISOString(), note: versionNote },
          ]
        : w.versions,
    };
    return updated;
  });
  persist(next);
  return updated;
}

export function regenerateWorkflow(id: string, intake: WorkflowIntake): Workflow | undefined {
  return updateWorkflow(id, { intake, plan: generatePlan(intake) }, "Workflow regenerated from updated inputs");
}

export function setWorkflowStatus(id: string, status: WorkflowStatus): Workflow | undefined {
  return updateWorkflow(id, { status }, `Status changed to ${status}`);
}

export function deleteWorkflow(id: string) {
  persist(load().filter((w) => w.id !== id));
}

export function replaceAll(workflows: Workflow[]) {
  persist(workflows);
}

export function useWorkflows(): Workflow[] {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    () => load(),
  );
}
