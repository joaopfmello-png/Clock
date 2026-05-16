import { Feather } from "@expo/vector-icons";
import React, { useMemo } from "react";
import {
  FlatList,
  Platform,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useAlarms } from "@/context/AlarmsContext";
import { useSchedules } from "@/context/SchedulesContext";
import { useColors } from "@/hooks/useColors";
import { ALARM_SOUNDS } from "@/types";
import { DayEntry, buildHistoryDays, formatDateLabel, getMonthSummary } from "@/utils/historyUtils";

function SummaryCard({ workDays, restDays, totalAlarms, noSchedule, colors }: {
  workDays: number; restDays: number; totalAlarms: number; noSchedule: boolean; colors: any;
}) {
  const month = new Date().toLocaleDateString("pt-BR", { month: "long" });

  return (
    <View style={[styles.summaryCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <Text style={[styles.summaryTitle, { color: colors.mutedForeground }]}>
        {month.charAt(0).toUpperCase() + month.slice(1)} — resumo
      </Text>
      {noSchedule ? (
        <Text style={[styles.noScheduleHint, { color: colors.mutedForeground }]}>
          Configure uma escala de trabalho para ver o resumo mensal
        </Text>
      ) : (
        <View style={styles.summaryRow}>
          <View style={[styles.summaryItem, { backgroundColor: colors.primary + "15" }]}>
            <Feather name="briefcase" size={18} color={colors.primary} />
            <Text style={[styles.summaryNum, { color: colors.primary }]}>{workDays}</Text>
            <Text style={[styles.summaryLabel, { color: colors.mutedForeground }]}>dias trab.</Text>
          </View>
          <View style={[styles.summaryItem, { backgroundColor: colors.secondary }]}>
            <Feather name="moon" size={18} color={colors.mutedForeground} />
            <Text style={[styles.summaryNum, { color: colors.foreground }]}>{restDays}</Text>
            <Text style={[styles.summaryLabel, { color: colors.mutedForeground }]}>folgas</Text>
          </View>
          <View style={[styles.summaryItem, { backgroundColor: colors.info + "15" }]}>
            <Feather name="bell" size={18} color={colors.info} />
            <Text style={[styles.summaryNum, { color: colors.info }]}>{totalAlarms}</Text>
            <Text style={[styles.summaryLabel, { color: colors.mutedForeground }]}>alarmes</Text>
          </View>
        </View>
      )}
    </View>
  );
}

function DayCard({ entry, colors }: { entry: DayEntry; colors: any }) {
  const { weekday, dayMonth } = formatDateLabel(entry.date);
  const isPast = !entry.isToday;

  return (
    <View
      style={[
        styles.dayCard,
        {
          backgroundColor: colors.card,
          borderColor: entry.isToday ? colors.primary + "60" : colors.border,
        },
      ]}
    >
      <View style={styles.dayLeft}>
        <View
          style={[
            styles.dayNumBox,
            {
              backgroundColor: entry.isToday
                ? colors.primary
                : entry.isWorkDay
                ? colors.primary + "20"
                : colors.secondary,
            },
          ]}
        >
          <Text
            style={[
              styles.dayNum,
              {
                color: entry.isToday
                  ? colors.primaryForeground
                  : entry.isWorkDay
                  ? colors.primary
                  : colors.mutedForeground,
              },
            ]}
          >
            {entry.date.getDate()}
          </Text>
          <Text
            style={[
              styles.dayWeekday,
              {
                color: entry.isToday
                  ? colors.primaryForeground + "CC"
                  : colors.mutedForeground,
              },
            ]}
          >
            {weekday}
          </Text>
        </View>
      </View>

      <View style={styles.dayContent}>
        <View style={styles.dayHeader}>
          <Text style={[styles.dayMonthLabel, { color: colors.mutedForeground }]}>
            {dayMonth}
            {entry.isToday && (
              <Text style={{ color: colors.primary }}> · Hoje</Text>
            )}
          </Text>
        </View>

        {entry.activeSchedules.length > 0 ? (
          <View style={styles.scheduleTags}>
            {entry.activeSchedules.map((s) => (
              <View key={s.id} style={[styles.scheduleTag, { backgroundColor: s.color + "20" }]}>
                <View style={[styles.tagDot, { backgroundColor: s.color }]} />
                <Text style={[styles.tagText, { color: s.color }]}>{s.name}</Text>
              </View>
            ))}
          </View>
        ) : (
          <View style={styles.scheduleTags}>
            <View style={[styles.scheduleTag, { backgroundColor: colors.secondary }]}>
              <Feather name="moon" size={10} color={colors.mutedForeground} />
              <Text style={[styles.tagText, { color: colors.mutedForeground }]}>Folga</Text>
            </View>
          </View>
        )}

        {entry.alarms.length > 0 ? (
          <View style={styles.alarmsList}>
            {entry.alarms.map((alarm) => {
              const [h, m] = alarm.time.split(":").map(Number);
              const isPM = h >= 12;
              const dh = h % 12 === 0 ? 12 : h % 12;
              const dm = m.toString().padStart(2, "0");
              const soundOpt = ALARM_SOUNDS.find((s) => s.id === alarm.sound);

              return (
                <View
                  key={alarm.id}
                  style={[
                    styles.alarmChip,
                    {
                      backgroundColor: alarm.isEnabled
                        ? colors.primary + "15"
                        : colors.secondary,
                      borderColor: alarm.isEnabled
                        ? colors.primary + "40"
                        : colors.border,
                      opacity: alarm.isEnabled ? 1 : 0.5,
                    },
                  ]}
                >
                  <Feather
                    name="bell"
                    size={11}
                    color={alarm.isEnabled ? colors.primary : colors.mutedForeground}
                  />
                  <Text
                    style={[
                      styles.alarmChipTime,
                      { color: alarm.isEnabled ? colors.foreground : colors.mutedForeground },
                    ]}
                  >
                    {dh}:{dm} {isPM ? "PM" : "AM"}
                  </Text>
                  {alarm.label ? (
                    <Text style={[styles.alarmChipLabel, { color: colors.mutedForeground }]}>
                      {alarm.label}
                    </Text>
                  ) : null}
                  {soundOpt && soundOpt.id !== "campainha" && (
                    <Feather
                      name={soundOpt.icon as any}
                      size={10}
                      color={colors.mutedForeground}
                    />
                  )}
                </View>
              );
            })}
          </View>
        ) : (
          <Text style={[styles.noAlarms, { color: colors.mutedForeground }]}>
            Nenhum alarme
          </Text>
        )}
      </View>
    </View>
  );
}

export default function HistoryScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { alarms } = useAlarms();
  const { schedules, isWorkDay } = useSchedules();

  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const botPad = Platform.OS === "web" ? 34 : insets.bottom;

  const entries = useMemo(
    () => buildHistoryDays(30, alarms, schedules, isWorkDay),
    [alarms, schedules, isWorkDay]
  );

  const summary = useMemo(() => getMonthSummary(entries), [entries]);

  type ListItem = { type: "summary" } | { type: "day"; entry: DayEntry };

  const listData: ListItem[] = [
    { type: "summary" },
    ...entries.map((e) => ({ type: "day" as const, entry: e })),
  ];

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { paddingTop: topPad + 16 }]}>
        <Text style={[styles.title, { color: colors.foreground }]}>Histórico</Text>
        <Text style={[styles.subtitle, { color: colors.mutedForeground }]}>Últimos 30 dias</Text>
      </View>

      <FlatList
        data={listData}
        keyExtractor={(item, idx) =>
          item.type === "summary" ? "summary" : item.entry.dateStr
        }
        renderItem={({ item }) => {
          if (item.type === "summary") {
            return (
              <SummaryCard
                workDays={summary.workDays}
                restDays={summary.restDays}
                totalAlarms={summary.totalAlarms}
                noSchedule={summary.noSchedule}
                colors={colors}
              />
            );
          }
          return <DayCard entry={item.entry} colors={colors} />;
        }}
        contentContainerStyle={{
          paddingHorizontal: 16,
          paddingTop: 8,
          paddingBottom: botPad + 100,
          gap: 8,
        }}
        showsVerticalScrollIndicator={false}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    paddingHorizontal: 20,
    paddingBottom: 4,
    flexDirection: "row",
    alignItems: "baseline",
    gap: 10,
  },
  title: {
    fontSize: 28,
    fontFamily: "Inter_700Bold",
    letterSpacing: -0.5,
  },
  subtitle: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
  },

  summaryCard: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 16,
    gap: 12,
    marginBottom: 4,
  },
  summaryTitle: {
    fontSize: 11,
    fontFamily: "Inter_600SemiBold",
    letterSpacing: 1.2,
  },
  noScheduleHint: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
    lineHeight: 20,
  },
  summaryRow: {
    flexDirection: "row",
    gap: 10,
  },
  summaryItem: {
    flex: 1,
    alignItems: "center",
    gap: 4,
    paddingVertical: 12,
    borderRadius: 12,
  },
  summaryNum: {
    fontSize: 24,
    fontFamily: "Inter_700Bold",
    letterSpacing: -0.5,
  },
  summaryLabel: {
    fontSize: 11,
    fontFamily: "Inter_400Regular",
    textAlign: "center",
  },

  dayCard: {
    flexDirection: "row",
    borderRadius: 14,
    borderWidth: 1,
    overflow: "hidden",
    minHeight: 80,
  },
  dayLeft: {
    padding: 12,
    alignItems: "center",
    justifyContent: "flex-start",
    width: 64,
  },
  dayNumBox: {
    width: 44,
    height: 52,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
    gap: 2,
  },
  dayNum: {
    fontSize: 20,
    fontFamily: "Inter_700Bold",
    lineHeight: 24,
  },
  dayWeekday: {
    fontSize: 10,
    fontFamily: "Inter_500Medium",
  },
  dayContent: {
    flex: 1,
    paddingVertical: 10,
    paddingRight: 12,
    gap: 6,
  },
  dayHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  dayMonthLabel: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
  },
  scheduleTags: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
  },
  scheduleTag: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 20,
  },
  tagDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  tagText: {
    fontSize: 11,
    fontFamily: "Inter_500Medium",
  },
  alarmsList: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
    marginTop: 2,
  },
  alarmChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    borderWidth: 1,
  },
  alarmChipTime: {
    fontSize: 12,
    fontFamily: "Inter_600SemiBold",
  },
  alarmChipLabel: {
    fontSize: 11,
    fontFamily: "Inter_400Regular",
  },
  noAlarms: {
    fontSize: 11,
    fontFamily: "Inter_400Regular",
    fontStyle: "italic",
  },
});
