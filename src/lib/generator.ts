import type {
  FlowStep,
  GeneratedPlan,
  ImplementationPhase,
  StepType,
  WorkflowIntake,
} from "../types";

let stepCounter = 0;
function step(type: StepType, label: string, detail?: string): FlowStep {
  stepCounter += 1;
  return { id: `s${stepCounter}-${Math.random().toString(36).slice(2, 8)}`, type, label, detail };
}

const clamp = (n: number, min: number, max: number) =>
  Math.min(max, Math.max(min, n));

const roundTo = (n: number, nearest: number) => Math.round(n / nearest) * nearest;

function hasAny(haystack: string, needles: string[]): boolean {
  const h = haystack.toLowerCase();
  return needles.some((n) => h.includes(n));
}

/** Known apps and how they integrate. */
const APP_INTEGRATIONS: { match: string[]; name: string; method: string }[] = [
  { match: ["gohighlevel", "highlevel", "ghl"], name: "GoHighLevel", method: "native API + workflow webhooks" },
  { match: ["hubspot"], name: "HubSpot", method: "native connector (OAuth)" },
  { match: ["salesforce"], name: "Salesforce", method: "native connector (OAuth)" },
  { match: ["quickbooks"], name: "QuickBooks Online", method: "native connector (OAuth)" },
  { match: ["stripe"], name: "Stripe", method: "API key + webhooks" },
  { match: ["gmail", "google mail"], name: "Gmail", method: "native connector (OAuth)" },
  { match: ["outlook", "office 365", "microsoft 365"], name: "Microsoft 365 / Outlook", method: "native connector (OAuth)" },
  { match: ["google sheets", "sheets"], name: "Google Sheets", method: "native connector (OAuth)" },
  { match: ["google drive", "drive"], name: "Google Drive", method: "native connector (OAuth)" },
  { match: ["google calendar", "calendar"], name: "Google Calendar", method: "native connector (OAuth)" },
  { match: ["calendly"], name: "Calendly", method: "native connector + webhooks" },
  { match: ["slack"], name: "Slack", method: "native connector (bot token)" },
  { match: ["teams"], name: "Microsoft Teams", method: "native connector" },
  { match: ["twilio"], name: "Twilio", method: "API key (SMS/voice)" },
  { match: ["mailchimp"], name: "Mailchimp", method: "native connector (API key)" },
  { match: ["docusign"], name: "DocuSign", method: "native connector (OAuth)" },
  { match: ["planning center"], name: "Planning Center", method: "REST API (personal access token)" },
  { match: ["asana"], name: "Asana", method: "native connector (OAuth)" },
  { match: ["trello"], name: "Trello", method: "native connector (API key)" },
  { match: ["monday"], name: "monday.com", method: "native connector (API token)" },
  { match: ["notion"], name: "Notion", method: "native connector (OAuth)" },
  { match: ["airtable"], name: "Airtable", method: "native connector (personal access token)" },
  { match: ["shopify"], name: "Shopify", method: "native connector + webhooks" },
  { match: ["wordpress", "gravity forms", "wpforms"], name: "WordPress forms", method: "webhook on form submission" },
  { match: ["typeform"], name: "Typeform", method: "native connector + webhooks" },
  { match: ["jotform"], name: "Jotform", method: "webhook on form submission" },
  { match: ["zoom"], name: "Zoom", method: "native connector (OAuth)" },
  { match: ["dropbox"], name: "Dropbox", method: "native connector (OAuth)" },
  { match: ["xero"], name: "Xero", method: "native connector (OAuth)" },
];

function detectIntegrations(apps: string[]): string[] {
  const found: string[] = [];
  for (const app of apps) {
    const known = APP_INTEGRATIONS.find((k) => hasAny(app, k.match));
    if (known) {
      const entry = `${known.name} — ${known.method}`;
      if (!found.includes(entry)) found.push(entry);
    } else if (app.trim()) {
      found.push(`${app.trim()} — custom integration (API/webhook/CSV, verify during discovery)`);
    }
  }
  return found;
}

