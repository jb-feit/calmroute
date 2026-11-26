import { tagsOf } from "./learning";

// What the welcome form collects, and how it changes the app's behavior.
export const FREQUENCY = [
  { key: "rarely", label: "Rarely", hint: "A few times a year" },
  { key: "sometimes", label: "Sometimes", hint: "About once a month" },
  { key: "often", label: "Often", hint: "About once a week" },
  { key: "almost_always", label: "Almost every ride", hint: "" },
];
export const SEVERITY = [
  { key: "mild", label: "Mild", hint: "Uneasy or slightly queasy" },
  { key: "moderate", label: "Moderate", hint: "Nausea, I have to look away or stop reading" },
  { key: "severe", label: "Severe", hint: "I need to pull over or I get sick" },
];
export const ONSET = [
  { key: "fast", label: "Within 10 minutes" },
  { key: "medium", label: "10 to 30 minutes in" },
  { key: "slow", label: "After 30+ minutes" },
];
export const TRIGGERS = [
  { key: "winding", label: "Winding roads" },
  { key: "turns", label: "Roundabouts and sharp turns" },
  { key: "stopgo", label: "Stop-and-go traffic" },
  { key: "braking", label: "Hard braking" },
  { key: "hills", label: "Hills" },
  { key: "fast", label: "Fast bends" },
  { key: "roadworks", label: "Roadworks and rough roads" },
  { key: "screen", label: "Reading or screens" },
];
export const SEAT = [
  { key: "driver", label: "Driver" },
  { key: "front", label: "Front passenger" },
  { key: "back", label: "Back seat" },
];

export const emptyProfile = {
  onboarded: false, name: "", frequency: null, severity: null, onset: null, seat: null, triggers: [],
};

// More frequent sickness = routes ranked more strongly for comfort.
const SCALE = { rarely: 0.6, sometimes: 1, often: 1.5, almost_always: 2 };
export const sensitivityScale = (p) => SCALE[p?.frequency] ?? 1;

export const defaultPreset = (p) =>
  ({ rarely: "fast", sometimes: "balanced", often: "calm", almost_always: "calm" }[p?.frequency] || "balanced");

// Score needed before a live alert fires: more sensitive people get earlier alerts.
export function alertThreshold(p) {
  let t = 0.65 + ({ rarely: 0.1, often: -0.1, almost_always: -0.15 }[p?.frequency] || 0);
  if (p?.severity === "severe") t -= 0.05;
  return Math.min(0.8, Math.max(0.35, t));
}

// Boost segments that match the person's own triggers (winding, turns, hills, fast bends, roadworks).
export function personalize(score, f, profile) {
  const t = profile?.triggers || [];
  if (tagsOf(f).some((x) => t.includes(x))) return { score: Math.min(1, score + 0.15), note: "a trigger for you" };
  return { score, note: "" };
}
