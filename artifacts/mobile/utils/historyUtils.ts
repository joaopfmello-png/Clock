import { Alarm, WorkSchedule } from "@/types";

export interface DayEntry {
  date: Date;
  dateStr: string;
  isToday: boolean;
  isFuture: boolean;
  activeSchedules: WorkSchedule[];
  alarms: Alarm[];
  isWorkDay: boolean;
}

export function buildHistoryDays(
  days: number,
  alarms: Alarm[],
  schedules: WorkSchedule[],
  isWorkDayFn: (id: string, date?: Date) => boolean
): DayEntry[] {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const entries: DayEntry[] = [];

  for (let i = 0; i < days; i++) {
    const date = new Date(today);
    date.setDate(today.getDate() - i);
    const dateStr = date.toISOString().split("T")[0];
    const dayOfWeek = date.getDay();

    const activeSchedules = schedules.filter((s) => isWorkDayFn(s.id, date));
    const isWorkDay = activeSchedules.length > 0;

    const dayAlarms = alarms.filter((alarm) => {
      if (alarm.scheduleId) {
        return isWorkDayFn(alarm.scheduleId, date);
      }
      if (alarm.days.length === 0) return true;
      return alarm.days.includes(dayOfWeek);
    });

    entries.push({
      date,
      dateStr,
      isToday: i === 0,
      isFuture: false,
      activeSchedules,
      alarms: dayAlarms.sort((a, b) => a.time.localeCompare(b.time)),
      isWorkDay,
    });
  }

  return entries;
}

export function formatDateLabel(date: Date): { weekday: string; dayMonth: string } {
  const weekdays = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];
  const months = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];
  return {
    weekday: weekdays[date.getDay()],
    dayMonth: `${date.getDate()} de ${months[date.getMonth()]}`,
  };
}

export function getMonthSummary(entries: DayEntry[]): {
  workDays: number;
  restDays: number;
  totalAlarms: number;
  noSchedule: boolean;
} {
  const thisMonth = new Date().getMonth();
  const monthEntries = entries.filter((e) => e.date.getMonth() === thisMonth);
  const workDays = monthEntries.filter((e) => e.isWorkDay).length;
  const restDays = monthEntries.filter((e) => !e.isWorkDay).length;
  const totalAlarms = monthEntries.reduce((acc, e) => acc + e.alarms.length, 0);
  const noSchedule = monthEntries.every((e) => e.activeSchedules.length === 0);
  return { workDays, restDays, totalAlarms, noSchedule };
}