export function scoreComplexity(intake: WorkflowIntake): number {
  let score = 1;
  score += Math.ceil(intake.currentSteps.length / 4); // process length
  score += Math.min(3, Math.ceil(intake.applicationsUsed.length / 2)); // systems to connect
  if (intake.approvalPoints.length > 0) score += 1;
  score += Math.min(2, Math.ceil(intake.exceptions.length / 3));
  if (intake.peopleInvolved.length > 3) score += 1;
  const allText = [intake.currentProcess, ...intake.currentSteps].join(" ");
  if (hasAny(allText, ["api", "custom", "database", "scrape", "ocr", "pdf parsing", "ai", "transcript"])) score += 1;
  return clamp(score, 1, 10);
}

export function recommendPlatform(intake: WorkflowIntake): { platform: string; reason: string } {
  const apps = intake.applicationsUsed.join(" ").toLowerCase();
  const type = intake.workflowType.toLowerCase();
  const all = `${apps} ${type} ${intake.trigger} ${intake.desiredOutcome}`.toLowerCase();
  const complexity = scoreComplexity(intake);

  if (
    hasAny(apps, ["gohighlevel", "highlevel", "ghl"]) ||
    hasAny(all, ["missed call", "text-back", "sms follow", "lead capture", "appointment booking", "booking calendar", "review request"])
  ) {
    return {
      platform: "GoHighLevel",
      reason:
        "The process is lead/communication-centric (CRM, SMS, calendars, follow-up), which GoHighLevel handles natively without stitching multiple tools together.",
    };
  }
  if (complexity >= 7 || hasAny(all, ["api", "custom", "database", "webhook", "ai", "transcript", "ocr", "parse"])) {
    return {
      platform: "n8n",
      reason:
        "The process needs custom logic, data transformation, or API-level control. n8n offers self-hosted flexibility, branching, and error handling at low run cost.",
    };
  }
  if (intake.applicationsUsed.length >= 3 || complexity >= 4) {
    return {
      platform: "Make",
      reason:
        "Multiple SaaS tools with moderate branching. Make offers strong multi-step scenarios, routers, and error handlers at a lower cost per operation than Zapier.",
    };
  }
  return {
    platform: "Zapier",
    reason:
      "A short, linear process across common SaaS tools. Zapier is the fastest to deploy and easiest for the client team to maintain.",
  };
}

function buildTechStack(platform: string, intake: WorkflowIntake): string[] {
  const stack = [`${platform} — orchestration & automation engine`];
  const all = intake.applicationsUsed.join(" ").toLowerCase();
  const type = `${intake.workflowType} ${intake.desiredOutcome}`.toLowerCase();

  if (hasAny(all, ["gohighlevel", "highlevel", "hubspot", "salesforce"]) || hasAny(type, ["lead", "crm", "follow-up", "onboarding"])) {
    stack.push("Existing CRM — system of record for contacts and pipeline");
  } else if (hasAny(type, ["lead", "visitor", "donor", "client"])) {
    stack.push("CRM (recommend GoHighLevel or HubSpot Free) — system of record for contacts");
  }
  if (hasAny(type, ["sms", "text", "missed call", "reminder"]) && !hasAny(all, ["gohighlevel", "highlevel"])) {
    stack.push("Twilio — SMS/voice messaging layer");
  }
  if (hasAny(type, ["document", "sop", "proposal", "contract", "approval"])) {
    stack.push("Google Drive / DocuSign — document storage and e-signature");
  }
  if (hasAny(type, ["report", "kpi", "dashboard"])) {
    stack.push("Google Sheets / Looker Studio — reporting and KPI delivery");
  }
  if (hasAny(type, ["ai", "summar", "transcript", "generate", "classif", "routing", "repurpos"])) {
    stack.push("Claude API — AI drafting, summarization, and classification steps");
  }
  stack.push("Shared logging sheet or database table — run history for the FlowNet Analytics Dashboard");
  return stack;
}

/** Turn a raw manual step into an automated-action phrasing. */
function automate(stepText: string): string {
  const s = stepText.trim().replace(/\.$/, "");
  const lower = s.toLowerCase();
  const rules: [string[], (t: string) => string][] = [
    [["email", "send"], (t) => `Auto-send: ${t}`],
    [["enter", "type", "copy", "input", "log", "record", "update"], (t) => `Auto-sync data: ${t}`],
    [["check", "look up", "search", "verify", "review"], (t) => `Auto-check: ${t}`],
    [["call", "text", "remind", "follow up", "follow-up"], (t) => `Auto-notify: ${t}`],
    [["create", "generate", "prepare", "draft", "build"], (t) => `Auto-generate: ${t}`],
    [["assign", "route", "forward", "escalate"], (t) => `Auto-route: ${t}`],
    [["schedule", "book"], (t) => `Auto-schedule: ${t}`],
  ];
  for (const [keys, fmt] of rules) {
    if (keys.some((k) => lower.includes(k))) return fmt(s);
  }
  return `Automate: ${s}`;
}

