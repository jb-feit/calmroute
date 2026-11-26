import React, { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { COLORS } from "../core/theme";

export default function SicknessAlert({ alert, onCalmer, onFeedback, onDismiss }) {
  const [tips, setTips] = useState(false);
  if (!alert) return null;
  const high = alert.level === "high";
  return (
    <View style={[s.wrap, { borderColor: COLORS[alert.level] }]} accessibilityLiveRegion="assertive">
      <Text style={s.title}>{high ? "You may be getting motion sick" : "Early signs of motion sickness"}</Text>
      <Text style={s.text}>Your sensors picked up motion that often leads to nausea.</Text>
      {tips && (
        <Text style={s.text}>
          Look at the horizon, crack a window, ease off screens, and keep your head still against the seat.
        </Text>
      )}
      <View style={s.row}>
        <Pressable style={s.primary} onPress={onCalmer}><Text style={s.primaryText}>Calmer route</Text></Pressable>
        <Pressable style={s.ghost} onPress={() => setTips(!tips)}><Text style={s.ghostText}>Tips</Text></Pressable>
        <Pressable style={s.ghost} onPress={onDismiss}><Text style={s.ghostText}>Dismiss</Text></Pressable>
      </View>
      <View style={s.row}>
        <Pressable style={s.ghost} onPress={() => onFeedback(alert.id, "fine")}><Text style={s.ghostText}>I feel fine</Text></Pressable>
        <Pressable style={s.ghost} onPress={() => onFeedback(alert.id, "sick")}><Text style={s.ghostText}>I feel sick</Text></Pressable>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  wrap: {
    position: "absolute", top: 12, left: 12, right: 12, zIndex: 10, backgroundColor: "#fff",
    borderWidth: 2, borderRadius: 14, padding: 12, gap: 6, elevation: 10,
    shadowColor: "#000", shadowOpacity: 0.2, shadowRadius: 10,
  },
  title: { fontSize: 16, fontWeight: "700", color: "#24302D" },
  text: { fontSize: 14, color: "#24302D" },
  row: { flexDirection: "row", gap: 8, flexWrap: "wrap" },
  primary: { backgroundColor: "#1F5F5B", borderRadius: 10, paddingHorizontal: 14, paddingVertical: 8 },
  primaryText: { color: "#fff", fontWeight: "600" },
  ghost: { borderWidth: 1, borderColor: "#1F5F5B", borderRadius: 10, paddingHorizontal: 12, paddingVertical: 8 },
  ghostText: { color: "#1F5F5B", fontWeight: "600" },
});
