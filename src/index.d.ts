import type { AstroIntegration } from "astro";

export interface FontVariant {
  src: string;
  weight?: number;
  style?: string;
  fontIndex?: number;
  variationAxes?: Record<string, number>;
}

export interface FontDefinition {
  name: string;
  cssVariable: string;
  fallbacks?: string[];
  packSize?: number;
  rarePackSize?: number;
  rare?: boolean;
  display?: string;
  variants: FontVariant[];
}

export interface FontSubsetOptions {
  fonts?: FontDefinition[];
}

export default function fontSubset(
  options?: FontSubsetOptions,
): AstroIntegration;
