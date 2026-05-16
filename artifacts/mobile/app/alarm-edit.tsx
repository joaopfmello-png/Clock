import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useState } from "react";
import {
  ActivityIndicator,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useAlarms } from "@/context/AlarmsContext";
import { useSchedules } from "@/context/SchedulesContext";
import { useColors } from "@/hooks/useColors";
import { previewSound, stopPreview } from "@/services/SoundService";
import { ALARM_SOUNDS, AlarmSound, DAY_NAMES_SHORT } from "@/types";

export default function AlarmEditScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { alarms, addAlarm, updateAlarm } = useAlarms();
  const { schedules, isWorkDay } = useSchedules();

  const existing = id ? alarms.find((a) => a.id === id) : null;

  const [hours, setHours] = useState(existing ? parseInt(existing.time.split(":")[0], 10) : 7);
  const [minutes, setMinutes] = useState(existing ? parseInt(existing.time.split(":")[1], 10) : 0);
  const [label, setLabel] = useState(existing?.label ?? "");
  const [days, setDays] = useState<number[]>(existing?.days ?? []);
  const [scheduleId, setScheduleId] = useState<string | undefined>(existing?.scheduleId);
  const [sound, setSound] = useState<AlarmSound>(existing?.sound ?? "campainha");
  const [previewing, setPreviewing] = useState<AlarmSound | null>(null);

  const timeStr = `${hours.toString().padStart(2, "0")}:${minutes.toString().padStart(2, "0")}`;

  const handlePreview = async (s: AlarmSound) => {
    if (previewing === s) {
      await stopPreview();
      setPreviewing(null);
      return;
    }
    setPreviewing(s);
    Haptics.selectionAsync();
    await previewSound(s);
    setPreviewing(null);
  };

  const toggleDay = (day: number) => {
    Haptics.selectionAsync();
    setDays((prev) =>
      prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day]
    );
  };

  const adjustHours = (delta: number) => {
    setHours((h) => ((h + delta + 24) % 24));
    Haptics.selectionAsync();
  };

  const adjustMinutes = (delta: number) => {
    setMinutes((m) => ((m + delta + 60) % 60));
    Haptics.selectionAsync();
  };

  const handleSave = () => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    if (existing && id) {
      updateAlarm(id, { label, time: timeStr, days, isEnabled: existing.isEnabled, scheduleId, sound }, schedules, isWorkDay);
    } else {
      addAlarm({ label, time: timeStr, days, isEnabled: true, scheduleId, sound }, schedules, isWorkDay);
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
          {existing ? "Editar Alarme" : "Novo Alarme"}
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
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 40 }]}
        showsVerticalScrollIndicator={false}
      >
        <View style={[styles.timePicker, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <View style={styles.timeUnit}>
            <TouchableOpacity style={styles.arrowBtn} onPress={() => adjustHours(1)}>
              <Feather name="chevron-up" size={28} color={colors.primary} />
            </TouchableOpacity>
            <Text style={[styles.timeValue, { color: colors.foreground }]}>
              {hours.toString().padStart(2, "0")}
            </Text>
            <TouchableOpacity style={styles.arrowBtn} onPress={() => adjustHours(-1)}>
              <Feather name="chevron-down" size={28} color={colors.primary} />
            </TouchableOpacity>
          </View>
          <Text style={[styles.timeSep, { color: colors.primary }]}>:</Text>
          <View style={styles.timeUnit}>
            <TouchableOpacity style={styles.arrowBtn} onPress={() => adjustMinutes(5)}>
              <Feather name="chevron-up" size={28} color={colors.primary} />
            </TouchableOpacity>
            <Text style={[styles.timeValue, { color: colors.foreground }]}>
              {minutes.toString().padStart(2, "0")}
            </Text>
            <TouchableOpacity style={styles.arrowBtn} onPress={() => adjustMinutes(-5)}>
              <Feather name="chevron-down" size={28} color={colors.primary} />
            </TouchableOpacity>
          </View>
        </View>

        <View style={[styles.section, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Text style={[styles.sectionLabel, { color: colors.mutedForeground }]}>ETIQUETA</Text>
          <TextInput
            style={[styles.input, { color: colors.foreground }]}
            placeholder="Nome do alarme (opcional)"
            placeholderTextColor={colors.mutedForeground}
            value={label}
            onChangeText={setLabel}
          />
        </View>

        <View style={[styles.section, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Text style={[styles.sectionLabel, { color: colors.mutedForeground }]}>SOM DO ALARME</Text>
          {ALARM_SOUNDS.map((opt) => {
            const active = sound === opt.id;
            const isPlaying = previewing === opt.id;
            return (
              <TouchableOpacity
                key={opt.id}
                style={[
                  styles.soundOption,
                  {
                    borderColor: active ? colors.primary : colors.border,
                    backgroundColor: active ? colors.primary + "15" : "transparent",
                  },
                ]}
                onPress={() => {
                  setSound(opt.id);
                  Haptics.selectionAsync();
                }}
                activeOpacity={0.8}
              >
                <View style={styles.soundLeft}>
                  <View
                    style={[
                      styles.soundIconCircle,
                      { backgroundColor: active ? colors.primary + "25" : colors.secondary },
                    ]}
                  >
                    <Feather
                      name={opt.icon as any}
                      size={16}
                      color={active ? colors.primary : colors.mutedForeground}
                    />
                  </View>
                  <View>
                    <Text style={[styles.soundLabel, { color: active ? colors.primary : colors.foreground }]}>
                      {opt.label}
                    </Text>
                    <Text style={[styles.soundDesc, { color: colors.mutedForeground }]}>
                      {opt.description}
                    </Text>
                  </View>
                </View>
                <View style={styles.soundRight}>
                  {active && <Feather name="check" size={16} color={colors.primary} />}
                  <TouchableOpacity
                    style={[styles.playBtn, { backgroundColor: colors.secondary }]}
                    onPress={() => handlePreview(opt.id)}
                    hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                  >
                    {isPlaying ? (
                      <ActivityIndicator size="small" color={colors.primary} />
                    ) : (
                      <Feather name="play" size={14} color={colors.mutedForeground} />
                    )}
                  </TouchableOpacity>
                </View>
              </TouchableOpacity>
            );
          })}
        </View>

        <View style={[styles.section, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Text style={[styles.sectionLabel, { color: colors.mutedForeground }]}>REPETIR</Text>
          <View style={styles.daysRow}>
            {DAY_NAMES_SHORT.map((name, idx) => {
              const active = days.includes(idx);
              return (
                <TouchableOpacity
                  key={idx}
                  style={[
                    styles.dayChip,
                    {
                      backgroundColor: active ? colors.primary : colors.secondary,
                      borderColor: active ? colors.primary : colors.border,
                    },
                  ]}
                  onPress={() => toggleDay(idx)}
                  activeOpacity={0.8}
                >
                  <Text
                    style={[
                      styles.dayChipText,
                      { color: active ? colors.primaryForeground : colors.mutedForeground },
                    ]}
                  >
                    {name}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
          <Text style={[styles.hint, { color: colors.mutedForeground }]}>
            {days.length === 0 ? "Toca uma vez" : "Toca nos dias selecionados"}
          </Text>
        </View>

        {schedules.length > 0 && (
          <View style={[styles.section, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Text style={[styles.sectionLabel, { color: colors.mutedForeground }]}>
              VINCULAR A ESCALA
            </Text>
            <Text style={[styles.hint, { color: colors.mutedForeground }]}>
              O alarme toca apenas nos dias de trabalho da escala
            </Text>
            <TouchableOpacity
              style={[
                styles.scheduleOption,
                {
                  borderColor: !scheduleId ? colors.primary : colors.border,
                  backgroundColor: !scheduleId ? colors.primary + "15" : "transparent",
                },
              ]}
              onPress={() => {
                setScheduleId(undefined);
                Haptics.selectionAsync();
              }}
            >
              <Text style={[styles.scheduleOptionText, { color: !scheduleId ? colors.primary : colors.foreground }]}>
                Sem vinculação
              </Text>
              {!scheduleId && <Feather name="check" size={16} color={colors.primary} />}
            </TouchableOpacity>
            {schedules.map((s) => (
              <TouchableOpacity
                key={s.id}
                style={[
                  styles.scheduleOption,
                  {
                    borderColor: scheduleId === s.id ? s.color : colors.border,
                    backgroundColor: scheduleId === s.id ? s.color + "15" : "transparent",
                  },
                ]}
                onPress={() => {
                  setScheduleId(s.id);
                  Haptics.selectionAsync();
                }}
              >
                <View style={styles.scheduleOptionLeft}>
                  <View style={[styles.colorDot, { backgroundColor: s.color }]} />
                  <Text style={[styles.scheduleOptionText, { color: scheduleId === s.id ? s.color : colors.foreground }]}>
                    {s.name}
                  </Text>
                </View>
                {scheduleId === s.id && <Feather name="check" size={16} color={s.color} />}
              </TouchableOpacity>
            ))}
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
  timePicker: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 16,
    borderWidth: 1,
    padding: 24,
    gap: 16,
  },
  timeUnit: { alignItems: "center" },
  arrowBtn: { padding: 8 },
  timeValue: { fontSize: 56, fontFamily: "Inter_700Bold", letterSpacing: -2, width: 80, textAlign: "center" },
  timeSep: { fontSize: 48, fontFamily: "Inter_700Bold", marginBottom: 4 },
  section: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 16,
    gap: 10,
  },
  sectionLabel: { fontSize: 11, fontFamily: "Inter_600SemiBold", letterSpacing: 1.2 },
  input: { fontSize: 16, fontFamily: "Inter_400Regular", paddingVertical: 4 },
  daysRow: { flexDirection: "row", gap: 6, flexWrap: "wrap" },
  dayChip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
  },
  dayChipText: { fontSize: 13, fontFamily: "Inter_500Medium" },
  hint: { fontSize: 12, fontFamily: "Inter_400Regular" },
  scheduleOption: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
  },
  scheduleOptionLeft: { flexDirection: "row", alignItems: "center", gap: 8 },
  scheduleOptionText: { fontSize: 15, fontFamily: "Inter_500Medium" },
  colorDot: { width: 10, height: 10, borderRadius: 5 },
  soundOption: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: 10,
    borderRadius: 10,
    borderWidth: 1,
  },
  soundLeft: { flexDirection: "row", alignItems: "center", gap: 10 },
  soundIconCircle: { width: 32, height: 32, borderRadius: 16, alignItems: "center", justifyContent: "center" },
  soundLabel: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
  soundDesc: { fontSize: 11, fontFamily: "Inter_400Regular", marginTop: 1 },
  soundRight: { flexDirection: "row", alignItems: "center", gap: 10 },
  playBtn: { width: 28, height: 28, borderRadius: 14, alignItems: "center", justifyContent: "center" },
});