function buildFutureState(intake: WorkflowIntake): FlowStep[] {
  const steps: FlowStep[] = [];
  const allText = [intake.currentProcess, intake.workflowType, ...intake.applicationsUsed].join(" ").toLowerCase();

  // 1. Trigger
  steps.push(step("trigger", intake.trigger || "Process is initiated", "Entry point that starts the automation"));

  // 2. Conditions
  steps.push(step("condition", "Validate required data is present and well-formed", "Reject or park records missing key fields"));
  if (hasAny(allText, ["crm", "contact", "lead", "client", "customer", "donor", "visitor", "member", "patient"])) {
    steps.push(step("condition", "Check for existing/duplicate record in the system of record", "Prevents duplicate contacts and double outreach"));
  }

  // 3. Actions — automate the repetitive tasks first, then remaining manual steps
  const actionSources = intake.repetitiveTasks.length > 0 ? intake.repetitiveTasks : intake.currentSteps;
  const seen = new Set<string>();
  for (const src of actionSources.slice(0, 6)) {
    const label = automate(src);
    if (!seen.has(label.toLowerCase())) {
      seen.add(label.toLowerCase());
      steps.push(step("action", label));
    }
  }
  if (steps.filter((s) => s.type === "action").length === 0) {
    steps.push(step("action", "Execute the core process steps automatically"));
  }

  // 4. Decisions
  if (intake.exceptions.length > 0) {
    steps.push(
      step(
        "decision",
        "Does the record match an exception rule?",
        `Exceptions: ${intake.exceptions.slice(0, 3).join("; ")}${intake.exceptions.length > 3 ? "…" : ""} → route to manual queue`,
      ),
    );
  } else {
    steps.push(step("decision", "Did all automated steps complete successfully?", "Failures route to the error handler"));
  }

  // 5. Human review
  if (intake.approvalPoints.length > 0) {
    for (const ap of intake.approvalPoints.slice(0, 3)) {
      steps.push(step("human", `Human approval: ${ap.trim().replace(/\.$/, "")}`, "Automation pauses until approved or rejected"));
    }
  } else {
    steps.push(step("human", "Spot-check queue (no hard approval gate)", "A sampled review keeps quality visible without blocking the flow"));
  }

  // 6. Output
  steps.push(step("output", intake.desiredOutcome ? `Outcome: ${intake.desiredOutcome.trim().replace(/\.$/, "")}` : "Deliver the completed result to stakeholders"));

  // 7. Logging
  steps.push(step("logging", "Log run: timestamp, status, records touched, time saved", "Feeds the FlowNet Analytics Dashboard"));

  // 8. Error handling
  steps.push(step("error", "On failure: retry ×2, then alert owner and open a manual-fallback task", "No silent failures — every run ends in success, exception queue, or alert"));

  return steps;
}

function buildExceptionRules(intake: WorkflowIntake): string[] {
  const rules = intake.exceptions
    .filter((e) => e.trim())
    .map((e) => `If ${e.trim().replace(/\.$/, "").replace(/^if\s+/i, "")} → route to manual-review queue and notify the process owner.`);
  rules.push(
    "If a required integration is unreachable → retry twice with backoff, then alert the owner and queue the record for replay.",
    "If validation fails (missing/invalid data) → do not proceed; request correction from the submitter or park for manual entry.",
    "If the same record triggers the workflow twice within 24 hours → suppress duplicate outreach and log the collision.",
  );
  return rules;
}

