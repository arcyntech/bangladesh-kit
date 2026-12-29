@TestOn('vm')
library;

import 'dart:convert';
import 'dart:io';

import 'package:bangladesh_mcp/bangladesh_mcp.dart';
import 'package:dart_mcp/server.dart';
import 'package:test/test.dart';

const _script = '../../scripts/mcp_cases.mjs';

String _text(CallToolResult result) => (result.content.single as TextContent).text;

void main() {
  test('answers and explains what is wrong', () {
    expect(tools, hasLength(8));
    final words = callTool('taka_in_words', {'amount': '৳4,50,000', 'lang': 'bn'});
    expect(words.structuredContent!['words'], 'চার লক্ষ পঞ্চাশ হাজার টাকা');
    final wrong = callTool('taka_format', {'amount': 'abc'});
    expect(wrong.isError, isTrue);
    expect(_text(wrong), 'Error: Not a valid amount: "abc"');
    expect(_text(callTool('phone_validate', {'phone': 5})), 'Error: phone must be a string');
    expect(_text(callTool('phone_validate')), 'Error: phone is required');
  });

  // The script is only in the repository, not in the published package.
  final skip = File(_script).existsSync() ? null : 'needs the full repository and Node.js';

  test('the same tools and answers as the npm package', () {
    final run = Process.runSync('node', [_script], stdoutEncoding: utf8);
    expect(run.exitCode, 0, reason: '${run.stderr}');
    final js = jsonDecode(run.stdout as String) as Map<String, Object?>;
    expect(tools, js['tools']);
    for (final call in (js['calls']! as List<Object?>).cast<Map<String, Object?>>()) {
      final name = call['name']! as String;
      final arguments = call['arguments']! as Map<String, Object?>;
      final result = callTool(name, arguments);
      expect(result.isError ?? false, call['isError'], reason: '$name $arguments');
      // The messages of errors are not the same everywhere.
      if (call['isError'] == false) expect(_text(result), call['text'], reason: '$name $arguments');
    }
  }, skip: skip);
}
