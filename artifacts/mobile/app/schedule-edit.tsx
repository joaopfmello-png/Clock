import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useState } from "react";
import {
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useSchedules } from "@/context/SchedulesContext";
import { useColors } from "@/hooks/useColors";
import { DAY_NAMES_SHORT, SCHEDULE_COLORS, ScheduleType, Shift, WorkSchedule } from "@/types";

function generateId() {
  return Date.now().toString() + Math.random().toString(36).substr(2, 9);
}

export default function ScheduleEditScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { schedules, addSchedule, updateSchedule } = useSchedules();

  const existing = id ? schedules.find((s) => s.id === id) : null;

  const [name, setName] = useState(existing?.name ?? "");
  const [type, setType] = useState<ScheduleType>(existing?.type ?? "fixed");
  const [color, setColor] = useState(existing?.color ?? SCHEDULE_COLORS[0]);
  const [workDays, setWorkDays] = useState<number[]>(existing?.workDays ?? [1, 2, 3, 4, 5]);
  const [cycleWork, setCycleWork] = useState(
    existing?.cyclePattern ? existing.cyclePattern.filter((x) => x === 1).length.toString() : "4"
  );
  const [cycleOff, setCycleOff] = useState(
    existing?.cyclePattern ? existing.cyclePattern.filter((x) => x === 0).length.toString() : "4"
  );
  const [cycleStartDate, setCycleStartDate] = useState(
    existing?.cycleStartDate ?? new Date().toISOString().split("T")[0]
  );
  const [shifts, setShifts] = useState<Shift[]>(existing?.shifts ?? []);
  const [newShiftName, setNewShiftName] = useState("");
  const [newShiftStart, setNewShiftStart] = useState("08:00");
  const [newShiftEnd, setNewShiftEnd] = useState("17:00");

  const toggleDay = (day: number) => {
    Haptics.selectionAsync();
    setWorkDays((prev) =>
      prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day]
    );
  };

  const addShift = () => {
    if (!newShiftName.trim()) return;
    Haptics.selectionAsync();
    setShifts((prev) => [
      ...prev,
      { id: generateId(), name: newShiftName.trim(), startTime: newShiftStart, endTime: newShiftEnd },
    ]);
    setNewShiftName("");
  };

  const removeShift = (shiftId: string) => {
    Haptics.selectionAsync();
    setShifts((prev) => prev.filter((s) => s.id !== shiftId));
  };

  const handleSave = () => {
    if (!name.trim()) return;
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);

    let cyclePattern: number[] | undefined;
    if (type === "rotating") {
      const w = Math.max(1, parseInt(cycleWork, 10) || 1);
      const o = Math.max(1, parseInt(cycleOff, 10) || 1);
      cyclePattern = [...Array(w).fill(1), ...Array(o).fill(0)];
    }

    const data: Omit<WorkSchedule, "id"> = {
      name: name.trim(),
      type,
      color,
      shifts,
      ...(type === "fixed" ? { workDays } : {}),
      ...(type === "rotating" ? { cyclePattern, cycleStartDate } : {}),
    };

    if (existing && id) {
      updateSchedule(id, data);
    } else {
      addSchedule(data);
    }
    router.back();
  };

  const topPad = Platform.OS === "web" ? 67 : insets.top;

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { paddingTop: topPad + 8 }]}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Feather name="x" size={22} color={colors.foreground} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: colors.foreground }]}>
          {existing ? "Editar Escala" : "Nova Escala"}
        </Text>
        <TouchableOpacity
          style={[styles.saveBtn, { backgroundColor: colors.primary }]}
          onPress={handleSave}
          activeOpacity={0.85}
        >
          <Text style={[styles.saveBtnText, { color: colors.primaryForeground }]}>Salvar</Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 60 }]}
        showsVerticalScrollIndicator={false}
      >
        <View style={[styles.section, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Text style={[styles.sectionLabel, { color: colors.mutedForeground }]}>NOME DA ESCALA</Text>
          <TextInput
            style={[styles.input, { color: colors.foreground }]}
            placeholder="Ex: Plantão hospitalar"
            placeholderTextColor={colors.mutedForeground}
            value={name}
            onChangeText={setName}
          />
        </View>

        <View style={[styles.section, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Text style={[styles.sectionLabel, { color: colors.mutedForeground }]}>COR</Text>
          <View style={styles.colorRow}>
            {SCHEDULE_COLORS.map((c) => (
              <TouchableOpacity
                key={c}
                style={[
                  styles.colorCircle,
                  { backgroundColor: c },
                  color === c && styles.colorCircleActive,
                ]}
                onPress={() => {
                  setColor(c);
                  Haptics.selectionAsync();
                }}
              >
                {color === c && <Feather name="check" size={14} color="#fff" />}
              </TouchableOpacity>
            ))}
          </View>
        </View>

        <View style={[styles.section, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Text style={[styles.sectionLabel, { color: colors.mutedForeground }]}>TIPO DE ESCALA</Text>
          <View style={styles.typeRow}>
            <TouchableOpacity
              style={[
                styles.typeBtn,
                {
                  backgroundColor: type === "fixed" ? color + "20" : colors.secondary,
                  borderColor: type === "fixed" ? color : colors.border,
                },
              ]}
              onPress={() => {
                setType("fixed");
                Haptics.selectionAsync();
              }}
            >
              <Feather name="calendar" size={18} color={type === "fixed" ? color : colors.mutedForeground} />
              <Text style={[styles.typeLabel, { color: type === "fixed" ? color : colors.mutedForeground }]}>
                Dias fixos
              </Text>
              <Text style={[styles.typeDesc, { color: colors.mutedForeground }]}>Seg-Sex, etc.</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[
                styles.typeBtn,
                {
                  backgroundColor: type === "rotating" ? color + "20" : colors.secondary,
                  borderColor: type === "rotating" ? color : colors.border,
                },
              ]}
              onPress={() => {
                setType("rotating");
                Haptics.selectionAsync();
              }}
            >
              <Feather name="refresh-cw" size={18} color={type === "rotating" ? color : colors.mutedForeground} />
              <Text style={[styles.typeLabel, { color: type === "rotating" ? color : colors.mutedForeground }]}>
                Rotativa
              </Text>
              <Text style={[styles.typeDesc, { color: colors.mutedForeground }]}>4×4, 12×36...</Text>
            </TouchableOpacity>
          </View>
        </View>

        {type === "fixed" && (
          <View style={[styles.section, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Text style={[styles.sectionLabel, { color: colors.mutedForeground }]}>DIAS DE TRABALHO</Text>
            <View style={styles.daysRow}>
              {DAY_NAMES_SHORT.map((dayName, idx) => {
                const active = workDays.includes(idx);
                return (
                  <TouchableOpacity
                    key={idx}
                    style={[
                      styles.dayChip,
                      {
                        backgroundColor: active ? color : colors.secondary,
                        borderColor: active ? color : colors.border,
                      },
                    ]}
                    onPress={() => toggleDay(idx)}
                    activeOpacity={0.8}
                  >
                    <Text style={[styles.dayChipText, { color: active ? "#fff" : colors.mutedForeground }]}>
                      {dayName}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>
        )}

        {type === "rotating" && (
          <View style={[styles.section, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Text style={[styles.sectionLabel, { color: colors.mutedForeground }]}>CICLO DE TRABALHO</Text>
            <View style={styles.cycleRow}>
              <View style={styles.cycleField}>
                <Text style={[styles.cycleLabel, { color: colors.mutedForeground }]}>Dias trab.</Text>
                <View style={styles.cycleCounter}>
                  <TouchableOpacity
                    onPress={() => setCycleWork((v) => Math.max(1, parseInt(v) - 1).toString())}
                    style={[styles.cycleBtn, { backgroundColor: colors.secondary }]}
                  >
                    <Feather name="minus" size={16} color={colors.foreground} />
                  </TouchableOpacity>
                  <Text style={[styles.cycleValue, { color: colors.foreground }]}>{cycleWork}</Text>
                  <TouchableOpacity
                    onPress={() => setCycleWork((v) => (parseInt(v) + 1).toString())}
                    style={[styles.cycleBtn, { backgroundColor: colors.secondary }]}
                  >
                    <Feather name="plus" size={16} color={colors.foreground} />
                  </TouchableOpacity>
                </View>
              </View>
              <View style={[styles.cycleDivider, { backgroundColor: colors.border }]} />
              <View style={styles.cycleField}>
                <Text style={[styles.cycleLabel, { color: colors.mutedForeground }]}>Dias folga</Text>
                <View style={styles.cycleCounter}>
                  <TouchableOpacity
                    onPress={() => setCycleOff((v) => Math.max(1, parseInt(v) - 1).toString())}
                    style={[styles.cycleBtn, { backgroundColor: colors.secondary }]}
                  >
                    <Feather name="minus" size={16} color={colors.foreground} />
                  </TouchableOpacity>
                  <Text style={[styles.cycleValue, { color: colors.foreground }]}>{cycleOff}</Text>
                  <TouchableOpacity
                    onPress={() => setCycleOff((v) => (parseInt(v) + 1).toString())}
                    style={[styles.cycleBtn, { backgroundColor: colors.secondary }]}
                  >
                    <Feather name="plus" size={16} color={colors.foreground} />
                  </TouchableOpacity>
                </View>
              </View>
            </View>
            <Text style={[styles.hint, { color: colors.mutedForeground }]}>
              Ciclo {cycleWork}×{cycleOff}: trabalha {cycleWork} dias, folga {cycleOff} dias, repete
            </Text>
            <View style={styles.dateRow}>
              <Text style={[styles.dateLabel, { color: colors.mutedForeground }]}>Data de início do ciclo</Text>
              <TextInput
                style={[styles.dateInput, { color: colors.foreground, borderColor: colors.border }]}
                value={cycleStartDate}
                onChangeText={setCycleStartDate}
                placeholder="AAAA-MM-DD"
                placeholderTextColor={colors.mutedForeground}
              />
            </View>
          </View>
        )}

        <View style={[styles.section, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Text style={[styles.sectionLabel, { color: colors.mutedForeground }]}>TURNOS (OPCIONAL)</Text>
          {shifts.map((shift) => (
            <View key={shift.id} style={[styles.shiftRow, { borderColor: colors.border }]}>
              <View>
                <Text style={[styles.shiftName, { color: colors.foreground }]}>{shift.name}</Text>
                <Text style={[styles.shiftTime, { color: colors.mutedForeground }]}>
                  {shift.startTime} – {shift.endTime}
                </Text>
              </View>
              <TouchableOpacity onPress={() => removeShift(shift.id)}>
                <Feather name="x" size={18} color={colors.destructive} />
              </TouchableOpacity>
            </View>
          ))}
          <View style={[styles.addShift, { borderColor: colors.border }]}>
            <TextInput
              style={[styles.shiftInput, { color: colors.foreground }]}
              placeholder="Nome do turno"
              placeholderTextColor={colors.mutedForeground}
              value={newShiftName}
              onChangeText={setNewShiftName}
            />
            <View style={styles.shiftTimes}>
              <TextInput
                style={[styles.timeInput, { color: colors.foreground, borderColor: colors.border }]}
                value={newShiftStart}
                onChangeText={setNewShiftStart}
                placeholder="HH:MM"
                placeholderTextColor={colors.mutedForeground}
              />
              <Text style={[styles.shiftTimeSep, { color: colors.mutedForeground }]}>–</Text>
              <TextInput
                style={[styles.timeInput, { color: colors.foreground, borderColor: colors.border }]}
                value={newShiftEnd}
                onChangeText={setNewShiftEnd}
                placeholder="HH:MM"
                placeholderTextColor={colors.mutedForeground}
              />
              <TouchableOpacity
                style={[styles.addShiftBtn, { backgroundColor: color }]}
                onPress={addShift}
              >
                <Feather name="plus" size={16} color="#fff" />
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </ScrollView>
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
    paddingBottom: 12,
  },
  backBtn: { padding: 4 },
  headerTitle: { fontSize: 17, fontFamily: "Inter_600SemiBold" },
  saveBtn: { paddingHorizontal: 16, paddingVertical: 8, borderRadius: 20 },
  saveBtnText: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
  content: { padding: 16, gap: 12 },
  section: { borderRadius: 16, borderWidth: 1, padding: 16, gap: 12 },
  sectionLabel: { fontSize: 11, fontFamily: "Inter_600SemiBold", letterSpacing: 1.2 },
  input: { fontSize: 16, fontFamily: "Inter_400Regular", paddingVertical: 4 },
  colorRow: { flexDirection: "row", gap: 10, flexWrap: "wrap" },
  colorCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
  },
  colorCircleActive: { borderWidth: 3, borderColor: "#fff" },
  typeRow: { flexDirection: "row", gap: 10 },
  typeBtn: { flex: 1, borderRadius: 12, borderWidth: 1, padding: 14, alignItems: "center", gap: 4 },
  typeLabel: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
  typeDesc: { fontSize: 11, fontFamily: "Inter_400Regular" },
  daysRow: { flexDirection: "row", gap: 6, flexWrap: "wrap" },
  dayChip: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 20, borderWidth: 1 },
  dayChipText: { fontSize: 13, fontFamily: "Inter_500Medium" },
  cycleRow: { flexDirection: "row", alignItems: "center", gap: 16 },
  cycleField: { flex: 1, alignItems: "center", gap: 8 },
  cycleLabel: { fontSize: 12, fontFamily: "Inter_400Regular" },
  cycleCounter: { flexDirection: "row", alignItems: "center", gap: 12 },
  cycleBtn: { width: 32, height: 32, borderRadius: 16, alignItems: "center", justifyContent: "center" },
  cycleValue: { fontSize: 24, fontFamily: "Inter_700Bold", minWidth: 30, textAlign: "center" },
  cycleDivider: { width: 1, height: 60 },
  hint: { fontSize: 12, fontFamily: "Inter_400Regular" },
  dateRow: { gap: 6 },
  dateLabel: { fontSize: 12, fontFamily: "Inter_400Regular" },
  dateInput: { borderWidth: 1, borderRadius: 8, padding: 10, fontSize: 15, fontFamily: "Inter_400Regular" },
  shiftRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderBottomWidth: 1,
    paddingBottom: 10,
  },
  shiftName: { fontSize: 15, fontFamily: "Inter_500Medium" },
  shiftTime: { fontSize: 12, fontFamily: "Inter_400Regular" },
  addShift: { borderTopWidth: 1, paddingTop: 10, gap: 8 },
  shiftInput: { fontSize: 15, fontFamily: "Inter_400Regular" },
  shiftTimes: { flexDirection: "row", alignItems: "center", gap: 8 },
  timeInput: { flex: 1, borderWidth: 1, borderRadius: 8, padding: 8, fontSize: 14, fontFamily: "Inter_400Regular", textAlign: "center" },
  shiftTimeSep: { fontSize: 14 },
  addShiftBtn: { width: 36, height: 36, borderRadius: 18, alignItems: "center", justifyContent: "center" },
});
