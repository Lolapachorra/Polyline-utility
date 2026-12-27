"use client";

import dynamic from "next/dynamic";
import { useTranslations } from "next-intl";
import { GeometryResultProps } from "@/types";
import { useClipboard } from "@/hooks/useClipboard";
import { toWKT } from "@/utils/wkt";
import { UI_MESSAGES } from "@/constants";
import CodeBlock from "../atoms/CodeBlock";

const MapView = dynamic(() => import("./MapView"), {
  ssr: false,
  loading: () => (
    <div className="w-full h-[500px] rounded-lg bg-slate-100 dark:bg-slate-700 flex items-center justify-center">
      <p className="text-slate-500 dark:text-slate-400">
        {UI_MESSAGES.MAP_LOADING}
      </p>
    </div>
  ),
});

export default function GeometryResult({
  points,
  polyline,
  geoJSON,
  geoJSONLabel,
  geometryType,
  onSwapLatLng,
}: GeometryResultProps) {
  const t = useTranslations();
  const { copyToClipboard } = useClipboard();
  const coordinates = JSON.stringify(points, null, 2);
  const wkt = toWKT(points, geometryType);

  return (
    <div className="space-y-6">
      <div>
        <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
          {t("labels.mapVisualization")}
        </label>
        <MapView points={points} />
        <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
          {points.length} {t("labels.pointsVisualized")}
        </p>
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        <CodeBlock
          label={`${t("labels.polyline")}:`}
          height="h-32"
          onCopy={() => copyToClipboard(polyline)}
        >
          {polyline}
        </CodeBlock>

        <CodeBlock
          label={`${t("tabs.wkt")}:`}
          height="h-32"
          onCopy={() => copyToClipboard(wkt)}
        >
          {wkt}
        </CodeBlock>
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        <CodeBlock
          label={`${t("labels.coordinates")} [lat, lng]:`}
          onCopy={() => copyToClipboard(coordinates)}
          actions={
            <button
              onClick={onSwapLatLng}
              className="text-xs px-2 py-1 bg-orange-500 text-white rounded hover:bg-orange-600 transition-colors"
              title={t("buttons.invertLatLng")}
            >
              ⇄ {t("buttons.invertLatLng")}
            </button>
          }
        >
          {coordinates}
        </CodeBlock>

        <CodeBlock
          label={`${geoJSONLabel}:`}
          onCopy={() => copyToClipboard(geoJSON)}
        >
          {geoJSON}
        </CodeBlock>
      </div>
    </div>
  );
}
