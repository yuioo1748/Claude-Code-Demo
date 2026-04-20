export type AgentStatus = 'idle' | 'working' | 'waiting_approval' | 'blocked';
export type SystemType = 'online' | 'offline';
export type TaskStatus =
  | 'pending'
  | 'running'
  | 'awaiting_approval'
  | 'completed'
  | 'failed';
export type ClientId = 'addwii' | 'microjet';
export type RiskLevel = 'low' | 'medium' | 'high' | 'critical';

export interface Agent {
  id: string;
  name: string;
  role: string;
  description: string;
  status: AgentStatus;
  currentTaskId: string | null;
  model: string;
  system: SystemType;
  capabilities: string[];
  icon: string; // lucide icon name
  color: string; // tailwind color token
}

export interface WorkflowNode {
  id: string;
  agentId: string;
  action: string;
  input: string;
  output?: string;
  timestamp: string;
  status: 'pending' | 'running' | 'completed' | 'failed';
}

export interface ToolCall {
  id: string;
  agentId: string;
  toolName: string;
  params: Record<string, unknown>;
  result?: unknown;
  timestamp: string;
  tokensUsed: number;
  taskId?: string;
}

export interface Task {
  id: string;
  clientId: ClientId;
  scenarioId: string;
  title: string;
  status: TaskStatus;
  assignedAgents: string[];
  requiresApproval: boolean;
  approvalReason?: string;
  workflow: WorkflowNode[];
  toolCalls: ToolCall[];
  tokenUsage: number;
  startedAt?: string;
  completedAt?: string;
  result?: unknown;
}

export interface Scenario {
  id: string;
  clientId: ClientId;
  number: number;
  title: string;
  points: number;
  description: string;
  passingCriteria: string[];
  testQuestion: string;
  agentsRequired: string[];
  isCritical: boolean;
  criticalReason?: string;
}

export interface ApprovalRequest {
  id: string;
  taskId: string;
  agentId: string;
  action: string;
  reason: string;
  risk: RiskLevel;
  createdAt: string;
  clientId: ClientId;
  scenarioId: string;
}

export interface AuditLog {
  id: string;
  timestamp: string;
  actor: string;
  action: string;
  target: string;
  piiDetected: boolean;
  system: SystemType;
  approved?: boolean;
}

export interface CustomerFeedback {
  id: string;
  customerName: string;
  customerPhone?: string;
  customerEmail?: string;
  channel: string;
  timestamp: string;
  content: string;
  containsPii: boolean;
}
