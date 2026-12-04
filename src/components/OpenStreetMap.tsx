"use client";

import { useEffect, useRef, useState } from "react";
import L from "leaflet";
import "leaflet.markercluster";
import type { Geometry } from "geojson";
import type { Coordinates, Shape } from "@/lib/eco-model";
import type { City } from "@/lib/eco-cities";
import { translateShape } from "@/lib/eco-geometry";
import altaiBoundary from "@/data/altai-krai.geojson.json";

type MarkerKind = "report" | "unit" | "event" | "monitoring" | "selection" | "vertex" | "cleanup";
export type MapPoint = { id: string; coordinates: Coordinates; onClick?: () => void; kind?: MarkerKind; label?: string };
export type MapArea = { id: string; polygons: Shape; onClick?: () => void; onMove?: (shape: Shape) => void; outline?: boolean; label: string };
export type MapController = { focus: (coordinates: Coordinates) => void };

type Props = {
  points?: MapPoint[];
  areas?: MapArea[];
  region?: boolean;
  city?: City;
  preview?: boolean;
  fitContent?: boolean | "initial";
  selectable?: boolean;
  selectedCoordinates?: Coordinates | null;
  onSelect?: (coordinates: Coordinates) => void;
  onReady?: (controller: MapController) => void;
  className?: string;
};

const emptyPoints: MapPoint[] = [];
const emptyAreas: MapArea[] = [];
const barnaul: L.LatLngTuple = [53.3474, 83.7788];
const osmTiles = process.env.NEXT_PUBLIC_OSM_TILE_URL || "https://tile.openstreetmap.org/{z}/{x}/{y}.png";
const tileAttribution = '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>';
const latLng = ([longitude, latitude]: Coordinates): L.LatLngTuple => [latitude, longitude];
const coordinates = ({ lat, lng }: L.LatLng): Coordinates => [lng, lat];
const polygonLatLngs = (shape: Shape) => shape.map((part) => part.map((ring) => ring.map(latLng)));
const regionShape = altaiBoundary as Geometry;
const regionBounds = L.geoJSON(regionShape).getBounds();
const markerGlyph: Record<MarkerKind, string> = { report: "●", unit: "●", event: "★", monitoring: "■", selection: "●", vertex: "●", cleanup: "✓" };

const markerIcon = (kind: MarkerKind) => L.divIcon({
  className: `osm-pin osm-pin--${kind}`,
  html: `<span aria-hidden="true">${markerGlyph[kind]}</span>`,
  iconSize: kind === "vertex" ? [16, 16] : [30, 30],
});

function fitRegion(map: L.Map) {
  map.fitBounds(regionBounds, { padding: [14, 14], animate: false });
}

function fitCity(map: L.Map, city: City) {
  const bounds = L.latLngBounds(city.bounds.map(latLng));
  map.setMinZoom(3);
  map.fitBounds(bounds, { padding: [12, 12], animate: false });
  map.setMinZoom(map.getZoom());
  map.setMaxBounds(bounds.pad(.15));
}

function fitFeatures(map: L.Map, areas: MapArea[], points: MapPoint[]) {
  const bounds = L.latLngBounds([]);
  for (const area of areas) for (const point of area.polygons.flat(2)) bounds.extend(latLng(point));
  for (const point of points) bounds.extend(latLng(point.coordinates));
  if (!bounds.isValid()) return false;
  map.fitBounds(bounds, { padding: [28, 28], maxZoom: 14, animate: false });
  return true;
}

function addZoneHandle(layer: L.LayerGroup, polygon: L.Polygon, area: MapArea) {
  const origin = polygon.getBounds().getCenter();
  const marker = L.marker(origin, {
    icon: L.divIcon({ className: "osm-zone-handle", html: '<span aria-hidden="true">✥</span>', iconSize: [36, 36] }),
    keyboard: true, draggable: true, autoPan: true, title: "Перетащите, чтобы переместить зону",
  }).addTo(layer);

  const shapeAt = ({ lng, lat }: L.LatLng) => translateShape(area.polygons, [lng - origin.lng, lat - origin.lat]);
  marker.on("drag", () => polygon.setLatLngs(polygonLatLngs(shapeAt(marker.getLatLng()))));
  marker.on("dragend", () => {
    const position = marker.getLatLng();
    if (!position.equals(origin)) area.onMove?.(shapeAt(position));
  });
  return marker.getElement();
}

