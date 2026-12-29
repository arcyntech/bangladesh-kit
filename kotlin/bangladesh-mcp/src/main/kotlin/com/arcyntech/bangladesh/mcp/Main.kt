package com.arcyntech.bangladesh.mcp

import io.modelcontextprotocol.kotlin.sdk.server.Server
import io.modelcontextprotocol.kotlin.sdk.server.ServerOptions
import io.modelcontextprotocol.kotlin.sdk.server.StdioServerTransport
import io.modelcontextprotocol.kotlin.sdk.types.Implementation
import io.modelcontextprotocol.kotlin.sdk.types.ServerCapabilities
import kotlinx.coroutines.Job
import kotlinx.coroutines.runBlocking
import kotlinx.io.asSink
import kotlinx.io.asSource
import kotlinx.io.buffered

/** Creates the server with all tools, ready to connect to any MCP transport. */
public fun createServer(): Server {
    val server = Server(
        Implementation("bangladesh-mcp", resource("version.txt").trim()),
        ServerOptions(ServerCapabilities(tools = ServerCapabilities.Tools())),
    )
    for (tool in tools) server.addTool(tool) { request -> callTool(request.name, request.arguments) }
    return server
}

/** Runs the server on standard input and output. */
public object Main {
    @JvmStatic
    public fun main(args: Array<String>) {
        // Standard output is only for the protocol, so anything that prints goes to standard error.
        val output = System.out
        System.setOut(System.err)
        runBlocking {
            val closed = Job()
            val transport = StdioServerTransport(System.`in`.asSource().buffered(), output.asSink().buffered())
            transport.onClose { closed.complete() } // Before it starts, or a client that is already gone is missed.
            createServer().createSession(transport)
            System.err.println("bangladesh-mcp running on stdio")
            closed.join()
        }
    }
}
