import getChartData from "../getChartData";
import getOptions from "../getOptions";
import buildOption from "./buildOption";
import { readChartTheme } from "./theme";

const rows = [
  { quarter: "Q1", revenue: 10, region: "north" },
  { quarter: "Q2", revenue: 25, region: "north" },
  { quarter: "Q3", revenue: 15, region: "south" },
  { quarter: "Q1", revenue: 5, region: "south" },
];

function createOption(overrides: any = {}) {
  const options = getOptions({
    columnMapping: { quarter: "x", revenue: "y", region: "series" },
    ...overrides,
  });
  const seriesList = getChartData(rows, options);
  return buildOption(seriesList, options, readChartTheme(), { isMobile: false, hideToolbar: false });
}

describe("ECharts option builder", () => {
  test("builds one bar series per Redash series", () => {
    const { option } = createOption({ globalSeriesType: "column" });
    expect(option.series).toHaveLength(2);
    expect(option.series[0].type).toBe("bar");
    expect(option.xAxis.type).toBe("category");
  });

  test("sorts categories on the x axis", () => {
    const { option } = createOption({ globalSeriesType: "column" });
    expect(option.xAxis.data).toEqual(["Q1", "Q2", "Q3"]);
  });

  test("stacks series when stacking is enabled", () => {
    const { option } = createOption({ globalSeriesType: "column", series: { stacking: "stack" } });
    expect(option.series[0].stack).toBe("total");
  });

  test("turns percent stacking into percentages", () => {
    const { option } = createOption({ globalSeriesType: "column", series: { stacking: "percent" } });
    const q1 = option.series.map((s: any) => s.data.find((d: any) => d[0] === "Q1")).filter(Boolean);
    const sum = q1.reduce((total: number, d: any) => total + d[1], 0);
    expect(Math.round(sum)).toBe(100);
  });

  test("area charts get an area style and line charts do not", () => {
    expect(createOption({ globalSeriesType: "area" }).option.series[0].areaStyle).toBeDefined();
    expect(createOption({ globalSeriesType: "line" }).option.series[0].areaStyle).toBeUndefined();
  });

  test("uses a secondary axis for series assigned to it", () => {
    const { option } = createOption({
      globalSeriesType: "line",
      seriesOptions: { south: { type: "line", yAxis: 1 } },
    });
    expect(Array.isArray(option.yAxis)).toBe(true);
    expect(option.yAxis).toHaveLength(2);
  });

  test("builds a donut pie for each series", () => {
    const { option } = createOption({ globalSeriesType: "pie" });
    expect(option.series).toHaveLength(2);
    expect(option.series[0].type).toBe("pie");
  });

  test("pie data labels show the correct share of the total", () => {
    const { option } = createOption({ globalSeriesType: "pie", showDataLabels: true });
    // series "north": Q1 = 10 and Q2 = 25, so the first slice is 10 / 35 = 28.57%
    const label = option.series[0].label.formatter({ dataIndex: 0 });
    expect(label).toContain("28.57%");
    expect(label).toContain("(10)");
  });

  test("builds a heatmap with a visual map", () => {
    const heatRows = [
      { a: "x1", b: "y1", c: 3 },
      { a: "x2", b: "y1", c: 7 },
    ];
    const options = getOptions({ globalSeriesType: "heatmap", columnMapping: { a: "x", b: "y", c: "zVal" } });
    const { option } = buildOption(getChartData(heatRows, options), options, readChartTheme(), {
      isMobile: false,
      hideToolbar: false,
    });
    expect(option.series[0].type).toBe("heatmap");
    expect(option.visualMap.max).toBe(7);
  });

  test("hides the toolbar when requested", () => {
    const options = getOptions({ columnMapping: { quarter: "x", revenue: "y" } });
    const { option } = buildOption(getChartData(rows, options), options, readChartTheme(), {
      isMobile: false,
      hideToolbar: true,
    });
    expect(option.toolbox.show).toBe(false);
  });
});
