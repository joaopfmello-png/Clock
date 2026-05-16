import * as Notifications from "expo-notifications";
import { Platform } from "react-native";
import { Alarm, WorkSchedule } from "@/types";

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

export async function requestNotificationPermissions(): Promise<boolean> {
  if (Platform.OS === "web") return false;
  const { status: existing } = await Notifications.getPermissionsAsync();
  if (existing === "granted") return true;
  const { status } = await Notifications.requestPermissionsAsync();
  return status === "granted";
}

const SOUND_LABELS: Record<string, string> = {
  campainha: "Campainha",
  digital: "Digital",
  suave: "Suave",
  classico: "Clássico",
  urgente: "Urgente",
};

function buildContent(alarm: Alarm) {
  const soundLabel = SOUND_LABELS[alarm.sound] ?? "Campainha";
  return {
    title: alarm.label || "Alarme",
    body: `${alarm.time} · ${soundLabel}${alarm.label ? ` — ${alarm.label}` : ""}`,
    sound: true,
    data: { alarmId: alarm.id, sound: alarm.sound },
  };
}

function getWorkDaysForAlarm(
  alarm: Alarm,
  schedules: WorkSchedule[],
  isWorkDay: (id: string, date?: Date) => boolean
): Date[] {
  const dates: Date[] = [];
  const now = new Date();
  const [ah, am] = alarm.time.split(":").map(Number);

  for (let offset = 0; offset <= 60; offset++) {
    const candidate = new Date(now);
    candidate.setDate(now.getDate() + offset);
    candidate.setHours(ah, am, 0, 0);
    if (candidate <= now) continue;
    if (isWorkDay(alarm.scheduleId!, candidate)) {
      dates.push(new Date(candidate));
    }
    if (dates.length >= 30) break;
  }
  return dates;
}

export async function scheduleAlarmNotifications(
  alarm: Alarm,
  schedules: WorkSchedule[],
  isWorkDay: (id: string, date?: Date) => boolean
): Promise<string[]> {
  if (Platform.OS === "web") return [];
  const ids: string[] = [];
  const content = buildContent(alarm);
  const [ah, am] = alarm.time.split(":").map(Number);

  if (alarm.scheduleId) {
    const dates = getWorkDaysForAlarm(alarm, schedules, isWorkDay);
    for (const date of dates) {
      const id = await Notifications.scheduleNotificationAsync({
        content,
        trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date },
      });
      ids.push(id);
    }
  } else if (alarm.days.length === 0) {
    const id = await Notifications.scheduleNotificationAsync({
      content,
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DAILY,
        hour: ah,
        minute: am,
        repeats: true,
      },
    });
    ids.push(id);
  } else {
    for (const day of alarm.days) {
      const expoWeekday = (day + 1) as 1 | 2 | 3 | 4 | 5 | 6 | 7;
      const id = await Notifications.scheduleNotificationAsync({
        content,
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.WEEKLY,
          weekday: expoWeekday,
          hour: ah,
          minute: am,
          repeats: true,
        },
      });
      ids.push(id);
    }
  }

  return ids;
}

export async function cancelAlarmNotifications(notifIds: string[]): Promise<void> {
  if (Platform.OS === "web") return;
  await Promise.all(notifIds.map((id) => Notifications.cancelScheduledNotificationAsync(id)));
}

export async function cancelAllAlarmNotifications(): Promise<void> {
  if (Platform.OS === "web") return;
  await Notifications.cancelAllScheduledNotificationsAsync();
}
