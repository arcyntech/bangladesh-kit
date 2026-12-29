import 'package:bangladesh_kit/bangladesh_kit.dart';

void main() {
  print(formatTaka(1234567.5)); // ৳12,34,567.50
  print(takaInWords(1234567.5, lang: TakaLang.bn));

  print(isValidPhone('+880 1712-345678')); // true
  print(phoneOperator('01812345678')); // Robi

  final savar = findUpazila('Shavar')!;
  print('${savar.bn}: ${unions(upazila: savar.id).length} unions');
  print(searchAreas('Uttara, Dhaka').map((match) => match.place.name).join(', '));
}
