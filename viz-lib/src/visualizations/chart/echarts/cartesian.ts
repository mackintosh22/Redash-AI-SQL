import { each, extend, includes, isNil, map, sortBy, uniq } from "lodash";
import moment from "moment";
import { format as d3Format } from "d3";
import { ChartTheme } from "./theme";
import { cleanNumber, getSeriesAxisIndex, getSeriesColor, normalizeValue, quantile } from "./utils";
import { createPointTextFormatter, escapeHtml, formatXHeader } from "./textFormat";

const LARGE_DATA_POINTS = 3000;

type XKind = "category" | "value" | "time" | "log";

// Decides how the x axis behaves when the user left the type on "Auto".
function detectXKind(options: any, seriesList: any[]): XKind {
  if (options.globalSeriesType === "box") {
    return "category";
  }
  switch (options.xAxis.type) {
    case "category":
      return "category";
    case "datetime":
      return "time";
    case "linear":
      return "value";
    case "logarithmic":
      return "log";
    default:
      break;
  }

  const values: any[] = [];
  each(seriesList, (series) => each(series.data, (row: any) => values.push(row.x)));
  const sample = values.slice(0, 200);
  if (sample.length > 0 && sample.every((v) => cleanNumber(v) !== undefined && typeof v === "number")) {
    return "value";
  }
  const isoDate = /^\d{4}-\d{2}-\d{2}([T ]\d{2}:\d{2}(:\d{2})?)?/;
  if (sample.length > 0 && sample.every((v) => v instanceof Date || (typeof v === "string" && isoDate.test(v)))) {
    return "time";
  }
  return "category";
}

function toAxisValue(rawX: any, kind: XKind, options: any) {
  if (kind === "time") {
    const parsed = moment.utc(rawX);
    return parsed.isValid() ? parsed.valueOf() : null;
  }
  if (kind === "value" || kind === "log") {
    const numeric = cleanNumber(rawX);
    return numeric === undefined ? null : numeric;
  }
  return String(normalizeValue(rawX, options.xAxis.type, options.dateTimeFormat));
}

function createTickFormatter(tickFormat: string | undefined, isPercent: boolean) {
  if (tickFormat) {
    try {
      const formatter = d3Format(tickFormat);
      return (value: any) => (typeof value === "number" ? formatter(value) : value);
    } catch (error) {
      // an invalid pattern falls back to the default labels below
    }
  }
  return isPercent ? (value: any) => `${value}%` : undefined;
}

function axisTitle(axis: any) {
  if (!axis || !axis.title) {
    return "";
  }
  return typeof axis.title === "object" ? axis.title.text || "" : axis.title;
}

function buildAxisStyle(theme: ChartTheme) {
  return {
    axisLine: { lineStyle: { color: theme.border } },
    axisTick: { lineStyle: { color: theme.border } },
    axisLabel: { color: theme.textMuted, fontFamily: theme.fontFamily, hideOverlap: true },
    nameTextStyle: { color: theme.text, fontFamily: theme.fontFamily },
    splitLine: { lineStyle: { color: theme.border, type: "dashed" as const, opacity: 0.7 } },
  };
}

function buildValueAxis(axisOptions: any, theme: ChartTheme, isPercent: boolean, opposite: boolean) {
  const type = axisOptions.type === "logarithmic" ? "log" : axisOptions.type === "datetime" ? "time" : "value";
  const style = buildAxisStyle(theme);
  const tickFormatter = createTickFormatter(axisOptions.tickFormat, isPercent);
  const axis: any = {
    type,
    name: axisTitle(axisOptions),
    nameGap: 28,
    position: opposite ? "right" : "left",
    ...style,
    splitLine: opposite ? { show: false } : style.splitLine,
    axisLabel: { ...style.axisLabel, ...(tickFormatter ? { formatter: tickFormatter } : {}) },
  };
  if (!isNil(axisOptions.rangeMin)) {
    axis.min = axisOptions.rangeMin;
  }
  if (!isNil(axisOptions.rangeMax)) {
    axis.max = axisOptions.rangeMax;
  }
  return axis;
}

function buildCategoryOrTimeAxis(kind: XKind, categories: string[], options: any, theme: ChartTheme) {
  const style = buildAxisStyle(theme);
  const showLabels = options.xAxis.labels ? options.xAxis.labels.enabled !== false : true;
  const tickFormatter = createTickFormatter(options.xAxis.tickFormat, false);
  const axis: any = {
    type: kind === "category" ? "category" : kind,
    name: axisTitle(options.xAxis),
    nameLocation: "middle",
    nameGap: 36,
    inverse: !!options.reverseX,
    ...style,
    splitLine: { show: false },
    axisLabel: {
      ...style.axisLabel,
      show: showLabels,
      ...(tickFormatter && kind !== "category" ? { formatter: tickFormatter } : {}),
    },
  };
  if (kind === "category") {
    axis.data = categories;
    axis.axisTick = { ...style.axisTick, alignWithLabel: true };
  }
  return axis;
}

