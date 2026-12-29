@file:JvmName("Digits")

package com.arcyntech.bangladesh

/** Changes every digit 0-9 to a Bangla digit: `2026` becomes `২০২৬`. */
public fun toBanglaDigits(text: String): String =
    text.map { if (it in '0'..'9') '০' + (it - '0') else it }.joinToString("")

/** Changes every Bangla digit to 0-9: `২০২৬` becomes `2026`. */
public fun toEnglishDigits(text: String): String =
    text.map { if (it in '০'..'৯') '0' + (it - '০') else it }.joinToString("")
