package com.arcyntech.bangladesh

import java.math.BigDecimal
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertFailsWith
import kotlin.test.assertNull

class BangladeshKitTest {
    @Test
    fun taka() {
        assertEquals("৳12,34,567.50", formatTaka(1234567.5))
        assertEquals("৳১২,৩৪,৫৬৭", formatTaka(1234567, decimals = 0, bangla = true))
        assertEquals("1.01", formatNumber(1.005, decimals = 2))
        assertEquals("12.5 Lakh", compactTaka(1_250_000L))
        assertEquals("Five Hundred Taka and Fifty Paisa", takaInWords(BigDecimal("500.50")))
        assertEquals("এক হাজার পাঁচশত টাকা মাত্র", takaInWords(1500, TakaLang.BN, only = true))
        assertEquals(BigDecimal("-1250.75"), parseTaka("(1,250.75)"))
        assertNull(parseTaka("abc"))
        assertFailsWith<IllegalArgumentException> { formatTaka(Double.NaN) }
        assertFailsWith<IllegalArgumentException> { formatNumber(1, decimals = -1) }
        // The smallest long has no positive of its own.
        assertEquals("Minus Nine", numberToWords(-9))
        assertEquals("Minus Nine", numberToWords(Long.MIN_VALUE).take(10))
    }

    @Test
    fun phone() {
        assertEquals(true, isValidPhone("+880 1712-345678"))
        assertEquals(false, isValidPhone(null))
        assertEquals("01712345678", normalizePhone("০১৭১২৩৪৫৬৭৮"))
        assertEquals("Robi", phoneOperator("01812345678"))
        assertFailsWith<IllegalArgumentException> { maskPhone("01712345678", visibleStart = 9) }
    }

    @Test
    fun geo() {
        assertEquals(listOf(8, 64, 503, 4567), listOf(divisions(), districts(), upazilas(), unions()).map { it.size })
        assertEquals(listOf(13, 8, 332), listOf(cityCorporations(), metros(), municipalities()).map { it.size })
        assertEquals("cumilla", findDistrict("Comilla")?.id)
        assertEquals("dhaka-savar", findUpazila("Shavar")?.id)
        assertNull(findUpazila("Kaliganj"))
        assertEquals("gazipur-kaliganj", findUpazila("Kaliganj", district = "Gazipur")?.id)
        assertEquals("Dhaka North", findCityCorporation("DNCC")?.name)
        assertEquals("dhaka-savar-ashulia", findUnion("Ashulia, Savar")?.id)
        assertEquals("1207", findPostcode("Dhaka-১২০৭")?.code)
        assertFailsWith<IllegalArgumentException> { upazilas("nowhere") }
        assertFailsWith<IllegalArgumentException> { unions(upazila = "Kaliganj") }
        assertFailsWith<UnsupportedOperationException> { (divisions() as MutableList).clear() }
    }
}
