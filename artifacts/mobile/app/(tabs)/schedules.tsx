import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useRouter } from "expo-router";
import React, { useEffect, useRef, useState } from "react";
import {
  Animated,
  FlatList,
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ScheduleCard } from "@/components/ScheduleCard";
import { useAlarms } from "@/context/AlarmsContext";
import { useSchedules } from "@/context/SchedulesContext";
import { useColors } from "@/hooks/useColors";
import { WorkSchedule } from "@/types";

interface PendingDelete {
  schedule: WorkSchedule;
  timer: ReturnType<typeof setTimeout>;
}

export default function SchedulesScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { schedules, deleteSchedule, isWorkDay } = useSchedules();
  const { alarms } = useAlarms();

  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const botPad = Platform.OS === "web" ? 34 : insets.bottom;

  const [pending, setPending] = useState<PendingDelete | null>(null);
  const snackAnim = useRef(new Animated.Value(0)).current;
  const progressAnim = useRef(new Animated.Value(1)).current;

  const showSnack = () => {
    snackAnim.setValue(0);
    progressAnim.setValue(1);
    Animated.parallel([
      Animated.spring(snackAnim, { toValue: 1, useNativeDriver: true, tension: 80, friction: 12 }),
      Animated.timing(progressAnim, { toValue: 0, duration: 5000, useNativeDriver: false }),
    ]).start();
  };

  const hideSnack = () => {
    Animated.timing(snackAnim, { toValue: 0, duration: 200, useNativeDriver: true }).start();
  };

  const handleLongPress = (schedule: WorkSchedule) => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);

    if (pending) {
      clearTimeout(pending.timer);
      deleteSchedule(pending.schedule.id);
    }

    const timer = setTimeout(() => {
      deleteSchedule(schedule.id);
      setPending(null);
      hideSnack();
    }, 5000);

    setPending({ schedule, timer });
    showSnack();
  };

  const handleUndo = () => {
    if (!pending) return;
    clearTimeout(pending.timer);
    setPending(null);
    hideSnack();
    Haptics.selectionAsync();
  };

  useEffect(() => {
    return () => {
      if (pending) clearTimeout(pending.timer);
    };
  }, [pending]);

  const visibleSchedules = schedules.filter((s) => s.id !== pending?.schedule.id);

  const snackTranslateY = snackAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [100, 0],
  });

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { paddingTop: topPad + 16 }]}>
        <Text style={[styles.title, { color: colors.foreground }]}>Escalas</Text>
        <TouchableOpacity
          style={[styles.addBtn, { backgroundColor: colors.primary }]}
          onPress={() => {
            Haptics.selectionAsync();
            router.push("/schedule-edit");
          }}
          activeOpacity={0.85}
        >
          <Feather name="plus" size={20} color={colors.primaryForeground} />
        </TouchableOpacity>
      </View>

      <FlatList
        data={visibleSchedules}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => {
          const count = alarms.filter((a) => a.scheduleId === item.id).length;
          return (
            <ScheduleCard
              schedule={item}
              alarmCount={count}
              isWorkingToday={isWorkDay(item.id)}
              onPress={() => router.push({ pathname: "/schedule-edit", params: { id: item.id } })}
              onDelete={() => deleteSchedule(item.id)}
              onLongPress={() => handleLongPress(item)}
            />
          );
        }}
        contentContainerStyle={{
          paddingTop: 8,
          paddingBottom: botPad + 120,
          ...(visibleSchedules.length === 0 ? { flex: 1 } : {}),
        }}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Feather name="calendar" size={48} color={colors.mutedForeground} />
            <Text style={[styles.emptyTitle, { color: colors.foreground }]}>Nenhuma escala</Text>
            <Text style={[styles.emptySubtitle, { color: colors.mutedForeground }]}>
              Configure sua escala de trabalho para vincular aos alarmes
            </Text>
          </View>
        }
        showsVerticalScrollIndicator={false}
        scrollEnabled={!!visibleSchedules.length}
      />

      {pending && (
        <Animated.View
          style={[
            styles.snack,
            {
              backgroundColor: colors.card,
              borderColor: colors.border,
              bottom: botPad + 90,
              transform: [{ translateY: snackTranslateY }],
            },
          ]}
        >
          <View style={styles.snackContent}>
            <Feather name="trash-2" size={16} color={colors.mutedForeground} />
            <View style={styles.snackText}>
              <Text style={[styles.snackTitle, { color: colors.foreground }]}>
                Escala excluída
              </Text>
              <Text style={[styles.snackSub, { color: colors.mutedForeground }]}>
                {pending.schedule.name}
              </Text>
            </View>
            <TouchableOpacity
              style={[styles.undoBtn, { backgroundColor: colors.primary + "20" }]}
              onPress={handleUndo}
              activeOpacity={0.75}
            >
              <Text style={[styles.undoText, { color: colors.primary }]}>Desfazer</Text>
            </TouchableOpacity>
          </View>
          <Animated.View
            style={[
              styles.progress,
              {
                backgroundColor: colors.primary,
                width: progressAnim.interpolate({
                  inputRange: [0, 1],
                  outputRange: ["0%", "100%"],
                }),
              },
            ]}
          />
        </Animated.View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingBottom: 8,
  },
  title: { fontSize: 28, fontFamily: "Inter_700Bold", letterSpacing: -0.5 },
  addBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
  },
  empty: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingHorizontal: 40,
  },
  emptyTitle: { fontSize: 18, fontFamily: "Inter_600SemiBold", marginTop: 12 },
  emptySubtitle: { fontSize: 14, fontFamily: "Inter_400Regular", textAlign: "center" },
  snack: {
    position: "absolute",
    left: 16,
    right: 16,
    borderRadius: 14,
    borderWidth: 1,
    overflow: "hidden",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 6,
  },
  snackContent: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 14,
    gap: 12,
  },
  snackText: { flex: 1 },
  snackTitle: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
  snackSub: { fontSize: 12, fontFamily: "Inter_400Regular", marginTop: 1 },
  undoBtn: { paddingHorizontal: 14, paddingVertical: 7, borderRadius: 20 },
  undoText: { fontSize: 13, fontFamily: "Inter_700Bold" },
  progress: { height: 3 },
});
