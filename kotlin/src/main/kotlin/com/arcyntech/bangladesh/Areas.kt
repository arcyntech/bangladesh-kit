@file:JvmName("Areas")

package com.arcyntech.bangladesh

// Read on the first use, one part at a time, so that an app does not pay for what it does not use.
private object UpazilaList {
    val all = rows(UpazilasData.text) { d, f -> Upazila(areaId(d, f[0]), f[0], f[1], aliases(f[2]), d) }
    val ids = all.mapTo(HashSet()) { it.id }
    val index by lazy { Index(all) }
}

private object ThanaList {
    val all = rows(ThanasData.text) { d, f ->
        Thana(areaId(d, f[0]), f[0], f[1], aliases(f[4]), d, f[2].ifEmpty { null }, f[3].ifEmpty { null })
    }
    val index by lazy { Index(all) }
}

private fun samePlace(upazila: Upazila, thana: Thana) = upazila.id == thana.id || upazila.id == thana.upazilaId

private fun ownName(thana: Thana) = thana.id !in UpazilaList.ids

/**
 * The 503 upazilas, or those of one [district] (id or name).
 *
 * Throws [IllegalArgumentException] for an unknown district, as every function here does.
 */
@JvmOverloads
public fun upazilas(district: String? = null): List<Upazila> =
    UpazilaList.all.filter(inDistrict(districtId(district)))

/** All thanas, or those of one [district]. */
@JvmOverloads
public fun thanas(district: String? = null): List<Thana> = ThanaList.all.filter(inDistrict(districtId(district)))

/**
 * Finds an upazila by an English, Bangla or Banglish name (`Savar`, `সাভার`, `Shavar`).
 *
 * Null when more than one district has it. Add the district (`Kaliganj, Gazipur`) or pass [district].
 */
@JvmOverloads
public fun findUpazila(query: String?, district: String? = null): Upazila? {
    val keep = inDistrict(districtId(district))
    // "Tongi" is not Tongibari: Gazipur has the thanas Tongi East and Tongi West.
    return UpazilaList.index.find(query, keep) { upazila, q ->
        ThanaList.all.any { keep(it) && !samePlace(upazila, it) && ThanaList.index.startsWith(it, q) }
    }
}

/** Finds a thana. The rules are those of [findUpazila]. */
@JvmOverloads
public fun findThana(query: String?, district: String? = null): Thana? {
    val keep = inDistrict(districtId(district))
    return ThanaList.index.find(query, keep) { thana, q ->
        UpazilaList.all.any { keep(it) && !samePlace(it, thana) && UpazilaList.index.startsWith(it, q) }
    }
}

/**
 * Searches upazilas and thanas by a part of a name. Best match first, upazilas before thanas.
 *
 * A thana that is the same place as an upazila is not listed twice.
 */
@JvmOverloads
public fun searchAreas(query: String?, district: String? = null, limit: Int = 20): List<PlaceMatch<DistrictPlace>> {
    val id = districtId(district)
    val keep = inDistrict(id)
    var results: List<PlaceMatch<DistrictPlace>> =
        UpazilaList.index.search(query, keep) + ThanaList.index.search(query) { ownName(it) && keep(it) }
    if (results.isEmpty()) {
        results = listOfNotNull(findUpazila(query, district), findThana(query, district)?.takeIf(::ownName))
            .map { PlaceMatch(it, 0.5) }
    }
    // "Uttara, Dhaka": no area has this name, but two thanas of Dhaka start with it.
    if (results.isEmpty() && id == null) {
        val (name, place) = splitPlace(query) ?: return emptyList()
        return findDistrict(place)?.let { searchAreas(name, it.id, limit) }.orEmpty()
    }
    return results.sortedBy { -it.score }.take(limit) // Stable: upazilas stay before thanas.
}
