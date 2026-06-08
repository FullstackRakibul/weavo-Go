import { DayStatus, MemberStatus } from './attendance.model';

interface DayStatusStyle {
  label: string;
  bg: string;
  text: string;
  dot: string;
  border: string;
}

export const StatusConfig: Record<DayStatus, DayStatusStyle> = {
  Present: { label: 'Present', bg: 'bg-emerald-500/5', text: 'text-emerald-600 dark:text-emerald-400', dot: 'bg-emerald-500', border: 'border-emerald-200 dark:border-emerald-800' },
  Late: { label: 'Late', bg: 'bg-amber-500/5', text: 'text-amber-600 dark:text-amber-400', dot: 'bg-amber-500', border: 'border-amber-200 dark:border-amber-800' },
  Absent: { label: 'Absent', bg: 'bg-rose-500/5', text: 'text-rose-600 dark:text-rose-400', dot: 'bg-rose-500', border: 'border-rose-200 dark:border-rose-800' },
  Leave: { label: 'Leave', bg: 'bg-blue-500/5', text: 'text-blue-600 dark:text-blue-400', dot: 'bg-blue-500', border: 'border-blue-200 dark:border-blue-800' },
  Remote: { label: 'Remote', bg: 'bg-cyan-500/5', text: 'text-cyan-600 dark:text-cyan-400', dot: 'bg-cyan-500', border: 'border-cyan-200 dark:border-cyan-800' },
  Tour: { label: 'Tour', bg: 'bg-violet-500/5', text: 'text-violet-600 dark:text-violet-400', dot: 'bg-violet-500', border: 'border-violet-200 dark:border-violet-800' },
  'Half Day': { label: 'Half Day', bg: 'bg-yellow-500/5', text: 'text-yellow-600 dark:text-yellow-400', dot: 'bg-yellow-500', border: 'border-yellow-200 dark:border-yellow-800' },
  Holiday: { label: 'Holiday', bg: 'bg-pink-500/10', text: 'text-pink-600 dark:text-pink-400', dot: 'bg-pink-500', border: 'border-pink-200 dark:border-pink-800' },
  Weekend: { label: 'Weekend', bg: 'bg-muted/30', text: 'text-muted-foreground', dot: 'bg-muted-foreground/30', border: 'border-border/50' },
};

interface MemberStatusStyle {
  bg: string;
  text: string;
  dot: string;
}

export const MemberStatusConfig: Record<MemberStatus, MemberStatusStyle> = {
  Present: { bg: 'bg-emerald-50 dark:bg-emerald-500/10', text: 'text-emerald-600 dark:text-emerald-400', dot: 'bg-emerald-500' },
  Late: { bg: 'bg-amber-50 dark:bg-amber-500/10', text: 'text-amber-600 dark:text-amber-400', dot: 'bg-amber-500' },
  Remote: { bg: 'bg-cyan-50 dark:bg-cyan-500/10', text: 'text-cyan-600 dark:text-cyan-400', dot: 'bg-cyan-500' },
  Meeting: { bg: 'bg-violet-50 dark:bg-violet-500/10', text: 'text-violet-600 dark:text-violet-400', dot: 'bg-violet-500' },
  Offline: { bg: 'bg-muted/50', text: 'text-muted-foreground', dot: 'bg-muted-foreground' },
};
