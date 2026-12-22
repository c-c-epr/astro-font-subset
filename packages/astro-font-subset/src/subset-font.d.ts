declare module "subset-font" {
  interface SubsetOptions {
    targetFormat?: string;
    variationAxes?: Record<string, number>;
  }

  function subsetFont(
    font: Buffer,
    chars: string,
    options?: SubsetOptions,
  ): Promise<Buffer>;

  export default subsetFont;
}
