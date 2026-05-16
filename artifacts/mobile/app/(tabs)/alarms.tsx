import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useRouter } from "expo-router";
import React from "react";
import {
  FlatList,
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { AlarmCard } from "@/components/AlarmCard";
import { useAlarms } from "@/context/AlarmsContext";
import { useSchedules } from "@/context/SchedulesContext";
import { useColors } from "@/hooks/useColors";

export default function AlarmsScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { alarms, toggleAlarm, deleteAlarm } = useAlarms();
  const { schedules, isWorkDay } = useSchedules();

  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const botPad = Platform.OS === "web" ? 34 : insets.bottom;

  const sorted = [...alarms].sort((a, b) => a.time.localeCompare(b.time));

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { paddingTop: topPad + 16 }]}>
        <Text style={[styles.title, { color: colors.foreground }]}>Alarmes</Text>
        <TouchableOpacity
          style={[styles.addBtn, { backgroundColor: colors.primary }]}
          onPress={() => {
            Haptics.selectionAsync();
            router.push("/alarm-edit");
          }}
          activeOpacity={0.85}
        >
          <Feather name="plus" size={20} color={colors.primaryForeground} />
        </TouchableOpacity>
      </View>

      <FlatList
        data={sorted}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => {
          const schedule = item.scheduleId ? schedules.find((s) => s.id === item.scheduleId) : undefined;
          return (
            <AlarmCard
              alarm={item}
              scheduleName={schedule?.name}
              scheduleColor={schedule?.color}
              onToggle={() => toggleAlarm(item.id, schedules, isWorkDay)}
              onPress={() => router.push({ pathname: "/alarm-edit", params: { id: item.id } })}
              onDelete={() => deleteAlarm(item.id)}
            />
          );
        }}
        contentContainerStyle={{
          paddingTop: 8,
          paddingBottom: botPad + 100,
          ...(sorted.length === 0 ? { flex: 1 } : {}),
        }}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Feather name="bell-off" size={48} color={colors.mutedForeground} />
            <Text style={[styles.emptyTitle, { color: colors.foreground }]}>Nenhum alarme</Text>
            <Text style={[styles.emptySubtitle, { color: colors.mutedForeground }]}>
              Toque em + para criar seu primeiro alarme
            </Text>
          </View>
        }
        showsVerticalScrollIndicator={false}
        scrollEnabled={!!sorted.length}
      />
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
  title: {
    fontSize: 28,
    fontFamily: "Inter_700Bold",
    letterSpacing: -0.5,
  },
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
  emptyTitle: {
    fontSize: 18,
    fontFamily: "Inter_600SemiBold",
    marginTop: 12,
  },
  emptySubtitle: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    textAlign: "center",
  },
});
