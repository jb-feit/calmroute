import React, { forwardRef, useEffect, useImperativeHandle, useRef, useState } from "react";
import { loadGoogle } from "../web/loadGoogle";
import { COLORS } from "../core/theme";

const ll = (c) => ({ lat: c.latitude, lng: c.longitude });

const RouteMap = forwardRef(function RouteMap({ routes, selected, onSelect }, ref) {
  const el = useRef(null);
  const map = useRef(null);
  const lines = useRef([]);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    loadGoogle().then((g) => {
      if (!active || !el.current) return;
      map.current = new g.maps.Map(el.current, {
        center: { lat: 37.78, lng: -122.42 },
        zoom: 11,
        streetViewControl: false,
        mapTypeControl: false,
      });
      setReady(true);
    }).catch((loadError) => {
      if (active) setError(String(loadError.message || loadError));
    });
    return () => { active = false; };
  }, []);

  useImperativeHandle(ref, () => ({
    fit(coords, pad) {
      if (!map.current) return;
      const b = new window.google.maps.LatLngBounds();
      coords.forEach((c) => b.extend(ll(c)));
      map.current.fitBounds(b, pad);
    },
  }));

  useEffect(() => {
    if (!ready) return;
    const g = window.google;
    lines.current.forEach((l) => l.setMap(null));
    lines.current = [];
    routes.forEach((r, i) => {
      if (i === selected) {
        r.segments.forEach((s) => {
          const high = s.level === "high";
          lines.current.push(new g.maps.Polyline({
            map: map.current,
            path: s.coords.map(ll),
            strokeColor: COLORS[s.level],
            strokeOpacity: high ? 0 : 1, // high risk drawn as dots below
            strokeWeight: 7,
            icons: high
              ? [{ icon: { path: "M 0,-1 0,1", strokeOpacity: 1, strokeColor: COLORS.high, scale: 3.5 },
                   offset: "0", repeat: "10px" }]
              : undefined,
          }));
        });
      } else {
        const line = new g.maps.Polyline({
          map: map.current,
          path: r.segments.flatMap((s) => s.coords).map(ll),
          strokeColor: COLORS.idle,
          strokeWeight: 5,
        });
        line.addListener("click", () => onSelect(i));
        lines.current.push(line);
      }
    });
  }, [ready, routes, selected]);

  return (
    <div ref={el} style={{ width: "100%", height: "100%", minHeight: 300 }}>
      {error ? <div role="alert" style={{ padding: 16, color: "#B3261E" }}>{error}</div> : null}
    </div>
  );
});

export default RouteMap;
