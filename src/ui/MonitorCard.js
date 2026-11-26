import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { COLORS, LABEL } from "../core/theme";
import { MODES } from "../core/transportMode";

const MSG = {
  off: "Off. Start it to watch for motion sickness while you ride.",
  starting: "Starting sensors…",
  unavailable: "No motion sensors found on this device.",
  denied: "Motion access was denied. Allow it in your device settings.",
};

export default function MonitorCard({ m }) {
  const on = m.status === "monitoring";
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
      {on && (
        <View style={s.graph} accessibilityLabel="Live motion graph">
          {m.graph.map((v, i) => (
            <View key={i} style={[s.bar, { height: 3 + Math.min(1, v / 0.4) * 37 }]} />
          ))}
        </View>
      )}
      {on && (
        <>
          <Text style={s.text}>
            Travel mode: {MODES.find((x) => x.key === (m.override || m.detected))?.label || "detecting…"}
            {m.override ? " (set by you)" : ""}
          </Text>
          <View style={s.chips}>
            {MODES.map((x) => (
              <Pressable key={x.key} onPress={() => m.setOverride(m.override === x.key ? null : x.key)}
                style={[s.chip, m.override === x.key && s.chipOn]}>
                <Text style={[s.chipText, m.override === x.key && { color: "#fff" }]}>{x.label}</Text>
              </Pressable>
            ))}
          </View>
          <Pressable style={s.sick} onPress={m.reportSick}><Text style={s.sickText}>I feel sick now</Text></Pressable>
        </>
      )}
      <Pressable style={[s.btn, on && s.btnStop]} onPress={on ? m.stop : m.start} accessibilityRole="button">
        <Text style={s.btnText}>{on ? "Stop monitoring" : "Start ride monitor"}</Text>
      </Pressable>
      <Text style={s.note}>Reads motion sensors (and location for map pins). Stored on this device. Nothing is shared unless you turn it on under Privacy.</Text>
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
  graph: { height: 40, flexDirection: "row", alignItems: "flex-end", gap: 1 },
  bar: { flex: 1, backgroundColor: "#1F5F5B", borderRadius: 1 },
  btn: { backgroundColor: "#1F5F5B", borderRadius: 10, paddingVertical: 10, alignItems: "center" },
  btnStop: { backgroundColor: "#6B7A76" },
  btnText: { color: "#fff", fontWeight: "600" },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  chip: { borderWidth: 1, borderColor: "#1F5F5B", borderRadius: 14, paddingHorizontal: 10, paddingVertical: 4 },
  chipOn: { backgroundColor: "#1F5F5B" },
  chipText: { color: "#1F5F5B", fontSize: 13, fontWeight: "500" },
  sick: { borderWidth: 1, borderColor: "#D64545", borderRadius: 10, paddingVertical: 8, alignItems: "center" },
  sickText: { color: "#D64545", fontWeight: "600" },
  note: { fontSize: 12, color: "#5B6B67" },
});
