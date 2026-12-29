@file:JvmName("Taka")

package com.arcyntech.bangladesh

import java.math.BigDecimal
import java.math.BigInteger
import java.math.RoundingMode

/** The language of the words. */
public enum class TakaLang {
    /** English, such as "Five Hundred Taka". */
    EN,

    /** Bangla, such as "পাঁচশত টাকা". */
    BN,
}

private val EN_ONES = listOf(
    "Zero", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine",
    "Ten", "Eleven", "Twelve", "Thirteen", "Fourteen", "Fifteen", "Sixteen", "Seventeen", "Eighteen", "Nineteen",
)
private val EN_TENS =
    listOf("", "", "Twenty", "Thirty", "Forty", "Fifty", "Sixty", "Seventy", "Eighty", "Ninety")

// Bangla has its own word for every number up to 99.
private val BN_WORDS = listOf(
    "শূন্য", "এক", "দুই", "তিন", "চার", "পাঁচ", "ছয়", "সাত", "আট", "নয়",
        "দশ", "এগারো", "বারো", "তেরো", "চৌদ্দ", "পনেরো", "ষোলো", "সতেরো", "আঠারো", "উনিশ",
        "বিশ", "একুশ", "বাইশ", "তেইশ", "চব্বিশ", "পঁচিশ", "ছাব্বিশ", "সাতাশ", "আঠাশ", "ঊনত্রিশ",
        "ত্রিশ", "একত্রিশ", "বত্রিশ", "তেত্রিশ", "চৌত্রিশ", "পঁয়ত্রিশ", "ছত্রিশ", "সাঁইত্রিশ", "আটত্রিশ", "ঊনচল্লিশ",
        "চল্লিশ", "একচল্লিশ", "বিয়াল্লিশ", "তেতাল্লিশ", "চুয়াল্লিশ", "পঁয়তাল্লিশ", "ছেচল্লিশ", "সাতচল্লিশ", "আটচল্লিশ", "ঊনপঞ্চাশ",
        "পঞ্চাশ", "একান্ন", "বাহান্ন", "তিপ্পান্ন", "চুয়ান্ন", "পঞ্চান্ন", "ছাপ্পান্ন", "সাতান্ন", "আটান্ন", "ঊনষাট",
        "ষাট", "একষট্টি", "বাষট্টি", "তেষট্টি", "চৌষট্টি", "পঁয়ষট্টি", "ছেষট্টি", "সাতষট্টি", "আটষট্টি", "ঊনসত্তর",
        "সত্তর", "একাত্তর", "বাহাত্তর", "তিয়াত্তর", "চুয়াত্তর", "পঁচাত্তর", "ছিয়াত্তর", "সাতাত্তর", "আটাত্তর", "ঊনআশি",
        "আশি", "একাশি", "বিরাশি", "তিরাশি", "চুরাশি", "পঁচাশি", "ছিয়াশি", "সাতাশি", "অষ্টাশি", "ঊননব্বই",
        "নব্বই", "একানব্বই", "বিরানব্বই", "তিরানব্বই", "চুরানব্বই", "পঁচানব্বই", "ছিয়ানব্বই", "সাতানব্বই", "আটানব্বই", "নিরানব্বই",
)

private class Words(
    val thousand: String,
    val lakh: String,
    val crore: String,
    val minus: String,
    val taka: String,
    val paisa: String,
    val only: String,
)

private val EN = Words("Thousand", "Lakh", "Crore", "Minus", "Taka", "Paisa", "Only")
private val BN = Words("হাজার", "লক্ষ", "কোটি", "ঋণাত্মক", "টাকা", "পয়সা", "মাত্র")

private fun wordsOf(lang: TakaLang) = if (lang == TakaLang.BN) BN else EN

private fun small(n: Int, lang: TakaLang): String = when {
    lang == TakaLang.BN -> BN_WORDS[n]
    n < 20 -> EN_ONES[n]
    n % 10 == 0 -> EN_TENS[n / 10]
    else -> "${EN_TENS[n / 10]}-${EN_ONES[n % 10]}"
}

