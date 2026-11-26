import { useCallback, useEffect, useRef, useState } from "react";
import * as Haptics from "expo-haptics";
import { getPosition, requestPermission, sensorsAvailable, startSensors } from "./sensors"; // .native / .web
import { newScorer } from "./sensorModel";
import { flushWindows, logWindow } from "./windowLog";
import { syncExamples } from "./sync";
import { riskLevel } from "./riskModel";
import { alertThreshold, sensitivityScale } from "./profile";
import { detectMode, MODE_ADJUST } from "./transportMode";
import { featuresAt, logExample, retrain } from "./learning";
import { load, save } from "./storage";

const HZ = 50;
const WINDOW = HZ * 5; // 5 s windows
const COOLDOWN = 120000; // 2 min between alerts unless risk goes up
const RANK = { low: 0, medium: 1, high: 2 };

function windowStats(w) {
  let m = 0, m2 = 0, g = 0;
  for (const s of w) {
    const a = Math.hypot(s.ax, s.ay, s.az);
    m += a; m2 += a * a; g += Math.hypot(s.gx, s.gy, s.gz);
  }
  const n = w.length, mean = m / n;
  return { accelStd: Math.sqrt(Math.max(0, m2 / n - mean * mean)), gyroMean: g / n };
}

// getRoute: () => the route being ridden (so alerts can be tied to road features for learning)
export function useMotionMonitor(profile, getRoute) {
  const [status, setStatus] = useState("off"); // off | starting | monitoring | unavailable | denied
  const [level, setLevel] = useState("low");
  const [graph, setGraph] = useState([]);
  const [alert, setAlert] = useState(null);
  const [events, setEvents] = useState([]);
  const [detected, setDetected] = useState("unknown");
  const [override, setOverride] = useState(null);
  const stopRef = useRef(null), buf = useRef([]), gbuf = useRef([]), count = useRef(0), timer = useRef(null);
  const last = useRef({ t: 0, level: "low" });
  const quiet = useRef(0), lastScore = useRef(0);
  const profileRef = useRef(profile); profileRef.current = profile;
  const routeRef = useRef(getRoute); routeRef.current = getRoute;
  const modeRef = useRef({}); modeRef.current = { override, detected };
  const eventsRef = useRef(events); eventsRef.current = events;
  const scorerRef = useRef(newScorer()), sessionRef = useRef(String(Date.now()));

  useEffect(() => { load("calmroute.events", []).then(setEvents); }, []);
  useEffect(() => { save("calmroute.events", events); }, [events]);

  const handleWindow = useCallback(async (w) => {
    const sens = sensitivityScale(profileRef.current);
    const { score, base: windowBase } = scorerRef.current.score(w, sens); // trained model + ride context
    logWindow(sessionRef.current, windowBase, sens); // anonymous features, only if the rider opted in
    lastScore.current = score;
    const lv = riskLevel(score);
    setLevel(lv);
    const pos = await getPosition();
    const det = detectMode({ speedKph: pos?.speed != null ? pos.speed * 3.6 : null, ...windowStats(w) });
    setDetected(det.mode);
    const mode = modeRef.current.override || det.mode;
    const now = Date.now();
    const base = {
      score, mode,
      position: pos && { latitude: pos.latitude, longitude: pos.longitude },
      features: featuresAt(routeRef.current?.(), pos),
    };
    const thr = alertThreshold(profileRef.current) + (MODE_ADJUST[mode] || 0);
    if (score >= thr && (now - last.current.t > COOLDOWN || RANK[lv] > RANK[last.current.level])) {
      last.current = { t: now, level: lv };
      const ev = { ...base, id: String(now), time: now, level: lv, feedback: null };
      setEvents((e) => [ev, ...e].slice(0, 50));
      setAlert(ev);
      try { await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning); } catch {}
    } else if (score < 0.3 && ++quiet.current % 6 === 0) {
      logExample({ ...base, label: "ok_weak" }); // quiet stretch: weak "fine" example
    }
  }, []);

  const stop = useCallback(() => {
    stopRef.current?.(); stopRef.current = null;
    clearInterval(timer.current);
    flushWindows();
    setStatus("off"); setAlert(null);
  }, []);

  const start = useCallback(async () => {
    setStatus("starting");
    if (!(await sensorsAvailable())) return setStatus("unavailable");
    if (!(await requestPermission())) return setStatus("denied");
    count.current = 0; buf.current = []; gbuf.current = [];
    scorerRef.current = newScorer(); sessionRef.current = String(Date.now()); // fresh ride context
    stopRef.current = await startSensors(HZ, (s) => {
      count.current++;
      buf.current.push(s);
      if (count.current % 5 === 0) {
        gbuf.current.push(Math.abs(Math.hypot(s.ax, s.ay, s.az) - 1));
        if (gbuf.current.length > 60) gbuf.current.shift();
      }
      if (buf.current.length >= WINDOW) handleWindow(buf.current.splice(0));
    });
    timer.current = setInterval(() => setGraph([...gbuf.current]), 250);
    setStatus("monitoring");
    setTimeout(() => { if (count.current === 0) { stop(); setStatus("unavailable"); } }, 3000);
  }, [handleWindow, stop]);

  useEffect(() => () => { stopRef.current?.(); clearInterval(timer.current); }, []);

  const feedback = (id, value) => {
    setEvents((e) => e.map((x) => (x.id === id ? { ...x, feedback: value } : x)));
    setAlert(null);
    const ev = eventsRef.current.find((x) => x.id === id);
    if (ev) logExample({ ...ev, label: value === "sick" ? "sick" : "fine" }).then(() => retrain()).then(() => syncExamples());
  };

  // "I feel sick now" without an alert: a missed detection, the most valuable kind of example.
  const reportSick = async () => {
    const pos = await getPosition();
    const now = Date.now();
    const ev = {
      id: String(now), time: now, score: lastScore.current, level: "high", feedback: "sick", manual: true,
      mode: modeRef.current.override || modeRef.current.detected,
      position: pos && { latitude: pos.latitude, longitude: pos.longitude },
      features: featuresAt(routeRef.current?.(), pos),
    };
    setEvents((e) => [ev, ...e].slice(0, 50));
    await logExample({ ...ev, label: "sick" });
    retrain();
    syncExamples();
  };

  return {
    status, level, graph, hz: HZ, alert, events, detected, override, setOverride,
    start, stop, reportSick, dismiss: () => setAlert(null), feedback,
  };
}
