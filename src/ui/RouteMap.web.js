import React, { forwardRef, useEffect, useImperativeHandle, useRef, useState } from "react";
import { loadGoogle } from "../web/loadGoogle";
import { COLORS } from "../core/theme";

const ll = (c) => ({ lat: c.latitude, lng: c.longitude });

const RouteMap = forwardRef(function RouteMap({ routes, selected, onSelect, events = [] }, ref) {
  const el = useRef(null);
  const map = useRef(null);
  const lines = useRef([]);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    loadGoogle().then((g) => {
      map.current = new g.maps.Map(el.current, {
        center: { lat: 37.78, lng: -122.42 },
        zoom: 11,
        streetViewControl: false,
        mapTypeControl: false,
      });
      setReady(true);
    });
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

  const pins = useRef([]);
  useEffect(() => {
    if (!ready) return;
    const g = window.google;
    pins.current.forEach((m) => m.setMap(null));
    pins.current = events.filter((e) => e.position).map((e) => new g.maps.Marker({
      map: map.current, position: ll(e.position), title: "Detected here",
      icon: { path: g.maps.SymbolPath.CIRCLE, scale: 9, fillOpacity: 1, strokeColor: "#fff", strokeWeight: 2,
              fillColor: e.level === "high" ? COLORS.high : COLORS.medium },
    }));
  }, [ready, events]);

  return <div ref={el} style={{ width: "100%", height: "100%", minHeight: 300 }} />;
});

export default RouteMap;
