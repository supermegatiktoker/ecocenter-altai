import type { Coordinates, Shape } from "./eco-model";

export function coordinates(value: unknown): Coordinates {
  if (!Array.isArray(value) || value.length !== 2 || !value.every(Number.isFinite) ||
      Math.abs(value[0]) > 180 || Math.abs(value[1]) > 90) throw new Error("Укажите долготу и широту в допустимых пределах.");
  return [value[0], value[1]];
}

export function translateShape(shape: Shape, [longitude, latitude]: Coordinates): Shape {
  const round = (value: number) => Number(value.toFixed(7));
  return shape.map((polygon) => polygon.map((ring) => ring.map(([x, y]) =>
    [round(x + longitude), round(y + latitude)])));
}

type Ring = Coordinates[];
const orientation = ([ax, ay]: Coordinates, [bx, by]: Coordinates, [cx, cy]: Coordinates) =>
  (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);
const edges = (ring: Ring) => ring.slice(1).map((point, index) => [ring[index], point] as const);
const same = ([ax, ay]: Coordinates, [bx, by]: Coordinates) => ax === bx && ay === by;
const onSegment = (a: Coordinates, b: Coordinates, p: Coordinates) =>
  orientation(a, b, p) === 0 && p.every((v, i) => v >= Math.min(a[i], b[i]) && v <= Math.max(a[i], b[i]));
function crosses([a, b]: readonly [Coordinates, Coordinates], [c, d]: readonly [Coordinates, Coordinates]) {
  return orientation(a, b, c) * orientation(a, b, d) < 0 && orientation(c, d, a) * orientation(c, d, b) < 0;
}
function inside([x, y]: Coordinates, ring: Ring) {
  if (edges(ring).some(([a, b]) => onSegment(a, b, [x, y]))) return false;
  return edges(ring).reduce((hit, [[ax, ay], [bx, by]]) =>
    (ay > y) !== (by > y) && x < (bx - ax) * (y - ay) / (by - ay) + ax ? !hit : hit, false);
}

export function parseShape(raw: string): Shape {
  let input;
  try { input = JSON.parse(raw); } catch { throw new Error("Границы должны быть корректным GeoJSON."); }
  const geometry = input?.type === "Feature" ? input.geometry : input;
  const polygons = geometry?.type === "Polygon" ? [geometry.coordinates] : geometry?.type === "MultiPolygon" ? geometry.coordinates : null;
  let points = 0;
  if (!Array.isArray(polygons) || !polygons.length) throw new Error("Поддерживаются GeoJSON Polygon и MultiPolygon.");
  return polygons.map((polygon) => {
    if (!Array.isArray(polygon) || !polygon.length) throw new Error("У полигона должен быть внешний контур.");
    return polygon.map((rawRing) => {
      if (!Array.isArray(rawRing) || rawRing.length < 4 || (points += rawRing.length) > 16000) throw new Error("Проверьте замыкание и размер контура.");
      const ring: Ring = rawRing.map(coordinates);
      const segments = edges(ring);
      const intersectsItself = segments.some((edge, index) => {
        return segments.slice(index + 2).some((other, offset) => {
          if (index === 0 && offset === segments.length - 3) return false;
          return crosses(edge, other) || other.some((point) => onSegment(...edge, point)) ||
            edge.some((point) => onSegment(...other, point));
        });
      });
      const area = segments.reduce((sum, [[ax, ay], [bx, by]]) => sum + ax * by - bx * ay, 0);
      if (!same(ring[0], ring[ring.length - 1]) || segments.some(([a, b]) => same(a, b)) || area === 0 || intersectsItself) {
        throw new Error("Контур должен быть замкнутым, иметь площадь и не пересекать себя.");
      }
      return ring;
    });
  });
}

export function overlaps(first: Shape, second: Shape) {
  const within = (p: Coordinates, polygon: Ring[]) => inside(p, polygon[0]) && !polygon.slice(1).some((ring) => inside(p, ring));
  const probes = (ring: Ring) => [...ring, ...edges(ring).map(([[ax, ay], [bx, by]]) => [(ax + bx) / 2, (ay + by) / 2] as Coordinates)];
  return first.some((p) => second.some((q) =>
    probes(p[0]).some((point) => within(point, q)) || probes(q[0]).some((point) => within(point, p)) ||
    p.some((ring) => q.some((other) => edges(ring).some((edge) => edges(other).some((alternate) => crosses(edge, alternate))))) ||
    (p[0].length === q[0].length && p[0].every((point) => q[0].some((other) => same(point, other))))));
}

