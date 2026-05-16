import React, { useEffect, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { useColors } from "@/hooks/useColors";

export function ClockFace() {
  const colors = useColors();
  const [now, setNow] = useState(new Date());

  useEffect(() => {
    const interval = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(interval);
  }, []);

  const hours = now.getHours().toString().padStart(2, "0");
  const minutes = now.getMinutes().toString().padStart(2, "0");
  const seconds = now.getSeconds().toString().padStart(2, "0");

  const dateStr = now.toLocaleDateString("pt-BR", {
    weekday: "long",
    day: "numeric",
    month: "long",
  });

  return (
    <View style={styles.container}>
      <View style={styles.timeRow}>
        <Text style={[styles.timeMain, { color: colors.foreground }]}>
          {hours}
          <Text style={[styles.colon, { color: colors.primary }]}>:</Text>
          {minutes}
        </Text>
        <Text style={[styles.seconds, { color: colors.mutedForeground }]}>{seconds}</Text>
      </View>
      <Text style={[styles.date, { color: colors.mutedForeground }]}>
        {dateStr.charAt(0).toUpperCase() + dateStr.slice(1)}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: "center",
  },
  timeRow: {
    flexDirection: "row",
    alignItems: "flex-end",
  },
  timeMain: {
    fontSize: 72,
    fontFamily: "Inter_700Bold",
    letterSpacing: -2,
    lineHeight: 80,
  },
  colon: {
    fontSize: 72,
    fontFamily: "Inter_700Bold",
  },
  seconds: {
    fontSize: 24,
    fontFamily: "Inter_400Regular",
    marginBottom: 10,
    marginLeft: 6,
  },
  date: {
    fontSize: 15,
    fontFamily: "Inter_400Regular",
    marginTop: 4,
    letterSpacing: 0.3,
  },
});
