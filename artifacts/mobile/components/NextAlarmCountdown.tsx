import { Feather } from "@expo/vector-icons";
import React, { useEffect, useMemo, useState } from "react";
import { Animated, Platform, StyleSheet, Text, View } from "react-native";
import { useAlarms } from "@/context/AlarmsContext";
import { useSchedules } from "@/context/SchedulesContext";
import { useColors } from "@/hooks/useColors";
import { Alarm } from "@/types";

interface NextAlarmResult {
  alarm: Alarm;
  msLeft: number;
  ringsToday: boolean;
  ringsTomorrow: boolean;
  daysUntil: number;
}

function getNextRing(alarm: Alarm, isWorkDay: (id: string, date?: Date) => boolean): NextAlarmResult | null {
  const now = new Date();
  const [ah, am] = alarm.time.split(":").map(Number);

  for (let offset = 0; offset <= 7; offset++) {
    const candidate = new Date(now);
    candidate.setDate(now.getDate() + offset);
    candidate.setHours(ah, am, 0, 0);

    if (offset === 0 && candidate <= now) continue;

    const dayOfWeek = candidate.getDay();

    if (alarm.scheduleId) {
      if (!isWorkDay(alarm.scheduleId, candidate)) continue;
    } else if (alarm.days.length > 0) {
      if (!alarm.days.includes(dayOfWeek)) continue;
    }

    const msLeft = candidate.getTime() - now.getTime();
    return {
      alarm,
      msLeft,
      ringsToday: offset === 0,
      ringsTomorrow: offset === 1,
      daysUntil: offset,
    };
  }
  return null;
}

function formatCountdown(ms: number): { hours: string; minutes: string; seconds: string } {
  const totalSeconds = Math.floor(ms / 1000);
  const h = Math.floor(totalSeconds / 3600);
  const m = Math.floor((totalSeconds % 3600) / 60);
  const s = totalSeconds % 60;
  return {
    hours: h.toString().padStart(2, "0"),
    minutes: m.toString().padStart(2, "0"),
    seconds: s.toString().padStart(2, "0"),
  };
}

export function NextAlarmCountdown() {
  const colors = useColors();
  const { alarms } = useAlarms();
  const { isWorkDay } = useSchedules();
  const [now, setNow] = useState(Date.now());
  const pulse = React.useRef(new Animated.Value(1)).current;

  useEffect(() => {
    const interval = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    const native = Platform.OS !== "web";
    Animated.sequence([
      Animated.timing(pulse, { toValue: 1.08, duration: 300, useNativeDriver: native }),
      Animated.timing(pulse, { toValue: 1, duration: 300, useNativeDriver: native }),
    ]).start();
  }, [Math.floor(now / 60000)]);

  const next = useMemo(() => {
    const enabled = alarms.filter((a) => a.isEnabled);
    const results = enabled
      .map((a) => getNextRing(a, isWorkDay))
      .filter((r): r is NextAlarmResult => r !== null)
      .sort((a, b) => a.msLeft - b.msLeft);
    return results[0] ?? null;
  }, [alarms, isWorkDay, now]);

  if (!next) {
    return (
      <View style={[styles.emptyCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <Feather name="bell-off" size={16} color={colors.mutedForeground} />
        <Text style={[styles.emptyText, { color: colors.mutedForeground }]}>
          Nenhum alarme ativo
        </Text>
      </View>
    );
  }

  const { hours, minutes, seconds } = formatCountdown(next.msLeft);
  const [ah, am] = next.alarm.time.split(":").map(Number);
  const isPM = ah >= 12;
  const dh = ah % 12 === 0 ? 12 : ah % 12;
  const dm = am.toString().padStart(2, "0");
  const timeLabel = `${dh}:${dm} ${isPM ? "PM" : "AM"}`;

  const whenLabel = next.ringsToday
    ? "hoje"
    : next.ringsTomorrow
    ? "amanhã"
    : `em ${next.daysUntil} dias`;

  const showHours = parseInt(hours, 10) > 0;

  return (
    <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.primary + "50" }]}>
      <View style={styles.topRow}>
        <View style={styles.bellRow}>
          <Feather name="bell" size={14} color={colors.primary} />
          <Text style={[styles.label, { color: colors.mutedForeground }]}>
            Próximo alarme — {timeLabel}{" "}
            <Text style={{ color: colors.primary }}>{whenLabel}</Text>
          </Text>
        </View>
        {next.alarm.label ? (
          <Text style={[styles.alarmName, { color: colors.mutedForeground }]}>{next.alarm.label}</Text>
        ) : null}
      </View>

      <Animated.View style={[styles.countdownRow, { transform: [{ scale: pulse }] }]}>
        {showHours && (
          <>
            <View style={styles.unit}>
              <Text style={[styles.digits, { color: colors.foreground }]}>{hours}</Text>
              <Text style={[styles.unitLabel, { color: colors.mutedForeground }]}>h</Text>
            </View>
            <Text style={[styles.sep, { color: colors.primary }]}>:</Text>
          </>
        )}
        <View style={styles.unit}>
          <Text style={[styles.digits, { color: colors.foreground }]}>{minutes}</Text>
          <Text style={[styles.unitLabel, { color: colors.mutedForeground }]}>min</Text>
        </View>
        <Text style={[styles.sep, { color: colors.primary }]}>:</Text>
        <View style={styles.unit}>
          <Text style={[styles.digits, { color: colors.foreground }]}>{seconds}</Text>
          <Text style={[styles.unitLabel, { color: colors.mutedForeground }]}>seg</Text>
        </View>
      </Animated.View>

      <View style={[styles.progressTrack, { backgroundColor: colors.secondary }]}>
        <View
          style={[
            styles.progressFill,
            {
              backgroundColor: colors.primary,
              width: `${Math.min(100, Math.max(0, 100 - (next.msLeft / (24 * 3600 * 1000)) * 100))}%`,
            },
          ]}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 18,
    gap: 14,
  },
  topRow: { gap: 2 },
  bellRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  label: { fontSize: 13, fontFamily: "Inter_400Regular" },
  alarmName: { fontSize: 12, fontFamily: "Inter_400Regular", marginLeft: 20 },
  countdownRow: {
    flexDirection: "row",
    alignItems: "flex-end",
    gap: 4,
  },
  unit: { alignItems: "center" },
  digits: {
    fontSize: 48,
    fontFamily: "Inter_700Bold",
    letterSpacing: -2,
    lineHeight: 54,
  },
  unitLabel: {
    fontSize: 11,
    fontFamily: "Inter_500Medium",
    letterSpacing: 0.5,
  },
  sep: {
    fontSize: 40,
    fontFamily: "Inter_700Bold",
    marginBottom: 14,
  },
  progressTrack: {
    height: 3,
    borderRadius: 2,
    overflow: "hidden",
  },
  progressFill: {
    height: "100%",
    borderRadius: 2,
  },
  emptyCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    borderRadius: 12,
    borderWidth: 1,
    padding: 14,
  },
  emptyText: { fontSize: 14, fontFamily: "Inter_400Regular" },
});
