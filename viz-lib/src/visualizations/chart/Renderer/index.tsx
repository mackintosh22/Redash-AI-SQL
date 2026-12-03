import React from "react";
import { RendererPropTypes } from "@/visualizations/prop-types";

import EChart from "./EChart";

import "./renderer.less";

export default function Renderer({ options, ...props }: any) {
  return <EChart options={options} {...props} />;
}

Renderer.propTypes = RendererPropTypes;
