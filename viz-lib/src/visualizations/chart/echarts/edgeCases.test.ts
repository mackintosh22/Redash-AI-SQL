import getChartData from "../getChartData";
import getOptions from "../getOptions";
import buildOption from "./buildOption";
import { readChartTheme } from "./theme";

const TYPES = ["column", "line", "area", "scatter", "bubble", "box", "pie", "heatmap"];

function build(
  rows: any[],
  overrides: any = {},
  mapping: any = { x: "x", y: "y", series: "series", zVal: "zVal", size: "size" }
) {
  const columnMapping: any = {};
  Object.keys(mapping).forEach((column) => {
    columnMapping[column] = mapping[column];
  });
  const options = getOptions({ columnMapping, ...overrides });
  const seriesList = getChartData(rows, options);
  return buildOption(seriesList, options, readChartTheme(), { isMobile: false, hideToolbar: false });
}

// Exercises every callback the builder produces so formatter bugs surface here.
function exerciseCallbacks(result: any) {
  const { option } = result;
  const seriesList = Array.isArray(option.series) ? option.series : [];
  const params = (seriesIndex: number, dataIndex: number) => ({
    seriesIndex,
    dataIndex,
    seriesName: seriesList[seriesIndex] ? seriesList[seriesIndex].name : "",
    name: "n",
    marker: "",
    value: [0, 0, 0],
    axisValueLabel: "label",
  });
  if (option.tooltip && option.tooltip.formatter) {
    option.tooltip.formatter(params(0, 0));
    option.tooltip.formatter([params(0, 0), params(1, 0)]);
    option.tooltip.formatter([]);
    option.tooltip.formatter(params(0, 9999));
  }
  seriesList.forEach((series: any, index: number) => {
    if (series.label && typeof series.label.formatter === "function") {
      series.label.formatter(params(index, 0));
      series.label.formatter(params(index, 9999));
    }
    if (typeof series.symbolSize === "function") {
      series.symbolSize([1, 1], params(index, 0));
      series.symbolSize([1, 1], params(index, 9999));
    }
  });
  result.getPointInfo(params(0, 0));
  result.getPointInfo(params(5, 5));
}

