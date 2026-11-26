import React, { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator, KeyboardAvoidingView, Platform, Pressable,
  SafeAreaView, ScrollView, StyleSheet, Text, TextInput, View, useWindowDimensions,
} from "react-native";
import RouteMap from "./src/ui/RouteMap"; // .native.js or .web.js
import MonitorCard from "./src/ui/MonitorCard";
import SicknessAlert from "./src/ui/SicknessAlert";
import { useRoutePlanner } from "./src/core/useRoutePlanner";
import { useMotionMonitor } from "./src/core/useMotionMonitor";
import { COLORS, LABEL } from "./src/core/theme";
import { PRESETS } from "./src/core/riskModel";
import { remove } from "./src/core/storage";

export default function App() {
  const mapRef = useRef(null);
  const p = useRoutePlanner();
  const m = useMotionMonitor();
  const { width } = useWindowDimensions();
  const wide = width >= 900;
  const pad = wide
    ? { top: 60, right: 40, bottom: 60, left: 40 }
    : { top: 60, right: 40, bottom: 320, left: 40 };

  useEffect(() => {
    Promise.all(["calmroute.profile", "calmroute.events", "calmroute.hazards"].map(remove)).catch((error) => {
      console.error("Could not clear obsolete CalmRoute data.", error);
    });
  }, []);

  useEffect(() => {
    if (p.routes.length) mapRef.current?.fit(p.routes[0].segments.flatMap((s) => s.coords), pad);
  }, [p.routes]);

  const route = p.routes[p.selected];
  const risky = route ? route.segments.filter((s) => s.level !== "low") : [];

  return (
    <SafeAreaView style={[styles.root, wide && { flexDirection: "row-reverse" }]}>
      <View style={{ flex: 1 }}>
        <RouteMap ref={mapRef} routes={p.routes} selected={p.selected} onSelect={p.setSelected} />
      </View>

      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined}
        style={[styles.sheet, wide && styles.side]}>
        <View style={styles.head}>
          <Text style={styles.title}>CalmRoute</Text>
        </View>
        <TextInput style={styles.input} placeholder="From" value={p.from} onChangeText={p.setFrom} />
        <TextInput style={styles.input} placeholder="To" value={p.to} onChangeText={p.setTo}
          returnKeyType="search" onSubmitEditing={p.findRoutes} />
        <Pressable style={styles.button} onPress={p.findRoutes} disabled={p.loading} accessibilityRole="button">
          {p.loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.buttonText}>Find routes</Text>}
        </Pressable>
        {p.loading && !!p.status && <Text style={styles.hint}>{p.status}</Text>}
        {!!p.error && <Text style={styles.error}>{p.error}</Text>}

        <Text style={styles.hint}>How much extra time is OK to avoid rough stretches?</Text>
        <View style={styles.seg}>
          {Object.entries(PRESETS).map(([key, v]) => (
            <Pressable key={key} onPress={() => p.setComfort(key)}
              style={[styles.segBtn, p.comfort === key && styles.segOn]}>
              <Text style={[styles.segText, p.comfort === key && { color: "#fff" }]}>{v.label}</Text>
            </Pressable>
          ))}
        </View>

        <ScrollView style={wide ? { flex: 1 } : { maxHeight: 260 }}>
          {p.routes.length > 1 && (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 8 }}>
              {p.routes.map((r, i) => (
                <Pressable key={i} onPress={() => p.setSelected(i)}
                  style={[styles.chip, i === p.selected && styles.chipOn]}>
                  <Text style={[styles.chipText, i === p.selected && { color: "#fff" }]}>
                    {r.tags.length ? r.tags.join(" · ") + " · " : ""}{r.duration}
                  </Text>
                </Pressable>
              ))}
            </ScrollView>
          )}
          {route && (
            <Text style={styles.summary}>
              {route.distance} via {route.summary}.{" "}
              {risky.length === 0
                ? "No motion-sickness hot spots."
                : `${risky.length} spot${risky.length > 1 ? "s" : ""} to watch, ${Math.round(route.riskyM)} m high risk.`}
            </Text>
          )}
          {risky.map((s, i) => (
            <Pressable key={i} style={styles.row}
              onPress={() => mapRef.current?.fit(s.coords, { top: 100, right: 60, bottom: wide ? 100 : 340, left: 60 })}>
              <View style={[styles.dot, { backgroundColor: COLORS[s.level] }]} />
              <Text style={styles.rowText}>{LABEL[s.level]}: {s.reason}</Text>
            </Pressable>
          ))}
          <MonitorCard m={m} />
        </ScrollView>
      </KeyboardAvoidingView>

      <SicknessAlert alert={m.alert} onDismiss={m.dismiss}
        onCalmer={() => { p.setComfort("calm"); m.dismiss(); }} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: "#F6F8F7" },
  sheet: {
    backgroundColor: "#fff", padding: 16, gap: 8,
    borderTopLeftRadius: 20, borderTopRightRadius: 20,
    elevation: 8, shadowColor: "#000", shadowOpacity: 0.12, shadowRadius: 12,
  },
  side: { width: 380, borderRadius: 0 },
  head: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  title: { fontSize: 18, fontWeight: "700", color: "#1F5F5B" },
  input: { borderWidth: 1, borderColor: "#D5DDDA", borderRadius: 12, paddingHorizontal: 14, paddingVertical: 11, fontSize: 16 },
  button: { backgroundColor: "#1F5F5B", borderRadius: 12, paddingVertical: 13, alignItems: "center" },
  buttonText: { color: "#fff", fontSize: 16, fontWeight: "600" },
  error: { color: "#B3261E" },
  hint: { fontSize: 13, color: "#5B6B67" },
  seg: { flexDirection: "row", borderWidth: 1, borderColor: "#1F5F5B", borderRadius: 12, overflow: "hidden" },
  segBtn: { flex: 1, paddingVertical: 9, alignItems: "center" },
  segOn: { backgroundColor: "#1F5F5B" },
  segText: { color: "#1F5F5B", fontWeight: "600" },
  chip: { borderWidth: 1, borderColor: "#1F5F5B", borderRadius: 16, paddingHorizontal: 12, paddingVertical: 6, marginRight: 8 },
  chipOn: { backgroundColor: "#1F5F5B" },
  chipText: { color: "#1F5F5B", fontWeight: "500" },
  summary: { fontSize: 15, marginBottom: 6, color: "#24302D" },
  row: { flexDirection: "row", alignItems: "center", paddingVertical: 8, gap: 10 },
  dot: { width: 12, height: 12, borderRadius: 6 },
  rowText: { fontSize: 15, color: "#24302D" },
});
