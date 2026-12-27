import { Point, WKTGeometry, WKTGeometryType } from '@/types';

export type WKTErrorCode = 'invalidWkt' | 'wktHolesNotSupported' | 'wktOutOfRange';

export class WKTError extends Error {
  constructor(public readonly code: WKTErrorCode) {
    super(code);
    this.name = 'WKTError';
  }
}

const GEOMETRY_REGEX =
  /^(?:SRID=\d+;)?\s*(POINT|LINESTRING|POLYGON)\s*(?:ZM|Z|M)?\s*\(([\s\S]*)\)\s*;?$/i;
const NUMBER_REGEX = /^[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/i;

const MIN_POINTS: Record<WKTGeometryType, number> = {
  Point: 1,
  LineString: 2,
  Polygon: 4,
};

/**
 * Interpreta WKT/EWKT do PostGIS (POINT, LINESTRING e POLYGON).
 * WKT usa a ordem "lng lat"; o retorno segue o padrão do app: [lat, lng].
 */
export function parseWKT(input: string): WKTGeometry {
  const match = input.trim().match(GEOMETRY_REGEX);
  if (!match) throw new WKTError('invalidWkt');

  const keyword = match[1].toUpperCase();
  const type: WKTGeometryType =
    keyword === 'POINT' ? 'Point' : keyword === 'POLYGON' ? 'Polygon' : 'LineString';
  let body = match[2].trim();

  if (type === 'Polygon') {
    if (/\)\s*,\s*\(/.test(body)) throw new WKTError('wktHolesNotSupported');
    const ring = body.match(/^\(([^()]*)\)$/);
    if (!ring) throw new WKTError('invalidWkt');
    body = ring[1];
  }

  const points = body.split(',').map(parsePosition);

  if (points.length < MIN_POINTS[type] || (type === 'Point' && points.length !== 1)) {
    throw new WKTError('invalidWkt');
  }

  if (type === 'Polygon' && !isClosed(points)) throw new WKTError('invalidWkt');

  return { type, points };
}

function isClosed(points: Point[]): boolean {
  const first = points[0];
  const last = points[points.length - 1];
  return first[0] === last[0] && first[1] === last[1];
}

function inferGeometryType(points: Point[]): WKTGeometryType {
  if (points.length === 1) return 'Point';
  return points.length >= MIN_POINTS.Polygon && isClosed(points) ? 'Polygon' : 'LineString';
}

/**
 * Converte pontos [lat, lng] para WKT ("lng lat"). Sem o tipo, ele é deduzido:
 * um ponto vira POINT, traçado fechado vira POLYGON e o resto, LINESTRING.
 */
export function toWKT(points: Point[], type?: WKTGeometryType): string {
  if (points.length === 0) return '';

  const geometryType = type ?? inferGeometryType(points);
  const positions = points.map(([lat, lng]) => `${lng} ${lat}`).join(', ');
  const body = geometryType === 'Polygon' ? `(${positions})` : positions;

  return `${geometryType.toUpperCase()} (${body})`;
}

function parsePosition(position: string): Point {
  const values = position.trim().split(/\s+/);
  if (values.length < 2 || values.length > 4 || !values.every((v) => NUMBER_REGEX.test(v))) {
    throw new WKTError('invalidWkt');
  }

  const [lng, lat] = values.map(Number);
  if (Math.abs(lat) > 90 || Math.abs(lng) > 180) throw new WKTError('wktOutOfRange');

  return [lat, lng];
}

/**
 * Converte a geometria para GeoJSON, preservando o tipo original
 */
export function wktGeometryToGeoJSON({ type, points }: WKTGeometry) {
  const positions = points.map(([lat, lng]) => [lng, lat]);

  return {
    type: 'Feature' as const,
    properties: {},
    geometry: {
      type,
      coordinates:
        type === 'Point' ? positions[0] : type === 'Polygon' ? [positions] : positions,
    },
  };
}