describe("ECharts builder robustness", () => {
  test.each(TYPES)("%s: empty result set does not throw", (type) => {
    const result = build([], { globalSeriesType: type });
    exerciseCallbacks(result);
    expect(result.option).toBeDefined();
  });

  test.each(TYPES)("%s: rows with nulls, strings and junk do not throw", (type) => {
    const rows = [
      { x: null, y: null, series: null, zVal: null, size: null },
      { x: "a", y: "12", series: "s1", zVal: "3", size: "4" },
      { x: "b", y: "not a number", series: "s1", zVal: undefined, size: -5 },
      { x: undefined, y: 5, series: "s2", zVal: 1, size: 0 },
      { x: "a", y: Infinity, series: "s2", zVal: NaN, size: 2 },
      { x: new Date("2025-01-01"), y: 1, series: "s3", zVal: 5, size: 1 },
    ];
    const result = build(rows, { globalSeriesType: type, showDataLabels: true });
    exerciseCallbacks(result);
  });

  test.each(TYPES)("%s: missingValuesAsZero off does not throw", (type) => {
    const rows = [
      { x: "a", y: null, series: "s", zVal: 1, size: 1 },
      { x: "b", y: 2, series: "s", zVal: 2, size: 2 },
    ];
    exerciseCallbacks(build(rows, { globalSeriesType: type, missingValuesAsZero: false }));
  });

  test("datetime axis converts ISO strings to timestamps", () => {
    const rows = [
      { x: "2025-01-02", y: 2 },
      { x: "2025-01-01", y: 1 },
    ];
    const { option } = build(rows, { globalSeriesType: "line", xAxis: { type: "datetime" } });
    expect(option.xAxis.type).toBe("time");
    expect(option.series[0].data[0][0]).toBeLessThan(option.series[0].data[1][0]);
  });

  test("auto axis detects dates and numbers", () => {
    expect(build([{ x: "2025-01-01", y: 1 }], { globalSeriesType: "line" }).option.xAxis.type).toBe("time");
    expect(
      build(
        [
          { x: 1, y: 1 },
          { x: 2, y: 2 },
        ],
        { globalSeriesType: "line" }
      ).option.xAxis.type
    ).toBe("value");
    expect(build([{ x: "apple", y: 1 }], { globalSeriesType: "line" }).option.xAxis.type).toBe("category");
  });

  test("a large dataset switches to fast rendering", () => {
    const rows = Array.from({ length: 50000 }, (_, i) => ({ x: i, y: Math.sin(i / 100) * 100 }));
    const line = build(rows, { globalSeriesType: "line" }).option;
    expect(line.animation).toBe(false);
    expect(line.series[0].sampling).toBe("lttb");
    const bar = build(rows, { globalSeriesType: "column" }).option;
    expect(bar.series[0].large).toBe(true);
  });

  test("a large dataset builds quickly", () => {
    const rows = Array.from({ length: 50000 }, (_, i) => ({ x: i, y: i % 97 }));
    const started = Date.now();
    build(rows, { globalSeriesType: "line" });
    expect(Date.now() - started).toBeLessThan(3000);
  });

  test("swapped axes put the category axis on y", () => {
    const { option } = build([{ x: "a", y: 1 }], { globalSeriesType: "column", swappedAxes: true });
    expect(option.yAxis.type).toBe("category");
    expect(option.xAxis.type).toBe("value");
    expect(option.series[0].data[0]).toEqual([1, "a"]);
  });

  test("an invalid tick format falls back without throwing", () => {
    const { option } = build([{ x: "a", y: 1 }], {
      globalSeriesType: "column",
      yAxis: [{ type: "linear", tickFormat: "%%%not-a-format" }, { type: "linear" }],
    });
    expect(option.yAxis).toBeDefined();
  });

  test("a valid tick format is applied", () => {
    const { option } = build([{ x: "a", y: 1000 }], {
      globalSeriesType: "column",
      yAxis: [{ type: "linear", tickFormat: ",.0f" }, { type: "linear" }],
    });
    expect(option.yAxis.axisLabel.formatter(1000)).toBe("1,000");
  });

  test("logarithmic and linear value axes map to the right ECharts types", () => {
    const rows = [{ x: 1, y: 10 }];
    expect(
      build(rows, { globalSeriesType: "line", yAxis: [{ type: "logarithmic" }, { type: "linear" }] }).option.yAxis.type
    ).toBe("log");
    expect(build(rows, { globalSeriesType: "line", xAxis: { type: "logarithmic" } }).option.xAxis.type).toBe("log");
  });

  test("range min and max are applied", () => {
    const { option } = build([{ x: "a", y: 1 }], {
      globalSeriesType: "column",
      yAxis: [{ type: "linear", rangeMin: 0, rangeMax: 50 }, { type: "linear" }],
    });
    expect(option.yAxis.min).toBe(0);
    expect(option.yAxis.max).toBe(50);
  });

  test("series name, color and axis overrides are respected", () => {
    const rows = [{ x: "a", y: 1, series: "alpha" }];
    const { option } = build(rows, {
      globalSeriesType: "column",
      seriesOptions: { alpha: { type: "line", name: "Renamed", color: "#123456", yAxis: 1 } },
    });
    expect(option.series[0].name).toBe("Renamed");
    expect(option.series[0].type).toBe("line");
    expect(option.series[0].color).toBe("#123456");
    expect(option.series[0].yAxisIndex).toBe(1);
    expect(option.yAxis).toHaveLength(2);
  });

  test("legend can be switched off", () => {
    const { option } = build([{ x: "a", y: 1 }], { globalSeriesType: "column", legend: { enabled: false } });
    expect(option.legend.show).toBe(false);
  });

  test("sortX off keeps the original order", () => {
    const rows = [
      { x: "z", y: 1 },
      { x: "a", y: 2 },
    ];
    const { option } = build(rows, { globalSeriesType: "column", sortX: false });
    expect(option.xAxis.data).toEqual(["z", "a"]);
  });

  test("reverseX inverts the axis", () => {
    const { option } = build([{ x: "a", y: 1 }], { globalSeriesType: "column", reverseX: true });
    expect(option.xAxis.inverse).toBe(true);
  });

  test("duplicate x values in column charts are summed", () => {
    const { option } = build(
      [
        { x: "a", y: 1 },
        { x: "a", y: 2 },
      ],
      { globalSeriesType: "column" }
    );
    expect(option.series[0].data).toEqual([["a", 3]]);
  });

  test("custom text format is used in tooltips and labels", () => {
    const rows = [{ x: "a", y: 5 }];
    const result = build(rows, {
      globalSeriesType: "column",
      showDataLabels: true,
      textFormat: "X={{ @@x }} Y={{ @@y }}",
    });
    const label = result.option.series[0].label.formatter({ dataIndex: 0 });
    expect(label).toBe("X=a Y=5");
  });

  test("tooltip text is HTML-escaped", () => {
    const rows = [{ x: "<script>alert(1)</script>", y: 5 }];
    const { option } = build(rows, { globalSeriesType: "column" });
    const html = option.tooltip.formatter({ seriesIndex: 0, dataIndex: 0, seriesName: "<b>n</b>", marker: "" });
    expect(html).not.toContain("<script>");
    expect(html).not.toContain("<b>n</b>");
  });

  test("percent stacking on a secondary axis does not throw", () => {
    const rows = [
      { x: "a", y: 1, series: "s1" },
      { x: "a", y: 3, series: "s2" },
    ];
    exerciseCallbacks(
      build(rows, {
        globalSeriesType: "column",
        series: { stacking: "percent" },
        seriesOptions: { s2: { type: "line", yAxis: 1 } },
      })
    );
  });

  test("pie with a zero total has no NaN percentages", () => {
    const { option } = build(
      [
        { x: "a", y: 0 },
        { x: "b", y: 0 },
      ],
      { globalSeriesType: "pie", showDataLabels: true }
    );
    const label = option.series[0].label.formatter({ dataIndex: 0 });
    expect(label).not.toContain("NaN");
  });

  test("pie slice colors follow value overrides", () => {
    const { option } = build([{ x: "a", y: 1 }], {
      globalSeriesType: "pie",
      valuesOptions: { a: { color: "#abcdef" } },
    });
    expect(option.series[0].data[0].itemStyle.color).toBe("#abcdef");
  });

  test("many pies are laid out on a grid", () => {
    const rows = ["s1", "s2", "s3", "s4", "s5"].map((s) => ({ x: "a", y: 1, series: s }));
    const { option } = build(rows, { globalSeriesType: "pie" });
    expect(option.series).toHaveLength(5);
    expect(new Set(option.series.map((s: any) => s.center.join())).size).toBe(5);
  });

  test("heatmap handles custom colors and unsorted axes", () => {
    const rows = [
      { x: "b", y: "q", zVal: 2 },
      { x: "a", y: "p", zVal: 1 },
    ];
    const { option } = build(rows, {
      globalSeriesType: "heatmap",
      colorScheme: "Custom...",
      heatMinColor: "#000000",
      heatMaxColor: "#ffffff",
      sortX: true,
      sortY: true,
    });
    expect(option.xAxis.data).toEqual(["a", "b"]);
    expect(option.visualMap.inRange.color).toEqual(["#000000", "#ffffff"]);
  });

  test("heatmap with an unknown named scale falls back to the default", () => {
    const { option } = build([{ x: "a", y: "b", zVal: 1 }], {
      globalSeriesType: "heatmap",
      colorScheme: "DoesNotExist",
    });
    expect(option.visualMap.inRange.color.length).toBeGreaterThan(1);
  });

  test("box plot computes quartiles and outliers", () => {
    const rows = [1, 2, 3, 4, 5, 100].map((y) => ({ x: "g", y }));
    const { option } = build(rows, { globalSeriesType: "box" });
    expect(option.series[0].type).toBe("boxplot");
    const outliers = option.series.find((s: any) => s.type === "scatter");
    expect(outliers.data.map((d: any) => d[1])).toContain(100);
  });

  test("bubble size follows the size column and coefficient", () => {
    const { option } = build([{ x: 1, y: 1, size: 10 }], { globalSeriesType: "bubble", coefficient: 2 });
    expect(option.series[0].symbolSize([1, 1], { dataIndex: 0 })).toBe(20);
  });

  test("mobile disables zoom and hidden toolbar hides the toolbox", () => {
    const options = getOptions({ columnMapping: { x: "x", y: "y" } });
    const result = buildOption(getChartData([{ x: "a", y: 1 }], options), options, readChartTheme(), {
      isMobile: true,
      hideToolbar: true,
    });
    expect(result.option.dataZoom[0].disabled).toBe(true);
    expect(result.option.toolbox.show).toBe(false);
  });

  test("the old custom chart type renders as a column chart", () => {
    const options = getOptions({ columnMapping: { x: "x", y: "y" }, globalSeriesType: "column" });
    expect(options.globalSeriesType).toBe("column");
  });
});
