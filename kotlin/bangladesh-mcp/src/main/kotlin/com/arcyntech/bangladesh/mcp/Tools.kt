package com.arcyntech.bangladesh.mcp

import com.arcyntech.bangladesh.*
import io.modelcontextprotocol.kotlin.sdk.types.CallToolResult
import io.modelcontextprotocol.kotlin.sdk.types.TextContent
import io.modelcontextprotocol.kotlin.sdk.types.Tool
import java.math.BigDecimal
import kotlinx.serialization.ExperimentalSerializationApi
import kotlinx.serialization.json.Json
import kotlinx.serialization.json.JsonArray
import kotlinx.serialization.json.JsonElement
import kotlinx.serialization.json.JsonNull
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.JsonPrimitive
import kotlinx.serialization.json.JsonUnquotedLiteral
import kotlinx.serialization.json.booleanOrNull

internal fun resource(name: String): String =
    checkNotNull(Main::class.java.getResourceAsStream(name)) { "$name is missing" }.use { it.readBytes().decodeToString() }

private val json = Json { ignoreUnknownKeys = true }

@OptIn(ExperimentalSerializationApi::class)
private val pretty = Json {
    prettyPrint = true
    prettyPrintIndent = "  "
}

/** The eight tools, the same as in the npm and PyPI packages. */
public val tools: List<Tool> = json.decodeFromString(resource("tools.json"))

private fun obj(vararg fields: Pair<String, Any?>) = JsonObject(fields.associate { (name, value) -> name to toJson(value) })

private fun toJson(value: Any?): JsonElement = when (value) {
    null -> JsonNull
    is JsonElement -> value
    is Boolean -> JsonPrimitive(value)
    is Int -> JsonPrimitive(value)
    is Double -> number(value)
    is String -> JsonPrimitive(value)
    is List<*> -> JsonArray(value.map(::toJson))
    else -> error("Cannot write $value")
}

/** 5.0 is written as 5, the way JavaScript does it. */
@OptIn(ExperimentalSerializationApi::class)
private fun number(value: Double): JsonElement {
    val decimal = BigDecimal(value.toString())
    return JsonUnquotedLiteral(if (decimal.signum() == 0) "0" else decimal.stripTrailingZeros().toPlainString())
}

/** The arguments of a call. A wrong type throws, and the client gets the message. */
private class Arguments(private val values: JsonObject) {
    private fun value(name: String) = values[name]?.takeUnless { it is JsonNull }

    fun text(name: String): String? = value(name)?.let {
        require(it is JsonPrimitive && it.isString) { "$name must be a string" }
        it.content
    }

    fun required(name: String): String = requireNotNull(text(name)) { "$name is required" }

    fun flag(name: String): Boolean = value(name)?.let {
        requireNotNull((it as? JsonPrimitive)?.takeUnless { p -> p.isString }?.booleanOrNull) { "$name must be true or false" }
    } ?: false

    fun int(name: String): Int? = value(name)?.let {
        val number = (it as? JsonPrimitive)?.takeUnless { p -> p.isString }?.content?.toDoubleOrNull()
        require(number != null && number == number.toInt().toDouble()) { "$name must be a whole number" }
        number.toInt()
    }

    /** A number, or an amount as text such as "৳১২,৩৪৫" or "Tk 1,000". */
    fun amount(): Double {
        val value = value("amount")
        val amount = (value as? JsonPrimitive)?.let {
            if (it.isString) parseTaka(it.content)?.toDouble() else it.content.toDoubleOrNull()
        }
        require(amount != null && amount.isFinite()) { "Not a valid amount: $value" }
        return amount
    }

    fun lang(): TakaLang = when (val lang = text("lang")) {
        null, "en" -> TakaLang.EN
        "bn" -> TakaLang.BN
        else -> throw IllegalArgumentException("Unsupported lang \"$lang\" (use \"en\" or \"bn\")")
    }

    /** True or nothing for ৳, false for no sign, or another sign. */
    fun symbol(): String {
        val symbol = value("symbol") ?: return "৳"
        if (symbol is JsonPrimitive && symbol.isString) return symbol.content
        return if (flag("symbol")) "৳" else ""
    }
}

private fun short(place: Place) = arrayOf("id" to place.id, "name" to place.name, "bn" to place.bn)

/** Every field of a place. */
private fun full(place: Place): Array<Pair<String, Any?>> {
    val more: Array<Pair<String, Any?>> = when (place) {
        is Division -> emptyArray()
        is District -> arrayOf("divisionId" to place.divisionId)
        is Thana -> arrayOf("districtId" to place.districtId, "upazilaId" to place.upazilaId, "metro" to place.metro)
        is CityCorporation -> arrayOf("short" to place.short, "districtId" to place.districtId)
        is Metro -> arrayOf("short" to place.short, "districtId" to place.districtId)
        is Union -> arrayOf("upazilaId" to place.upazilaId, "districtId" to place.districtId)
        is Upazila, is Municipality -> arrayOf("districtId" to place.districtId)
    }
    return arrayOf(*short(place), *more, "aliases" to place.aliases)
}

private fun Place?.json(): JsonElement = this?.let { obj(*full(it)) } ?: JsonNull

private fun Postcode.json() = obj("code" to code, "office" to office, "bn" to bn, "districtId" to districtId)

private fun typeOf(place: Place) = when (place) {
    is Division -> "division"
    is District -> "district"
    is Upazila -> "upazila"
    is Thana -> "thana"
    is CityCorporation -> "cityCorporation"
    is Metro -> "metro"
    is Municipality -> "municipality"
    is Union -> "union"
}

