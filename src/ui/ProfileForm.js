import React, { useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, TextInput } from "react-native";
import { FREQUENCY, ONSET, SEAT, SEVERITY, TRIGGERS } from "../core/profile";

function Options({ items, value, onChange, multi }) {
  const on = (k) => (multi ? value.includes(k) : value === k);
  const tap = (k) =>
    onChange(multi ? (value.includes(k) ? value.filter((x) => x !== k) : [...value, k]) : k);
  return items.map((o) => (
    <Pressable key={o.key} onPress={() => tap(o.key)} style={[s.opt, on(o.key) && s.optOn]}
      accessibilityRole={multi ? "checkbox" : "radio"} accessibilityState={{ selected: on(o.key) }}>
      <Text style={[s.optText, on(o.key) && s.white]}>{o.label}</Text>
      {!!o.hint && <Text style={[s.hint, on(o.key) && s.white]}>{o.hint}</Text>}
    </Pressable>
  ));
}

export default function ProfileForm({ initial, welcome, onSave, onCancel }) {
  const [p, setP] = useState({ ...initial });
  const [i, setI] = useState(0);
  const set = (k) => (v) => setP((x) => ({ ...x, [k]: v }));

  const pages = [
    ...(welcome ? [{
      title: "Welcome to CalmRoute", ok: true,
      body: (<>
        <Text style={s.p}>Tell us how motion sickness affects you. We'll rank routes for comfort and watch for warning signs. Your answers are stored on this device. You can optionally back them up by signing in.</Text>
        <TextInput style={s.input} placeholder="Your name (optional)" value={p.name} onChangeText={set("name")} />
      </>),
    }] : []),
    { title: "How often do you get motion sick?", ok: !!p.frequency,
      body: <Options items={FREQUENCY} value={p.frequency} onChange={set("frequency")} /> },
    { title: "How bad, and how fast?", ok: true,
      body: (<>
        <Text style={s.label}>Usual severity</Text>
        <Options items={SEVERITY} value={p.severity} onChange={set("severity")} />
        <Text style={s.label}>It usually starts</Text>
        <Options items={ONSET} value={p.onset} onChange={set("onset")} />
      </>) },
    { title: "When does it happen?", ok: true,
      body: (<>
        <Text style={s.label}>Pick all that apply</Text>
        <Options multi items={TRIGGERS} value={p.triggers} onChange={set("triggers")} />
        <Text style={s.label}>Where you usually sit</Text>
        <Options items={SEAT} value={p.seat} onChange={set("seat")} />
      </>) },
  ];
  const page = pages[i];
  const lastPage = i === pages.length - 1;

  return (
    <ScrollView contentContainerStyle={s.wrap}>
      <Text style={s.step}>Step {i + 1} of {pages.length}</Text>
      <Text style={s.title}>{page.title}</Text>
      {page.body}
      <Pressable style={[s.next, !page.ok && { opacity: 0.4 }]} disabled={!page.ok}
        onPress={() => (lastPage ? onSave({ ...p, onboarded: true }) : setI(i + 1))}>
        <Text style={s.nextText}>{lastPage ? "Save profile" : "Next"}</Text>
      </Pressable>
      {i > 0 && <Pressable onPress={() => setI(i - 1)}><Text style={s.link}>Back</Text></Pressable>}
      {i === 0 && welcome && (
        <Pressable onPress={() => onSave({ ...p, onboarded: true })}><Text style={s.link}>Skip for now</Text></Pressable>
      )}
      {!welcome && onCancel && <Pressable onPress={onCancel}><Text style={s.link}>Cancel</Text></Pressable>}
    </ScrollView>
  );
}

const s = StyleSheet.create({
  wrap: { padding: 20, gap: 10, maxWidth: 560, width: "100%", alignSelf: "center" },
  step: { color: "#5B6B67", fontSize: 13 },
  title: { fontSize: 24, fontWeight: "700", color: "#24302D" },
  p: { fontSize: 16, color: "#24302D" },
  label: { fontSize: 14, fontWeight: "600", color: "#24302D", marginTop: 8 },
  input: { borderWidth: 1, borderColor: "#D5DDDA", borderRadius: 12, padding: 12, fontSize: 16, backgroundColor: "#fff" },
  opt: { borderWidth: 1, borderColor: "#1F5F5B", borderRadius: 12, padding: 12, backgroundColor: "#fff" },
  optOn: { backgroundColor: "#1F5F5B" },
  optText: { fontSize: 16, fontWeight: "600", color: "#1F5F5B" },
  hint: { fontSize: 13, color: "#5B6B67" },
  white: { color: "#fff" },
  next: { backgroundColor: "#1F5F5B", borderRadius: 12, paddingVertical: 14, alignItems: "center", marginTop: 8 },
  nextText: { color: "#fff", fontSize: 16, fontWeight: "600" },
  link: { color: "#1F5F5B", textAlign: "center", paddingVertical: 8, fontWeight: "600" },
});