private fun belowCrore(n: Int, lang: TakaLang): String {
    val words = wordsOf(lang)
    val lakh = n / 100_000
    val thousand = n / 1000 % 100
    val hundred = n / 100 % 10
    val rest = n % 100
    return listOfNotNull(
        if (lakh > 0) "${small(lakh, lang)} ${words.lakh}" else null,
        if (thousand > 0) "${small(thousand, lang)} ${words.thousand}" else null,
        if (hundred > 0) small(hundred, lang) + (if (lang == TakaLang.BN) "শত" else " Hundred") else null,
        if (rest > 0) small(rest, lang) else null,
    ).joinToString(" ")
}

private val CRORE = BigInteger.valueOf(10_000_000)

private fun integerWords(n: BigInteger, lang: TakaLang): String {
    if (n.signum() == 0) return small(0, lang)
    val (crores, rest) = n.divideAndRemainder(CRORE)
    return listOfNotNull(
        if (crores.signum() > 0) "${integerWords(crores, lang)} ${wordsOf(lang).crore}" else null,
        if (rest.signum() > 0) belowCrore(rest.toInt(), lang) else null,
    ).joinToString(" ")
}

/** The number as it prints, because 1.005 as a double is a little less than 1.005. */
private fun decimal(amount: Number): BigDecimal {
    if (amount is BigDecimal) return amount
    require(amount !is Double || amount.isFinite()) { "The amount must be a finite number: $amount" }
    require(amount !is Float || amount.isFinite()) { "The amount must be a finite number: $amount" }
    return BigDecimal(amount.toString())
}

private fun BigDecimal.rounded(decimals: Int) = setScale(decimals, RoundingMode.HALF_UP)

private val PAIRS = Regex("(?<=[0-9])(?=([0-9]{2})+$)")

/** Groups the digits before the point, without the sign: 1234567.5 becomes 12,34,567.5. */
private fun grouped(number: BigDecimal): String {
    val text = number.abs().toPlainString()
    val whole = text.substringBefore('.')
    val fraction = text.drop(whole.length)
    if (whole.length <= 3) return text
    return "${whole.dropLast(3).replace(PAIRS, ",")},${whole.takeLast(3)}$fraction"
}

/**
 * Groups a number by lakh and crore: 1234567 becomes `12,34,567`.
 *
 * Halves are rounded away from zero. Throws [IllegalArgumentException] for NaN and infinity.
 */
@JvmOverloads
public fun formatNumber(amount: Number, decimals: Int = 0, bangla: Boolean = false): String {
    require(decimals in 0..20) { "decimals must be between 0 and 20" }
    val rounded = decimal(amount).rounded(decimals)
    val text = (if (rounded.signum() < 0) "-" else "") + grouped(rounded)
    return if (bangla) toBanglaDigits(text) else text
}

/**
 * Formats an amount: 1234567.5 becomes `৳12,34,567.50`.
 *
 * Pass an empty [symbol] to leave the sign out, or another one such as `Tk` or `BDT`.
 */
@JvmOverloads
public fun formatTaka(
    amount: Number,
    decimals: Int = 2,
    bangla: Boolean = false,
    symbol: String = "৳",
    space: Boolean = false,
): String {
    val text = formatNumber(amount, decimals, bangla)
    if (symbol.isEmpty()) return text
    val sign = if (space) "$symbol " else symbol
    return if (text.startsWith("-")) "-$sign${text.drop(1)}" else "$sign$text"
}

// One space of any kind. Java and Android do not agree on what `\s` is, so it is written out.
private const val SPACE =
    "[ \\t\\n\\u000b\\f\\r\\u00a0\\u1680\\u2000-\\u200a\\u2028\\u2029\\u202f\\u205f\\u3000\\ufeff]"
