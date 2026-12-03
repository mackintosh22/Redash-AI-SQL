import { ChartTheme } from "./theme";
import buildCartesianOption, { BuildResult } from "./cartesian";
import buildHeatmapOption from "./heatmap";
import buildPieOption from "./pie";

export interface BuildSettings {
  isMobile: boolean;
  hideToolbar: boolean;
}

// Picks the right builder for the chart type chosen in the editor.
export default function buildOption(
  seriesList: any[],
  options: any,
  theme: ChartTheme,
  settings: BuildSettings
): BuildResult {
  switch (options.globalSeriesType) {
    case "pie":
      return buildPieOption(seriesList, options, theme, settings);
    case "heatmap":
      return buildHeatmapOption(seriesList, options, theme, settings);
    default:
      return buildCartesianOption(seriesList, options, theme, settings);
  }
}
