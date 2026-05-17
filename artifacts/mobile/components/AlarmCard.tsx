import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import React, { useRef } from "react";
import {
  Animated,
  StyleSheet,
  Switch,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useColors } from "@/hooks/useColors";
import { ALARM_SOUNDS, Alarm, DAY_NAMES_SHORT } from "@/types";

interface Props {
  alarm: Alarm;
  scheduleName?: string;
  scheduleColor?: string;
  onToggle: () => void;
  onPress: () => void;
  onDelete: () => void;
  onLongPress: () => void;
}

export function AlarmCard({ alarm, scheduleName, scheduleColor, onToggle, onPress, onDelete, onLongPress }: Props) {
  const colors = useColors();
  const translateX = useRef(new Animated.Value(0)).current;
  const [swiped, setSwiped] = React.useState(false);

  const [hour, minute] = alarm.time.split(":").map(Number);
  const isPM = hour >= 12;
  const displayHour = hour % 12 === 0 ? 12 : hour % 12;
  const displayMinute = minute.toString().padStart(2, "0");
  const ampm = isPM ? "PM" : "AM";

  const daysLabel =
    alarm.days.length === 0
      ? "Todo dia"
      : alarm.days.length === 7
      ? "Todo dia"
      : alarm.days.length === 5 && !alarm.days.includes(0) && !alarm.days.includes(6)
      ? "Dias úteis"
      : alarm.days.length === 2 && alarm.days.includes(0) && alarm.days.includes(6)
      ? "Fins de semana"
      : alarm.days
          .slice()
          .sort((a, b) => a - b)
          .map((d) => DAY_NAMES_SHORT[d])
          .join(", ");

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

  const handleLongPress = () => {
    if (swiped) return;
    onLongPress();
  };

  const handleToggle = () => {
    if (swiped) {
      setSwiped(false);
      Animated.timing(translateX, { toValue: 0, duration: 200, useNativeDriver: true }).start();
    } else {
      Haptics.selectionAsync();
      onToggle();
    }
  };

  return (
    <View style={styles.wrapper}>
      <TouchableOpacity
        style={[styles.deleteBtn, { backgroundColor: colors.destructive }]}
        onPress={handleSwipeDelete}
        activeOpacity={0.8}
      >
        <Feather name="trash-2" size={20} color="#fff" />
      </TouchableOpacity>
      <Animated.View style={{ transform: [{ translateX }], backgroundColor: colors.card, borderRadius: 12 }}>
        <View
          style={[
            styles.card,
            {
              backgroundColor: colors.card,
              borderColor: alarm.isEnabled ? colors.primary + "40" : colors.border,
            },
          ]}
        >
          <TouchableOpacity
            style={[styles.left, { opacity: alarm.isEnabled ? 1 : 0.45 }]}
            activeOpacity={0.7}
            onPress={handlePress}
            onLongPress={handleLongPress}
            delayLongPress={500}
          >
            <View style={styles.timeRow}>
              <Text style={[styles.time, { color: alarm.isEnabled ? colors.foreground : colors.mutedForeground }]}>
                {displayHour}:{displayMinute}
              </Text>
              <Text style={[styles.ampm, { color: colors.mutedForeground }]}>{ampm}</Text>
            </View>
            {alarm.label ? (
              <Text style={[styles.label, { color: colors.mutedForeground }]}>{alarm.label}</Text>
            ) : null}
            <View style={styles.meta}>
              <Text style={[styles.days, { color: colors.mutedForeground }]}>{daysLabel}</Text>
              {alarm.sound && alarm.sound !== "campainha" && (
                <View style={styles.chip}>
                  <Feather
                    name={(ALARM_SOUNDS.find((s) => s.id === alarm.sound)?.icon ?? "bell") as any}
                    size={10}
                    color={colors.mutedForeground}
                  />
                  <Text style={[styles.chipText, { color: colors.mutedForeground }]}>
                    {ALARM_SOUNDS.find((s) => s.id === alarm.sound)?.label ?? "Campainha"}
                  </Text>
                </View>
              )}
              {scheduleName ? (
                <View style={[styles.badge, { backgroundColor: (scheduleColor ?? colors.primary) + "25" }]}>
                  <View style={[styles.dot, { backgroundColor: scheduleColor ?? colors.primary }]} />
                  <Text style={[styles.badgeText, { color: scheduleColor ?? colors.primary }]}>{scheduleName}</Text>
                </View>
              ) : null}
            </View>
          </TouchableOpacity>
          <Switch
            value={alarm.isEnabled}
            onValueChange={handleToggle}
            trackColor={{ false: colors.border, true: colors.primary + "60" }}
            thumbColor={alarm.isEnabled ? colors.primary : colors.mutedForeground}
            ios_backgroundColor={colors.border}
          />
        </View>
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
    padding: 16,
    borderWidth: 1,
  },
  left: { flex: 1 },
  timeRow: {
    flexDirection: "row",
    alignItems: "flex-end",
    gap: 4,
  },
  time: {
    fontSize: 36,
    fontFamily: "Inter_700Bold",
    letterSpacing: -1,
  },
  ampm: {
    fontSize: 14,
    fontFamily: "Inter_500Medium",
    marginBottom: 6,
  },
  label: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
    marginTop: 2,
  },
  meta: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginTop: 6,
    flexWrap: "wrap",
  },
  days: { fontSize: 12, fontFamily: "Inter_400Regular" },
  chip: { flexDirection: "row", alignItems: "center", gap: 3 },
  chipText: { fontSize: 11, fontFamily: "Inter_400Regular" },
  badge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 20,
  },
  dot: { width: 6, height: 6, borderRadius: 3 },
  badgeText: { fontSize: 11, fontFamily: "Inter_500Medium" },
});
