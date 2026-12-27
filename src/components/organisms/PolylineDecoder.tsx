"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import { InputTab, Tab } from "@/types";
import { usePolylineDecoder } from "@/hooks/usePolylineDecoder";
import { usePolylineEncoder } from "@/hooks/usePolylineEncoder";
import { useWKTDecoder } from "@/hooks/useWKTDecoder";
import { useInteractiveMap } from "@/hooks/useInteractiveMap";
import { useClipboard } from "@/hooks/useClipboard";
import { encodePolyline, toGeoJSONPoints, toGeoJSONLineString } from "@/utils/polyline";
import { toWKT } from "@/utils/wkt";
import { detectInputFormat } from "@/utils/detectFormat";
import { UI_MESSAGES, PLACEHOLDERS } from "@/constants";
import TabButton from "../molecules/TabButton";
import Button from "../atoms/Button";
import TextArea from "../atoms/TextArea";
import CodeBlock from "../atoms/CodeBlock";
import InfoBox from "../atoms/InfoBox";
import GeometryResult from "./GeometryResult";
import MapControls from "../molecules/MapControls";
import { useTranslations } from "next-intl";

const InteractiveMap = dynamic(() => import("./InteractiveMap"), {
  ssr: false,
  loading: () => (
    <div className="w-full h-[500px] rounded-lg bg-slate-100 dark:bg-slate-700 flex items-center justify-center">
      <p className="text-slate-500 dark:text-slate-400">
        {UI_MESSAGES.MAP_LOADING}
      </p>
    </div>
  ),
});

