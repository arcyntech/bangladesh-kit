@file:JvmName("Districts")

package com.arcyntech.bangladesh

private val DIVISIONS = rows(DivisionsData.text) { _, f -> Division(f[0], f[1], f[2], aliases(f[3])) }
private val DISTRICTS =
    rows(DistrictsData.text) { division, f -> District(f[0], f[1], f[2], aliases(f[3]), division) }

private val KIND_EN = words("district", "zila", "zilla", "division")
private val KIND_BN = Regex("জেলা|বিভাগ")
private val PUNCTUATION = Regex("['’`.\\-_,()]|$SPACE")

private fun districtKey(text: String) =
    nfc(text).lowercase().replace(KIND_EN, "").replace(KIND_BN, "").replace(PUNCTUATION, "")

private fun <T : Place> keysOf(places: List<T>): Map<T, List<String>> =
    places.associateWith { p -> (listOf(p.id, p.name, p.bn) + p.aliases).map(::districtKey) }

private val DIVISION_KEYS = keysOf(DIVISIONS)
private val DISTRICT_KEYS = keysOf(DISTRICTS)

/** The exact name, then a unique start of a name, then the closest typo. */
private fun <T : Place> findByKey(query: String?, keys: Map<T, List<String>>): T? {
    val q = districtKey(query.orEmpty())
    if (q.isEmpty()) return null
    keys.entries.firstOrNull { q in it.value }?.let { return it.key }
    if (q.length >= 3) {
        val prefixed = keys.filterValues { own -> own.any { it.startsWith(q) } }.keys
        if (prefixed.size == 1) return prefixed.single()
    }
    if (q.length >= 4) {
        val distances = keys.mapValues { (_, own) -> own.minOf { distance(q, it) } }
        val best = distances.values.min()
        val closest = distances.filterValues { it == best }.keys
        if (best <= (if (q.length >= 8) 2 else 1) && closest.size == 1) return closest.single()
    }
    return null
}

/** The 8 divisions. */
public fun divisions(): List<Division> = DIVISIONS

/**
 * The 64 districts, or those of one [division] (id or name).
 *
 * Throws [IllegalArgumentException] for an unknown division.
 */
@JvmOverloads
public fun districts(division: String? = null): List<District> {
    if (division == null) return DISTRICTS
    val found = requireNotNull(findDivision(division)) { "Unknown division: $division" }
    return DISTRICTS.filter { it.divisionId == found.id }
}

/** Finds a division by its id or by an English or Bangla name, also with a small typo. */
public fun findDivision(query: String?): Division? = findByKey(query, DIVISION_KEYS)

/**
 * Finds a district by its id or by an English or Bangla name, also with an old spelling
 * (`Chittagong`) or a small typo.
 */
public fun findDistrict(query: String?): District? = findByKey(query, DISTRICT_KEYS)

/** The division of a [district] (id or name), or null when the district is not known. */
public fun divisionOf(district: String?): Division? =
    findDistrict(district)?.let { found -> DIVISIONS.first { it.id == found.divisionId } }

/** Searches divisions and districts by a part of any name. Best match first, divisions before districts. */
@JvmOverloads
public fun searchDistricts(query: String?, limit: Int = 20): List<PlaceMatch<Place>> {
    val q = districtKey(query.orEmpty())
    if (q.isEmpty()) return emptyList()
    fun score(keys: List<String>) = when {
        q in keys -> 3.0
        keys.any { it.startsWith(q) } -> 2.0
        keys.any { q in it } -> 1.0
        else -> 0.0
    }
    val results = (DIVISION_KEYS + DISTRICT_KEYS)
        .map { (place, keys) -> PlaceMatch(place, score(keys)) }
        .filter { it.score > 0 }
        .sortedWith(compareBy({ -it.score }, { it.place !is Division }, { it.place.name.lowercase() }))
    return results.ifEmpty { listOfNotNull(findDistrict(query)?.let { PlaceMatch(it, 0.5) }) }.take(limit)
}

/** The id of a district given by the user of a function, or null for none. */
internal fun districtId(district: String?): String? =
    district?.let { requireNotNull(findDistrict(it)) { "Unknown district: $it" }.id }
