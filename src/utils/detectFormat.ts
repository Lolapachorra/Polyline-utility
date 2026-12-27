import { InputTab, Point } from '@/types';
import { decodePolyline } from './polyline';

// Inclui MULTI* e afins para que o erro apareça na aba de WKT
const WKT_REGEX =
  /^(?:SRID=\d+;\s*)?(?:MULTI)?(?:POINT|LINESTRING|POLYGON|GEOMETRYCOLLECTION)\s*(?:ZM|Z|M)?\s*(?:\(|EMPTY\b)/i;
// Array JSON com erro de sintaxe, ex: [[1,2],[3,4]
const BROKEN_ARRAY_REGEX = /^\[\s*[[{]\s*["\d.-]/;
const POLYLINE_CHARS_REGEX = /^[?-~]+$/;

/**
 * Descobre a qual aba o texto pertence. Retorna null quando não reconhece.
 */
export function detectInputFormat(input: string): InputTab | null {
  const text = input.trim();

  if (WKT_REGEX.test(text)) return 'wkt';
  if (isJSONArray(text) || BROKEN_ARRAY_REGEX.test(text)) return 'array';
  if (isPolyline(text)) return 'string';

  return null;
}

function isJSONArray(text: string): boolean {
  try {
    return Array.isArray(JSON.parse(text));
  } catch {
    return false;
  }
}

function isPolyline(text: string): boolean {
  if (!POLYLINE_CHARS_REGEX.test(text)) return false;

  // Cada valor termina em um caractere menor que "_"; são dois valores por ponto
  const terminators = [...text].filter((char) => char < '_').length;
  if (terminators % 2 !== 0 || text[text.length - 1] >= '_') return false;

  return decodePolyline(text).every(
    ([lat, lng]: Point) => Math.abs(lat) <= 90 && Math.abs(lng) <= 180
  );
}
