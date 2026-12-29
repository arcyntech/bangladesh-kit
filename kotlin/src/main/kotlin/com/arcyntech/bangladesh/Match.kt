package com.arcyntech.bangladesh

import java.text.Normalizer

/** One space of any kind. Java and Android do not agree on what `\s` is, so it is written out. */
internal const val SPACE: String =
    "[ \\t\\n\\u000b\\f\\r\\u00a0\\u1680\\u2000-\\u200a\\u2028\\u2029\\u202f\\u205f\\u3000\\ufeff]"

internal val EDGES = Regex("^$SPACE+|$SPACE+$")

/** A regex for whole English words. `\b` is different in Java and Android as well. */
internal fun words(vararg patterns: String): Regex =
    Regex("(?<![A-Za-z0-9_])(${patterns.joinToString("|")})(?![A-Za-z0-9_])", RegexOption.IGNORE_CASE)

internal fun nfc(text: String): String = Normalizer.normalize(text, Normalizer.Form.NFC)

private val KIND_EN =
    words("up[ao]?[zj][ie]ll?a", "thana", "ps", "police station", "model", "district", "zila", "zilla")
private val KIND_BN = Regex("উপজেলা|থানা|মডেল|জেলা")
private val PUNCTUATION = Regex("['’`.\\-_,()/]|$SPACE")

/** Lower case, without spaces, punctuation and words like "upazila" or "থানা". */
internal fun key(text: String): String =
    nfc(text).lowercase().replace(KIND_EN, "").replace(KIND_BN, "").replace(PUNCTUATION, "")

// Letters that people swap when they write Bangla names in English letters (Shavar, Savar), and
// Bangla letters that sound the same.
private val SOUNDS = listOf(
    "ph" to "f",
    "([bcdgjkst])h+" to "$1",
    "v|w(?=[aeiou])" to "b",
    "z" to "j",
    "q|ck" to "k",
    "x" to "ks",
    "oo|ou" to "u",
    "ee|ie|y" to "i",
    "o" to "a",
    "e" to "i",
    "h$" to "",
    "ঁ|্|\u200c|\u200d" to "",
    "ী" to "ি",
    "ূ" to "ু",
    "ণ" to "ন",
    "[শষ]" to "স",
    "ড\u09bc|ঢ\u09bc" to "র",
    "ং" to "ঙ",
    "ঙগ" to "ঙ",
    "([^0-9])\\1+" to "$1",
).map { (from, to) -> Regex(from) to to }

/** What a key sounds like, so that spellings of one name come out the same. */
internal fun sound(key: String): String = SOUNDS.fold(key) { text, (from, to) -> text.replace(from, to) }

/** The number of letters to add, remove or change to get from [a] to [b]. */
internal fun distance(a: String, b: String): Int {
    val row = IntArray(b.length + 1) { it }
    for (i in 1..a.length) {
        var diagonal = row[0]
        row[0] = i
        for (j in 1..b.length) {
            val above = row[j]
            val change = diagonal + if (a[i - 1] == b[j - 1]) 0 else 1
            row[j] = minOf(above + 1, row[j - 1] + 1, change)
            diagonal = above
        }
    }
    return row[b.length]
}