function buildDataSecurity(intake: WorkflowIntake): string[] {
  const all = [intake.currentProcess, intake.workflowType, ...intake.applicationsUsed, ...intake.currentSteps, intake.desiredOutcome]
    .join(" ")
    .toLowerCase();
  const items: string[] = [
    "Store API keys and tokens in the platform credential vault — never in plain-text steps or shared docs.",
    "Apply least-privilege scopes to every connected account; use a dedicated service account, not a personal login.",
    "Log run metadata only (IDs, timestamps, status) — keep sensitive field values out of execution logs.",
  ];
  if (hasAny(all, ["payment", "invoice", "card", "stripe", "billing", "donation"])) {
    items.push("Payment data: keep card details inside the payment processor (Stripe/QuickBooks); the workflow should only handle references and statuses (PCI scope stays with the processor).");
  }
  if (hasAny(all, ["patient", "health", "medical", "hipaa"])) {
    items.push("Health information: confirm every connected tool will sign a BAA and that PHI is encrypted in transit and at rest (HIPAA).");
  }
  if (hasAny(all, ["email", "phone", "contact", "lead", "client", "customer", "member", "visitor", "donor", "employee"])) {
    items.push("Personal contact data (PII): honor opt-outs/unsubscribes in every message step and document a retention window for stale records.");
  }
  if (hasAny(all, ["document", "contract", "agreement", "sop", "file"])) {
    items.push("Documents: restrict destination folders to the involved team and enable version history on the storage platform.");
  }
  items.push("Offboarding rule: when the workflow is retired, revoke its credentials and export the run log for the client's records.");
  return items;
}

function buildImplementationPhases(platform: string, integrations: string[], approvals: string[]): ImplementationPhase[] {
  return [
    {
      name: "Phase 1 — Foundation",
      tasks: [
        `Provision ${platform} workspace/account and set up the credential vault`,
        ...integrations.slice(0, 6).map((i) => `Connect and authenticate: ${i.split(" — ")[0]}`),
        "Create the run-log destination (sheet/table) with the standard FlowNet logging schema",
      ],
    },
    {
      name: "Phase 2 — Build",
      tasks: [
        "Build trigger and validation/condition steps",
        "Build core action steps and data mappings",
        approvals.length > 0
          ? "Build approval step(s) with notify + approve/reject links and a pending-state queue"
          : "Build spot-check queue and sampling rule",
        "Build exception routing and the manual-review queue",
        "Build error handler: retries, alerting, and replay path",
      ],
    },
    {
      name: "Phase 3 — Test & launch",
      tasks: [
        "Run the full testing checklist in a sandbox with dummy records",
        "Pilot with live data in shadow mode (automation logs but humans still execute) for 3–5 business days",
        "Review pilot log with the client; fix mismatches",
        "Cut over: enable live actions, monitor daily for the first week",
      ],
    },
    {
      name: "Phase 4 — Handoff",
      tasks: [
        "Deliver the workflow runbook (this document) and a 15-minute walkthrough video",
        "Train the process owner on the exception queue and approval steps",
        "Schedule the 30-day review to compare projected vs. actual time savings",
      ],
    },
  ];
}

function buildTestingChecklist(intake: WorkflowIntake): string[] {
  const items = [
    "Happy path: a clean record flows from trigger to output with correct data in every system.",
    "Validation: a record with missing required fields is rejected/parked and the submitter is notified.",
    "Duplicate: the same record submitted twice does not create duplicates or double outreach.",
    "Integration outage: disable one connected app credential and confirm retry + alert behavior.",
    "Error handler: force a mid-flow failure and confirm the alert fires and the record can be replayed.",
    "Logging: every test run appears in the run log with correct status and timestamps.",
  ];
  for (const ap of intake.approvalPoints.slice(0, 3)) {
    items.push(`Approval gate "${ap.trim()}": confirm the flow pauses, the approver is notified, and both approve and reject paths work.`);
  }
  for (const ex of intake.exceptions.slice(0, 4)) {
    items.push(`Exception "${ex.trim()}": confirm the record routes to the manual queue with a clear reason.`);
  }
  if (intake.frequencyPerMonth >= 200) {
    items.push("Volume: batch-submit 25 records and confirm rate limits and ordering hold up.");
  }
  return items;
}

function buildRisks(intake: WorkflowIntake): string[] {
  const risks = intake.errorsRisks
    .filter((r) => r.trim())
    .map((r) => `Current-state risk carried into design: ${r.trim().replace(/\.$/, "")} — mitigated by validation/exception rules above.`);
  risks.push(
    "Adoption risk: staff bypass the automated path — mitigate with training and by removing the old manual form/channel after cutover.",
    "Data drift: fields renamed or forms edited upstream silently break mappings — mitigate with the failure alerts and the 30-day review.",
  );
  if (intake.applicationsUsed.length >= 4) {
    risks.push("Tool sprawl: many connected apps increase breakage surface — consider consolidating during Phase 2.");
  }
  return risks;
}

