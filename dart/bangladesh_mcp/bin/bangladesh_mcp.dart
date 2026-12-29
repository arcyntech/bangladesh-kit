import 'dart:io';

import 'package:bangladesh_mcp/bangladesh_mcp.dart';
import 'package:dart_mcp/stdio.dart';

void main() {
  BangladeshServer(stdioChannel(input: stdin, output: stdout));
  stderr.writeln('bangladesh_mcp running on stdio');
}
