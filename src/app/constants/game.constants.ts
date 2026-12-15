export type TeamId = 'team1' | 'team2';

export const ROUND_DURATION_SECONDS = 60;
export const TIMER_WARNING_SECONDS = 10;
export const TIMER_URGENT_SECONDS = 3;

export const STORAGE_KEY = 'khammen-elfilm:state:v1';

export const TEAM_LABELS: Record<TeamId, string> = {
  team1: 'الفريق الأول',
  team2: 'الفريق التاني',
};
