import 'package:bd_bdt/bd_bdt.dart';

void main() {
  print(formatTaka(1234567.5)); // ৳12,34,567.50
  print(takaInWords(1234567.5, lang: TakaLang.bn));
  print(parseTaka('৳১২,৩৪৫')); // 12345
}
