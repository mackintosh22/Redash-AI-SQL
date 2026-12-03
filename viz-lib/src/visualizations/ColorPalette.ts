import { values } from "lodash";

// Define color palettes
export const BaseColors = {
  Yellow: "#FFD60A",
  Cyan: "#33C3F0",
  Orange: "#FF7A45",
  Green: "#3DDC97",
  Purple: "#9B7BFF",
  Pink: "#FF6FB5",
  Red: "#FF5C5C",
  "Light Blue": "#7FB4FF",
  Lilac: "#C084FC",
  "Light Green": "#B8F27C",
  Brown: "#C48A4B",
  Gray: "#8A8A80",
  Amber: "#FFB020",
  Blue: "#356AFF",
  Black: "#000000",
  "Dark Blue": "#002FB4",
};

// Additional colors for the user to choose from
export const AdditionalColors = {
  "Indian Red": "#981717",
  "Green 2": "#17BF51",
  "Green 3": "#049235",
  "Dark Turquoise": "#00B6EB",
  "Dark Violet": "#A58AFF",
  "Pink 2": "#C63FA9",
};

const Viridis = {
  1: "#440154",
  2: "#48186a",
  3: "#472d7b",
  4: "#424086",
  5: "#3b528b",
  6: "#33638d",
  7: "#2c728e",
  8: "#26828e",
  9: "#21918c",
  10: "#1fa088",
  11: "#28ae80",
  12: "#3fbc73",
  13: "#5ec962",
  14: "#84d44b",
  15: "#addc30",
  16: "#d8e219",
  17: "#fde725",
};

const Tableau = {
  1: "#4e79a7",
  2: "#f28e2c",
  3: "#e15759",
  4: "#76b7b2",
  5: "#59a14f",
  6: "#edc949",
  7: "#af7aa1",
  8: "#ff9da7",
  9: "#9c755f",
  10: "#bab0ab",
};

const D3Category10 = {
  1: "#1f77b4",
  2: "#ff7f0e",
  3: "#2ca02c",
  4: "#d62728",
  5: "#9467bd",
  6: "#8c564b",
  7: "#e377c2",
  8: "#7f7f7f",
  9: "#bcbd22",
  10: "#17becf",
};

let ColorPalette = {
  ...BaseColors,
  ...AdditionalColors,
};

export const ColorPaletteArray = values(ColorPalette);

export default ColorPalette;

export const AllColorPalettes = {
  Redash: ColorPalette,
  Viridis: Viridis,
  "Tableau 10": Tableau,
  "D3 Category 10": D3Category10,
};

export const AllColorPaletteArrays = {
  Redash: ColorPaletteArray,
  Viridis: values(Viridis),
  "Tableau 10": values(Tableau),
  "D3 Category 10": values(D3Category10),
};

export const ColorPaletteTypes = {
  Redash: "discrete",
  Viridis: "continuous",
  "Tableau 10": "discrete",
  "D3 Category 10": "discrete",
};

// d3 v3's `category20` scheme; d3 5 and later no longer ship it.
export const D3Category20 = [
  "#1f77b4",
  "#aec7e8",
  "#ff7f0e",
  "#ffbb78",
  "#2ca02c",
  "#98df8a",
  "#d62728",
  "#ff9896",
  "#9467bd",
  "#c5b0d5",
  "#8c564b",
  "#c49c94",
  "#e377c2",
  "#f7b6d2",
  "#7f7f7f",
  "#c7c7c7",
  "#bcbd22",
  "#dbdb8d",
  "#17becf",
  "#9edae5",
];
