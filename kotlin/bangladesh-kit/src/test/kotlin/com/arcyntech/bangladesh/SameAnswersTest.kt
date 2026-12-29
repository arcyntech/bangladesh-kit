package com.arcyntech.bangladesh

import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertTrue

/** The same answers and data as the JavaScript packages. Needs Node.js. */
class SameAnswersTest {
    private fun line(p: Place, vararg more: String?) =
        (listOf(p.id, p.name, p.bn) + more.map { it ?: "-" } + p.aliases.joinToString(",")).joinToString("|")

    private fun matches(list: List<PlaceMatch<Place>>) =
        list.joinToString(" ") { "${it.place.id}=${if (it.score == 0.5) "0.5" else it.score.toInt()}" }

    private fun ids(list: List<Place>) = list.joinToString(" ") { it.id }

    private val lists: Map<String, List<String>> = mapOf(
        "division" to divisions().map { line(it) },
        "district" to districts().map { line(it, it.divisionId) },
        "upazila" to upazilas().map { line(it, it.districtId) },
        "thana" to thanas().map { line(it, it.districtId, it.upazilaId, it.metro) },
        "cityCorporation" to cityCorporations().map { line(it, it.districtId, it.short) },
        "metro" to metros().map { line(it, it.districtId, it.short) },
        "municipality" to municipalities().map { line(it, it.districtId) },
        "union" to unions().map { line(it, it.districtId, it.upazilaId) },
        "postcode" to postcodes().map { "${it.code}|${it.office}|${it.bn}|${it.districtId}" },
    )

    private fun answer(name: String, a: String, b: String?): Any? = when (name) {
        "districtsOf" -> ids(districts(a))
        "divisionOf" -> divisionOf(a)?.id
        "inDistrict" -> listOf(
            upazilas(a), thanas(a), cityCorporations(a), metros(a), municipalities(a), postcodes(a), unions(district = a),
        ).joinToString(" ") { "${it.size}" }
        "unionsOf" -> unions(a).size
        "metroThanas" -> ids(metroThanas(a))
        "findDivision" -> findDivision(a)?.id
        "findDistrict" -> findDistrict(a)?.id
        "searchDistricts" -> matches(searchDistricts(a))
        "findUpazila" -> findUpazila(a)?.id
        "findThana" -> findThana(a)?.id
        "findThanaIn" -> findThana(a, b)?.id
        "searchAreas" -> matches(searchAreas(a))
        "findCityCorporation" -> findCityCorporation(a)?.id
        "findMetro" -> findMetro(a)?.id
        "findMunicipality" -> findMunicipality(a)?.id
        "searchCities" -> matches(searchCities(a))
        "findPostcode" -> findPostcode(a)?.code
        "searchPostcodes" -> searchPostcodes(a).joinToString(" ") { it.code }
        "findUnion" -> findUnion(a)?.id
        "findUnionIn" -> findUnion(a, district = b)?.id
        "searchUnions" -> ids(searchUnions(a))
        "normalizePhone" -> normalizePhone(a)
        "phoneToE164" -> phoneToE164(a)
        "phoneOperator" -> phoneOperator(a)
        "formatPhone" -> formatPhone(a)
        "formatPhoneInternational" -> formatPhone(a, international = true)
        "maskPhone" -> maskPhone(a)
        "maskPhoneEnd" -> maskPhone(a, visibleStart = 0, visibleEnd = 4, char = '•')
        "formatTaka" -> formatTaka(a.toDouble())
        "formatTakaOptions" -> formatTaka(a.toDouble(), decimals = 1, bangla = true, symbol = "Tk", space = true)
        "formatTakaPlain" -> formatTaka(a.toBigDecimal(), decimals = 0, symbol = "")
        "formatNumber" -> formatNumber(a.toBigDecimal(), decimals = 3)
        "numberToWords" -> numberToWords(a.toLong())
        "numberToWordsBn" -> numberToWords(a.toLong(), TakaLang.BN)
        "takaInWords" -> takaInWords(a.toDouble())
        "takaInWordsBn" -> takaInWords(a.toBigDecimal(), TakaLang.BN, only = true)
        "compactTaka" -> compactTaka(a.toDouble())
        "compactTakaBn" -> compactTaka(a.toBigDecimal(), TakaLang.BN, maxDecimals = 0)
        "parseTaka" -> parseTaka(a)?.stripTrailingZeros()?.toPlainString()
        else -> error("Unknown function $name")
    }

    private val escaped = Regex("""\\(.)""")

    private fun unescape(text: String) = escaped.replace(text) {
        when (val c = it.groupValues[1]) {
            "t" -> "\t"
            "n" -> "\n"
            "r" -> "\r"
            else -> c
        }
    }

    @Test
    fun sameAnswers() {
        val node = ProcessBuilder("node", "../../scripts/mobile_cases.mjs").redirectError(ProcessBuilder.Redirect.INHERIT)
        val cases = node.start().run {
            val text = inputStream.readBytes().toString(Charsets.UTF_8)
            assertEquals(0, waitFor())
            text.trimEnd('\n').split('\n')
        }.map { it.split('\t').map(::unescape) }

        val (data, calls) = cases.partition { it[0] in lists }
        val wrong = calls.mapNotNull { case ->
            val actual = (answer(case[0], case[1], case.getOrNull(2)) ?: "-").toString()
            if (actual == case.last()) null else "${case.dropLast(1)}: $actual, not ${case.last()}"
        }
        assertEquals(emptyList(), wrong)
        assertTrue(calls.size > 20_000)
        for ((name, actual) in lists) assertEquals(data.filter { it[0] == name }.map { it[1] }, actual, name)
    }
}
