@file:JvmName("Postcodes")

package com.arcyntech.bangladesh

private object PostcodeList {
    val all = rows(PostcodesData.text) { d, f -> Postcode(f[0], f[1], f[2], d) }.sortedBy { it.code }
    val byCode = all.associateBy { it.code }
    val keys by lazy { all.associateWith { listOf(key(it.office), key(it.bn)) } }
    val heard by lazy { keys.mapValues { (_, own) -> own.map(::sound) } }
}

private val DIGITS = Regex("[0-9]+")

private fun toEnglishDigits(text: String): String =
    text.map { if (it in '০'..'৯') '0' + (it - '০') else it }.joinToString("")

/**
 * Every postcode, or those of one [district] (id or name).
 *
 * Throws [IllegalArgumentException] for an unknown district.
 */
@JvmOverloads
public fun postcodes(district: String? = null): List<Postcode> {
    val id = districtId(district)
    return PostcodeList.all.filter { id == null || it.districtId == id }
}

/** Looks up a code: `1207`, `১২০৭` or `Dhaka-1207`. Null when it is not in the list. */
public fun findPostcode(value: String?): Postcode? =
    DIGITS.findAll(toEnglishDigits(value.orEmpty())).toList().singleOrNull()?.let { PostcodeList.byCode[it.value] }

/** Searches by the name of the post office or by the first digits of the code. Best match first. */
@JvmOverloads
public fun searchPostcodes(query: String?, district: String? = null, limit: Int = 20): List<Postcode> {
    val list = postcodes(district)
    val q = key(toEnglishDigits(query.orEmpty()))
    if (q.isEmpty()) return emptyList()
    if (DIGITS.matches(q)) return list.filter { it.code.startsWith(q) }.take(limit)
    val s = sound(q)
    fun rank(postcode: Postcode): Int {
        val keys = PostcodeList.keys.getValue(postcode)
        val heard = PostcodeList.heard.getValue(postcode)
        return when {
            q in keys -> 0
            s in heard -> 1
            keys.any { it.startsWith(q) } -> 2
            keys.any { q in it } -> 3
            s.length >= 4 && heard.any { it.startsWith(s) } -> 4
            else -> 5
        }
    }
    // The list is sorted by code, and a stable sort keeps every rank in that order.
    return list.map { it to rank(it) }.filter { it.second < 5 }.sortedBy { it.second }.take(limit).map { it.first }
}
