import { useMemo, useState } from "react";
import { findCandidates } from "./candidates";
import { PRESETS, rankRoutes } from "./riskModel";
import { sensitivityScale } from "./profile";

export function useRoutePlanner(profile) {
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [pool, setPool] = useState([]); // every scored candidate
  const [comfort, setComfortKey] = useState("balanced");
  const [selected, setSelected] = useState(0);
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");

  // Re-ranks instantly when the comfort level changes: no new API calls.
  const routes = useMemo(() => rankRoutes(pool, PRESETS[comfort].lambda * sensitivityScale(profile)), [pool, comfort, profile]);

  const setComfort = (key) => {
    setComfortKey(key);
    setSelected(0);
  };

  async function findRoutes() {
    if (!from.trim() || !to.trim()) return setError("Enter a start and a destination.");
    setLoading(true);
    setError("");
    try {
      setPool(await findCandidates(from, to, { lambda: PRESETS[comfort].lambda, onStatus: setStatus, profile }));
      setSelected(0);
    } catch (e) {
      setError(String(e.message || e));
    } finally {
      setLoading(false);
      setStatus("");
    }
  }

  return {
    from, setFrom, to, setTo, routes, selected, setSelected,
    comfort, setComfort, loading, status, error, findRoutes,
  };
}
