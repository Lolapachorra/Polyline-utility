// Types for coordinates and points
export type Coordinates = [number, number];
export type Point = Coordinates;

// Tab types
export type Tab = 'string' | 'array' | 'wkt' | 'map';
export type InputTab = Exclude<Tab, 'map'>;

// WKT (PostGIS) geometry
export type WKTGeometryType = 'Point' | 'LineString' | 'Polygon';

export interface WKTGeometry {
  type: WKTGeometryType;
  points: Point[];
}

// Map view state
export interface MapViewState {
  center: Coordinates;
  zoom: number;
}

// GeoJSON types
export interface GeoJSONPoint {
  type: 'Feature';
  geometry: {
    type: 'Point';
    coordinates: [number, number];
  };
  properties: {
    index: number;
  };
}

export interface GeoJSONLineString {
  type: 'Feature';
  geometry: {
    type: 'LineString';
    coordinates: [number, number][];
  };
  properties: Record<string, never>;
}

// Component props
export interface InteractiveMapProps {
  points: Point[];
  onPointsChange: (points: Point[]) => void;
}

export interface MapViewProps {
  points: Point[];
}

export interface GeometryResultProps {
  points: Point[];
  polyline: string;
  geoJSON: string;
  geoJSONLabel: string;
  geometryType?: WKTGeometryType;
  onSwapLatLng: () => void;
}
