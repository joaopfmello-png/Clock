import AsyncStorage from "@react-native-async-storage/async-storage";
import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import {
  cancelAlarmNotifications,
  scheduleAlarmNotifications,
} from "@/services/NotificationService";
import { Alarm, WorkSchedule } from "@/types";

const STORAGE_KEY = "@alarms";
const NOTIF_MAP_KEY = "@alarm_notif_ids";

interface AlarmsContextType {
  alarms: Alarm[];
  addAlarm: (alarm: Omit<Alarm, "id">, schedules?: WorkSchedule[], isWorkDay?: (id: string, date?: Date) => boolean) => void;
  updateAlarm: (id: string, updates: Partial<Alarm>, schedules?: WorkSchedule[], isWorkDay?: (id: string, date?: Date) => boolean) => void;
  deleteAlarm: (id: string) => void;
  toggleAlarm: (id: string, schedules?: WorkSchedule[], isWorkDay?: (id: string, date?: Date) => boolean) => void;
}

const AlarmsContext = createContext<AlarmsContextType | null>(null);

function generateId() {
  return Date.now().toString() + Math.random().toString(36).substr(2, 9);
}

async function loadNotifMap(): Promise<Record<string, string[]>> {
  const raw = await AsyncStorage.getItem(NOTIF_MAP_KEY);
  return raw ? JSON.parse(raw) : {};
}

async function saveNotifMap(map: Record<string, string[]>): Promise<void> {
  await AsyncStorage.setItem(NOTIF_MAP_KEY, JSON.stringify(map));
}

async function rescheduleAlarm(
  alarm: Alarm,
  schedules: WorkSchedule[],
  isWorkDay: (id: string, date?: Date) => boolean
): Promise<void> {
  const map = await loadNotifMap();
  if (map[alarm.id]) {
    await cancelAlarmNotifications(map[alarm.id]);
  }
  if (alarm.isEnabled) {
    const ids = await scheduleAlarmNotifications(alarm, schedules, isWorkDay);
    map[alarm.id] = ids;
  } else {
    delete map[alarm.id];
  }
  await saveNotifMap(map);
}

async function removeAlarmNotifs(alarmId: string): Promise<void> {
  const map = await loadNotifMap();
  if (map[alarmId]) {
    await cancelAlarmNotifications(map[alarmId]);
    delete map[alarmId];
    await saveNotifMap(map);
  }
}

export function AlarmsProvider({ children }: { children: React.ReactNode }) {
  const [alarms, setAlarms] = useState<Alarm[]>([]);

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY).then((data) => {
      if (data) {
        const parsed: Alarm[] = JSON.parse(data);
        const migrated = parsed.map((a) => ({ sound: "campainha" as const, ...a }));
        setAlarms(migrated);
      }
    });
  }, []);

  const persist = useCallback((updated: Alarm[]) => {
    setAlarms(updated);
    AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  }, []);

  const addAlarm = useCallback(
    (
      alarm: Omit<Alarm, "id">,
      schedules: WorkSchedule[] = [],
      isWorkDay: (id: string, date?: Date) => boolean = () => false
    ) => {
      const newAlarm: Alarm = { ...alarm, id: generateId() };
      persist([...alarms, newAlarm]);
      if (newAlarm.isEnabled) {
        rescheduleAlarm(newAlarm, schedules, isWorkDay);
      }
    },
    [alarms, persist]
  );

  const updateAlarm = useCallback(
    (
      id: string,
      updates: Partial<Alarm>,
      schedules: WorkSchedule[] = [],
      isWorkDay: (id: string, date?: Date) => boolean = () => false
    ) => {
      const updated = alarms.map((a) => (a.id === id ? { ...a, ...updates } : a));
      persist(updated);
      const alarm = updated.find((a) => a.id === id);
      if (alarm) rescheduleAlarm(alarm, schedules, isWorkDay);
    },
    [alarms, persist]
  );

  const deleteAlarm = useCallback(
    (id: string) => {
      persist(alarms.filter((a) => a.id !== id));
      removeAlarmNotifs(id);
    },
    [alarms, persist]
  );

  const toggleAlarm = useCallback(
    (
      id: string,
      schedules: WorkSchedule[] = [],
      isWorkDay: (id: string, date?: Date) => boolean = () => false
    ) => {
      const updated = alarms.map((a) =>
        a.id === id ? { ...a, isEnabled: !a.isEnabled } : a
      );
      persist(updated);
      const alarm = updated.find((a) => a.id === id);
      if (alarm) rescheduleAlarm(alarm, schedules, isWorkDay);
    },
    [alarms, persist]
  );

  return (
    <AlarmsContext.Provider value={{ alarms, addAlarm, updateAlarm, deleteAlarm, toggleAlarm }}>
      {children}
    </AlarmsContext.Provider>
  );
}

export function useAlarms() {
  const ctx = useContext(AlarmsContext);
  if (!ctx) throw new Error("useAlarms must be inside AlarmsProvider");
  return ctx;
}
