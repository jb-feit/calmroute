import React, { useEffect, useState } from "react";
import { Pressable, Share, StyleSheet, Text, View } from "react-native";
import { discoverTriggers, loadExamples } from "../core/learning";
import { TRIGGERS } from "../core/profile";

const label = (k) => (TRIGGERS.find((t) => t.key === k)?.label || k).toLowerCase();

export default function InsightsCard({ profile, events, onAddTrigger }) {
  const [items, setItems] = useState([]);
  const [rated, setRated] = useState(0);
  useEffect(() => {
    discoverTriggers().then(setItems);
    loadExamples().then((e) => setRated(e.filter((x) => x.label === "sick" || x.label === "fine").length));
  }, [events]);

  const exportData = async () => {
    try { await Share.share({ message: JSON.stringify(await loadExamples()) }); } catch {}
  };

  return (
    <View style={s.card}>
      <Text style={s.title}>What we've learned</Text>
      <Text style={s.text}>{rated} rated moment{rated === 1 ? "" : "s"} so far.</Text>
      {items.length === 0 && (
        <Text style={s.text}>Tap "I feel fine" or "I feel sick" on alerts and we'll look for your patterns.</Text>
      )}
      {items.map((it) => (
        <View key={it.tag} style={{ gap: 4 }}>
          <Text style={s.text}>
            You felt sick on {it.as} of {it.a} stretches with {label(it.tag)}, versus {it.bs} of {it.b} without.
          </Text>
          {!profile.triggers.includes(it.tag) && (
            <Pressable style={s.btn} onPress={() => onAddTrigger(it.tag)}>
              <Text style={s.btnText}>Add "{label(it.tag)}" to my triggers</Text>
            </Pressable>
          )}
        </View>
      ))}
      {rated > 0 && (
        <Pressable onPress={exportData}><Text style={s.link}>Export ride data</Text></Pressable>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  card: { borderWidth: 1, borderColor: "#D5DDDA", borderRadius: 14, padding: 12, gap: 8, marginTop: 10 },
  title: { fontSize: 16, fontWeight: "700", color: "#24302D" },
  text: { fontSize: 14, color: "#24302D" },
  btn: { borderWidth: 1, borderColor: "#1F5F5B", borderRadius: 10, paddingVertical: 8, alignItems: "center" },
  btnText: { color: "#1F5F5B", fontWeight: "600" },
  link: { color: "#1F5F5B", fontWeight: "600" },
});
