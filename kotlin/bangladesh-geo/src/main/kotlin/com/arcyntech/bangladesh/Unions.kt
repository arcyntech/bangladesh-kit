@file:JvmName("Unions")

package com.arcyntech.bangladesh

private object UnionList {
    val all = run {
        val districtOf = upazilas().associate { it.id to it.districtId }
        rows(UnionsData.text) { u, f ->
            Union("$u-${slug(f[0])}", f[0], f[1], aliases(f[2]), districtOf.getValue(u), u)
        }
    }
    val index by lazy { Index(all, withDistrict = false) }
}

private val KIND_EN = words("union parishad", "union")
private val KIND_BN = Regex("ইউনিয\u09bcন পরিষদ|ইউনিয\u09bcন")

private fun bare(query: String?) = nfc(query.orEmpty()).replace(KIND_EN, "").replace(KIND_BN, "")

private fun within(upazila: String?, district: String?): (Union) -> Boolean {
    val inDistrict = districtId(district)
    val inUpazila = upazila?.let {
        requireNotNull(findUpazila(it, district)) { "Unknown upazila, or one that needs its district: $it" }.id
    }
    return { (inDistrict == null || it.districtId == inDistrict) && (inUpazila == null || it.upazilaId == inUpazila) }
}

/** What "Savar", "Savar, Dhaka" or "Dhaka" after a comma can mean, the likeliest first. */
private fun placesOf(text: String): List<(Union) -> Boolean> {
    val k = key(text)
    val exact = DistrictNames.keys.entries.firstOrNull { k in it.value }?.key
    val upazila = findUpazila(text)?.id
    val district = findDistrict(text)?.id
    return buildList {
        if (exact != null) add { it.districtId == exact }
        if (upazila != null) add { it.upazilaId == upazila }
        if (district != null) add { it.districtId == district }
    }
}

/**
 * All unions, or those of one [upazila] or [district] (id or name).
 *
 * Throws [IllegalArgumentException] for an unknown one, and for the name of an upazila that several
 * districts have. Pass the district too then, or the id of the upazila.
 */
@JvmOverloads
public fun unions(upazila: String? = null, district: String? = null): List<Union> =
    UnionList.all.filter(within(upazila, district))

/**
 * Finds a union by an English, Bangla or Banglish name.
 *
 * Many names repeat, and those give null. Add the upazila or the district (`Ashulia, Savar`) or pass
 * [upazila] or [district].
 */
@JvmOverloads
public fun findUnion(query: String?, upazila: String? = null, district: String? = null): Union? {
    val keep = within(upazila, district)
    val (name, place) = splitPlace(query) ?: return UnionList.index.find(bare(query), keep)
    return placesOf(place).firstNotNullOfOrNull { inPlace ->
        UnionList.index.find(bare(name), { keep(it) && inPlace(it) })
    }
}

/** Searches unions by a part of a name, best match first. `Rampur, Cumilla` looks in one district. */
@JvmOverloads
public fun searchUnions(
    query: String?,
    upazila: String? = null,
    district: String? = null,
    limit: Int = 20,
): List<Union> {
    val keep = within(upazila, district)
    val split = splitPlace(query)
    val filters = if (split == null) listOf { _: Union -> true } else placesOf(split.second)
    for (inPlace in filters) {
        val results = UnionList.index.search(bare(split?.first ?: query)) { keep(it) && inPlace(it) }
        if (results.isNotEmpty()) return results.take(limit).map { it.place }
    }
    return listOfNotNull(findUnion(query, upazila, district)).take(limit)
}
