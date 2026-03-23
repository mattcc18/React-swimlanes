// ── Primitives ────────────────────────────────────────────────────────────────

export interface TimelineEntry {
  value: string;
  start: string;
  end: string;
}

export interface SwimlaneEntry {
  rowId: string;
  label: string;
  start: string;
  end: string;
  /** Optional sub-bar entries shown beneath this row (e.g. fix status under fix version) */
  subEntries?: Array<{ value: string; start: string; end: string }>;
  /** Color map for subEntries values */
  subColorMap?: Record<string, string>;
}

export interface Revision {
  changed: string;
  target: string | null;
}

// ── Subplot configs ───────────────────────────────────────────────────────────

export interface TimelineSubplotConfig {
  type: 'timeline';
  id: string;
  label: string;
  entries: TimelineEntry[];
  colorMap: Record<string, string>;
  textColorMap?: Record<string, string>;
}

export interface SwimlaneSubplotConfig {
  type: 'swimlane';
  id: string;
  label: string;
  entries: SwimlaneEntry[];
  colorMap?: Record<string, string>;
  defaultColor?: string;
}

export interface SteplineSubplotConfig {
  type: 'stepline';
  id: string;
  label: string;
  revisions: Revision[];
  linkedTo?: { subplotId: string; rowId: string };
}

export type SubplotConfig =
  | TimelineSubplotConfig
  | SwimlaneSubplotConfig
  | SteplineSubplotConfig;

// ── Top-level ─────────────────────────────────────────────────────────────────

export interface StatCard {
  value: string;
  label: string;
  color?: 'red' | 'green' | 'default';
}

export interface IssueMeta {
  key: string;
  title: string;
  status: string;
  statusColor: string;
  project: string;
  sprint?: string;
  openedDate: string;
  stats: StatCard[];
}

export interface IssueData {
  meta: IssueMeta;
  xStart: string;
  xEnd: string;
  subplots: SubplotConfig[];
}

export interface TooltipState {
  visible: boolean;
  x: number;
  y: number;
  html: string;
}