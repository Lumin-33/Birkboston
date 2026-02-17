// types/svg-to-pdfkit.d.ts
declare module 'svg-to-pdfkit' {
  // Typage minimal et sûr
  const SVGtoPDF: (
    doc: any,
    svg: string,
    x: number,
    y: number,
    options?: {
      width?: number;
      height?: number;
      preserveAspectRatio?: string;
      useCSS?: boolean;
      assumePt?: boolean;
    }
  ) => void;

  export default SVGtoPDF;
}
