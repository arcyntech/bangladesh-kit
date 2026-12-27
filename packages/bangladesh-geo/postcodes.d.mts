import type { District } from './index.mjs';

export interface Postcode {
  /** Four digits, e.g. "1340". */
  readonly code: string;
  /** Post office name, e.g. "Savar". */
  readonly office: string;
  readonly bn: string;
  readonly districtId: string;
}

export interface PostcodeSearchOptions {
  /** Look only in this district (id, English or Bangla name, or a District). */
  district?: District | string | null;
  /** Maximum results (default 20). */
  limit?: number;
}

/** Every postcode, or those of one district. Throws RangeError for an unknown district. */
export declare function postcodes(district?: District | string | null): Postcode[];
/** Look up a code: 1207, "1207", "১২০৭" or "Dhaka-1207". Null when it is not in the list. */
export declare function findPostcode(value: string | number): Postcode | null;
/** Search by post office name, or by the first digits of a code. */
export declare function searchPostcodes(query: string, options?: PostcodeSearchOptions): Postcode[];

declare const _default: {
  postcodes: typeof postcodes;
  findPostcode: typeof findPostcode;
  searchPostcodes: typeof searchPostcodes;
};
export default _default;
