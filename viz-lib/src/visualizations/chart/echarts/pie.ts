import { each, extend, includes, isString, map, reduce } from "lodash";
import * as d3 from "d3";
import { AllColorPaletteArrays, ColorPaletteTypes } from "@/visualizations/ColorPalette";
import { ChartTheme } from "./theme";
import { cleanNumber, normalizeValue } from "./utils";
import { createPointTextFormatter, escapeHtml } from "./textFormat";

// Pies are laid out on a small grid when there are several series.
function getPieGrid(count: number) {
  const rows = count > 2 ? 2 : 1;
  const cellsInRow = Math.ceil(count / rows);
  return { rows, cellsInRow };
}

function createColorGetter(seriesList: any[], options: any) {
  const palette = (AllColorPaletteArrays as any)[options.color_scheme] || AllColorPaletteArrays.Redash;
  let getDefaultColor: (value: any) => string;

  if (seriesList[0] && (ColorPaletteTypes as any)[options.color_scheme] === "continuous") {
    const uniqueX = [...new Set(seriesList[0].data.map((d: any) => d.x))];
    const step = (palette.length - 1) / (uniqueX.length - 1 || 1);
    const colors = d3.range(uniqueX.length).map((i) => palette[Math.round(step * i)]);
    getDefaultColor = d3
      .scaleOrdinal<any, string>()
      .domain(uniqueX as any)
      .range(colors) as any;
  } else {
    getDefaultColor = d3.scaleOrdinal<any, string>().domain([]).range(palette) as any;
  }

  const overrides: { [key: string]: string } = {};
  each(options.valuesOptions, (item: any, key: string) => {
    if (isString(item.color) && item.color !== "") {
      overrides[key] = item.color;
    }
  });
  return (value: any) => overrides[value] || getDefaultColor(value);
}

export default function buildPieOption(seriesList: any[], options: any, theme: ChartTheme, settings: any) {
  const { rows, cellsInRow } = getPieGrid(seriesList.length);
  const getColor = createColorGetter(seriesList, options);
  const formatPoint = createPointTextFormatter(options);
  const hasX = includes(options.columnMapping, "x");
  const scale = seriesList.length > 1 ? 1 / Math.max(rows, cellsInRow) : 1;
  const legendNames: string[] = [];
  const metaBySeries: any[][] = [];
  const titles: any[] = [];

  const echartsSeries = map(seriesList, (series, index) => {
    const seriesOptions: any = extend({ type: "pie" }, options.seriesOptions[series.name]);
    const displayName = seriesOptions.name || series.name;
    const totals = new Map<any, number>();
    const rowsByX = new Map<any, any>();

    const seriesTotal: number = reduce(
      series.data,
      (sum: number, row: any) => sum + Math.abs(cleanNumber(row.y) || 0),
      0
    );

    each(series.data, (row: any) => {
      const x = hasX ? normalizeValue(row.x, options.xAxis.type) : `Slice ${index}`;
      const y = cleanNumber(row.y) || 0;
      totals.set(x, (totals.get(x) || 0) + y);
      rowsByX.set(x, row);
    });

    const meta: any[] = [];
    const data = Array.from(totals.entries()).map(([label, value]) => {
      const row = rowsByX.get(label);
      meta.push({ x: label, y: value, yPercent: seriesTotal ? (value / seriesTotal) * 100 : 0, row });
      if (legendNames.indexOf(String(label)) === -1) {
        legendNames.push(String(label));
      }
      return {
        name: String(label),
        value,
        itemStyle: { color: getColor(row.x), borderColor: theme.surface, borderWidth: 2 },
      };
    });
    metaBySeries.push(meta);

    const column = index % cellsInRow;
    const rowIndex = Math.floor(index / cellsInRow);
    const centerX = ((column + 0.5) / cellsInRow) * 100;
    const centerY = ((rowIndex + 0.5) / rows) * 100 - (rows === 1 ? 2 : 4);

    if (seriesList.length > 1 || displayName) {
      titles.push({
        text: displayName,
        left: `${centerX}%`,
        top: `${((rowIndex + 1) / rows) * 100 - 7}%`,
        textAlign: "center",
        textStyle: { color: theme.text, fontFamily: theme.fontFamily, fontSize: 13, fontWeight: 600 },
      });
    }

    return {
      name: displayName,
      type: "pie",
      radius: [`${30 * scale}%`, `${54 * scale}%`],
      center: [`${centerX}%`, `${centerY}%`],
      clockwise: options.direction.type === "clockwise",
      startAngle: 90,
      sort: options.piesort ? "descending" : "none",
      avoidLabelOverlap: true,
      itemStyle: { borderRadius: 6 },
      label: options.showDataLabels
        ? {
            show: true,
            position: "outside",
            color: theme.text,
            fontFamily: theme.fontFamily,
            formatter: (params: any) => {
              const item = meta[params.dataIndex];
              return item ? formatPoint(displayName, item, "pie") : "";
            },
          }
        : { show: false },
      labelLine: { show: !!options.showDataLabels, length: 8, length2: 8, lineStyle: { color: theme.border } },
      labelLayout: { hideOverlap: true },
      emphasis: { scale: true, scaleSize: 6 },
      data,
    };
  });

  const legendEnabled = options.legend.enabled;

  return {
    option: {
      backgroundColor: "transparent",
      textStyle: { fontFamily: theme.fontFamily, color: theme.text },
      animationDuration: 600,
      title: titles,
      legend: {
        show: legendEnabled,
        type: "scroll",
        top: 0,
        left: "center",
        data: legendNames,
        textStyle: { color: theme.text, fontFamily: theme.fontFamily },
        pageTextStyle: { color: theme.text },
        pageIconColor: theme.accent,
        inactiveColor: theme.textMuted,
      },
      tooltip: {
        trigger: "item",
        confine: true,
        backgroundColor: theme.surface,
        borderColor: theme.border,
        textStyle: { color: theme.text, fontFamily: theme.fontFamily, fontSize: 12 },
        formatter: (params: any) => {
          const item = metaBySeries[params.seriesIndex] && metaBySeries[params.seriesIndex][params.dataIndex];
          if (!item) {
            return "";
          }
          const text = escapeHtml(formatPoint(params.seriesName, item, "pie"));
          return `${params.marker}<b>${escapeHtml(params.name)}</b><div style="margin-top:4px">${text}</div>`;
        },
      },
      toolbox: {
        show: !settings.hideToolbar,
        right: 6,
        top: 0,
        iconStyle: { borderColor: theme.textMuted },
        emphasis: { iconStyle: { borderColor: theme.accent } },
        feature: { saveAsImage: { title: "Save as image", pixelRatio: 2, backgroundColor: theme.surface } },
      },
      series: echartsSeries,
    },
    getPointInfo: (params: any) => {
      const item = metaBySeries[params.seriesIndex] && metaBySeries[params.seriesIndex][params.dataIndex];
      return item ? { x: item.row ? item.row.x : item.x, y: item.y } : null;
    },
  };
}
