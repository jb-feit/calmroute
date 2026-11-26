import { useMemo, useRef, useState } from "react";
import { findCandidates } from "./candidates";
import { PRESETS, rankRoutes } from "./riskModel";

export function useRoutePlanner() {
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [pool, setPool] = useState([]); // every scored candidate
  const [comfort, setComfortKey] = useState("balanced");
  const [selected, setSelected] = useState(0);
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const inFlight = useRef(false);

  // Re-ranks instantly when the comfort level changes: no new API calls.
  const routes = useMemo(() => rankRoutes(pool, PRESETS[comfort].lambda), [pool, comfort]);

  const setComfort = (key) => {
    setComfortKey(key);
    setSelected(0);
  };

  async function findRoutes() {
    if (inFlight.current) return;
    if (!from.trim() || !to.trim()) return setError("Enter a start and a destination.");
    inFlight.current = true;
    setLoading(true);
    setError("");
    try {
      const candidates = await findCandidates(from, to, { onStatus: setStatus });
      setPool(candidates);
      setSelected(0);
      if (!candidates.length) setError("No routes were found for that trip.");
    } catch (e) {
      setError(String(e.message || e));
    } finally {
      inFlight.current = false;
      setLoading(false);
      setStatus("");
    }
  }

  return {
    from, setFrom, to, setTo, routes, selected, setSelected,
    comfort, setComfort, loading, status, error, findRoutes,
  };
}
