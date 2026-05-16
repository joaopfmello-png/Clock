import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import React, { useRef } from "react";
import {
  Animated,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useColors } from "@/hooks/useColors";
import { DAY_NAMES_SHORT, WorkSchedule } from "@/types";

interface Props {
  schedule: WorkSchedule;
  alarmCount: number;
  isWorkingToday: boolean;
  onPress: () => void;
  onDelete: () => void;
}

export function ScheduleCard({ schedule, alarmCount, isWorkingToday, onPress, onDelete }: Props) {
  const colors = useColors();
  const translateX = useRef(new Animated.Value(0)).current;
  const [swiped, setSwiped] = React.useState(false);

  const handleSwipeDelete = () => {
    if (swiped) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
      onDelete();
    } else {
      setSwiped(true);
      Animated.timing(translateX, { toValue: -80, duration: 200, useNativeDriver: true }).start();
    }
  };

  const handlePress = () => {
    if (swiped) {
      setSwiped(false);
      Animated.timing(translateX, { toValue: 0, duration: 200, useNativeDriver: true }).start();
    } else {
      onPress();
    }
  };

  const typeLabel = schedule.type === "fixed" ? "Dias fixos" : "Escala rotativa";

  const patternLabel =
    schedule.type === "fixed"
      ? (schedule.workDays ?? [])
          .slice()
          .sort((a, b) => a - b)
          .map((d) => DAY_NAMES_SHORT[d])
          .join(", ") || "Nenhum dia"
      : schedule.cyclePattern
      ? `${schedule.cyclePattern.filter((x) => x === 1).length} trab. / ${schedule.cyclePattern.filter((x) => x === 0).length} folga (ciclo de ${schedule.cyclePattern.length})`
      : "";

  return (
    <View style={styles.wrapper}>
      <TouchableOpacity
        style={[styles.deleteBtn, { backgroundColor: colors.destructive }]}
        onPress={handleSwipeDelete}
        activeOpacity={0.8}
      >
        <Feather name="trash-2" size={20} color="#fff" />
      </TouchableOpacity>
      <Animated.View style={{ transform: [{ translateX }] }}>
        <TouchableOpacity
          activeOpacity={0.85}
          onPress={handlePress}
          style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}
        >
          <View style={[styles.accent, { backgroundColor: schedule.color }]} />
          <View style={styles.content}>
            <View style={styles.header}>
              <Text style={[styles.name, { color: colors.foreground }]}>{schedule.name}</Text>
              {isWorkingToday && (
                <View style={[styles.todayBadge, { backgroundColor: schedule.color + "25" }]}>
                  <Text style={[styles.todayText, { color: schedule.color }]}>Hoje</Text>
                </View>
              )}
            </View>
            <Text style={[styles.type, { color: colors.mutedForeground }]}>{typeLabel}</Text>
            <Text style={[styles.pattern, { color: colors.mutedForeground }]} numberOfLines={1}>
              {patternLabel}
            </Text>
            <View style={styles.footer}>
              {schedule.shifts.length > 0 && (
                <View style={styles.chip}>
                  <Feather name="clock" size={11} color={colors.mutedForeground} />
                  <Text style={[styles.chipText, { color: colors.mutedForeground }]}>
                    {schedule.shifts.length} turno{schedule.shifts.length !== 1 ? "s" : ""}
                  </Text>
                </View>
              )}
              {alarmCount > 0 && (
                <View style={styles.chip}>
                  <Feather name="bell" size={11} color={colors.mutedForeground} />
                  <Text style={[styles.chipText, { color: colors.mutedForeground }]}>
                    {alarmCount} alarme{alarmCount !== 1 ? "s" : ""}
                  </Text>
                </View>
              )}
            </View>
          </View>
          <Feather name="chevron-right" size={18} color={colors.mutedForeground} />
        </TouchableOpacity>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    position: "relative",
    marginHorizontal: 16,
    marginVertical: 6,
  },
  deleteBtn: {
    position: "absolute",
    right: 0,
    top: 0,
    bottom: 0,
    width: 72,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  card: {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 12,
    borderWidth: 1,
    overflow: "hidden",
    paddingRight: 16,
    paddingVertical: 14,
  },
  accent: {
    width: 4,
    alignSelf: "stretch",
    borderRadius: 2,
    marginRight: 14,
    marginLeft: 0,
  },
  content: {
    flex: 1,
    gap: 3,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  name: {
    fontSize: 16,
    fontFamily: "Inter_600SemiBold",
  },
  todayBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
  },
  todayText: {
    fontSize: 11,
    fontFamily: "Inter_600SemiBold",
  },
  type: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
  },
  pattern: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
  },
  footer: {
    flexDirection: "row",
    gap: 10,
    marginTop: 6,
  },
  chip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  chipText: {
    fontSize: 11,
    fontFamily: "Inter_400Regular",
  },
});
