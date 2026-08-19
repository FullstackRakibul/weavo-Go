/**
 * ══════════════════════════════════════════════════════════════════
 * PROJECT CO-WORKER AGENT MODELS
 *
 * Types for the in-workspace assistant: project health, natural
 * language summaries, actionable suggestions and chat transcript.
 *
 * The agent is entirely client-side (mock intelligence) — see
 * `services/co-worker-agent.service.ts`.
 * ══════════════════════════════════════════════════════════════════
 */
import { TaskPriority, TaskStatus } from './task.model';

// ── Actions the agent can apply to the board ─────────────────────
export type AgentAction =
  | { readonly type: 'assign'; readonly taskId: string; readonly memberId: string }
  | { readonly type: 'status'; readonly taskId: string; readonly status: TaskStatus }
  | { readonly type: 'priority'; readonly taskId: string; readonly priority: TaskPriority }
  | { readonly type: 'focus'; readonly taskId: string };

export type AgentSuggestionKind = 'focus' | 'delegate' | 'escalate' | 'unblock';

/** A single actionable recommendation rendered by AgentSuggestionComponent */
export interface AgentSuggestion {
  id: string;
  kind: AgentSuggestionKind;
  projectId: string;
  taskId: string;
  /** Short imperative headline — e.g. "Delegate T-105 to Sarah Connor" */
  title: string;
  /** Why the agent recommends it */
  rationale: string;
  /** Label of the apply button */
  actionLabel: string;
  action: AgentAction;
}

// ── Project health / summary ─────────────────────────────────────
export type ProjectRisk = 'healthy' | 'at-risk' | 'critical';

export interface ProjectHealth {
  projectId: string;
  total: number;
  completed: number;
  overdue: number;
  /** 0–100 completion percentage */
  progress: number;
  /** 0–100 team capacity consumption across the project's members */
  capacity: number;
  risk: ProjectRisk;
}

export interface ProjectSummary {
  projectId: string;
  headline: string;
  bullets: string[];
  /** `HH:mm` timestamp of generation */
  generatedAt: string;
}

// ── Chat ─────────────────────────────────────────────────────────
export type AgentMessageRole = 'user' | 'agent';

export interface AgentMessage {
  id: string;
  role: AgentMessageRole;
  text: string;
  at: string;
  /** Suggestions attached to an agent reply */
  suggestions: AgentSuggestion[];
}

/** Result returned by the mock command parser */
export interface AgentCommandResult {
  reply: string;
  tone: AgentToastTone;
  suggestions: AgentSuggestion[];
  /** Whether the command mutated board state */
  applied: boolean;
}

// ── Toast notifications ──────────────────────────────────────────
export type AgentToastTone = 'success' | 'info' | 'warning';

export interface AgentToast {
  id: string;
  text: string;
  tone: AgentToastTone;
}
