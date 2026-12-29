package com.arcyntech.bangladesh.mcp

import io.modelcontextprotocol.kotlin.sdk.types.TextContent
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlinx.serialization.json.Json
import kotlinx.serialization.json.boolean
import kotlinx.serialization.json.jsonArray
import kotlinx.serialization.json.jsonObject
import kotlinx.serialization.json.jsonPrimitive

/** The same tools and answers as the npm package. Needs Node.js. */
class SameAnswersTest {
    private val js = run {
        val node = ProcessBuilder("node", "../../scripts/mcp_cases.mjs").redirectError(ProcessBuilder.Redirect.INHERIT)
        node.start().run {
            val text = inputStream.readBytes().toString(Charsets.UTF_8)
            assertEquals(0, waitFor())
            Json.parseToJsonElement(text).jsonObject
        }
    }

    @Test
    fun sameTools() {
        assertEquals(js["tools"], Json.parseToJsonElement(resource("tools.json")))
        assertEquals(js.getValue("tools").jsonArray.size, tools.size)
    }

    @Test
    fun sameAnswers() {
        for (case in js.getValue("calls").jsonArray.map { it.jsonObject }) {
            val name = case.getValue("name").jsonPrimitive.content
            val arguments = case.getValue("arguments").jsonObject
            val result = callTool(name, arguments)
            val failed = case.getValue("isError").jsonPrimitive.boolean
            assertEquals(failed, result.isError == true, "$name $arguments")
            // The messages of errors are not the same everywhere.
            if (!failed) {
                assertEquals(case.getValue("text").jsonPrimitive.content, (result.content.single() as TextContent).text)
            }
        }
    }
}
