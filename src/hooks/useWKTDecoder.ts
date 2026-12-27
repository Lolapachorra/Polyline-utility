import { useState } from 'react';
import { encodePolyline } from '@/utils/polyline';
import { parseWKT, wktGeometryToGeoJSON, WKTError, WKTErrorCode } from '@/utils/wkt';
import { Point, WKTGeometry } from '@/types';

export function useWKTDecoder() {
  const [wktInput, setWktInput] = useState('');
  const [wktGeometry, setWktGeometry] = useState<WKTGeometry | null>(null);
  const [wktError, setWktError] = useState<WKTErrorCode | null>(null);

  const handleDecodeWKT = (input: string) => {
    setWktInput(input);
    try {
      setWktGeometry(parseWKT(input));
      setWktError(null);
    } catch (error) {
      setWktGeometry(null);
      setWktError(error instanceof WKTError ? error.code : 'invalidWkt');
    }
  };

  const handleClearWKT = () => {
    setWktInput('');
    setWktGeometry(null);
    setWktError(null);
  };

  const handleSwapWKTLatLng = () => {
    if (!wktGeometry) return;
    const swapped = wktGeometry.points.map(([lat, lng]) => [lng, lat] as Point);
    setWktGeometry({ ...wktGeometry, points: swapped });
  };

  return {
    wktInput,
    setWktInput,
    wktGeometry,
    wktPolyline: wktGeometry ? encodePolyline(wktGeometry.points) : '',
    wktGeoJSON: wktGeometry
      ? JSON.stringify(wktGeometryToGeoJSON(wktGeometry), null, 2)
      : '',
    wktError,
    handleDecodeWKT,
    handleClearWKT,
    handleSwapWKTLatLng,
  };
}
