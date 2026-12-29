import 'package:dart_mcp/server.dart';

import 'tools.dart' as bangladesh;
import 'version.dart';

/// The server with all tools. It starts to answer on the channel it is given.
base class BangladeshServer extends MCPServer with ToolsSupport {
  /// Connects the server to a channel, such as `stdioChannel` from `package:dart_mcp/stdio.dart`.
  BangladeshServer(super.channel)
    : super.fromStreamChannel(
        implementation: Implementation(name: 'bangladesh-mcp', version: packageVersion),
      ) {
    for (final tool in bangladesh.tools) {
      // The tools check their arguments themselves, with messages that say what to change.
      registerTool(
        tool,
        (request) => bangladesh.callTool(request.name, request.arguments),
        validateArguments: false,
      );
    }
  }
}
