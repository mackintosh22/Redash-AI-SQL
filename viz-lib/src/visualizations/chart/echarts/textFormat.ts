import { extend, includes } from "lodash";
import moment from "moment";
import { createNumberFormatter, formatSimpleTemplate } from "@/lib/value-format";
import { normalizeValue } from "./utils";

export function escapeHtml(value: any) {
  return String(value).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

function defaultPointText(item: any) {
  let result = item["@@y"];
  if (item["@@yError"] !== undefined) {
    result = `${result} \u00B1 ${item["@@yError"]}`;
  }
  if (item["@@yPercent"] !== undefined) {
    result = `${item["@@yPercent"]} (${result})`;
  }
  if (item["@@size"] !== undefined) {
    result = `${result}: ${item["@@size"]}`;
  }
  return result;
}

function defaultPiePointText(item: any) {
  return `${item["@@yPercent"]} (${item["@@y"]})`;
}

// Builds the text shown in tooltips and data labels. It honours the custom
// "text format" option, which may use placeholders such as {{ @@x }} and {{ @@y }}.
export function createPointTextFormatter(options: any) {
  const formatNumber = createNumberFormatter(options.numberFormat);
  const formatPercent = createNumberFormatter(options.percentFormat);
  const isPie = options.globalSeriesType === "pie";

  const formatTemplate = options.textFormat
    ? (item: any) => formatSimpleTemplate(options.textFormat, item)
    : isPie
      ? defaultPiePointText
      : defaultPointText;

  const formatAxisValue = (value: any, axisType: string) => normalizeValue(value, axisType, options.dateTimeFormat);

  return function formatPoint(seriesName: string, point: any, seriesType: string) {
    const text: any = { "@@name": seriesName };
    const isAnyY = includes(["bubble", "scatter"], seriesType);

    text["@@x"] = formatAxisValue(point.row ? point.row.x : point.x, options.xAxis.type);
    text["@@y"] = isAnyY ? formatAxisValue(point.row ? point.row.y : point.y, "linear") : formatNumber(point.y);

    if (point.yError !== undefined && point.yError !== null) {
      text["@@yError"] = formatNumber(point.yError);
    }
    if (point.size !== undefined && point.size !== null) {
      text["@@size"] = formatNumber(point.size);
    }
    if (options.series.percentValues || isPie) {
      text["@@yPercent"] = formatPercent(Math.abs(point.yPercent));
    }

    extend(text, point.row ? point.row.$raw : {});
    return formatTemplate(text);
  };
}

export function formatXHeader(value: any, axisKind: string, options: any) {
  if (axisKind === "time") {
    return moment.utc(value).format(options.dateTimeFormat);
  }
  return String(value);
}
