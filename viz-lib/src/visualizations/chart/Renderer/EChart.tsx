import React, { useContext, useEffect, useRef, useState } from "react";
import useMedia from "use-media";
import { isNil } from "lodash";
import { ErrorBoundaryContext } from "@/components/ErrorBoundary";
import { RendererPropTypes } from "@/visualizations/prop-types";
import { visualizationsSettings } from "@/visualizations/visualizationsSettings";
import { formatSimpleTemplate } from "@/lib/value-format";
import resizeObserver from "@/services/resizeObserver";
import getChartData from "../getChartData";
import { buildOption, echarts, readChartTheme } from "../echarts";

export interface EChartProps {
  data: {
    rows: any[];
    columns: any[];
  };
  options: any;
}

const THEME_EVENT = "statusneo-theme-change";

function openLink(url: string, newTab: boolean) {
  if (newTab) {
    window.open(url, "_blank");
  } else {
    window.location.href = url;
  }
}

// Draws the chart with Apache ECharts on a canvas. It rebuilds the chart when
// the data, the options or the light / dark theme change, and resizes with its container.
export default function EChart({ options: rawOptions, data }: EChartProps) {
  // Charts saved with the old "Custom" (Plotly code) type are drawn as column charts.
  const options = React.useMemo(
    () => (rawOptions.globalSeriesType === "custom" ? { ...rawOptions, globalSeriesType: "column" } : rawOptions),
    [rawOptions]
  );
  const [container, setContainer] = useState<HTMLDivElement | null>(null);
  const instanceRef = useRef<any>(null);
  const pointInfoRef = useRef<(params: any) => any>(() => null);
  const optionsRef = useRef<any>(options);
  optionsRef.current = options;

  const errorHandler = useContext(ErrorBoundaryContext) as any;
  const errorHandlerRef = useRef<any>(errorHandler);
  errorHandlerRef.current = errorHandler;

  const isMobile = useMedia({ maxWidth: 768 });
  const isMobileRef = useRef<boolean>(isMobile);
  isMobileRef.current = isMobile;

  const [themeVersion, setThemeVersion] = useState(0);
  useEffect(() => {
    const onThemeChange = () => setThemeVersion((value) => value + 1);
    window.addEventListener(THEME_EVENT, onThemeChange);
    return () => window.removeEventListener(THEME_EVENT, onThemeChange);
  }, []);

  // create / destroy the chart instance together with its container
  useEffect(() => {
    if (!container) {
      return;
    }

    const instance = echarts.init(container, undefined, { renderer: "canvas" });
    instanceRef.current = instance;

    instance.on("click", (params: any) => {
      const currentOptions = optionsRef.current;
      if (currentOptions.enableLink !== true) {
        return;
      }
      try {
        const info = pointInfoRef.current(params);
        if (!info) {
          return;
        }
        const values: { [key: string]: any } = { "@@x": info.x, "@@y": info.y, "@@x1": info.x, "@@y1": info.y };
        const url = formatSimpleTemplate(currentOptions.linkFormat, values).replace(/{{\s*([^\s]+?)\s*}}/g, () => "");
        openLink(url, currentOptions.linkOpenNewTab);
      } catch (error) {
        console.error("Click error", error);
      }
    });

    const unwatchResize = resizeObserver(container, () => instance.resize());

    return () => {
      unwatchResize();
      instance.dispose();
      instanceRef.current = null;
    };
  }, [container]);

  // (re)draw whenever data, options, device size class or theme change
  useEffect(() => {
    const instance = instanceRef.current;
    if (!container || !instance) {
      return;
    }
    try {
      const seriesList = getChartData(data.rows, options);
      const result = buildOption(seriesList, options, readChartTheme(), {
        isMobile,
        hideToolbar: !!(visualizationsSettings as any).hidePlotlyModeBar,
      });
      pointInfoRef.current = result.getPointInfo;
      instance.setOption(result.option, { notMerge: true, lazyUpdate: false });
    } catch (error) {
      if (!isNil(errorHandlerRef.current)) {
        errorHandlerRef.current.handleError(error);
      }
    }
  }, [container, options, data, isMobile, themeVersion]);

  return <div className="chart-visualization-container" ref={setContainer} />;
}

EChart.propTypes = RendererPropTypes;
