import AsyncStorage from "@react-native-async-storage/async-storage";
import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { WorkSchedule } from "@/types";

const STORAGE_KEY = "@schedules";

interface SchedulesContextType {
  schedules: WorkSchedule[];
  addSchedule: (schedule: Omit<WorkSchedule, "id">) => void;
  updateSchedule: (id: string, updates: Partial<WorkSchedule>) => void;
  deleteSchedule: (id: string) => void;
  isWorkDay: (scheduleId: string, date?: Date) => boolean;
}

const SchedulesContext = createContext<SchedulesContextType | null>(null);

function generateId() {
  return Date.now().toString() + Math.random().toString(36).substr(2, 9);
}

export function SchedulesProvider({ children }: { children: React.ReactNode }) {
  const [schedules, setSchedules] = useState<WorkSchedule[]>([]);

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY).then((data) => {
      if (data) setSchedules(JSON.parse(data));
    });
  }, []);

  const persist = useCallback((updated: WorkSchedule[]) => {
    setSchedules(updated);
    AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  }, []);

  const addSchedule = useCallback(
    (schedule: Omit<WorkSchedule, "id">) => {
      persist([...schedules, { ...schedule, id: generateId() }]);
    },
    [schedules, persist]
  );

  const updateSchedule = useCallback(
    (id: string, updates: Partial<WorkSchedule>) => {
      persist(schedules.map((s) => (s.id === id ? { ...s, ...updates } : s)));
    },
    [schedules, persist]
  );

  const deleteSchedule = useCallback(
    (id: string) => {
      persist(schedules.filter((s) => s.id !== id));
    },
    [schedules, persist]
  );

  const isWorkDay = useCallback(
    (scheduleId: string, date: Date = new Date()) => {
      const schedule = schedules.find((s) => s.id === scheduleId);
      if (!schedule) return false;

      if (schedule.type === "fixed") {
        const dayOfWeek = date.getDay();
        return (schedule.workDays ?? []).includes(dayOfWeek);
      }

      if (schedule.type === "rotating" && schedule.cyclePattern && schedule.cycleStartDate) {
        const start = new Date(schedule.cycleStartDate);
        start.setHours(0, 0, 0, 0);
        const target = new Date(date);
        target.setHours(0, 0, 0, 0);
        const diffDays = Math.floor((target.getTime() - start.getTime()) / (1000 * 60 * 60 * 24));
        const cycleLen = schedule.cyclePattern.length;
        // Use proper modular arithmetic so the cycle extends retroactively into the past
        const pos = ((diffDays % cycleLen) + cycleLen) % cycleLen;
        return schedule.cyclePattern[pos] === 1;
      }

      if (
        schedule.type === "hourly" &&
        schedule.cycleWorkHours &&
        schedule.cycleRestHours &&
        schedule.cycleStartDate
      ) {
        const startTime = schedule.cycleStartTime ?? "07:00";
        const [sh, sm] = startTime.split(":").map(Number);
        const cycleStart = new Date(schedule.cycleStartDate);
        cycleStart.setHours(sh, sm, 0, 0);

        const cycleLenMs = (schedule.cycleWorkHours + schedule.cycleRestHours) * 3600 * 1000;
        const workLenMs = schedule.cycleWorkHours * 3600 * 1000;

        const dayStart = new Date(date);
        dayStart.setHours(0, 0, 0, 0);
        const dayEnd = new Date(date);
        dayEnd.setHours(23, 59, 59, 999);

        // Find the cycle boundary just at or before dayStart using modular arithmetic
        // Works for both past and future dates relative to cycleStart
        const diffMs = dayStart.getTime() - cycleStart.getTime();
        const posInCycleMs = ((diffMs % cycleLenMs) + cycleLenMs) % cycleLenMs;
        const cycleBase = dayStart.getTime() - posInCycleMs;

        // Check current and next cycle window for overlap with the target day
        for (let i = 0; i < 2; i++) {
          const workStart = cycleBase + i * cycleLenMs;
          const workEnd = workStart + workLenMs;
          if (workStart <= dayEnd.getTime() && workEnd >= dayStart.getTime()) return true;
        }
        return false;
      }

      return false;
    },
    [schedules]
  );

  return (
    <SchedulesContext.Provider value={{ schedules, addSchedule, updateSchedule, deleteSchedule, isWorkDay }}>
      {children}
    </SchedulesContext.Provider>
  );
}

export function useSchedules() {
  const ctx = useContext(SchedulesContext);
  if (!ctx) throw new Error("useSchedules must be inside SchedulesProvider");
  return ctx;
}
