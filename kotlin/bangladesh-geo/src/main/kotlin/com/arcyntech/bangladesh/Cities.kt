@file:JvmName("Cities")

package com.arcyntech.bangladesh

private object CorporationList {
    val all = rows(CityCorporationsData.text) { _, f ->
        CityCorporation(f[0], f[1], f[2], aliases(f[5]), f[3], f[4])
    }
    val index by lazy { Index(all) }
}

private object MetroList {
    val all = rows(MetrosData.text) { _, f -> Metro(f[0], f[1], f[2], aliases(f[5]), f[3], f[4]) }
    val index by lazy { Index(all) }
}

private object MunicipalityList {
    val all = rows(MunicipalitiesData.text) { d, f ->
        Municipality("$d-${slug(f[0])}", f[0], f[1], aliases(f[2]), d)
    }
    val index by lazy { Index(all) }
}

// Words that say what kind of place it is. The name is what is left.
private val KIND_EN = words(
    "city corporation",
    "municipality",
    "municipal",
    "p[aou]{1,2}r[aou]?s+h?[ao](v|bh)[ao]",
    "metropolitan police",
    "metropolitan area",
    "metropolitan",
    "metro",
    "city",
)
private val KIND_BN =
    Regex("সিটি কর্পোরেশন|সিটি করপোরেশন|সিটি|পৌরসভা|মেট্রোপলিটন পুলিশ|মেট্রোপলিটন এলাকা|মেট্রোপলিটন|মহানগর")

private fun bare(query: String?) = nfc(query.orEmpty()).replace(KIND_EN, "").replace(KIND_BN, "")

/**
 * The 13 city corporations, or those of one [district] (id or name).
 *
 * Throws [IllegalArgumentException] for an unknown district, as every function here does.
 */
@JvmOverloads
public fun cityCorporations(district: String? = null): List<CityCorporation> =
    CorporationList.all.filter(inDistrict(districtId(district)))

/** The 8 metropolitan areas, or that of one [district]. */
@JvmOverloads
public fun metros(district: String? = null): List<Metro> = MetroList.all.filter(inDistrict(districtId(district)))

/** All municipalities (pourashavas), or those of one [district]. */
@JvmOverloads
public fun municipalities(district: String? = null): List<Municipality> =
    MunicipalityList.all.filter(inDistrict(districtId(district)))

/** Finds a city corporation by its name or short name (`DNCC`). Dhaka has two, so `Dhaka` gives null. */
@JvmOverloads
public fun findCityCorporation(query: String?, district: String? = null): CityCorporation? =
    CorporationList.index.find(bare(query), inDistrict(districtId(district)))

/** Finds a metropolitan area by its name or the short name of its police (`DMP`). */
@JvmOverloads
public fun findMetro(query: String?, district: String? = null): Metro? =
    MetroList.index.find(bare(query), inDistrict(districtId(district)))

/** Finds a municipality. Null when more than one district has one of that name. */
@JvmOverloads
public fun findMunicipality(query: String?, district: String? = null): Municipality? =
    MunicipalityList.index.find(bare(query), inDistrict(districtId(district)))

/** The thanas of a metropolitan area. Throws [IllegalArgumentException] for an unknown one. */
public fun metroThanas(metro: String): List<Thana> {
    val found = requireNotNull(findMetro(metro)) { "Unknown metropolitan area: $metro" }
    return thanas().filter { it.metro == found.short }
}

/** Searches city corporations, metropolitan areas and municipalities. Best match first. */
@JvmOverloads
public fun searchCities(query: String?, district: String? = null, limit: Int = 20): List<PlaceMatch<DistrictPlace>> {
    val id = districtId(district)
    val keep = inDistrict(id)
    val name = bare(query)
    var results: List<PlaceMatch<DistrictPlace>> = CorporationList.index.search(name, keep) +
        MetroList.index.search(name, keep) +
        MunicipalityList.index.search(name, keep)
    if (results.isEmpty()) {
        results = listOfNotNull(
            findCityCorporation(query, district),
            findMetro(query, district),
            findMunicipality(query, district),
        ).map { PlaceMatch(it, 0.5) }
    }
    if (results.isEmpty() && id == null) {
        val (start, place) = splitPlace(query) ?: return emptyList()
        return findDistrict(place)?.let { searchCities(start, it.id, limit) }.orEmpty()
    }
    return results.sortedBy { -it.score }.take(limit) // Stable: the kinds stay in this order.
}
