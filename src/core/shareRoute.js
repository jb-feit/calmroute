import { Platform, Share } from "react-native";

// Shares a text summary plus a Google Maps link that follows the same route
// (3 waypoints pin it to the calm route instead of Google's default pick).
export async function shareRoute(route, from, to) {
  const pts = route.segments.flatMap((s) => s.coords);
  const wp = [0.25, 0.5, 0.75]
    .map((f) => pts[Math.floor(pts.length * f)])
    .map((p) => `${p.latitude.toFixed(5)},${p.longitude.toFixed(5)}`)
    .join("|");
  const url =
    `https://www.google.com/maps/dir/?api=1&origin=${encodeURIComponent(from)}` +
    `&destination=${encodeURIComponent(to)}&waypoints=${encodeURIComponent(wp)}&travelmode=driving`;
  const hot = route.segments.filter((s) => s.level === "high");
  const watch = [...new Set(hot.map((s) => s.reason.split(" · ")[0]))].slice(0, 3).join(", ");
  const message =
    `CalmRoute: ${from} to ${to}\n${route.distance}, ${route.duration}\n` +
    (hot.length ? `Rough stretches: ${hot.length} (${watch})` : "No high-risk stretches") +
    `\nOpen the exact route: ${url}`;
  try {
    if (Platform.OS === "web") {
      if (navigator.share) { await navigator.share({ title: "CalmRoute", text: message }); return ""; }
      await navigator.clipboard.writeText(message);
      return "Route copied to clipboard.";
    }
    await Share.share({ message });
  } catch {}
  return "";
}
