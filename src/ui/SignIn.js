import React, { useEffect, useState } from "react";
import { Pressable, Text, View } from "react-native";
import * as WebBrowser from "expo-web-browser";
import * as Google from "expo-auth-session/providers/google";
import { signInWithGoogle } from "../core/api";

WebBrowser.maybeCompleteAuthSession();

// Google sign-in on web, iOS and Android. The ID token goes to the backend, which verifies it.
export default function SignIn({ onSignedIn, onSkip }) {
  const [err, setErr] = useState("");
  const [request, response, promptAsync] = Google.useIdTokenAuthRequest({
    webClientId: process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID,
    iosClientId: process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID,
    androidClientId: process.env.EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID,
  });

  useEffect(() => {
    if (response?.type !== "success") return;
    signInWithGoogle(response.params.id_token).then(onSignedIn).catch((e) => setErr(e.message));
  }, [response]);

  return (
    <View style={{ flex: 1, justifyContent: "center", padding: 24, gap: 12 }}>
      <Text style={{ fontSize: 22, fontWeight: "700", color: "#1F5F5B" }}>CalmRoute</Text>
      <Text style={{ color: "#5B6B67" }}>
        Sign in to back up your profile and ride feedback and use them on other devices. Optional: the app works offline without an account.
      </Text>
      <Pressable disabled={!request} onPress={() => promptAsync()}
        style={{ backgroundColor: "#1F5F5B", borderRadius: 12, padding: 14, alignItems: "center", opacity: request ? 1 : 0.5 }}>
        <Text style={{ color: "#fff", fontWeight: "600", fontSize: 16 }}>Continue with Google</Text>
      </Pressable>
      {!!err && <Text style={{ color: "#B3261E" }}>{err}</Text>}
      <Pressable onPress={onSkip}><Text style={{ color: "#1F5F5B", fontWeight: "600", textAlign: "center" }}>Use without an account</Text></Pressable>
    </View>
  );
}
