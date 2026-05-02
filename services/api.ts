export type ExecutionStep = {
  label?: string;
  node_type?: string;
  status?: string;
  message?: string;
};

export type ExecuteWorkflowResult = {
  status: "running" | "success" | "failed";
  execution_log: ExecutionStep[];
  call_log_id?: string | null;
};

export type WorkflowTemplateItem = {
  id: string;
  name: string;
  description?: string;
};

export type ReportItem = {
  id: string;
  title: string;
  created_at?: string;
};

export type CallStatusResult = {
  status: string;
  conversation_id?: string;
  call_sid?: string;
};

export type PatientItem = {
  id: string;
  name: string;
  phone: string;
};

const STORAGE_KEYS = {
  workflows: "workflow_store",
  patients: "patient_store",
};

const safeJsonParse = <T>(value: string | null, fallback: T): T => {
  try {
    return value ? (JSON.parse(value) as T) : fallback;
  } catch {
    return fallback;
  }
};

const readStore = <T>(key: string, fallback: T): T => {
  if (typeof window === "undefined") return fallback;
  return safeJsonParse<T>(window.localStorage.getItem(key), fallback);
};

const writeStore = <T>(key: string, value: T) => {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(key, JSON.stringify(value));
};

export const createId = () => `id_${Date.now()}_${Math.random().toString(16).slice(2)}`;

export const listPatients = async (doctorId?: string): Promise<PatientItem[]> => {
  return readStore<PatientItem[]>(STORAGE_KEYS.patients, []);
};

export const createPatient = async (
  patient: Omit<PatientItem, "id">,
): Promise<PatientItem> => {
  const patients = readStore<PatientItem[]>(STORAGE_KEYS.patients, []);
  const created: PatientItem = { id: createId(), ...patient };
  writeStore(STORAGE_KEYS.patients, [created, ...patients]);
  return created;
};

export const listPatientReports = async (patientId: string): Promise<ReportItem[]> => {
  return [];
};

export const listWorkflows = async (): Promise<any[]> => {
  return readStore<any[]>(STORAGE_KEYS.workflows, []);
};

export const getWorkflow = async (workflowId: string): Promise<any> => {
  const workflows = readStore<any[]>(STORAGE_KEYS.workflows, []);
  return workflows.find((wf) => wf.id === workflowId) ?? { id: workflowId, name: "Unnamed workflow", description: "", nodes: [], edges: [] };
};

export const createWorkflow = async (workflow: any): Promise<any> => {
  const workflows = readStore<any[]>(STORAGE_KEYS.workflows, []);
  const created = { ...workflow, id: workflow.id ?? createId(), created_at: new Date().toISOString() };
  writeStore(STORAGE_KEYS.workflows, [created, ...workflows]);
  return created;
};

export const updateWorkflow = async (workflowId: string, workflow: any): Promise<any> => {
  const workflows = readStore<any[]>(STORAGE_KEYS.workflows, []);
  const updated = workflows.map((wf) => (wf.id === workflowId ? { ...wf, ...workflow } : wf));
  writeStore(STORAGE_KEYS.workflows, updated);
  return updated.find((wf) => wf.id === workflowId) ?? { id: workflowId, ...workflow };
};

export const listWorkflowTemplates = async (): Promise<WorkflowTemplateItem[]> => {
  return [
    {
      id: "template_call_followup",
      name: "AI Voice Follow-Up Call",
      description: "Trigger an ElevenLabs conversational voice call for patient follow-up.",
    },
    {
      id: "template_sms_notification",
      name: "SMS Alert + Log",
      description: "Send SMS notifications and log completion.",
    },
  ];
};

export const createWorkflowFromTemplate = async (templateId: string, context: any): Promise<any> => {
  const templateWorkflows: Record<string, any> = {
    template_call_followup: {
      name: "AI Voice Follow-Up Call",
      description: "Call the patient via ElevenLabs conversational voice agent.",
      nodes: [],
      edges: [],
    },
    template_sms_notification: {
      name: "SMS Alert Workflow",
      description: "Send an SMS and log it.",
      nodes: [],
      edges: [],
    },
  };
  return createWorkflow({ ...templateWorkflows[templateId], ...context });
};

export const generateWorkflowFromPrompt = async (prompt: { prompt: string }): Promise<any> => {
  return {
    workflow_name: "AI Generated Workflow",
    workflow_description: prompt.prompt,
    nodes: [],
    edges: [],
  };
};

export const executeWorkflowWithContext = async (
  workflowId: string,
  context: Record<string, any>,
): Promise<ExecuteWorkflowResult> => {
  const response = await fetch("/api/elevenlabs/call", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ workflow_id: workflowId, ...context }),
  });

  if (!response.ok) {
    throw new Error("Workflow execution failed");
  }

  const data = await response.json();
  return {
    status: "running",
    execution_log: [
      { label: "Call started", status: "ok", message: "ElevenLabs call request sent." },
    ],
    call_log_id: data.conversation_id || null,
  };
};

export const checkCallStatus = async (callLogId: string): Promise<CallStatusResult> => {
  const url = new URL("/api/elevenlabs/status", window.location.origin);
  url.searchParams.set("conversation_id", callLogId);
  const response = await fetch(url.toString());
  if (!response.ok) {
    throw new Error("Failed to fetch call status");
  }
  return response.json();
};

export const transcribeAudioWithDeepgram = async (audioBlob: Blob): Promise<{ transcript: string }> => {
  return { transcript: "Transcription is not configured in this demo." };
};
