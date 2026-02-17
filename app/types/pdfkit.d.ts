declare module 'pdfkit' {
  import { Duplex } from 'stream';

  class PDFDocument extends Duplex {
    [x: string]: any;
    page: any;
    roundedRect(mx: any, my: any, w: number, h: number, arg4: number) {
        throw new Error("Method not implemented.");
    }
    constructor(options?: any);
    text(text: string, x?: number, y?: number, options?: any): this;
    moveDown(lines?: number): this;
    fontSize(size: number): this;
    end(): void;
    // ajoute ici d'autres méthodes si besoin
  }

  export = PDFDocument;
}