export default function PolylineDecoder() {
  const [activeTab, setActiveTab] = useState<Tab>("string");
  const { copyToClipboard } = useClipboard();
  const t = useTranslations();
  // String → Pontos
  const {
    encodedString,
    setEncodedString,
    decodedPoints,
    error,
    handleDecode,
    handleClear,
    handleSwapLatLng,
    handleUnescapeString,
  } = usePolylineDecoder();

  // Array → Polyline
  const {
    arrayInput,
    setArrayInput,
    arrayPoints,
    encodedPolyline,
    arrayError,
    handleEncodeArray,
    handleClearArray,
    handleSwapArrayLatLng,
  } = usePolylineEncoder();

  // WKT (PostGIS) → Pontos
  const {
    wktInput,
    setWktInput,
    wktGeometry,
    wktPolyline,
    wktGeoJSON,
    wktError,
    handleDecodeWKT,
    handleClearWKT,
    handleSwapWKTLatLng,
  } = useWKTDecoder();

  // Mapa Interativo
  const {
    mapPoints,
    mapEncodedPolyline,
    handleMapPointsChange,
    handleClearMapPoints,
    handleClosePolygon,
  } = useInteractiveMap();

  // Detecta o formato do texto, leva para a aba correspondente e decodifica
  const handleSmartDecode = (rawInput: string, currentTab: InputTab) => {
    const input = rawInput.trim();
    const targetTab = detectInputFormat(input) ?? currentTab;
    const decode = {
      string: handleDecode,
      array: handleEncodeArray,
      wkt: handleDecodeWKT,
    };
    const clear = {
      string: handleClear,
      array: handleClearArray,
      wkt: handleClearWKT,
    };

    if (targetTab !== currentTab) {
      clear[currentTab]();
      setActiveTab(targetTab);
    }
    decode[targetTab](input);
  };

  const mapWKT = toWKT(mapPoints);

  const geoJSONPoints = toGeoJSONPoints(decodedPoints);
  const geoJSONString = JSON.stringify(
    { type: "FeatureCollection", features: geoJSONPoints },
    null,
    2
  );

  const geoJSONLineString = toGeoJSONLineString(arrayPoints);
  const lineStringJSON = JSON.stringify(geoJSONLineString, null, 2);

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 dark:from-slate-900 dark:to-slate-800 p-4 sm:p-8">
      <div className="max-w-7xl mx-auto">
        <header className="mb-8 text-center">
          <h1 className="text-4xl font-bold text-slate-900 dark:text-white mb-2">
            {t('app.title')}
          </h1>
          <p className="text-slate-600 dark:text-slate-400">
            {t('app.subtitle')}
          </p>
        </header>

        <div className="bg-white dark:bg-slate-800 rounded-lg shadow-lg overflow-hidden">
          <div className="flex border-b border-slate-200 dark:border-slate-700">
            <TabButton
              active={activeTab === "string"}
              onClick={() => setActiveTab("string")}
            >
              {t('tabs.stringToPoints')}
            </TabButton>
            <TabButton
              active={activeTab === "array"}
              onClick={() => setActiveTab("array")}
            >
              {t('tabs.arrayToPolyline')}
            </TabButton>
            <TabButton
              active={activeTab === "wkt"}
              onClick={() => setActiveTab("wkt")}
            >
              {t('tabs.wkt')}
            </TabButton>
            <TabButton
              active={activeTab === "map"}
              onClick={() => setActiveTab("map")}
            >
              {t('tabs.interactiveMap')}
            </TabButton>
          </div>

          <div className="p-6">
            {activeTab === "string" && (
              <div className="space-y-6">
                <TextArea
                  label={t('labels.polylineInput')}
                  value={encodedString}
                  onChange={(e) => setEncodedString(e.target.value)}
                  placeholder={PLACEHOLDERS.POLYLINE_STRING}
                  className="h-32"
                  error={error}
                />

                <div className="flex gap-3 flex-wrap">
                  <Button
                    onClick={() => handleSmartDecode(encodedString, "string")}
                    disabled={!encodedString.trim()}
                  >
                    {t('buttons.decode')}
                  </Button>
                  <Button
                    variant="purple"
                    onClick={handleUnescapeString}
                    disabled={!encodedString}
                    title="Remove escapes de JSON (\\, \\u003d, etc.)"
                  >
                    {t('buttons.removeEscapes')}
                  </Button>
                  <Button variant="secondary" onClick={handleClear}>
                    {t('buttons.clear')}
                  </Button>
                </div>

                {decodedPoints.length > 0 && (
                  <GeometryResult
                    points={decodedPoints}
                    polyline={encodePolyline(decodedPoints)}
                    geoJSON={geoJSONString}
                    geoJSONLabel="GeoJSON Points"
                    onSwapLatLng={handleSwapLatLng}
                  />
                )}
              </div>
            )}

            {activeTab === "array" && (
              <div className="space-y-6">
                <TextArea
                  label={t('labels.arrayInput')}
                  value={arrayInput}
                  onChange={(e) => setArrayInput(e.target.value)}
                  placeholder={PLACEHOLDERS.ARRAY_INPUT}
                  className="h-32"
                  error={arrayError}
                />

                <div className="flex gap-3 flex-wrap">
                  <Button
                    onClick={() => handleSmartDecode(arrayInput, "array")}
                    disabled={!arrayInput.trim()}
                  >
                    {t('buttons.encode')}
                  </Button>
                  <Button variant="secondary" onClick={handleClearArray}>
                    {t('buttons.clear')}
                  </Button>
                </div>

                {arrayPoints.length > 0 && (
                  <GeometryResult
                    points={arrayPoints}
                    polyline={encodedPolyline}
                    geoJSON={lineStringJSON}
                    geoJSONLabel="GeoJSON LineString"
                    onSwapLatLng={handleSwapArrayLatLng}
                  />
                )}
              </div>
            )}

            {activeTab === "wkt" && (
              <div className="space-y-6">
                <TextArea
                  label={t('labels.wktInput')}
                  value={wktInput}
                  onChange={(e) => setWktInput(e.target.value)}
                  placeholder={PLACEHOLDERS.WKT_INPUT}
                  className="h-32"
                  error={wktError ? t(`messages.${wktError}`) : undefined}
                />

                <div className="flex gap-3 flex-wrap">
                  <Button
                    onClick={() => handleSmartDecode(wktInput, "wkt")}
                    disabled={!wktInput.trim()}
                  >
                    {t('buttons.decode')}
                  </Button>
                  <Button variant="secondary" onClick={handleClearWKT}>
                    {t('buttons.clear')}
                  </Button>
                </div>

                {wktGeometry && (
                  <GeometryResult
                    points={wktGeometry.points}
                    polyline={wktPolyline}
                    geoJSON={wktGeoJSON}
                    geoJSONLabel={`GeoJSON ${wktGeometry.type}`}
                    geometryType={wktGeometry.type}
                    onSwapLatLng={handleSwapWKTLatLng}
                  />
                )}
              </div>
            )}

            {activeTab === "map" && (
              <div className="space-y-6">
                <InfoBox>
                  <strong>💡 {t('labels.howToUse')}</strong> {t('labels.mapInstructions')}
                </InfoBox>

                <div>
                  <MapControls
                    pointsCount={mapPoints.length}
                    onClose={handleClosePolygon}
                    onClear={handleClearMapPoints}
                  />
                  <InteractiveMap
                    points={mapPoints}
                    onPointsChange={handleMapPointsChange}
                  />
                  <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                    {mapPoints.length} {t('labels.pointsAdded')}
                  </p>
                </div>

                {mapPoints.length > 0 && (
                  <div className="grid md:grid-cols-2 gap-6">
                    <CodeBlock
                      label={`${t('labels.coordinates')} [lat, lng]:`}
                      height="h-64"
                      onCopy={() =>
                        copyToClipboard(JSON.stringify(mapPoints, null, 2))
                      }
                    >
                      {JSON.stringify(mapPoints, null, 2)}
                    </CodeBlock>

                    <CodeBlock
                      label={`${t('labels.polyline')} ${t('buttons.encode')}:`}
                      height="h-64"
                      onCopy={() => copyToClipboard(mapEncodedPolyline)}
                    >
                      {mapEncodedPolyline}
                    </CodeBlock>

                    <div className="md:col-span-2">
                      <CodeBlock
                        label={`${t('tabs.wkt')}:`}
                        height="h-32"
                        onCopy={() => copyToClipboard(mapWKT)}
                      >
                        {mapWKT}
                      </CodeBlock>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        <footer className="mt-8 text-center text-sm text-slate-600 dark:text-slate-400">
          <p>
            {t('footer.developedWith')}
          </p>
        </footer>
      </div>
    </div>
  );
}
