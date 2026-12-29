import 'package:bangladesh_mcp/bangladesh_mcp.dart';

void main() {
  print(tools.map((tool) => tool.name).join(', '));
  final result = callTool('taka_in_words', {'amount': '৳4,50,000', 'lang': 'bn'});
  print(result.structuredContent!['words']); // চার লক্ষ পঞ্চাশ হাজার টাকা
}
