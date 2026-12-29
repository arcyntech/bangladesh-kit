package com.arcyntech.bangladesh

/** A place with an English and a Bangla name. */
public sealed class Place(
    /** A stable id in English letters, such as `dhaka-savar`. Store this one, names can change. */
    public val id: String,
    /** The English name. */
    public val name: String,
    /** The Bangla name. */
    public val bn: String,
    /** Other spellings that the lookups know. */
    public val aliases: List<String>,
) {
    override fun toString(): String = "${javaClass.simpleName}($id)"
}

/** One of the 8 divisions. */
public class Division internal constructor(id: String, name: String, bn: String, aliases: List<String>) :
    Place(id, name, bn, aliases)

/** One of the 64 districts. */
public class District internal constructor(
    id: String,
    name: String,
    bn: String,
    aliases: List<String>,
    /** The id of its division. */
    public val divisionId: String,
) : Place(id, name, bn, aliases)

/** A place inside a district. */
public sealed class DistrictPlace(
    id: String,
    name: String,
    bn: String,
    aliases: List<String>,
    /** The id of its district. */
    public val districtId: String,
) : Place(id, name, bn, aliases)

/** One of the 503 upazilas. */
public class Upazila internal constructor(
    id: String,
    name: String,
    bn: String,
    aliases: List<String>,
    districtId: String,
) : DistrictPlace(id, name, bn, aliases, districtId)

/** The area of a police station. */
public class Thana internal constructor(
    id: String,
    name: String,
    bn: String,
    aliases: List<String>,
    districtId: String,
    /** The id of the upazila it is in, or null in a city. */
    public val upazilaId: String?,
    /** The short name of the metropolitan police it belongs to, such as `DMP`, or null. */
    public val metro: String?,
) : DistrictPlace(id, name, bn, aliases, districtId)

/** One of the 13 city corporations. [name] leaves out "City Corporation". */
public class CityCorporation internal constructor(
    id: String,
    name: String,
    bn: String,
    aliases: List<String>,
    districtId: String,
    /** A short name, such as `DNCC`. */
    public val short: String,
) : DistrictPlace(id, name, bn, aliases, districtId)

/** One of the 8 cities with their own police. */
public class Metro internal constructor(
    id: String,
    name: String,
    bn: String,
    aliases: List<String>,
    districtId: String,
    /** The short name of its police, such as `DMP`. The same as [Thana.metro]. */
    public val short: String,
) : DistrictPlace(id, name, bn, aliases, districtId)

/** A municipality (pourashava). */
public class Municipality internal constructor(
    id: String,
    name: String,
    bn: String,
    aliases: List<String>,
    districtId: String,
) : DistrictPlace(id, name, bn, aliases, districtId)

/** A union, the smallest unit outside the cities. */
public class Union internal constructor(
    id: String,
    name: String,
    bn: String,
    aliases: List<String>,
    districtId: String,
    /** The id of its upazila. */
    public val upazilaId: String,
) : DistrictPlace(id, name, bn, aliases, districtId)

/** A post office and its code. */
public class Postcode internal constructor(
    /** Four digits, such as `1207`. */
    public val code: String,
    /** The English name of the post office. */
    public val office: String,
    /** The Bangla name of the post office. */
    public val bn: String,
    /** The id of its district. */
    public val districtId: String,
) {
    override fun toString(): String = "Postcode($code)"
}

/** A search result. */
public class PlaceMatch<out T : Place> internal constructor(
    /** The place that was found. */
    public val place: T,
    /** 3 for the exact name, 2 for its start, 1 for a part of it, 0.5 for a near miss. */
    public val score: Double,
) {
    override fun toString(): String = "PlaceMatch($place, $score)"
}
