import type { District } from './index.mjs';

export interface Upazila {
  /** Stable slug: the district id and the name, e.g. "dhaka-savar". Names repeat, ids do not. */
  readonly id: string;
  readonly name: string;
  readonly bn: string;
  readonly districtId: string;
  readonly aliases: readonly string[];
}

export interface Thana {
  /** Stable slug, e.g. "dhaka-dhanmondi". The same as the upazila's id when both share a name. */
  readonly id: string;
  readonly name: string;
  readonly bn: string;
  readonly districtId: string;
  /** The upazila this is the thana of, or null (city thanas, or a thana that covers part of an upazila). */
  readonly upazilaId: string | null;
  /** Short name of the metropolitan police it belongs to, or null outside those cities. */
  readonly metro: 'BMP' | 'CMP' | 'DMP' | 'GMP' | 'KMP' | 'RMP' | 'RPMP' | 'SMP' | null;
  readonly aliases: readonly string[];
}

export interface AreaOptions {
  /** Look only in this district (id, English or Bangla name, or a District). */
  district?: District | string | null;
}

export interface AreaSearchOptions extends AreaOptions {
  /** Maximum results (default 20). */
  limit?: number;
}

export type AreaSearchResult =
  | { type: 'upazila'; score: number; item: Upazila }
  | { type: 'thana'; score: number; item: Thana };

/** All upazilas, or those of one district. Throws RangeError for an unknown district. */
export declare function upazilas(district?: District | string | null): Upazila[];
/** All thanas, or those of one district. Throws RangeError for an unknown district. */
export declare function thanas(district?: District | string | null): Thana[];
/** Find an upazila by English, Bangla or Banglish name. Null when unknown, or when several districts have one. */
export declare function findUpazila(query: string, options?: AreaOptions): Upazila | null;
/** Find a thana by English, Bangla or Banglish name. Null when unknown, or when several districts have one. */
export declare function findThana(query: string, options?: AreaOptions): Thana | null;
/** Search upazilas and thanas by part of a name, best match first. */
export declare function searchAreas(query: string, options?: AreaSearchOptions): AreaSearchResult[];

declare const _default: {
  upazilas: typeof upazilas;
  thanas: typeof thanas;
  findUpazila: typeof findUpazila;
  findThana: typeof findThana;
  searchAreas: typeof searchAreas;
};
export default _default;
