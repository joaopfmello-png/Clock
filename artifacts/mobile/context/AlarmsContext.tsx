import AsyncStorage from "@react-native-async-storage/async-storage";
import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { Alarm } from "@/types";

const STORAGE_KEY = "@alarms";

interface AlarmsContextType {
  alarms: Alarm[];
  addAlarm: (alarm: Omit<Alarm, "id">) => void;
  updateAlarm: (id: string, updates: Partial<Alarm>) => void;
  deleteAlarm: (id: string) => void;
  toggleAlarm: (id: string) => void;
}

const AlarmsContext = createContext<AlarmsContextType | null>(null);

function generateId() {
  return Date.now().toString() + Math.random().toString(36).substr(2, 9);
}

export function AlarmsProvider({ children }: { children: React.ReactNode }) {
  const [alarms, setAlarms] = useState<Alarm[]>([]);

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY).then((data) => {
      if (data) setAlarms(JSON.parse(data));
    });
  }, []);

  const persist = useCallback((updated: Alarm[]) => {
    setAlarms(updated);
    AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  }, []);

  const addAlarm = useCallback(
    (alarm: Omit<Alarm, "id">) => {
      const newAlarm: Alarm = { ...alarm, id: generateId() };
      persist([...alarms, newAlarm]);
    },
    [alarms, persist]
  );

  const updateAlarm = useCallback(
    (id: string, updates: Partial<Alarm>) => {
      persist(alarms.map((a) => (a.id === id ? { ...a, ...updates } : a)));
    },
    [alarms, persist]
  );

  const deleteAlarm = useCallback(
    (id: string) => {
      persist(alarms.filter((a) => a.id !== id));
    },
    [alarms, persist]
  );

  const toggleAlarm = useCallback(
    (id: string) => {
      persist(alarms.map((a) => (a.id === id ? { ...a, isEnabled: !a.isEnabled } : a)));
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
