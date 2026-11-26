import React, { forwardRef, useImperativeHandle, useRef } from "react";
import MapView, { Polyline, PROVIDER_GOOGLE } from "react-native-maps";
import { COLORS } from "../core/theme";

const RouteMap = forwardRef(function RouteMap({ routes, selected, onSelect }, ref) {
  const map = useRef(null);
  useImperativeHandle(ref, () => ({
    fit(coords, pad) {
      map.current?.fitToCoordinates(coords, { edgePadding: pad, animated: true });
    },
  }));
  const route = routes[selected];

  return (
    <MapView ref={map} style={{ flex: 1 }} provider={PROVIDER_GOOGLE}
      initialRegion={{ latitude: 37.78, longitude: -122.42, latitudeDelta: 0.2, longitudeDelta: 0.2 }}>
      {routes.map((r, i) =>
        i === selected ? null : (
          <Polyline key={`alt${i}`} tappable onPress={() => onSelect(i)}
            coordinates={r.segments.flatMap((s) => s.coords)}
            strokeColor={COLORS.idle} strokeWidth={4} />
        )
      )}
      {route?.segments.map((s, i) => (
        <Polyline key={`s${selected}-${i}`} coordinates={s.coords}
          strokeColor={COLORS[s.level]} strokeWidth={7}
          lineDashPattern={s.level === "high" ? [1, 8] : undefined}
          lineCap={s.level === "high" ? "round" : "butt"} />
      ))}
    </MapView>
  );
});

export default RouteMap;
