export type CaseStatus = "Critical" | "Priority" | "Routine" | "Unknown";

export type CaseWorkflow =
  | "Received"
  | "Processing"
  | "Awaiting review"
  | "Draft saved"
  | "Signed off";

export type StrokeCase = {
  id: string;
  patient: string;
  age: number | null;
  sex: "Male" | "Female" | "Unknown";
  onset: string;
  received: string;
  sla: number;
  status: CaseStatus;
  workflow: CaseWorkflow;
  volume: number;
  confidence: number;
  side: string;
  territory: string;
  nihss: number;
  clusters: number;
  mrs: number;
  strokeType: string;
  pacsNote: string;
  missingInputs: string[];
  seriesDepth?: number;
  maskType?: import("./mask.types").MaskType | null;
  inferredReady?: boolean;
  slaAvailable?: boolean;
};
