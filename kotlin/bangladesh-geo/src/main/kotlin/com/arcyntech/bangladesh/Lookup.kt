package com.arcyntech.bangladesh

import kotlin.math.abs

/** The keys of the names of every district, without its id. */
internal object DistrictNames {
    val keys: Map<String, List<String>> =
        districts().associate { d -> d.id to (listOf(d.name, d.bn) + d.aliases).map(::key) }
}

/** Every key of every place, worked out once. */
internal class Index<T : DistrictPlace>(val places: List<T>, withDistrict: Boolean = true) {
    private val names = HashMap<String, LinkedHashSet<T>>()
    private val sounds = HashMap<String, LinkedHashSet<T>>()
    private val keys = HashMap<T, List<String>>()
    private val heard = HashMap<T, List<String>>()

    init {
        for (place in places) {
            val short = when (place) {
                is CityCorporation -> listOf(place.short)
                is Metro -> listOf(place.short)
                else -> emptyList()
            }
            val own = (listOf(place.name, place.bn) + short + place.aliases).map(::key).distinct()
            keys[place] = own
            heard[place] = own.map(::sound)
            // "Kaliganj, Gazipur" and "Gazipur Kaliganj" both say which Kaliganj is meant.
            val near = if (withDistrict) DistrictNames.keys.getValue(place.districtId) else emptyList()
            val both = own.flatMap { k -> near.flatMap { d -> listOf(k + d, d + k) } }
            for (k in listOf(key(place.id)) + own + both) {
                names.getOrPut(k) { LinkedHashSet() } += place
                sounds.getOrPut(sound(k)) { LinkedHashSet() } += place
            }
        }
    }

    /** Whether a name of [place] starts with [q]. */
    fun startsWith(place: T, q: String): Boolean = keys.getValue(place).any { it.startsWith(q) }

    /**
     * The exact name, then a spelling that sounds the same, then a unique start of a name, then the
     * closest typo. [keep] limits the places. [rival] says that the start could mean something else.
     */
    fun find(query: String?, keep: (T) -> Boolean, rival: (T, String) -> Boolean = { _, _ -> false }): T? {
        val q = key(query.orEmpty())
        if (q.isEmpty()) return null
        for (known in listOf(names[q], sounds[sound(q)])) {
            val found = known.orEmpty().filter(keep)
            if (found.isNotEmpty()) return found.singleOrNull()
        }

        val kept = places.filter(keep)
        if (q.length >= 3) {
            val prefixed = kept.filter { startsWith(it, q) }
            if (prefixed.isNotEmpty()) return prefixed.singleOrNull()?.takeUnless { rival(it, q) }
        }
        if (q.length >= 5) {
            var best = if (q.length >= 8) 2 else 1
            val most = best
            val closest = LinkedHashSet<T>()
            for (place in kept) {
                for (k in keys.getValue(place)) {
                    if (abs(k.length - q.length) > most) continue
                    val d = distance(q, k)
                    if (d < best) closest.clear()
                    if (d <= best) {
                        best = d
                        closest += place
                    }
                }
            }
            return closest.singleOrNull()
        }
        return null
    }

    /** Every place that matches, best first and then by name. */
    fun search(query: String?, keep: (T) -> Boolean): List<PlaceMatch<T>> {
        val q = key(query.orEmpty())
        if (q.isEmpty()) return emptyList()
        val s = sound(q)
        fun score(place: T): Double {
            val own = keys.getValue(place)
            return when {
                names[q].orEmpty().contains(place) -> 3.0
                own.any { it.startsWith(q) } -> 2.0
                own.any { q in it } -> 1.0
                s.length >= 4 && heard.getValue(place).any { it.startsWith(s) } -> 0.5
                else -> 0.0
            }
        }
        return places.filter(keep)
            .map { PlaceMatch(it, score(it)) }
            .filter { it.score > 0 }
            .sortedWith(compareBy({ -it.score }, { it.place.name.lowercase() }, { it.place.id }))
    }
}

/** The filter for places in one district. */
internal fun inDistrict(id: String?): (DistrictPlace) -> Boolean = { id == null || it.districtId == id }

/** Splits "Uttara, Dhaka" into the name and what follows the first comma. */
internal fun splitPlace(query: String?): Pair<String, String>? =
    query?.takeIf { ',' in it }?.let { it.substringBefore(',') to it.substringAfter(',') }