private fun takaFormat(args: Arguments): JsonObject {
    val amount = args.amount()
    val bangla = args.flag("bangla")
    return obj(
        "amount" to amount,
        "formatted" to formatTaka(amount, args.int("decimals") ?: 2, bangla, args.symbol()),
        "compact" to compactTaka(amount, if (bangla) TakaLang.BN else TakaLang.EN),
    )
}

private fun takaWords(args: Arguments): JsonObject {
    val amount = args.amount()
    val lang = args.lang()
    return obj(
        "amount" to amount,
        "lang" to lang.name.lowercase(),
        "words" to takaInWords(amount, lang, args.flag("only")),
    )
}

private fun phoneValidate(args: Arguments): JsonObject {
    val phone = args.required("phone")
    return obj(
        "input" to phone,
        "normalized" to normalizePhone(phone),
        "valid" to isValidPhone(phone),
        "operator" to phoneOperator(phone),
        "e164" to phoneToE164(phone),
        "pretty" to formatPhone(phone),
    )
}

private fun geoLookup(args: Arguments): JsonObject {
    val query = args.required("query")
    val district = findDistrict(query)
    val division = findDivision(query)
    return obj(
        "query" to query,
        "found" to (district != null || division != null),
        "district" to district?.let { obj(*full(it), "division" to divisionOf(it.id).json()) },
        "division" to division?.let { d -> obj(*full(d), "districts" to districts(d.id).map { it.name }) },
        "matches" to searchDistricts(query, 10).map { obj("type" to typeOf(it.place), *short(it.place)) },
    )
}

private fun listDistricts(args: Arguments): JsonObject {
    val division = args.text("division")?.ifEmpty { null }
    val list = districts(division)
    return obj(
        "count" to list.size,
        "districts" to list.map { obj(*short(it), "divisionId" to it.divisionId) },
        if (division == null) {
            "divisions" to divisions().map { obj(*short(it)) }
        } else {
            "division" to findDivision(division).json()
        },
    )
}

private fun lookupArea(args: Arguments): JsonObject {
    val query = args.required("query")
    val district = args.text("district")
    val one = listOf<Pair<String, Place?>>(
        "upazila" to findUpazila(query, district),
        "thana" to findThana(query, district),
        "cityCorporation" to findCityCorporation(query, district),
        "metro" to findMetro(query, district),
        "municipality" to findMunicipality(query, district),
        "union" to findUnion(query, district = district),
    )
    val hits = searchAreas(query, district, 10).map { it.place } +
        searchCities(query, district, 10).map { it.place } +
        searchUnions(query, district = district, limit = 10)
    return obj(
        "query" to query,
        "found" to one.any { it.second != null },
        *one.map { (type, place) -> type to place.json() }.toTypedArray(),
        "matches" to hits.map {
            val upazila = if (it is Union) arrayOf("upazilaId" to it.upazilaId) else emptyArray()
            obj("type" to typeOf(it), *short(it), "districtId" to it.districtId, *upazila)
        },
    )
}

private fun listAreas(args: Arguments): JsonObject {
    val query = args.required("district")
    val district = requireNotNull(findDistrict(query)) { "Unknown district: \"$query\"" }
    val upazila = args.text("upazila")?.ifEmpty { null }
    val unions = upazila?.let { u -> arrayOf("unions" to unions(u, district.id).map { obj(*short(it)) }) }
    return obj(
        "district" to obj(*short(district), "divisionId" to district.divisionId),
        "upazilas" to upazilas(district.id).map { obj(*short(it)) },
        "thanas" to thanas(district.id).map { obj(*short(it), "metro" to it.metro) },
        "cityCorporations" to cityCorporations(district.id).map { obj(*short(it), "short" to it.short) },
        "municipalities" to municipalities(district.id).map { obj(*short(it)) },
        *unions.orEmpty(),
    )
}

private fun postcode(args: Arguments): JsonObject {
    val query = args.required("query")
    val found = findPostcode(query)
    val matches = if (found == null) searchPostcodes(query, args.text("district")) else emptyList()
    return obj(
        "query" to query,
        "found" to (found != null || matches.isNotEmpty()),
        "postcode" to found?.json(),
        "matches" to matches.map { it.json() },
    )
}

private val handlers: Map<String, (Arguments) -> JsonObject> = mapOf(
    "taka_format" to ::takaFormat,
    "taka_in_words" to ::takaWords,
    "phone_validate" to ::phoneValidate,
    "geo_lookup" to ::geoLookup,
    "geo_list_districts" to ::listDistricts,
    "geo_lookup_area" to ::lookupArea,
    "geo_list_areas" to ::listAreas,
    "geo_postcode" to ::postcode,
)

private fun failed(message: String) = CallToolResult(listOf(TextContent(message)), isError = true)

/** Runs a tool. A wrong argument or an unknown tool gives a result with [CallToolResult.isError]. */
public fun callTool(name: String, arguments: JsonObject? = null): CallToolResult {
    val handler = handlers[name] ?: return failed("Unknown tool: $name")
    return try {
        val result = handler(Arguments(arguments ?: JsonObject(emptyMap())))
        val text = pretty.encodeToString(JsonObject.serializer(), result)
        CallToolResult(listOf(TextContent(text)), structuredContent = result)
    } catch (e: IllegalArgumentException) {
        failed("Error: ${e.message}")
    }
}
