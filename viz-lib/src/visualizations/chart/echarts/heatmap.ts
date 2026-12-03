import { each, find, isFinite as isFiniteNumber, map, max, sortBy, uniq } from "lodash";
import { ChartTheme } from "./theme";
import { createNumberFormatter } from "@/lib/value-format";
import { DEFAULT_HEATMAP_SCALE, HEATMAP_SCALES } from "./utils";
import { escapeHtml } from "./textFormat";

function pickScale(options: any): string[] {
  if (!options.colorScheme) {
    return DEFAULT_HEATMAP_SCALE;
  }
  if (options.colorScheme === "Custom...") {
    return [options.heatMinColor, options.heatMaxColor];
  }
  return HEATMAP_SCALES[options.colorScheme] || DEFAULT_HEATMAP_SCALE;
}

export default function buildHeatmapOption(seriesList: any[], options: any, theme: ChartTheme, settings: any) {
  const series = seriesList[0] || { data: [] };
  const formatNumber = createNumberFormatter(options.numberFormat);

  let xValues = uniq(map(series.data, (v: any) => v.x));
  let yValues = uniq(map(series.data, (v: any) => v.y));
  if (options.sortX) {
    xValues = sortBy(xValues);
  }
  if (options.sortY) {
    yValues = sortBy(yValues);
  }
  if (options.reverseX) {
    xValues.reverse();
  }
  if (options.reverseY) {
    yValues.reverse();
  }

  const zMax = max(map(series.data, (d: any) => d.zVal));
  const cells: any[] = [];
  each(yValues, (y, yIndex) => {
    each(xValues, (x, xIndex) => {
      const datum = find(series.data, { x, y } as any) as any;
      cells.push([xIndex, yIndex, (datum && datum.zVal) || 0]);
    });
  });

  const axisStyle = {
    axisLine: { lineStyle: { color: theme.border } },
    axisTick: { show: false },
    axisLabel: { color: theme.textMuted, fontFamily: theme.fontFamily },
    splitArea: { show: false },
  };

  return {
    option: {
      backgroundColor: "transparent",
      textStyle: { fontFamily: theme.fontFamily, color: theme.text },
      animationDuration: 500,
      grid: { left: 12, right: 76, top: 16, bottom: 12, containLabel: true },
      tooltip: {
        position: "top",
        confine: true,
        backgroundColor: theme.surface,
        borderColor: theme.border,
        textStyle: { color: theme.text, fontFamily: theme.fontFamily, fontSize: 12 },
        formatter: (params: any) => {
          const point = Array.isArray(params) ? params[0] : params;
          if (!point || !Array.isArray(point.value)) {
            return "";
          }
          return `<b>${escapeHtml(xValues[point.value[0]])}</b>, ${escapeHtml(yValues[point.value[1]])}<br/>${escapeHtml(
            formatNumber(point.value[2])
          )}`;
        },
      },
      toolbox: {
        show: !settings.hideToolbar,
        right: 6,
        top: 0,
        iconStyle: { borderColor: theme.textMuted },
        feature: { saveAsImage: { title: "Save as image", pixelRatio: 2, backgroundColor: theme.surface } },
      },
      xAxis: { type: "category", data: map(xValues, String), name: options.xAxis?.title?.text || "", ...axisStyle },
      yAxis: {
        type: "category",
        data: map(yValues, String),
        name: options.yAxis?.[0]?.title?.text || "",
        ...axisStyle,
      },
      visualMap: {
        min: 0,
        max: isFiniteNumber(zMax) && zMax ? zMax : 1,
        calculable: true,
        orient: "vertical",
        right: 0,
        top: "middle",
        itemHeight: 140,
        textStyle: { color: theme.text },
        inRange: { color: pickScale(options) },
      },
      series: [
        {
          type: "heatmap",
          data: cells,
          label: {
            show: !!options.showDataLabels,
            color: "#0a0a0a",
            fontFamily: theme.fontFamily,
            formatter: (params: any) => (Array.isArray(params.value) ? formatNumber(params.value[2]) : ""),
          },
          emphasis: { itemStyle: { borderColor: theme.accent, borderWidth: 2 } },
          itemStyle: { borderColor: theme.surface, borderWidth: 1 },
        },
      ],
    },
    getPointInfo: (params: any) =>
      Array.isArray(params.value) ? { x: xValues[params.value[0]], y: yValues[params.value[1]] } : null,
  };
}