private val EDGES = Regex("^$SPACE+|$SPACE+$")
private val PARENTHESES = Regex("\\((.*)\\)")
private val CURRENCY = Regex("৳|টাকা|bdt|tk\\.?|taka", RegexOption.IGNORE_CASE)
private val SLASH = Regex("/-$SPACE*$")
private val SEPARATORS = Regex("[,_]|$SPACE")
private val AMOUNT = Regex("[0-9]+\\.?[0-9]*|\\.[0-9]+")

/**
 * Reads an amount that a person typed: `৳১২,৩৪৫`, `Tk 500`, `1,000/-` or `(250)` for -250.
 *
 * Null when it is not an amount.
 */
public fun parseTaka(input: String?): BigDecimal? {
    if (input == null) return null
    var text = toEnglishDigits(input).replace(EDGES, "")
    var negative = false
    PARENTHESES.matchEntire(text)?.let {
        negative = true
        text = it.groupValues[1]
    }
    text = text.replace(CURRENCY, "").replace(SLASH, "").replace(SEPARATORS, "")
    if (text.startsWith("-")) {
        negative = !negative
        text = text.drop(1)
    } else if (text.startsWith("+")) {
        text = text.drop(1)
    }
    if (!AMOUNT.matches(text)) return null
    val amount = BigDecimal(text)
    return if (negative) amount.negate() else amount
}

/**
 * Spells a whole number: 1234567 becomes
 * `Twelve Lakh Thirty-Four Thousand Five Hundred Sixty-Seven`.
 */
@JvmOverloads
public fun numberToWords(number: Long, lang: TakaLang = TakaLang.EN): String {
    val words = integerWords(BigInteger.valueOf(number).abs(), lang)
    return if (number < 0) "${wordsOf(lang).minus} $words" else words
}

/**
 * Spells an amount, rounded to the paisa: 500.5 becomes `Five Hundred Taka and Fifty Paisa`.
 *
 * With [only] it ends in `Only` or `মাত্র`, as on a cheque.
 */
@JvmOverloads
public fun takaInWords(amount: Number, lang: TakaLang = TakaLang.EN, only: Boolean = false): String {
    val words = wordsOf(lang)
    val rounded = decimal(amount).rounded(2)
    val (taka, paisa) = rounded.abs().unscaledValue().divideAndRemainder(BigInteger.valueOf(100))
    val hasTaka = taka.signum() > 0
    val hasPaisa = paisa.signum() > 0
    return listOfNotNull(
        words.minus.takeIf { rounded.signum() < 0 },
        if (hasTaka || !hasPaisa) "${integerWords(taka, lang)} ${words.taka}" else null,
        "and".takeIf { hasTaka && hasPaisa && lang == TakaLang.EN },
        if (hasPaisa) "${small(paisa.toInt(), lang)} ${words.paisa}" else null,
        words.only.takeIf { only },
    ).joinToString(" ")
}

/** A short form: 1250000 becomes `12.5 Lakh`, or `১২.৫ লক্ষ` in Bangla. */
@JvmOverloads
public fun compactTaka(amount: Number, lang: TakaLang = TakaLang.EN, maxDecimals: Int = 2): String {
    require(maxDecimals in 0..20) { "maxDecimals must be between 0 and 20" }
    val words = wordsOf(lang)
    val value = decimal(amount)
    val size = value.abs()
    val (unit, zeros) = when {
        size >= BigDecimal(10_000_000) -> " ${words.crore}" to 7
        size >= BigDecimal(100_000) -> " ${words.lakh}" to 5
        size >= BigDecimal(1000) -> " ${words.thousand}" to 3
        else -> "" to 0
    }
    val rounded = value.movePointLeft(zeros).rounded(maxDecimals)
    var number = grouped(rounded)
    if ('.' in number) number = number.trimEnd('0').trimEnd('.')
    val text = (if (rounded.signum() < 0) "-" else "") + number + unit
    return if (lang == TakaLang.BN) toBanglaDigits(text) else text
}
