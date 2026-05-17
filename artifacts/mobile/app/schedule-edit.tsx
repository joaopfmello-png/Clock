import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useMemo, useState } from "react";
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
import { DAY_NAMES_SHORT, SCHEDULE_COLORS, ScheduleType, WorkSchedule } from "@/types";

const MONTH_NAMES = [
  "jan", "fev", "mar", "abr", "mai", "jun",
  "jul", "ago", "set", "out", "nov", "dez",
];

function formatDateLabel(dateStr: string) {
  const d = new Date(dateStr + "T12:00:00");
  return `${d.getDate()} de ${MONTH_NAMES[d.getMonth()]}`;
}

function toDateStr(d: Date) {
  return d.toISOString().split("T")[0];
}

function WeekCalendar({
  selectedDate,
  onSelect,
  color,
}: {
  selectedDate: string;
  onSelect: (date: string) => void;
  color: string;
}) {
  const colors = useColors();

  const weekDays = useMemo(() => {
    const today = new Date();
    const dayOfWeek = today.getDay();
    const sunday = new Date(today);
    sunday.setDate(today.getDate() - dayOfWeek);
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(sunday);
      d.setDate(sunday.getDate() + i);
      return d;
    });
  }, []);

  return (
    <View style={calStyles.container}>
      <View style={calStyles.row}>
        {weekDays.map((d) => {
          const str = toDateStr(d);
          const isSelected = str === selectedDate;
          const isToday = str === toDateStr(new Date());
          return (
            <TouchableOpacity
              key={str}
              style={[
                calStyles.cell,
                isSelected && { backgroundColor: color },
                !isSelected && isToday && { borderColor: color, borderWidth: 1 },
              ]}
              onPress={() => {
                Haptics.selectionAsync();
                onSelect(str);
              }}
              activeOpacity={0.75}
            >
              <Text style={[calStyles.dayName, { color: isSelected ? "#fff" : colors.mutedForeground }]}>
                {DAY_NAMES_SHORT[d.getDay()]}
              </Text>
              <Text
                style={[
                  calStyles.dayNum,
                  {
                    color: isSelected ? "#fff" : isToday ? color : colors.foreground,
                    fontFamily: isSelected || isToday ? "Inter_700Bold" : "Inter_400Regular",
                  },
                ]}
              >
                {d.getDate()}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
      <Text style={[calStyles.selectedLabel, { color: colors.mutedForeground }]}>
        Início: {formatDateLabel(selectedDate)}
      </Text>
    </View>
  );
}

const calStyles = StyleSheet.create({
  container: { gap: 8 },
  row: { flexDirection: "row", justifyContent: "space-between" },
  cell: {
    flex: 1,
    alignItems: "center",
    paddingVertical: 8,
    borderRadius: 10,
    marginHorizontal: 2,
    gap: 4,
  },
  dayName: { fontSize: 10, fontFamily: "Inter_500Medium" },
  dayNum: { fontSize: 15 },
  selectedLabel: { fontSize: 12, fontFamily: "Inter_400Regular", textAlign: "center" },
});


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
    existing?.cycleStartDate ?? toDateStr(new Date())
  );
  const [hourlyWork, setHourlyWork] = useState(existing?.cycleWorkHours?.toString() ?? "12");
  const [hourlyRest, setHourlyRest] = useState(existing?.cycleRestHours?.toString() ?? "36");
  const [hourlyStartDate, setHourlyStartDate] = useState(
    existing?.cycleStartDate ?? toDateStr(new Date())
  );
  const [hourlyStartTime, setHourlyStartTime] = useState(existing?.cycleStartTime ?? "07:00");

  const toggleDay = (day: number) => {
    Haptics.selectionAsync();
    setWorkDays((prev) =>
      prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day]
    );
  };

  const handleSave = () => {
    if (!name.trim()) return;
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);

    let data: Omit<WorkSchedule, "id">;

    if (type === "fixed") {
      data = { name: name.trim(), type, color, workDays };
    } else if (type === "rotating") {
      const w = Math.max(1, parseInt(cycleWork, 10) || 1);
      const o = Math.max(1, parseInt(cycleOff, 10) || 1);
      const cyclePattern = [...Array(w).fill(1), ...Array(o).fill(0)];
      data = { name: name.trim(), type, color, cyclePattern, cycleStartDate };
    } else {
      const w = Math.max(1, parseInt(hourlyWork, 10) || 12);
      const r = Math.max(1, parseInt(hourlyRest, 10) || 36);
      data = {
        name: name.trim(),
        type,
        color,
        cycleWorkHours: w,
        cycleRestHours: r,
        cycleStartDate: hourlyStartDate,
        cycleStartTime: hourlyStartTime,
      };
    }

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
              onPress={() => { setType("fixed"); Haptics.selectionAsync(); }}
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
              onPress={() => { setType("rotating"); Haptics.selectionAsync(); }}
            >
              <Feather name="refresh-cw" size={18} color={type === "rotating" ? color : colors.mutedForeground} />
              <Text style={[styles.typeLabel, { color: type === "rotating" ? color : colors.mutedForeground }]}>
                Rotativa
              </Text>
              <Text style={[styles.typeDesc, { color: colors.mutedForeground }]}>4×4, 6×2...</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[
                styles.typeBtn,
                {
                  backgroundColor: type === "hourly" ? color + "20" : colors.secondary,
                  borderColor: type === "hourly" ? color : colors.border,
                },
              ]}
              onPress={() => { setType("hourly"); Haptics.selectionAsync(); }}
            >
              <Feather name="clock" size={18} color={type === "hourly" ? color : colors.mutedForeground} />
              <Text style={[styles.typeLabel, { color: type === "hourly" ? color : colors.mutedForeground }]}>
                Por hora
              </Text>
              <Text style={[styles.typeDesc, { color: colors.mutedForeground }]}>12×36...</Text>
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
            <Text style={[styles.sectionLabel, { color: colors.mutedForeground, marginTop: 4 }]}>
              PRIMEIRO DIA DE TRABALHO
            </Text>
            <View style={[styles.calendarNote, { backgroundColor: color + "15", borderColor: color + "40" }]}>
              <Feather name="info" size={13} color={color} />
              <Text style={[styles.calendarNoteText, { color: colors.mutedForeground }]}>
                Selecione o dia da semana que coincide com o seu primeiro dia de trabalho da escala
              </Text>
            </View>
            <WeekCalendar selectedDate={cycleStartDate} onSelect={setCycleStartDate} color={color} />
          </View>
        )}

        {type === "hourly" && (
          <View style={[styles.section, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Text style={[styles.sectionLabel, { color: colors.mutedForeground }]}>CICLO EM HORAS</Text>
            <View style={styles.cycleRow}>
              <View style={styles.cycleField}>
                <Text style={[styles.cycleLabel, { color: colors.mutedForeground }]}>Horas trab.</Text>
                <View style={styles.cycleCounter}>
                  <TouchableOpacity
                    onPress={() => setHourlyWork((v) => Math.max(1, parseInt(v) - 1).toString())}
                    style={[styles.cycleBtn, { backgroundColor: colors.secondary }]}
                  >
                    <Feather name="minus" size={16} color={colors.foreground} />
                  </TouchableOpacity>
                  <Text style={[styles.cycleValue, { color: colors.foreground }]}>{hourlyWork}</Text>
                  <TouchableOpacity
                    onPress={() => setHourlyWork((v) => (parseInt(v) + 1).toString())}
                    style={[styles.cycleBtn, { backgroundColor: colors.secondary }]}
                  >
                    <Feather name="plus" size={16} color={colors.foreground} />
                  </TouchableOpacity>
                </View>
              </View>
              <View style={[styles.cycleDivider, { backgroundColor: colors.border }]} />
              <View style={styles.cycleField}>
                <Text style={[styles.cycleLabel, { color: colors.mutedForeground }]}>Horas folga</Text>
                <View style={styles.cycleCounter}>
                  <TouchableOpacity
                    onPress={() => setHourlyRest((v) => Math.max(1, parseInt(v) - 1).toString())}
                    style={[styles.cycleBtn, { backgroundColor: colors.secondary }]}
                  >
                    <Feather name="minus" size={16} color={colors.foreground} />
                  </TouchableOpacity>
                  <Text style={[styles.cycleValue, { color: colors.foreground }]}>{hourlyRest}</Text>
                  <TouchableOpacity
                    onPress={() => setHourlyRest((v) => (parseInt(v) + 1).toString())}
                    style={[styles.cycleBtn, { backgroundColor: colors.secondary }]}
                  >
                    <Feather name="plus" size={16} color={colors.foreground} />
                  </TouchableOpacity>
                </View>
              </View>
            </View>
            <Text style={[styles.hint, { color: colors.mutedForeground }]}>
              Escala {hourlyWork}×{hourlyRest}: trabalha {hourlyWork}h, folga {hourlyRest}h, repete
            </Text>

            <Text style={[styles.sectionLabel, { color: colors.mutedForeground, marginTop: 4 }]}>
              PRIMEIRO DIA DO PLANTÃO
            </Text>
            <View style={[styles.calendarNote, { backgroundColor: color + "15", borderColor: color + "40" }]}>
              <Feather name="info" size={13} color={color} />
              <Text style={[styles.calendarNoteText, { color: colors.mutedForeground }]}>
                Selecione o dia da semana que coincide com o seu primeiro dia de trabalho da escala
              </Text>
            </View>
            <WeekCalendar selectedDate={hourlyStartDate} onSelect={setHourlyStartDate} color={color} />

            <Text style={[styles.sectionLabel, { color: colors.mutedForeground, marginTop: 4 }]}>
              HORÁRIO DE INÍCIO
            </Text>
            <View style={[styles.timeInputRow, { borderColor: colors.border }]}>
              <Feather name="clock" size={15} color={colors.mutedForeground} />
              <TextInput
                style={[styles.timeInputField, { color: colors.foreground }]}
                value={hourlyStartTime}
                onChangeText={setHourlyStartTime}
                placeholder="HH:MM"
                placeholderTextColor={colors.mutedForeground}
                keyboardType="numeric"
                maxLength={5}
              />
            </View>
          </View>
        )}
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
  typeRow: { flexDirection: "row", gap: 8 },
  typeBtn: { flex: 1, borderRadius: 12, borderWidth: 1, padding: 10, alignItems: "center", gap: 4 },
  typeLabel: { fontSize: 13, fontFamily: "Inter_600SemiBold" },
  typeDesc: { fontSize: 10, fontFamily: "Inter_400Regular" },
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
  calendarNote: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 8,
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  calendarNoteText: { fontSize: 12, fontFamily: "Inter_400Regular", flex: 1, lineHeight: 18 },
  timeInputRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  timeInputField: { fontSize: 16, fontFamily: "Inter_400Regular", flex: 1 },
});
