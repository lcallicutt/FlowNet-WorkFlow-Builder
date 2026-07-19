import { integer, jsonb, pgTable, real, text, timestamp, uuid } from "drizzle-orm/pg-core";
import type { Workflow } from "../src/types";

/**
 * One row per workflow. The full client-side object lives in `data`;
 * the scalar columns are denormalized copies of the fields the library
 * filters on and the future Analytics Dashboard will aggregate with SQL.
 */
export const workflows = pgTable("workflows", {
  id: uuid("id").primaryKey(),
  clientName: text("client_name").notNull().default(""),
  department: text("department").notNull().default(""),
  industry: text("industry").notNull().default(""),
  workflowType: text("workflow_type").notNull().default(""),
  status: text("status").notNull().default("draft"),
  platform: text("platform").notNull().default(""),
  complexityScore: integer("complexity_score").notNull().default(1),
  hoursSavedPerMonth: real("hours_saved_per_month").notNull().default(0),
  monthlyValue: real("monthly_value").notNull().default(0),
  data: jsonb("data").notNull().$type<Workflow>(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});
