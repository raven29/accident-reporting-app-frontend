declare module "opentype.js" {
  interface FontLike {
    getPath(
      text: string,
      x: number,
      y: number,
      fontSize: number,
    ): {
      getBoundingBox(): { x1: number; y1: number; x2: number; y2: number };
      toPathData(decimalPlaces?: number): string;
    };
    getAdvanceWidth(
      text: string,
      fontSize: number,
      options?: { kerning?: boolean },
    ): number;
  }

  interface BoundingBox {
    x1: number;
    y1: number;
    x2: number;
    y2: number;
  }

  interface FontLoader {
    load(
      url: string,
      callback: (error: Error | null, font: FontLike | null) => void,
    ): void;
  }

  export const load: FontLoader["load"];
}
