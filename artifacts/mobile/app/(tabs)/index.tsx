import { Feather } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React from "react";
import {
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ClockFace } from "@/components/ClockFace";
import { useAlarms } from "@/context/AlarmsContext";
import { useSchedules } from "@/context/SchedulesContext";
import { useColors } from "@/hooks/useColors";
import { DAY_NAMES_FULL } from "@/types";

export default function TodayScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { alarms } = useAlarms();
  const { schedules, isWorkDay } = useSchedules();

  const now = new Date();
  const todayIndex = now.getDay();

  const activeSchedules = schedules.filter((s) => isWorkDay(s.id));

  const nextAlarms = alarms
    .filter((a) => a.isEnabled)
    .filter((a) => {
      if (a.scheduleId) return isWorkDay(a.scheduleId);
      if (a.days.length === 0) return true;
      return a.days.includes(todayIndex);
    })
    .sort((a, b) => a.time.localeCompare(b.time))
    .slice(0, 3);

  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const botPad = Platform.OS === "web" ? 34 : 0;

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={[
        styles.content,
        { paddingTop: topPad + 24, paddingBottom: botPad + 100 },
      ]}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.clockSection}>
        <ClockFace />
      </View>

      {activeSchedules.length > 0 ? (
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: colors.mutedForeground }]}>
            ESCALAS DE HOJE
          </Text>
          {activeSchedules.map((s) => {
            const shift = s.shifts[0];
            return (
              <View
                key={s.id}
                style={[styles.scheduleRow, { backgroundColor: colors.card, borderColor: colors.border }]}
              >
                <View style={[styles.scheduleAccent, { backgroundColor: s.color }]} />
                <View style={styles.scheduleInfo}>
                  <Text style={[styles.scheduleName, { color: colors.foreground }]}>{s.name}</Text>
                  {shift && (
                    <Text style={[styles.scheduleShift, { color: colors.mutedForeground }]}>
                      {shift.name} · {shift.startTime} – {shift.endTime}
                    </Text>
                  )}
                </View>
                <View style={[styles.workingBadge, { backgroundColor: s.color + "25" }]}>
                  <Text style={[styles.workingText, { color: s.color }]}>Trabalhando</Text>
                </View>
              </View>
            );
          })}
        </View>
      ) : (
        <View style={[styles.restCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Feather name="moon" size={20} color={colors.mutedForeground} />
          <Text style={[styles.restText, { color: colors.mutedForeground }]}>
            {schedules.length === 0 ? "Nenhuma escala configurada" : "Folga hoje"}
          </Text>
        </View>
      )}

      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={[styles.sectionTitle, { color: colors.mutedForeground }]}>
            PRÓXIMOS ALARMES
          </Text>
          <TouchableOpacity onPress={() => router.push("/(tabs)/alarms")}>
            <Text style={[styles.seeAll, { color: colors.primary }]}>Ver todos</Text>
          </TouchableOpacity>
        </View>

        {nextAlarms.length === 0 ? (
          <View style={[styles.emptyCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Feather name="bell-off" size={20} color={colors.mutedForeground} />
            <Text style={[styles.emptyText, { color: colors.mutedForeground }]}>
              Nenhum alarme ativo
            </Text>
          </View>
        ) : (
          nextAlarms.map((alarm) => {
            const [h, m] = alarm.time.split(":").map(Number);
            const isPM = h >= 12;
            const dh = h % 12 === 0 ? 12 : h % 12;
            const dm = m.toString().padStart(2, "0");
            const linked = alarm.scheduleId ? schedules.find((s) => s.id === alarm.scheduleId) : null;

            return (
              <TouchableOpacity
                key={alarm.id}
                style={[styles.alarmRow, { backgroundColor: colors.card, borderColor: colors.border }]}
                onPress={() => router.push("/(tabs)/alarms")}
                activeOpacity={0.8}
              >
                <View>
                  <Text style={[styles.alarmTime, { color: colors.foreground }]}>
                    {dh}:{dm}{" "}
                    <Text style={[styles.alarmAmpm, { color: colors.mutedForeground }]}>
                      {isPM ? "PM" : "AM"}
                    </Text>
                  </Text>
                  {alarm.label ? (
                    <Text style={[styles.alarmLabel, { color: colors.mutedForeground }]}>
                      {alarm.label}
                    </Text>
                  ) : null}
                </View>
                {linked && (
                  <View style={[styles.badge, { backgroundColor: linked.color + "25" }]}>
                    <View style={[styles.dot, { backgroundColor: linked.color }]} />
                    <Text style={[styles.badgeText, { color: linked.color }]}>{linked.name}</Text>
                  </View>
                )}
              </TouchableOpacity>
            );
          })
        )}
      </View>

      <View style={styles.section}>
        <Text style={[styles.sectionTitle, { color: colors.mutedForeground }]}>SEMANA</Text>
        <View style={[styles.weekRow, { backgroundColor: colors.card, borderColor: colors.border }]}>
          {Array.from({ length: 7 }, (_, i) => {
            const dayDate = new Date(now);
            dayDate.setDate(now.getDate() - todayIndex + i);
            const isToday = i === todayIndex;
            const working = activeSchedules.length > 0
              ? schedules.some((s) => isWorkDay(s.id, dayDate))
              : false;
            const dayNum = dayDate.getDate();
            const dayName = DAY_NAMES_FULL[i].slice(0, 3);

            return (
              <View key={i} style={styles.dayCol}>
                <Text
                  style={[
                    styles.dayName,
                    { color: isToday ? colors.primary : colors.mutedForeground },
                  ]}
                >
                  {dayName}
                </Text>
                <View
                  style={[
                    styles.dayNum,
                    {
                      backgroundColor: isToday ? colors.primary : "transparent",
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.dayNumText,
                      { color: isToday ? colors.primaryForeground : colors.foreground },
                    ]}
                  >
                    {dayNum}
                  </Text>
                </View>
                <View
                  style={[
                    styles.workDot,
                    {
                      backgroundColor: working
                        ? (activeSchedules[0]?.color ?? colors.primary)
                        : "transparent",
                    },
                  ]}
                />
              </View>
            );
          })}
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { paddingHorizontal: 20 },
  clockSection: { alignItems: "center", marginBottom: 32 },
  section: { marginBottom: 24 },
  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 10,
  },
  sectionTitle: {
    fontSize: 11,
    fontFamily: "Inter_600SemiBold",
    letterSpacing: 1.2,
    marginBottom: 10,
  },
  seeAll: { fontSize: 13, fontFamily: "Inter_500Medium" },
  scheduleRow: {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 12,
    borderWidth: 1,
    overflow: "hidden",
    marginBottom: 8,
    paddingVertical: 12,
    paddingRight: 12,
  },
  scheduleAccent: { width: 4, alignSelf: "stretch", marginRight: 12 },
  scheduleInfo: { flex: 1 },
  scheduleName: { fontSize: 15, fontFamily: "Inter_600SemiBold" },
  scheduleShift: { fontSize: 12, fontFamily: "Inter_400Regular", marginTop: 2 },
  workingBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 20 },
  workingText: { fontSize: 12, fontFamily: "Inter_600SemiBold" },
  restCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    borderRadius: 12,
    borderWidth: 1,
    padding: 16,
    marginBottom: 24,
  },
  restText: { fontSize: 14, fontFamily: "Inter_400Regular" },
  emptyCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    borderRadius: 12,
    borderWidth: 1,
    padding: 16,
  },
  emptyText: { fontSize: 14, fontFamily: "Inter_400Regular" },
  alarmRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderRadius: 12,
    borderWidth: 1,
    padding: 14,
    marginBottom: 8,
  },
  alarmTime: { fontSize: 22, fontFamily: "Inter_700Bold", letterSpacing: -0.5 },
  alarmAmpm: { fontSize: 13, fontFamily: "Inter_400Regular" },
  alarmLabel: { fontSize: 12, fontFamily: "Inter_400Regular", marginTop: 2 },
  badge: { flexDirection: "row", alignItems: "center", gap: 4, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 20 },
  dot: { width: 6, height: 6, borderRadius: 3 },
  badgeText: { fontSize: 11, fontFamily: "Inter_500Medium" },
  weekRow: {
    flexDirection: "row",
    borderRadius: 12,
    borderWidth: 1,
    paddingVertical: 16,
    paddingHorizontal: 8,
  },
  dayCol: { flex: 1, alignItems: "center", gap: 6 },
  dayName: { fontSize: 10, fontFamily: "Inter_500Medium" },
  dayNum: { width: 28, height: 28, borderRadius: 14, alignItems: "center", justifyContent: "center" },
  dayNumText: { fontSize: 13, fontFamily: "Inter_600SemiBold" },
  workDot: { width: 5, height: 5, borderRadius: 3 },
});
