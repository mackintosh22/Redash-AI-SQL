import React from "react";
import { extend, isString } from "lodash";
import numeral from "numeral";
import Tooltip from "antd/lib/tooltip";

type HelpTriggerProps = {
  title?: React.ReactNode;
  type?: string;
  className?: string;
  children?: React.ReactNode;
};

// Default help trigger: shows the title as a tooltip and never navigates away.
// The application replaces it with its own in-app help panel.
function HelpTrigger({ title, className, children }: HelpTriggerProps) {
  return (
    <Tooltip title={title}>
      <span className={className}>{children}</span>
    </Tooltip>
  );
}

HelpTrigger.defaultValues = {
  title: null,
  className: null,
  children: null,
};

function Link(props: any) {
  return <a {...props} />;
}

const DEFAULT_THOUSANDS_SEPARATOR = ",";
const DEFAULT_DECIMAL_SEPARATOR = ".";

export const visualizationsSettings = {
  HelpTriggerComponent: HelpTrigger,
  LinkComponent: Link,
  dateFormat: "DD/MM/YYYY",
  dateTimeFormat: "DD/MM/YYYY HH:mm",
  integerFormat: "0,0",
  floatFormat: "0,0.00",
  thousandsSeparator: DEFAULT_THOUSANDS_SEPARATOR,
  decimalSeparator: DEFAULT_DECIMAL_SEPARATOR,
  nullValue: "null",
  booleanValues: ["false", "true"],
  tableCellMaxJSONSize: 50000,
  allowCustomJSVisualizations: false,
  hidePlotlyModeBar: false,
  choroplethAvailableMaps: {},
};

export function updateVisualizationsSettings(options: any) {
  extend(visualizationsSettings, options);

  // `,` and `.` in numeral format strings are locale markers, not literal characters —
  // the rendered separators come from the active locale's delimiters. Override them so
  // settings like a space thousands separator (e.g. "1 234 567") are reachable. Each
  // separator is applied independently and falls back to its en default when not a string,
  // so a non-string value never leaves numeral stuck on a stale override.
  const { thousandsSeparator, decimalSeparator } = visualizationsSettings;
  extend(numeral.localeData().delimiters, {
    thousands: isString(thousandsSeparator) ? thousandsSeparator : DEFAULT_THOUSANDS_SEPARATOR,
    decimal: isString(decimalSeparator) ? decimalSeparator : DEFAULT_DECIMAL_SEPARATOR,
  });
}
