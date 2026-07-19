import { useSyncExternalStore } from "react";
import type { Workflow, WorkflowIntake, WorkflowStatus } from "../types";
import { generatePlan } from "./generator";

let cache: Workflow[] = [];
let loaded = false;
let loadPromise: Promise<void> | null = null;
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((l) => l());

async function api<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(path, {
    headers: { "Content-Type": "application/json" },
    ...init,
  });
  if (!res.ok) throw new Error(`${init?.method ?? "GET"} ${path} failed (${res.status})`);
  return res.status === 204 ? (undefined as T) : res.json();
}

function ensureLoaded(): Promise<void> {
  loadPromise ??= api<Workflow[]>("/api/workflows")
    .then((rows) => {
      cache = rows;
    })
    .catch((e) => {
      console.error("Failed to load workflows from the API", e);
    })
    .finally(() => {
      loaded = true;
      notify();
    });
  return loadPromise;
}

function persist(wf: Workflow): Promise<Workflow> {
  return api<Workflow>(`/api/workflows/${wf.id}`, { method: "PUT", body: JSON.stringify(wf) });
}

export function getWorkflows(): Workflow[] {
  return cache;
}

export function getWorkflow(id: string): Workflow | undefined {
  return cache.find((w) => w.id === id);
}

export async function createWorkflow(intake: WorkflowIntake): Promise<Workflow> {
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
  await persist(wf);
  cache = [wf, ...cache];
  notify();
  return wf;
}

export function updateWorkflow(id: string, patch: Partial<Workflow>, versionNote?: string): Workflow | undefined {
  let updated: Workflow | undefined;
  cache = cache.map((w) => {
    if (w.id !== id) return w;
    updated = {
      ...w,
      ...patch,
      updatedAt: new Date().toISOString(),
      versions: versionNote
        ? [...w.versions, { version: w.versions.length + 1, date: new Date().toISOString(), note: versionNote }]
        : w.versions,
    };
    return updated;
  });
  notify();
  if (updated) {
    persist(updated).catch((e) => console.error("Failed to save workflow", e));
  }
  return updated;
}

export function regenerateWorkflow(id: string, intake: WorkflowIntake): Workflow | undefined {
  return updateWorkflow(id, { intake, plan: generatePlan(intake) }, "Workflow regenerated from updated inputs");
}

export function setWorkflowStatus(id: string, status: WorkflowStatus): Workflow | undefined {
  return updateWorkflow(id, { status }, `Status changed to ${status}`);
}

export function deleteWorkflow(id: string) {
  cache = cache.filter((w) => w.id !== id);
  notify();
  api(`/api/workflows/${id}`, { method: "DELETE" }).catch((e) => console.error("Failed to delete workflow", e));
}

export async function importWorkflows(workflows: Workflow[]): Promise<void> {
  await Promise.all(workflows.map(persist));
  cache = [...workflows, ...cache];
  notify();
}

export function useWorkflows(): Workflow[] {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      void ensureLoaded();
      return () => listeners.delete(cb);
    },
    () => cache,
  );
}

export function useWorkflowsLoaded(): boolean {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      void ensureLoaded();
      return () => listeners.delete(cb);
    },
    () => loaded,
  );
}
