export type AlarmSound = "campainha" | "digital" | "suave" | "classico" | "urgente";

export interface AlarmSoundOption {
  id: AlarmSound;
  label: string;
  description: string;
  icon: string;
}

export const ALARM_SOUNDS: AlarmSoundOption[] = [
  { id: "campainha", label: "Campainha", description: "3 pulsos fortes", icon: "bell" },
  { id: "digital", label: "Digital", description: "Bipes rápidos", icon: "zap" },
  { id: "suave", label: "Suave", description: "Tom suave crescente", icon: "wind" },
  { id: "classico", label: "Clássico", description: "Dois tons alternados", icon: "music" },
  { id: "urgente", label: "Urgente", description: "Frequência crescente", icon: "alert-triangle" },
];

export interface Alarm {
  id: string;
  label: string;
  time: string;
  days: number[];
  isEnabled: boolean;
  scheduleId?: string;
  sound: AlarmSound;
}

export type ScheduleType = "fixed" | "rotating";

export interface Shift {
  id: string;
  name: string;
  startTime: string;
  endTime: string;
}

export interface WorkSchedule {
  id: string;
  name: string;
  type: ScheduleType;
  color: string;
  workDays?: number[];
  cyclePattern?: number[];
  cycleStartDate?: string;
  shifts: Shift[];
}

export const SCHEDULE_COLORS = [
  "#00D4AA",
  "#4A9EFF",
  "#FF6B6B",
  "#FFB347",
  "#C77DFF",
  "#56CFE1",
  "#FF9F1C",
  "#2EC4B6",
];

export const DAY_NAMES_SHORT = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];
export const DAY_NAMES_FULL = ["Domingo", "Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado"];