export default function OpenStreetMap({
  points = emptyPoints, areas = emptyAreas, region = false, city, preview = false, fitContent = false, selectable = false,
  selectedCoordinates, onSelect, onReady, className = "",
}: Props) {
  const root = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map>(null);
  const fittedMap = useRef<L.Map | null>(null);
  const [tileError, setTileError] = useState(false);

  useEffect(() => {
    if (!root.current) return;
    const map = L.map(root.current, { zoomSnap: 0.25, scrollWheelZoom: !preview, maxBoundsViscosity: city ? 1 : 0 });
    mapRef.current = map;
    map.zoomControl.getContainer()?.querySelector(".leaflet-control-zoom-in")?.setAttribute("aria-label", "Приблизить");
    map.zoomControl.getContainer()?.querySelector(".leaflet-control-zoom-out")?.setAttribute("aria-label", "Отдалить");
    map.attributionControl.setPrefix(false);

    let hasTiles = false;
    const tiles = L.tileLayer(osmTiles, { attribution: tileAttribution, maxZoom: 19, minZoom: 3, noWrap: true });
    tiles.on("tileload", () => { hasTiles = true; setTileError(false); });
    tiles.on("tileerror", () => { if (!hasTiles) setTileError(true); });
    tiles.addTo(map);

    if (city) {
      fitCity(map, city);
    } else if (region) {
      L.geoJSON(regionShape, {
        interactive: false,
        style: { color: "#245d4a", weight: 3, fillColor: "#69a96c", fillOpacity: 0.1 },
      }).addTo(map);
      fitRegion(map);
    } else {
      map.setView(barnaul, 12);
    }

    const observer = new ResizeObserver(() => {
      const showingRegion = region && map.getBounds().contains(regionBounds);
      const zoom = map.getZoom();
      map.invalidateSize();
      if (city && zoom === map.getMinZoom()) fitCity(map, city);
      else if (showingRegion) fitRegion(map);
    });
    observer.observe(root.current);
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    onReady?.({ focus: (point) => map.setView(latLng(point), 17, { animate: !reducedMotion }) });
    return () => {
      observer.disconnect();
      map.remove();
      mapRef.current = null;
    };
  }, [city, onReady, preview, region]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    const layer = L.layerGroup().addTo(map);
    for (const area of areas) {
      const polygon = L.polygon(polygonLatLngs(area.polygons), {
        color: area.onMove ? "#245d4a" : area.outline ? "#548264" : "#386a40", weight: area.outline ? 1 : area.onMove ? 3 : 2,
        fillColor: "#72b950", fillOpacity: area.outline ? 0.04 : 0.28, interactive: !!area.onClick,
      }).addTo(layer);
      if (area.onMove) {
        const handle = addZoneHandle(layer, polygon, area);
        handle?.setAttribute("aria-label", "Перетащите, чтобы переместить зону");
      }
      if (area.onClick) {
        polygon.on("click", area.onClick);
        const label = document.createElement("span");
        label.textContent = area.label;
        polygon.bindTooltip(label, { sticky: true });
      }
    }
    const markers = points.map((point) => {
      const label = point.label ?? "Отметка на карте";
      const marker = L.marker(latLng(point.coordinates), {
        icon: markerIcon(point.kind ?? "report"), title: label, alt: label,
        interactive: !!point.onClick, keyboard: !!point.onClick,
      });
      if (point.onClick) marker.on("click", point.onClick);
      return marker;
    });
    if ((region || city) && markers.length >= 40) {
      const cluster = L.markerClusterGroup({ showCoverageOnHover: false });
      cluster.addLayers(markers);
      layer.addLayer(cluster);
    } else {
      for (const marker of markers) layer.addLayer(marker);
    }
    if (fitContent && (fitContent !== "initial" || fittedMap.current !== map)) {
      if (fitFeatures(map, areas, points)) fittedMap.current = map;
    }
    return () => { layer.remove(); };
  }, [areas, city, fitContent, onReady, points, preview, region]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !selectable || !onSelect) return;
    const choose = (event: L.LeafletMouseEvent) => onSelect(coordinates(event.latlng));
    map.on("click", choose);
    const marker = selectedCoordinates ? L.marker(latLng(selectedCoordinates), {
      icon: markerIcon("selection"), draggable: true, title: "Выбранная точка", alt: "Выбранная точка",
    }).addTo(map) : undefined;
    marker?.on("dragend", () => onSelect(coordinates(marker.getLatLng())));
    return () => {
      map.off("click", choose);
      marker?.remove();
    };
  }, [city, onReady, onSelect, preview, region, selectable, selectedCoordinates]);

  return <div className={`osm-map ${className}`}>
    <div className="osm-map-surface" ref={root} aria-label={city ? "Карта: " + city.title : region ? "Карта Алтайского края" : "Карта Барнаула"} />
    {(city || region) && !preview && <button className="osm-map-reset" type="button" onClick={() => {
      if (!mapRef.current) return;
      if (city) fitCity(mapRef.current, city);
      else if (fitContent === "initial" && areas.length) fitFeatures(mapRef.current, areas, points);
      else fitRegion(mapRef.current);
    }}>{city ? "Весь город" : fitContent === "initial" && areas.length ? "К зоне" : "Весь край"}</button>}
    {tileError && <p className="osm-map-message" role="status">Подложка временно недоступна. Попробуйте обновить страницу.</p>}
  </div>;
}
