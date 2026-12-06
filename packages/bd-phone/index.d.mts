export type Operator = 'Grameenphone' | 'Banglalink' | 'Teletalk' | 'Robi';

/** Prefix → operator (original allocation; numbers may have been ported). */
export declare const OPERATORS: Readonly<Record<'013' | '014' | '015' | '016' | '017' | '018' | '019', Operator>>;

export interface FormatOptions {
  /** "local" (default) → "01712-345678"; "international" → "+880 1712-345678". */
  style?: 'local' | 'international';
}

export interface MaskOptions {
  /** Digits kept at the start (default 3). */
  visibleStart?: number;
  /** Digits kept at the end (default 3). */
  visibleEnd?: number;
  /** Mask character (default "*"). */
  char?: string;
}

export interface ParsedPhone {
  input: unknown;
  normalized: string | null;
  valid: boolean;
  e164: string | null;
  operator: Operator | null;
  prefix: string | null;
}

/** normalize("+880 1712-345678") → "01712345678"; null if it is not a BD mobile shape. */
export declare function normalize(input: string | number): string | null;
/** True when the normalized number matches ^01[3-9]\d{8}$. */
export declare function isValid(input: string | number): boolean;
/** "+8801712345678" or null. */
export declare function toE164(input: string | number): string | null;
/** Operator by prefix, or null. */
export declare function operator(input: string | number): Operator | null;
/** "01712-345678" or null. */
export declare function format(input: string | number, options?: FormatOptions): string | null;
/** "017*****678" or null. */
export declare function maskPhone(input: string | number, options?: MaskOptions): string | null;
/** Normalize, validate and detect the operator in one call. */
export declare function parse(input: unknown): ParsedPhone;

declare const _default: {
  OPERATORS: typeof OPERATORS;
  normalize: typeof normalize;
  isValid: typeof isValid;
  toE164: typeof toE164;
  operator: typeof operator;
  format: typeof format;
  maskPhone: typeof maskPhone;
  parse: typeof parse;
};
export default _default;
