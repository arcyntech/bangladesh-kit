export type DivisionId =
  | 'barishal'
  | 'chattogram'
  | 'dhaka'
  | 'khulna'
  | 'mymensingh'
  | 'rajshahi'
  | 'rangpur'
  | 'sylhet';

export interface Division {
  /** Stable slug, e.g. "chattogram". */
  readonly id: DivisionId;
  /** Official English name, e.g. "Chattogram". */
  readonly name: string;
  /** Bangla name, e.g. "চট্টগ্রাম". */
  readonly bn: string;
  /** Older or alternative spellings, e.g. ["Chittagong"]. */
  readonly aliases: readonly string[];
}

export interface District {
  /** Stable slug, e.g. "coxs-bazar". */
  readonly id: string;
  readonly name: string;
  readonly bn: string;
  readonly divisionId: DivisionId;
  readonly aliases: readonly string[];
}

export type SearchResult =
  | { type: 'division'; score: number; item: Division }
  | { type: 'district'; score: number; item: District };

export interface SearchOptions {
  /** Maximum results (default 20). */
  limit?: number;
}

/** The 8 divisions. */
export declare function divisions(): Division[];
/** All 64 districts, or only those in one division (id, English or Bangla name). */
export declare function districts(division?: DivisionId | string): District[];
/** Find a division by id / English / Bangla / old spelling. */
export declare function findDivision(query: string): Division | null;
/** Find a district by id / English / Bangla / old spelling; tolerant of case, spacing and small typos. */
export declare function findDistrict(query: string): District | null;
/** The division of a district object or district query. */
export declare function divisionOf(district: District | string): Division | null;
/** Ranked search across divisions and districts. */
export declare function search(query: string, options?: SearchOptions): SearchResult[];

declare const _default: {
  divisions: typeof divisions;
  districts: typeof districts;
  findDivision: typeof findDivision;
  findDistrict: typeof findDistrict;
  divisionOf: typeof divisionOf;
  search: typeof search;
};
export default _default;
