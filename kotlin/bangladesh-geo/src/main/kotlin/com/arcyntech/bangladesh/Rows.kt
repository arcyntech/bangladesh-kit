package com.arcyntech.bangladesh

import java.util.Collections

/** Reads the text of a data file: rows of fields, each with the "@parent" line above it. */
internal fun <T> rows(text: List<String>, make: (parent: String, fields: List<String>) -> T): List<T> {
    var parent = ""
    val out = ArrayList<T>()
    for (line in text.asSequence().flatMap { it.lineSequence() }) {
        if (line.startsWith("@")) parent = line.drop(1) else if (line.isNotEmpty()) out += make(parent, line.split('|'))
    }
    return Collections.unmodifiableList(out)
}

/** The aliases in the last field. */
internal fun aliases(field: String): List<String> =
    if (field.isEmpty()) emptyList() else Collections.unmodifiableList(field.split(','))

private val NOT_SLUG = Regex("[^a-z0-9]+")

/** "Alokbali North" becomes "alokbali-north". */
internal fun slug(name: String): String = name.lowercase().replace(NOT_SLUG, "-")

/** "Savar" in dhaka is "dhaka-savar"; "Dhaka Sadar" would stay "dhaka-sadar". */
internal fun areaId(district: String, name: String): String =
    slug(name).let { if (it.startsWith(district)) it else "$district-$it" }
