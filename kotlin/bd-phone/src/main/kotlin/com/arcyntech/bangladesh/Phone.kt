@file:JvmName("Phone")

package com.arcyntech.bangladesh

private val VALID = Regex("01[3-9][0-9]{8}")

// Digits with spaces, dashes, dots and brackets between them, and one + before the first digit.
private const val SEPARATORS = "\\t-\\r \\u00a0\\u2000-\\u2015\\u2028-\\u202f\\u205f-\\u2069\\u2212\\u3000\\ufeff().\\[\\]-"
private val WRITTEN = Regex("[$SEPARATORS]*(?:\\+[$SEPARATORS]*)?[0-9][0-9$SEPARATORS]*")

private val OPERATORS = mapOf(
    "013" to "Grameenphone",
    "014" to "Banglalink",
    "015" to "Teletalk",
    "016" to "Robi", // Formerly Airtel, merged into Robi.
    "017" to "Grameenphone",
    "018" to "Robi",
    "019" to "Banglalink",
)

private fun toEnglishDigits(text: String): String =
    text.map { if (it in '০'..'৯') '0' + (it - '০') else it }.joinToString("")

private fun validOrNull(input: String?): String? = normalizePhone(input)?.takeIf(VALID::matches)

/**
 * The 11 digits of a number written in any common way: `+880 1712-345678` and `০১৭১২৩৪৫৬৭৮` both
 * give `01712345678`. Null when it cannot be a mobile number, or has letters or
 * other characters in it.
 *
 * This looks only at the shape. [isValidPhone] also checks the operator prefix.
 */
public fun normalizePhone(input: String?): String? {
    if (input == null) return null
    val text = toEnglishDigits(input)
    if (!WRITTEN.matches(text)) return null
    var digits = text.filter { it in '0'..'9' }.removePrefix("00")
    if (digits.length == 13 && digits.startsWith("880")) {
        digits = digits.drop(3)
    } else if (digits.length == 12 && digits.startsWith("88")) {
        digits = digits.drop(2)
    }
    if (digits.length == 10 && digits.startsWith("1")) digits = "0$digits"
    return digits.takeIf { it.length == 11 && it.startsWith("01") }
}

/** Whether [input] is a Bangladeshi mobile number. */
public fun isValidPhone(input: String?): Boolean = validOrNull(input) != null

/** `+8801712345678`, or null when the number is not valid. */
public fun phoneToE164(input: String?): String? = validOrNull(input)?.let { "+88$it" }

/**
 * The operator that owns the prefix, such as `Grameenphone`, or null when the number is not valid.
 *
 * A number can move to another operator and keep its prefix, so this is not a live lookup.
 */
public fun phoneOperator(input: String?): String? = validOrNull(input)?.let { OPERATORS[it.take(3)] }

/** `01712-345678`, or `+880 1712-345678` when [international] is true. Null when not valid. */
@JvmOverloads
public fun formatPhone(input: String?, international: Boolean = false): String? {
    val number = validOrNull(input) ?: return null
    val local = "${number.take(5)}-${number.drop(5)}"
    return if (international) "+880 ${local.drop(1)}" else local
}

/** Hides the middle digits: `017*****678`. Null when the number is not valid. */
@JvmOverloads
public fun maskPhone(input: String?, visibleStart: Int = 3, visibleEnd: Int = 3, char: Char = '*'): String? {
    require(visibleStart >= 0 && visibleEnd >= 0 && visibleStart + visibleEnd <= 11) {
        "visibleStart and visibleEnd must be 0 or more and at most 11 together"
    }
    val number = validOrNull(input) ?: return null
    return number.take(visibleStart) + char.toString().repeat(11 - visibleStart - visibleEnd) + number.takeLast(visibleEnd)
}
