import type { District } from './index.mjs';
import type { Upazila } from './areas.mjs';

export interface Union {
  /** Stable slug: the upazila id and the name, e.g. "dhaka-savar-ashulia". Names repeat, ids do not. */
  readonly id: string;
  readonly name: string;
  readonly bn: string;
  readonly upazilaId: string;
  readonly districtId: string;
  readonly aliases: readonly string[];
}

export interface UnionOptions {
  /** Look only in this upazila (id, name, or an Upazila). Add the district when its name repeats. */
  upazila?: Upazila | string | null;
  /** Look only in this district (id, English or Bangla name, or a District). */
  district?: District | string | null;
}

export interface UnionSearchOptions extends UnionOptions {
  /** Maximum results (default 20). */
  limit?: number;
}

/** All unions, or those of an upazila or a district. Throws RangeError for an unknown one. */
export declare function unions(options?: UnionOptions): Union[];
/** Find a union. Many names repeat and return null; add the upazila or district ("Ashulia, Savar"). */
export declare function findUnion(query: string, options?: UnionOptions): Union | null;
/** Search unions by part of a name, best match first. */
export declare function searchUnions(query: string, options?: UnionSearchOptions): Union[];

declare const _default: {
  unions: typeof unions;
  findUnion: typeof findUnion;
  searchUnions: typeof searchUnions;
};
export default _default;
