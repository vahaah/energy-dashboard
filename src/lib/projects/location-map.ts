import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { layersFileSchema } from "@/lib/catalogue/layers";
import { parseFeatureCollection, type GeoJsonGeometry } from "@/lib/map/geojson";
import { pipelineMarker } from "@/lib/pipeline/colors";
import { renderStaticMap, type LngLat, type StaticMapTheme } from "@/lib/map/static-map";
import type { NearbyProject } from "@/lib/projects/detail";
import type { ProjectTechnology } from "@/lib/projects/technology";

const THEMES: Record<"light" | "dark", StaticMapTheme> = {
  light: { sea: "#e7eef3", land: "#f7f6f3", coast: "#8e99a3" },
  dark: { sea: "#101820", land: "#1c1e21", coast: "#66717c" },
};

const WIDTH = 640;
const HEIGHT = 320;
/** Wide enough that the DNO coast is in frame. A tighter box is inland fill only. */
const LATITUDE_SPAN = 2.4;

let cachedRings: LngLat[][] | null = null;

function geometryRings(geometry: GeoJsonGeometry): LngLat[][] {
  switch (geometry.type) {
    case "Polygon":
      return geometry.coordinates.map(toLngLatRing);
    case "MultiPolygon":
      return geometry.coordinates.flatMap((polygon) => polygon.map(toLngLatRing));
    default: {
      const neverGeometry: never = geometry;
      throw new Error(`unsupported geometry ${String(neverGeometry)}`);
    }
  }
}

function toLngLatRing(ring: readonly (readonly [number, number])[]): LngLat[] {
  return ring.map((position) => [position[0], position[1]]);
}

export function loadBritainRings(): LngLat[][] {
  if (cachedRings) {
    return cachedRings;
  }
  const layers = layersFileSchema.parse(JSON.parse(readFileSync(resolve("data/catalogue/layers.json"), "utf8")));
  const dno = layers.find((layer) => layer.id === "dno");
  if (!dno) {
    throw new Error("map catalogue is missing the DNO layer");
  }
  const path = new URL(dno.url).pathname;
  const collection = parseFeatureCollection(JSON.parse(readFileSync(resolve(`public${path}`), "utf8")));
  const rings: LngLat[][] = [];
  for (const feature of collection.features) {
    rings.push(...geometryRings(feature.geometry));
  }
  cachedRings = rings;
  return rings;
}

export function resetBritainRingsForTests(): void {
  cachedRings = null;
}

function locationBbox(latitude: number, longitude: number): readonly [number, number, number, number] {
  const latitudeSpan = LATITUDE_SPAN;
  const longitudeSpan = (latitudeSpan * 2) / Math.cos((latitude * Math.PI) / 180);
  return [longitude - longitudeSpan / 2, latitude - latitudeSpan / 2, longitude + longitudeSpan / 2, latitude + latitudeSpan / 2];
}

export function renderProjectLocationMap(input: {
  theme: "light" | "dark";
  latitude: number;
  longitude: number;
  technology: ProjectTechnology;
  nearby: readonly Pick<NearbyProject, "latitude" | "longitude" | "technologyId">[];
  rings?: readonly (readonly LngLat[])[];
}): Uint8Array {
  const bbox = locationBbox(input.latitude, input.longitude);
  const [west, south, east, north] = bbox;
  const subject = pipelineMarker(input.technology);
  const points = [
    ...input.nearby
      .filter(
        (row) => row.longitude >= west && row.longitude <= east && row.latitude >= south && row.latitude <= north,
      )
      .map((row) => {
        const marker = pipelineMarker(row.technologyId);
        return {
          longitude: row.longitude,
          latitude: row.latitude,
          color: marker.color,
          shape: marker.shape,
          radius: 4,
          filled: false,
        };
      }),
    {
      longitude: input.longitude,
      latitude: input.latitude,
      color: subject.color,
      shape: subject.shape,
      radius: 8,
      filled: true,
    },
  ];
  return renderStaticMap({
    bbox,
    width: WIDTH,
    height: HEIGHT,
    padding: 12,
    theme: THEMES[input.theme],
    rings: input.rings ?? loadBritainRings(),
    points,
  }).png;
}