export interface BuildResult {
  option: any;
  getPointInfo: (params: any) => any;
}

export default function buildCartesianOption(
  seriesList: any[],
  options: any,
  theme: ChartTheme,
  settings: { isMobile: boolean; hideToolbar: boolean }
): BuildResult {
  const kind = detectXKind(options, seriesList);
  const numSeries = seriesList.length;
  const swapped = !!options.swappedAxes;
  const percentValues = !!options.series.percentValues;
  const stacked = !!options.series.stacking;
  const formatPoint = createPointTextFormatter(options);

  // ---- 1. collect clean points for every series -------------------------------
  const prepared: any[] = [];
  const categorySet: string[] = [];
  let totalPoints = 0;

  each(seriesList, (series, index) => {
    const seriesOptions: any = extend({ type: options.globalSeriesType, yAxis: 0 }, options.seriesOptions[series.name]);
    const color = getSeriesColor(options, seriesOptions, index, numSeries);
    const axisIndex = getSeriesAxisIndex(series, options);
    const yAxisType = options.yAxis[axisIndex].type;
    const rows = options.sortX
      ? sortBy(series.data, (d: any) => {
          const v = toAxisValue(d.x, kind, options);
          return v === null ? Infinity : v;
        })
      : series.data;

    const isScatterLike = includes(["bubble", "scatter"], seriesOptions.type);
    const cleanY = (value: any) => {
      const cleaned = isScatterLike ? normalizeValue(value, yAxisType) : cleanNumber(value);
      const numeric = isScatterLike ? cleanNumber(cleaned) : (cleaned as number | undefined);
      return options.missingValuesAsZero && isNil(numeric) ? 0.0 : numeric;
    };

    const points: any[] = [];
    const indexByX = new Map<any, any>();
    const mergeable = includes(["column", "line", "area"], seriesOptions.type);

    each(rows, (row: any) => {
      const x = toAxisValue(row.x, kind, options);
      if (x === null) {
        return;
      }
      const y = cleanY(row.y);
      const yError = cleanNumber(row.yError);
      const size = cleanNumber(row.size);

      if (mergeable) {
        const existing = indexByX.get(x);
        if (existing) {
          if (!isNil(y)) {
            existing.y = (isNil(existing.y) ? 0.0 : existing.y) + y;
          }
          return;
        }
      }
      const point = { x, y, yError, size, yPercent: 0, row };
      indexByX.set(x, point);
      points.push(point);
      if (kind === "category") {
        categorySet.push(x as string);
      }
    });

    totalPoints += points.length;
    prepared.push({ series, seriesOptions, color, axisIndex, points });
  });

  let categories: string[] = [];
  if (kind === "category") {
    categories = uniq(categorySet);
    if (options.sortX) {
      categories = categories.slice().sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));
    }
  }

  // ---- 2. percent stacking: share of the total for every x ----------------------
  if (percentValues) {
    const totals = new Map<any, number>();
    each(prepared, (item) => {
      if (item.axisIndex === 0) {
        each(item.points, (p) => totals.set(p.x, (totals.get(p.x) || 0) + Math.abs(p.y || 0)));
      }
    });
    each(prepared, (item) => {
      each(item.points, (p) => {
        const total = totals.get(p.x) || 0;
        p.yPercent = total ? ((p.y || 0) / total) * 100 : 0;
      });
    });
  }

  // ---- 3. build the ECharts series -----------------------------------------------
  const metaBySeries: any[][] = [];
  const echartsSeries: any[] = [];
  const legendNames: string[] = [];
  const isLarge = totalPoints > LARGE_DATA_POINTS;

  each(prepared, (item, seriesIndex) => {
    const { series, seriesOptions, color, axisIndex, points } = item;
    const displayName = seriesOptions.name || series.name;
    const type = seriesOptions.type;
    legendNames.push(displayName);

    const pair = (x: any, y: any) => (swapped ? [y, x] : [x, y]);
    const valueOf = (p: any) => (percentValues ? p.yPercent : p.y);

    const base: any = {
      name: displayName,
      color,
      xAxisIndex: 0,
      yAxisIndex: axisIndex,
      emphasis: { focus: "series" },
      itemStyle: { color },
    };

    const labelConfig = options.showDataLabels
      ? {
          show: true,
          color: theme.text,
          fontFamily: theme.fontFamily,
          formatter: (params: any) => {
            const meta = metaBySeries[seriesIndex] && metaBySeries[seriesIndex][params.dataIndex];
            return meta ? formatPoint(displayName, meta, type) : "";
          },
        }
      : { show: false };

    if (type === "box") {
      const grouped = new Map<string, number[]>();
      each(points, (p: any) => {
        const key = String(p.x);
        const list = grouped.get(key) || [];
        const numeric = cleanNumber(p.y);
        if (numeric !== undefined) {
          list.push(numeric);
        }
        grouped.set(key, list);
      });
      const boxData: any[] = [];
      const outliers: any[] = [];
      each(categories, (category, categoryIndex) => {
        const values = (grouped.get(category) || []).slice().sort((a, b) => a - b);
        if (values.length === 0) {
          boxData.push([categoryIndex, "-", "-", "-", "-", "-"]);
          return;
        }
        const q1 = quantile(values, 0.25);
        const median = quantile(values, 0.5);
        const q3 = quantile(values, 0.75);
        const iqr = q3 - q1;
        const lowFence = q1 - 1.5 * iqr;
        const highFence = q3 + 1.5 * iqr;
        const inside = values.filter((v) => v >= lowFence && v <= highFence);
        boxData.push([categoryIndex, inside[0], q1, median, q3, inside[inside.length - 1]]);
        each(values, (v) => {
          if (v < lowFence || v > highFence || options.showpoints) {
            outliers.push([category, v]);
          }
        });
      });
      echartsSeries.push({
        ...base,
        type: "boxplot",
        data: boxData.map((d) => d.slice(1)),
        itemStyle: { color: "transparent", borderColor: color, borderWidth: 1.6 },
        boxWidth: ["20%", "55%"],
      });
      if (outliers.length) {
        echartsSeries.push({
          name: `${displayName} (points)`,
          type: "scatter",
          xAxisIndex: 0,
          yAxisIndex: axisIndex,
          symbolSize: 5,
          itemStyle: { color },
          silent: true,
          data: outliers,
        });
      }
      metaBySeries.push([]);
      return;
    }

    metaBySeries.push(points);
    const data = map(points, (p: any) => pair(p.x, valueOf(p)));

    if (type === "column") {
      echartsSeries.push({
        ...base,
        type: "bar",
        data,
        stack: stacked ? "total" : undefined,
        large: isLarge,
        largeThreshold: LARGE_DATA_POINTS,
        barMaxWidth: 48,
        itemStyle: { color, borderRadius: stacked ? 0 : swapped ? [0, 4, 4, 0] : [4, 4, 0, 0] },
        label: { ...labelConfig, position: stacked ? "inside" : swapped ? "right" : "top" },
      });
    } else if (type === "line" || type === "area") {
      const shape = options.lineShape;
      const stepMap: any = { hv: "end", vh: "start", hvh: "middle" };
      echartsSeries.push({
        ...base,
        type: "line",
        data,
        smooth: shape === "spline",
        step: stepMap[shape] || false,
        showSymbol: points.length <= 60,
        symbolSize: 6,
        sampling: isLarge ? "lttb" : undefined,
        stack: stacked ? "total" : undefined,
        lineStyle: { width: 2.2, color },
        areaStyle:
          type === "area"
            ? {
                color: {
                  type: "linear",
                  x: 0,
                  y: 0,
                  x2: 0,
                  y2: 1,
                  colorStops: [
                    { offset: 0, color: `${color}` },
                    { offset: 1, color: "rgba(0,0,0,0)" },
                  ],
                },
                opacity: 0.35,
              }
            : undefined,
        label: { ...labelConfig, position: "top" },
      });
    } else if (type === "scatter" || type === "bubble") {
      const coefficient = options.coefficient || 1;
      const isArea = options.sizemode === "area";
      echartsSeries.push({
        ...base,
        type: "scatter",
        data,
        large: isLarge,
        largeThreshold: LARGE_DATA_POINTS,
        symbolSize:
          type === "bubble"
            ? (_value: any, params: any) => {
                const meta = points[params.dataIndex];
                const size = cleanNumber(meta && meta.size) || 0;
                return Math.max(4, (isArea ? Math.sqrt(size) : size) * coefficient);
              }
            : 8,
        itemStyle: { color, opacity: type === "bubble" ? 0.75 : 0.9 },
        label: { ...labelConfig, position: "top" },
      });
    }
  });

  const hasSecondAxis = prepared.some((item) => item.axisIndex === 1);
  const legendEnabled = options.legend.enabled && legendNames.length > 0;

  const categoryAxis = buildCategoryOrTimeAxis(kind, categories, options, theme);
  const valueAxes = [
    buildValueAxis(options.yAxis[0], theme, percentValues, false),
    ...(hasSecondAxis ? [buildValueAxis(options.yAxis[1], theme, percentValues, true)] : []),
  ];

  const option: any = {
    backgroundColor: "transparent",
    textStyle: { fontFamily: theme.fontFamily, color: theme.text },
    animation: totalPoints <= LARGE_DATA_POINTS,
    animationDuration: 600,
    animationEasing: "cubicOut",
    grid: {
      left: 12,
      right: hasSecondAxis ? 12 : 20,
      top: legendEnabled || !settings.hideToolbar ? 44 : 18,
      bottom: 14,
      containLabel: true,
    },
    legend: {
      show: legendEnabled,
      type: "scroll",
      top: 0,
      left: 8,
      right: settings.hideToolbar ? 8 : 110,
      data: legendNames,
      textStyle: { color: theme.text, fontFamily: theme.fontFamily },
      pageTextStyle: { color: theme.text },
      pageIconColor: theme.accent,
      inactiveColor: theme.textMuted,
    },
    tooltip: {
      trigger: includes(["line", "area", "column"], options.globalSeriesType) ? "axis" : "item",
      confine: true,
      backgroundColor: theme.surface,
      borderColor: theme.border,
      textStyle: { color: theme.text, fontFamily: theme.fontFamily, fontSize: 12 },
      axisPointer: {
        type: "shadow",
        shadowStyle: { color: "rgba(255, 214, 10, 0.08)" },
        lineStyle: { color: theme.accent },
      },
      formatter: (params: any) => {
        const list = Array.isArray(params) ? params : [params];
        if (list.length === 0) {
          return "";
        }
        const first = list[0];
        const firstMeta = metaBySeries[first.seriesIndex] && metaBySeries[first.seriesIndex][first.dataIndex];
        const header = firstMeta
          ? formatXHeader(firstMeta.x, kind, options)
          : escapeHtml(first.axisValueLabel || first.name || "");
        const lines = list
          .filter((p: any) => metaBySeries[p.seriesIndex] && metaBySeries[p.seriesIndex][p.dataIndex])
          .map((p: any) => {
            const meta = metaBySeries[p.seriesIndex][p.dataIndex];
            const type = prepared[p.seriesIndex]
              ? prepared[p.seriesIndex].seriesOptions.type
              : options.globalSeriesType;
            const text = escapeHtml(formatPoint(p.seriesName, meta, type));
            return `<div style="display:flex;align-items:center;gap:8px;margin-top:4px">${p.marker}<span>${escapeHtml(
              p.seriesName
            )}</span><b style="margin-left:auto;padding-left:16px">${text}</b></div>`;
          });
        return `<div style="font-weight:700">${escapeHtml(header)}</div>${lines.join("")}`;
      },
    },
    toolbox: {
      show: !settings.hideToolbar,
      right: 6,
      top: 0,
      iconStyle: { borderColor: theme.textMuted },
      emphasis: { iconStyle: { borderColor: theme.accent } },
      feature: {
        dataZoom: { yAxisIndex: "none", title: { zoom: "Zoom area", back: "Reset zoom" } },
        restore: { title: "Reset" },
        saveAsImage: { title: "Save as image", pixelRatio: 2, backgroundColor: theme.surface },
      },
    },
    // Ctrl + mouse wheel zooms (plain scrolling keeps scrolling the page); off on phones.
    dataZoom: [
      {
        type: "inside",
        [swapped ? "yAxisIndex" : "xAxisIndex"]: 0,
        filterMode: "none",
        zoomOnMouseWheel: "ctrl",
        moveOnMouseWheel: false,
        disabled: settings.isMobile,
      },
    ],
    xAxis: swapped ? valueAxes[0] : categoryAxis,
    yAxis: swapped ? categoryAxis : valueAxes.length === 1 ? valueAxes[0] : valueAxes,
    series: echartsSeries,
  };

  if (swapped) {
    option.xAxis = { ...valueAxes[0], position: "bottom" };
    option.yAxis = { ...categoryAxis, nameLocation: "middle" };
    each(option.series, (s: any) => {
      s.yAxisIndex = 0;
    });
  }

  return {
    option,
    getPointInfo: (params: any) => {
      const meta = metaBySeries[params.seriesIndex] && metaBySeries[params.seriesIndex][params.dataIndex];
      return meta ? { x: meta.row ? meta.row.x : meta.x, y: meta.row ? meta.row.y : meta.y } : null;
    },
  };
}
