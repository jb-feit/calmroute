import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { COLORS, LABEL } from "../core/theme";

const MSG = {
  off: "Off. Start it to watch for motion sickness while you ride.",
  starting: "Starting sensors…",
  unavailable: "No motion sensors found on this device.",
  denied: "Motion access was denied. Allow it in your device settings.",
  error: "The motion model service is unavailable.",
};

export default function MonitorCard({ m }) {
  const on = m.status === "monitoring";
  const starting = m.status === "starting";
  return (
    <View style={s.card}>
      <View style={s.row}>
        <Text style={s.title}>Ride monitor</Text>
        {on && (
          <View style={[s.badge, { backgroundColor: COLORS[m.level] }]}>
            <Text style={s.badgeText}>{LABEL[m.level]}</Text>
          </View>
        )}
      </View>
      <Text style={s.text}>{on ? `Monitoring at ${m.hz} Hz` : MSG[m.status]}</Text>
      {!!m.startError && <Text style={s.error}>{m.startError}</Text>}
      <Pressable style={[s.btn, on && s.btnStop]} onPress={on ? m.stop : m.start} disabled={starting} accessibilityRole="button">
        <Text style={s.btnText}>{on ? "Stop monitoring" : starting ? "Starting…" : "Start ride monitor"}</Text>
      </Pressable>
      <Text style={s.note}>Motion windows go to the model API. Route requests go to Google Maps and the model API.</Text>
    </View>
  );
}

const s = StyleSheet.create({
  card: { borderWidth: 1, borderColor: "#D5DDDA", borderRadius: 14, padding: 12, gap: 8, marginTop: 10 },
  row: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  title: { fontSize: 16, fontWeight: "700", color: "#24302D" },
  badge: { borderRadius: 10, paddingHorizontal: 10, paddingVertical: 3 },
  badgeText: { color: "#fff", fontWeight: "600", fontSize: 12 },
  text: { fontSize: 14, color: "#24302D" },
  btn: { backgroundColor: "#1F5F5B", borderRadius: 10, paddingVertical: 10, alignItems: "center" },
  btnStop: { backgroundColor: "#6B7A76" },
  btnText: { color: "#fff", fontWeight: "600" },
  note: { fontSize: 12, color: "#5B6B67" },
  error: { fontSize: 12, color: "#B3261E" },
});
