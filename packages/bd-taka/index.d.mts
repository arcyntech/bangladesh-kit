/** The Bangladeshi Taka sign, "৳" (U+09F3). */
export declare const TAKA_SIGN: '৳';

export type Lang = 'en' | 'bn';

export interface FormatNumberOptions {
  /** Fraction digits (default 0 for formatNumber). */
  decimals?: number;
  /** Render Bangla digits (০-৯). */
  bangla?: boolean;
}

export interface FormatTakaOptions extends FormatNumberOptions {
  /** `true` (default) → "৳", `false` → no symbol, or a custom string such as "Tk " or "BDT ". */
  symbol?: boolean | string;
  /** Put a space between symbol and amount. Default false. */
  space?: boolean;
}

export interface WordsOptions {
  /** "en" (default) or "bn". */
  lang?: Lang;
}

export interface TakaInWordsOptions extends WordsOptions {
  /** Append "Only" / "মাত্র" (common on cheques and invoices). */
  only?: boolean;
}

export interface CompactOptions extends WordsOptions {
  /** Maximum fraction digits (default 2, trailing zeros dropped). */
  maxDecimals?: number;
}

/** Convert ASCII digits to Bangla digits. */
export declare function toBanglaDigits(input: string | number): string;
/** Convert Bangla digits to ASCII digits. */
export declare function toEnglishDigits(input: string | number): string;
/** Lakh/crore grouped number: formatNumber(1234567) → "12,34,567". */
export declare function formatNumber(amount: number, options?: FormatNumberOptions): string;
/** formatTaka(1234567.5) → "৳12,34,567.50". */
export declare function formatTaka(amount: number, options?: FormatTakaOptions): string;
/** parseTaka("৳১২,৩৪৫") → 12345. Returns NaN for unparseable input. */
export declare function parseTaka(input: string | number): number;
/** Integer in South-Asian words (fractions are truncated). */
export declare function numberToWords(n: number | bigint, options?: WordsOptions): string;
/** Taka amount in words with paisa. */
export declare function takaInWords(amount: number | string, options?: TakaInWordsOptions): string;
/** compact(1250000) → "12.5 Lakh". */
export declare function compact(amount: number, options?: CompactOptions): string;

declare const _default: {
  TAKA_SIGN: typeof TAKA_SIGN;
  toBanglaDigits: typeof toBanglaDigits;
  toEnglishDigits: typeof toEnglishDigits;
  formatNumber: typeof formatNumber;
  formatTaka: typeof formatTaka;
  parseTaka: typeof parseTaka;
  numberToWords: typeof numberToWords;
  takaInWords: typeof takaInWords;
  compact: typeof compact;
};
export default _default;
