import type { District } from './index.mjs';
import type { Thana } from './areas.mjs';

export type MetroShort = 'BMP' | 'CMP' | 'DMP' | 'GMP' | 'KMP' | 'RMP' | 'RPMP' | 'SMP';

export interface CityCorporation {
  /** Stable slug, e.g. "dhaka-north". */
  readonly id: string;
  /** The city, without "City Corporation", e.g. "Dhaka North". */
  readonly name: string;
  readonly bn: string;
  /** Short name, e.g. "DNCC". */
  readonly short: string;
  readonly districtId: string;
  readonly aliases: readonly string[];
}

/** A metropolitan area: a city with its own police. */
export interface Metro {
  /** Stable slug, e.g. "dmp". */
  readonly id: string;
  /** The city, e.g. "Dhaka". */
  readonly name: string;
  readonly bn: string;
  /** Short name of its police, the same as `Thana.metro`. */
  readonly short: MetroShort;
  readonly districtId: string;
  readonly aliases: readonly string[];
}

/** A municipality (pourashava). */
export interface Municipality {
  /** Stable slug: the district id and the name, e.g. "dhaka-savar". Names repeat, ids do not. */
  readonly id: string;
  readonly name: string;
  readonly bn: string;
  readonly districtId: string;
  readonly aliases: readonly string[];
}

export interface CityOptions {
  /** Look only in this district (id, English or Bangla name, or a District). */
  district?: District | string | null;
}

export interface CitySearchOptions extends CityOptions {
  /** Maximum results (default 20). */
  limit?: number;
}

export type CitySearchResult =
  | { type: 'cityCorporation'; score: number; item: CityCorporation }
  | { type: 'metro'; score: number; item: Metro }
  | { type: 'municipality'; score: number; item: Municipality };

/** The 13 city corporations, or those of one district. Throws RangeError for an unknown district. */
export declare function cityCorporations(district?: District | string | null): CityCorporation[];
/** The 8 metropolitan areas, or that of one district. Throws RangeError for an unknown district. */
export declare function metros(district?: District | string | null): Metro[];
/** All municipalities, or those of one district. Throws RangeError for an unknown district. */
export declare function municipalities(district?: District | string | null): Municipality[];
/** The thanas of a metropolitan area, given by name, short name or object. Throws RangeError when unknown. */
export declare function metroThanas(metro: Metro | string): Thana[];
/** Find a city corporation by name or short name. "Dhaka" has two, so it returns null. */
export declare function findCityCorporation(query: string, options?: CityOptions): CityCorporation | null;
/** Find a metropolitan area by name or by the short name of its police. */
export declare function findMetro(query: string, options?: CityOptions): Metro | null;
/** Find a municipality. Null when unknown, or when several districts have one of that name. */
export declare function findMunicipality(query: string, options?: CityOptions): Municipality | null;
/** Search city corporations, metropolitan areas and municipalities, best match first. */
export declare function searchCities(query: string, options?: CitySearchOptions): CitySearchResult[];

declare const _default: {
  cityCorporations: typeof cityCorporations;
  metros: typeof metros;
  municipalities: typeof municipalities;
  metroThanas: typeof metroThanas;
  findCityCorporation: typeof findCityCorporation;
  findMetro: typeof findMetro;
  findMunicipality: typeof findMunicipality;
  searchCities: typeof searchCities;
};
export default _default;
