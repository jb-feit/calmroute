import { useCallback, useEffect, useRef, useState } from "react";
import * as Haptics from "expo-haptics";
import { requestPermission, sensorsAvailable, startSensors } from "./sensors"; // .native / .web
import { predictMotionWindow } from "./modelApi";
import { riskLevel } from "./riskModel";

const HZ = 50;
const WINDOW = HZ * 5; // 5 s windows
const COOLDOWN = 120000; // 2 min between alerts unless risk goes up
const RANK = { low: 0, medium: 1, high: 2 };

export function useMotionMonitor() {
  const [status, setStatus] = useState("off"); // off | starting | monitoring | unavailable | denied | error
  const [level, setLevel] = useState("low");
  const [alert, setAlert] = useState(null);
  const [startError, setStartError] = useState("");
  const stopRef = useRef(null), buf = useRef([]), count = useRef(0);
  const startTimeout = useRef(null), startId = useRef(0), starting = useRef(false);
  const last = useRef({ t: 0, level: "low" });
  const modelState = useRef({ history: [], dose2: 0, n: 0, sens: 1 });
  const pendingWindows = useRef([]);
  const processing = useRef(false);

  const stop = useCallback(() => {
    startId.current++;
    starting.current = false;
    clearTimeout(startTimeout.current);
    startTimeout.current = null;
    stopRef.current?.(); stopRef.current = null;
    buf.current = [];
    pendingWindows.current = [];
    modelState.current = { history: [], dose2: 0, n: 0, sens: 1 };
    setStatus("off"); setAlert(null);
  }, []);

  const handleWindow = useCallback(async (w, id) => {
    let prediction;
    try {
      prediction = await predictMotionWindow(w, modelState.current);
    } catch (error) {
      if (id === startId.current) {
        setStartError(`Motion model request failed: ${String(error.message || error)}`);
        stop();
        setStatus("error");
      }
      return;
    }
    if (id !== startId.current) return;
    modelState.current = prediction.state;
    const score = prediction.score;
    const lv = riskLevel(score);
    setLevel(lv);
    const now = Date.now();
    if (score >= 0.65 && (now - last.current.t > COOLDOWN || RANK[lv] > RANK[last.current.level])) {
      last.current = { t: now, level: lv };
      setAlert({ id: String(now), time: now, score, level: lv });
      try { await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning); } catch {}
    }
  }, [stop]);

  const enqueueWindow = useCallback((window, id) => {
    pendingWindows.current.push({ window, id });
    if (processing.current) return;
    processing.current = true;
    const drain = async () => {
      try {
        while (pendingWindows.current.length) {
          const next = pendingWindows.current.shift();
          await handleWindow(next.window, next.id);
        }
      } finally {
        processing.current = false;
      }
    };
    void drain();
  }, [handleWindow]);

  const start = useCallback(async () => {
    if (starting.current || stopRef.current) return;
    starting.current = true;
    const id = ++startId.current;
    setStartError("");
    setStatus("starting");
    try {
      if (!(await sensorsAvailable())) {
        if (id === startId.current) setStatus("unavailable");
        return;
      }
      if (!(await requestPermission())) {
        if (id === startId.current) setStatus("denied");
        return;
      }
      if (id !== startId.current) return;
      count.current = 0; buf.current = [];
      last.current = { t: 0, level: "low" };
      modelState.current = { history: [], dose2: 0, n: 0, sens: 1 };
      pendingWindows.current = [];
      const stopSensors = await startSensors(HZ, (s) => {
        count.current++;
        buf.current.push(s);
        if (buf.current.length >= WINDOW) enqueueWindow(buf.current.splice(0, WINDOW), id);
      });
      if (id !== startId.current) {
        stopSensors();
        return;
      }
      stopRef.current = stopSensors;
      setStatus("monitoring");
      startTimeout.current = setTimeout(() => {
        startTimeout.current = null;
        if (count.current === 0) {
          stop();
          setStatus("unavailable");
        }
      }, 3000);
    } catch (error) {
      if (id === startId.current) {
        setStartError(String(error.message || error));
        setStatus("unavailable");
      }
    } finally {
      if (id === startId.current) starting.current = false;
    }
  }, [enqueueWindow, stop]);

  useEffect(() => () => {
    startId.current++;
    clearTimeout(startTimeout.current);
    stopRef.current?.();
  }, []);

  return {
    status, level, hz: HZ, alert, startError,
    start, stop, dismiss: () => setAlert(null),
  };
}
