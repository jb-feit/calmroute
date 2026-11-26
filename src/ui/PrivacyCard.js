import React, { useState } from "react";
import { Pressable, StyleSheet, Switch, Text, View } from "react-native";
import { api } from "../core/api";
import { getConsent, setConsent } from "../core/consent";

const ITEMS = [
  ["backup", "Back up my profile and feedback", "Lets you restore them on a new phone."],
  ["features", "Help improve the model", "Shares 9 anonymous numbers per 5 s of riding. No raw sensor data, no location."],
  ["location", "Include my location with feedback", "Pins where you felt sick. Off by default."],
];

export default function PrivacyCard({ signedIn, onSignIn, onSignOut }) {
  const [c, setC] = useState(getConsent());
  const [confirm, setConfirm] = useState(false);
  const [msg, setMsg] = useState("");
  const set = async (k, v) => setC({ ...(await setConsent({ [k]: v })) });

  const erase = async () => {
    try { await api.deleteAccount(); setMsg("Your account and all server data were deleted."); onSignOut(); }
    catch { setMsg("Could not delete right now. Check your connection and try again."); }
    setConfirm(false);
  };

  return (
    <View style={s.card}>
      <Text style={s.title}>Privacy</Text>
      {!signedIn ? (
        <>
          <Text style={s.text}>Everything stays on this device. Sign in only if you want backup or to help improve the model.</Text>
          <Pressable style={s.btn} onPress={onSignIn}><Text style={s.btnText}>Sign in with Google</Text></Pressable>
        </>
      ) : (
        <>
          {ITEMS.map(([k, label, hint]) => (
            <View key={k} style={s.row}>
              <View style={{ flex: 1 }}>
                <Text style={s.label}>{label}</Text>
                <Text style={s.hint}>{hint}</Text>
              </View>
              <Switch value={!!c[k]} onValueChange={(v) => set(k, v)} accessibilityLabel={label} />
            </View>
          ))}
          <View style={s.actions}>
            <Pressable onPress={onSignOut}><Text style={s.link}>Sign out</Text></Pressable>
            <Pressable onPress={() => (confirm ? erase() : setConfirm(true))}>
              <Text style={[s.link, { color: "#B3261E" }]}>{confirm ? "Tap again to delete everything" : "Delete my account data"}</Text>
            </Pressable>
          </View>
        </>
      )}
      {!!msg && <Text style={s.hint}>{msg}</Text>}
    </View>
  );
}

const s = StyleSheet.create({
  card: { borderWidth: 1, borderColor: "#D5DDDA", borderRadius: 14, padding: 12, gap: 8, marginTop: 10 },
  title: { fontSize: 16, fontWeight: "700", color: "#24302D" },
  text: { fontSize: 14, color: "#24302D" },
  row: { flexDirection: "row", alignItems: "center", gap: 10 },
  label: { fontSize: 15, fontWeight: "600", color: "#24302D" },
  hint: { fontSize: 13, color: "#5B6B67" },
  btn: { backgroundColor: "#1F5F5B", borderRadius: 10, paddingVertical: 10, alignItems: "center" },
  btnText: { color: "#fff", fontWeight: "600" },
  actions: { flexDirection: "row", justifyContent: "space-between", marginTop: 4 },
  link: { color: "#1F5F5B", fontWeight: "600" },
});