/** Fraction of the manual effort the automation is expected to remove. */
export function estimateCoverage(intake: WorkflowIntake): number {
  let coverage = 0.55;
  const stepCount = Math.max(1, intake.currentSteps.length);
  coverage += 0.35 * Math.min(1, intake.repetitiveTasks.length / stepCount);
  coverage -= 0.05 * Math.min(3, intake.approvalPoints.length);
  coverage -= 0.03 * Math.min(3, intake.exceptions.length);
  return clamp(Math.round(coverage * 100) / 100, 0.3, 0.9);
}

export interface SavingsEstimate {
  automationCoverage: number;
  hoursSavedPerMonth: number;
  monthlyValue: number;
  complexityScore: number;
  setupFee: number;
  monthlyFee: number;
}

export function estimateSavings(intake: WorkflowIntake): SavingsEstimate {
  const automationCoverage = estimateCoverage(intake);
  const manualHours = (intake.frequencyPerMonth * intake.minutesPerOccurrence) / 60;
  const hoursSavedPerMonth = Math.round(manualHours * automationCoverage * 10) / 10;
  const monthlyValue = Math.round(hoursSavedPerMonth * intake.hourlyRate);
  const complexityScore = scoreComplexity(intake);

  const integrationCount = Math.max(1, intake.applicationsUsed.length);
  const setupFee = Math.max(750, roundTo(500 + complexityScore * 300 + integrationCount * 125, 50));
  // Support fee: anchored to value delivered, floored at a sustainable minimum.
  const monthlyFee = clamp(roundTo(monthlyValue * 0.12, 25), 97, 1500);

  return { automationCoverage, hoursSavedPerMonth, monthlyValue, complexityScore, setupFee, monthlyFee };
}

export function generatePlan(intake: WorkflowIntake): GeneratedPlan {
  const { platform, reason } = recommendPlatform(intake);
  const savings = estimateSavings(intake);
  const integrations = detectIntegrations(intake.applicationsUsed);
  const futureState = buildFutureState(intake);

  const approvalPoints =
    intake.approvalPoints.length > 0
      ? intake.approvalPoints.map((a) => `${a.trim().replace(/\.$/, "")} — flow pauses until an approver acts; reminders after 24h; escalation after 48h.`)
      : ["No hard approval gate required. A weekly spot-check of the run log is recommended for the first 60 days."];

  const executiveSummary =
    `${intake.clientName || "The client"}'s ${intake.department || "team"} currently handles "${intake.workflowType || intake.currentProcess.slice(0, 60) || "this process"}" manually` +
    `${intake.peopleInvolved.length ? ` across ${intake.peopleInvolved.length} ${intake.peopleInvolved.length === 1 ? "person" : "people"}` : ""}, ` +
    `about ${intake.frequencyPerMonth}×/month at ~${intake.minutesPerOccurrence} minutes each. ` +
    `Automating it on ${platform} is projected to remove ~${Math.round(savings.automationCoverage * 100)}% of the manual effort — ` +
    `~${savings.hoursSavedPerMonth} hours/month worth ~$${savings.monthlyValue.toLocaleString()}/month at $${intake.hourlyRate}/hr. ` +
    `Complexity is ${savings.complexityScore}/10. ${reason} ` +
    `Recommended pricing: $${savings.setupFee.toLocaleString()} setup + $${savings.monthlyFee.toLocaleString()}/month support.`;

  return {
    executiveSummary,
    currentState: intake.currentSteps.filter((s) => s.trim()),
    futureState,
    recommendedPlatform: platform,
    techStack: buildTechStack(platform, intake),
    integrations,
    humanApprovalPoints: approvalPoints,
    exceptionRules: buildExceptionRules(intake),
    dataSecurity: buildDataSecurity(intake),
    implementationPhases: buildImplementationPhases(platform, integrations, intake.approvalPoints),
    testingChecklist: buildTestingChecklist(intake),
    risks: buildRisks(intake),
    ...savings,
  };
}
