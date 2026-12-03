import { isNil, isNumber, isString } from "lodash";
import moment from "moment";
import { AllColorPaletteArrays, ColorPaletteTypes } from "@/visualizations/ColorPalette";

// Converts a raw cell value into a number (or undefined when it is not numeric).
export function cleanNumber(value: any): number | undefined {
  if (isNil(value)) {
    return undefined;
  }
  if (isNumber(value)) {
    return Number.isFinite(value) ? value : undefined;
  }
  if (isString(value)) {
    const cleaned = value.replace(/[\s,$%]/g, "");
    if (cleaned === "") {
      return undefined;
    }
    const parsed = Number(cleaned);
    return Number.isFinite(parsed) ? parsed : undefined;
  }
  return undefined;
}

export function normalizeValue(value: any, axisType: string, dateTimeFormat = "YYYY-MM-DD HH:mm:ss") {
  if (axisType === "datetime" && moment.utc(value).isValid()) {
    value = moment.utc(value);
  }
  if (moment.isMoment(value)) {
    return value.format(dateTimeFormat);
  }
  return value;
}

// Series are drawn on the secondary axis only when asked for and not stacked.
export function getSeriesAxisIndex(series: any, options: any): 0 | 1 {
  const seriesOptions = options.seriesOptions[series.name] || { type: options.globalSeriesType };
  if (seriesOptions.yAxis === 1 && (!options.series.stacking || seriesOptions.type === "line")) {
    return 1;
  }
  return 0;
}

export function getSeriesColor(options: any, seriesOptions: any, seriesIndex: number, numSeries: number) {
  const palette = (AllColorPaletteArrays as any)[options.color_scheme] || AllColorPaletteArrays.Redash;
  if ((ColorPaletteTypes as any)[options.color_scheme] === "continuous" && palette.length > numSeries) {
    const step = (palette.length - 1) / (numSeries - 1 || 1);
    const index = Math.round(step * seriesIndex);
    return seriesOptions.color || palette[index % palette.length];
  }
  return seriesOptions.color || palette[seriesIndex % palette.length];
}

export function quantile(sortedValues: number[], fraction: number) {
  if (sortedValues.length === 0) {
    return 0;
  }
  const position = (sortedValues.length - 1) * fraction;
  const lower = Math.floor(position);
  const upper = Math.ceil(position);
  if (lower === upper) {
    return sortedValues[lower];
  }
  return sortedValues[lower] + (sortedValues[upper] - sortedValues[lower]) * (position - lower);
}

// A few well known colour scales for heatmaps (the old chart offered these by name).
export const HEATMAP_SCALES: { [name: string]: string[] } = {
  Greys: ["#ffffff", "#bdbdbd", "#525252", "#000000"],
  YlGnBu: ["#ffffd9", "#7fcdbb", "#2c7fb8", "#081d58"],
  Greens: ["#f7fcf5", "#a1d99b", "#31a354", "#00441b"],
  YlOrRd: ["#ffffcc", "#fed976", "#fd8d3c", "#bd0026", "#800026"],
  Bluered: ["#0000ff", "#ffffff", "#ff0000"],
  RdBu: ["#b2182b", "#f4a582", "#f7f7f7", "#92c5de", "#2166ac"],
  Reds: ["#fff5f0", "#fc9272", "#de2d26", "#67000d"],
  Blues: ["#f7fbff", "#9ecae1", "#3182bd", "#08306b"],
  Picnic: ["#0000ff", "#3399ff", "#ffffff", "#ff9933", "#ff0000"],
  Rainbow: ["#96005a", "#0000c8", "#0019ff", "#0098ff", "#2cff96", "#97ff00", "#ffea00", "#ff6f00", "#ff0000"],
  Portland: ["#0c3383", "#0a88ba", "#f2d338", "#f28f38", "#d91e1e"],
  Jet: ["#000083", "#003caa", "#05ffff", "#ffff00", "#fa0000", "#800000"],
  Hot: ["#000000", "#e60000", "#ffd200", "#ffffff"],
  Blackbody: ["#000000", "#e60000", "#e6d200", "#ffffff", "#a0c8ff"],
  Earth: ["#000082", "#00b4b4", "#28d228", "#e6e632", "#784614", "#ffffff"],
  Electric: ["#000000", "#1e0064", "#780064", "#a05a00", "#e6c800", "#fffadc"],
  Viridis: ["#440154", "#3b528b", "#21918c", "#5ec962", "#fde725"],
  Cividis: ["#00204d", "#575c6d", "#a69d75", "#fdea45"],
};

// Default heatmap colours: pale yellow to deep red, readable on both the dark and light theme.
export const DEFAULT_HEATMAP_SCALE = ["#fff7cc", "#ffe14d", "#ffb020", "#e8590c", "#9c1c1c"];
