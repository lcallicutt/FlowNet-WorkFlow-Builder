import { existsSync } from "node:fs";
import path from "node:path";
import express from "express";
import { desc, eq } from "drizzle-orm";
import { createDb } from "./db";
import { workflows } from "./schema";
import { WORKFLOW_STATUSES, type Workflow } from "../src/types";

const PORT = Number(process.env.PORT ?? 3001);
const { db, driver } = await createDb();

function isWorkflow(body: unknown): body is Workflow {
  const b = body as Workflow;
  return (
    !!b &&
    typeof b.id === "string" &&
    WORKFLOW_STATUSES.includes(b.status) &&
    typeof b.createdAt === "string" &&
    typeof b.updatedAt === "string" &&
    !!b.intake &&
    typeof b.intake.clientName === "string" &&
    !!b.plan &&
    Array.isArray(b.plan.futureState) &&
    Array.isArray(b.versions)
  );
}

const app = express();
app.use(express.json({ limit: "2mb" }));

app.get("/api/health", (_req, res) => {
  res.json({ ok: true, driver });
});

app.get("/api/workflows", async (_req, res) => {
  const rows = await db.select({ data: workflows.data }).from(workflows).orderBy(desc(workflows.updatedAt));
  res.json(rows.map((r) => r.data));
});

app.put("/api/workflows/:id", async (req, res) => {
  const wf = req.body;
  if (!isWorkflow(wf) || wf.id !== req.params.id) {
    res.status(400).json({ error: "Invalid workflow payload" });
    return;
  }
  const row = {
    id: wf.id,
    clientName: wf.intake.clientName,
    department: wf.intake.department,
    industry: wf.intake.industry,
    workflowType: wf.intake.workflowType,
    status: wf.status,
    platform: wf.plan.recommendedPlatform,
    complexityScore: wf.plan.complexityScore,
    hoursSavedPerMonth: wf.plan.hoursSavedPerMonth,
    monthlyValue: wf.plan.monthlyValue,
    data: wf,
    createdAt: new Date(wf.createdAt),
    updatedAt: new Date(wf.updatedAt),
  };
  await db.insert(workflows).values(row).onConflictDoUpdate({ target: workflows.id, set: row });
  res.json(wf);
});

app.delete("/api/workflows/:id", async (req, res) => {
  await db.delete(workflows).where(eq(workflows.id, req.params.id));
  res.status(204).end();
});

// Serve the built SPA when dist/ exists (production mode); Vite serves it in dev.
const distDir = path.resolve(import.meta.dirname, "../dist");
if (existsSync(distDir)) {
  app.use(express.static(distDir));
  app.use((req, res, next) => {
    if (req.method === "GET" && !req.path.startsWith("/api")) {
      res.sendFile(path.join(distDir, "index.html"));
    } else {
      next();
    }
  });
}

app.use(((err, _req, res, _next) => {
  console.error(err);
  res.status(500).json({ error: "Internal server error" });
}) as express.ErrorRequestHandler);

app.listen(PORT, () => {
  console.log(`FlowNet API listening on http://localhost:${PORT} (database: ${driver})`);
});
