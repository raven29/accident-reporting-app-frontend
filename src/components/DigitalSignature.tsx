import { useEffect, useId, useMemo, useState, type ReactNode } from "react";
import * as opentype from "opentype.js";
import dancingScriptFontUrl from "@fontsource/dancing-script/files/dancing-script-latin-600-normal.woff?url";
import { lineCls } from "./accident-form/FormElements";

interface DigitalSignatureProps {
  label: ReactNode;
  value: string;
  onChange: (value: string) => void;
  onBlur?: () => void;
  required?: boolean;
  readOnly?: boolean;
  error?: string;
}

interface SignatureFont {
  getPath(text: string, x: number, y: number, fontSize: number): SignaturePath;
  getAdvanceWidth(
    text: string,
    fontSize: number,
    options?: { kerning?: boolean },
  ): number;
}

interface SignaturePath {
  getBoundingBox(): { x1: number; y1: number; x2: number; y2: number };
  toPathData(decimalPlaces?: number): string;
}

let fontPromise: Promise<SignatureFont> | null = null;

function loadFont(url: string): Promise<SignatureFont> {
  return new Promise((resolve, reject) => {
    opentype.load(url, (error, font) => {
      if (error || !font) {
        reject(error ?? new Error("Unable to load the signature font."));
        return;
      }
      resolve(font);
    });
  });
}

function loadSignatureFont(): Promise<SignatureFont> {
  if (!fontPromise) {
    fontPromise = loadFont(dancingScriptFontUrl);
  }
  return fontPromise;
}

export default function DigitalSignature({
  label,
  value,
  onChange,
  onBlur,
  required = false,
  readOnly = false,
  error,
}: DigitalSignatureProps) {
  const inputId = useId();
  const [font, setFont] = useState<SignatureFont | null>(null);
  const [fontLoadError, setFontLoadError] = useState("");

  useEffect(() => {
    void loadSignatureFont()
      .then(setFont)
      .catch((error: unknown) => {
        setFontLoadError(
          error instanceof Error
            ? error.message
            : "Unable to load signature fonts.",
        );
      });
  }, []);

  const preview = useMemo(() => {
    if (!value.trim() || !font) return "";
    const fontSize = 12;
    const path = font.getPath(value, 5, 28, fontSize);
    const bounds = path.getBoundingBox();
    const width = Math.min(
      150,
      Math.max(72, font.getAdvanceWidth(value, fontSize, { kerning: true })),
    );
    const height = 36;
    return {
      width,
      height,
      viewBox: `${bounds.x1 - 2} ${bounds.y1 - 2} ${bounds.x2 - bounds.x1 + 4} ${bounds.y2 - bounds.y1 + 4}`,
      path: path.toPathData(2),
    };
  }, [font, value]);

  return (
    <div className="h-full">
      <label
        htmlFor={inputId}
        className="mb-1.5 block text-sm font-medium text-heading-text"
      >
        <span className="font-semibold">
          {label}
          {required && (
            <span className="ml-1 text-brand" aria-label="required">
              *
            </span>
          )}
        </span>
      </label>
      <div className="grid min-w-0 grid-cols-2 gap-2">
        <input
          id={inputId}
          type="text"
          value={value}
          readOnly={readOnly}
          disabled={readOnly}
          onChange={(event) => onChange(event.target.value)}
          onBlur={onBlur}
          placeholder="Type your full name"
          className={`${lineCls} !h-11 !w-full min-w-0`}
        />
        <div className="flex h-11 min-w-0 w-full items-center justify-center overflow-hidden rounded-lg border border-field-border bg-white px-1.5">
          {preview ? (
            <svg
              role="img"
              aria-label={`Dancing Script signature preview for ${value}`}
              width={preview.width}
              height={preview.height}
              viewBox={preview.viewBox}
              className="h-8 w-full"
            >
              <path
                fill="#111827"
                stroke="#111827"
                strokeWidth="0.25"
                d={preview.path}
              />
            </svg>
          ) : (
            <span className="truncate text-xs text-muted-text">
              {fontLoadError || "Signature preview"}
            </span>
          )}
        </div>
      </div>
      <div className="min-h-4 text-xs mt-0.5 text-red-700">{error}</div>
    </div>
  );
}
