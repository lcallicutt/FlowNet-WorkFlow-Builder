export type WorkflowStatus = "draft" | "approved" | "active" | "archived";

export const WORKFLOW_STATUSES: WorkflowStatus[] = [
  "draft",
  "approved",
  "active",
  "archived",
];

export type StepType =
  | "trigger"
  | "condition"
  | "action"
  | "decision"
  | "human"
  | "output"
  | "logging"
  | "error";

export interface FlowStep {
  id: string;
  type: StepType;
  label: string;
  detail?: string;
}

export const WORKFLOW_TYPES = [
  "Lead Management",
  "Client Onboarding",
  "Appointment Booking",
  "Billing & Invoicing",
  "Email & Communication",
  "Marketing & Content",
  "Donor & Member Care",
  "Customer Support",
  "Document Management",
  "HR & Internal Ops",
  "Reporting & Analytics",
  "Other",
] as const;

export const DEPARTMENTS = [
  "Sales",
  "Marketing",
  "Operations",
  "Finance",
  "Customer Service",
  "Human Resources",
  "IT",
  "Executive",
  "Ministry / Outreach",
  "Other",
] as const;

export const INDUSTRIES = [
  "Professional Services",
  "Home Services",
  "Healthcare",
  "Real Estate",
  "Legal",
  "Nonprofit / Church",
  "Retail & E-commerce",
  "Construction",
  "Finance & Insurance",
  "Education",
  "Hospitality",
  "Other",
] as const;

/** Everything the user enters in the guided builder. */
export interface WorkflowIntake {
  clientName: string;
  department: string;
  industry: string;
  workflowType: string;
  currentProcess: string;
  trigger: string;
  currentSteps: string[];
  peopleInvolved: string[];
  applicationsUsed: string[];
  repetitiveTasks: string[];
  delaysBottlenecks: string[];
  errorsRisks: string[];
  desiredOutcome: string;
  approvalPoints: string[];
  exceptions: string[];
  frequencyPerMonth: number;
  minutesPerOccurrence: number;
  hourlyRate: number;
}

export interface ImplementationPhase {
  name: string;
  tasks: string[];
}

/** Everything the system generates from the intake. */
export interface GeneratedPlan {
  executiveSummary: string;
  currentState: string[];
  futureState: FlowStep[];
  recommendedPlatform: string;
  techStack: string[];
  integrations: string[];
  humanApprovalPoints: string[];
  exceptionRules: string[];
  dataSecurity: string[];
  implementationPhases: ImplementationPhase[];
  testingChecklist: string[];
  risks: string[];
  automationCoverage: number; // 0..1 share of manual effort removed
  hoursSavedPerMonth: number;
  monthlyValue: number;
  complexityScore: number; // 1..10
  setupFee: number;
  monthlyFee: number;
}

export interface WorkflowVersion {
  version: number;
  date: string; // ISO
  note: string;
}

export interface Workflow {
  id: string;
  status: WorkflowStatus;
  createdAt: string;
  updatedAt: string;
  intake: WorkflowIntake;
  plan: GeneratedPlan;
  notes: string;
  versions: WorkflowVersion[];
}

export function emptyIntake(): WorkflowIntake {
  return {
    clientName: "",
    department: "",
    industry: "",
    workflowType: "",
    currentProcess: "",
    trigger: "",
    currentSteps: [],
    peopleInvolved: [],
    applicationsUsed: [],
    repetitiveTasks: [],
    delaysBottlenecks: [],
    errorsRisks: [],
    desiredOutcome: "",
    approvalPoints: [],
    exceptions: [],
    frequencyPerMonth: 20,
    minutesPerOccurrence: 15,
    hourlyRate: 35,
  };
}
