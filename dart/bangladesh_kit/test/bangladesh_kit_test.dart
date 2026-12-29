import 'package:bangladesh_kit/bangladesh_kit.dart';
import 'package:test/test.dart';

void main() {
  group('taka', () {
    test('formats', () {
      expect(formatTaka(1234567.5), '৳12,34,567.50');
      expect(formatTaka(1234567.5, bangla: true), '৳১২,৩৪,৫৬৭.৫০');
      expect(formatTaka(-500, decimals: 0, symbol: 'Tk', space: true), '-Tk 500');
      expect(formatNumber(1.005, decimals: 2), '1.01');
      expect(compactTaka(1250000), '12.5 Lakh');
    });
    test('spells', () {
      expect(takaInWords(500.5), 'Five Hundred Taka and Fifty Paisa');
      expect(takaInWords(1500, lang: TakaLang.bn, only: true), 'এক হাজার পাঁচশত টাকা মাত্র');
    });
    test('reads what people type', () {
      expect(parseTaka('৳১২,৩৪৫'), 12345);
      expect(parseTaka('(1,250.75)'), -1250.75);
      expect(parseTaka('abc'), isNull);
      expect(parseTaka(null), isNull);
    });
    test('refuses what is not a number', () {
      expect(() => formatTaka(double.nan), throwsArgumentError);
      expect(() => takaInWords(double.infinity), throwsArgumentError);
      expect(() => formatNumber(1, decimals: -1), throwsRangeError);
    });
  });

  group('phone', () {
    test('checks and formats', () {
      expect(isValidPhone('+880 1712-345678'), isTrue);
      expect(isValidPhone('01212345678'), isFalse);
      expect(isValidPhone(null), isFalse);
      expect(normalizePhone('০১৭১২৩৪৫৬৭৮'), '01712345678');
      expect(phoneOperator('01812345678'), 'Robi');
      expect(maskPhone('01712345678'), '017*****678');
      expect(() => maskPhone('01712345678', visibleStart: 9), throwsArgumentError);
    });
  });

  group('geo', () {
    test('has every place', () {
      expect([divisions(), districts(), upazilas(), unions()].map((l) => l.length),
          [8, 64, 503, 4567]);
      expect([cityCorporations(), metros(), municipalities()].map((l) => l.length), [13, 8, 332]);
    });
    test('finds by any spelling', () {
      expect(findDistrict('Comilla')?.id, 'cumilla');
      expect(findUpazila('Shavar')?.id, 'dhaka-savar');
      expect(findUpazila('Kaliganj'), isNull);
      expect(findUpazila('Kaliganj', district: 'Gazipur')?.id, 'gazipur-kaliganj');
      expect(findCityCorporation('DNCC')?.name, 'Dhaka North');
      expect(findMunicipality('সাভার পৌরসভা')?.id, 'dhaka-savar');
      expect(findUnion('Ashulia, Savar')?.id, 'dhaka-savar-ashulia');
      expect(findPostcode('Dhaka-১২০৭')?.code, '1207');
      expect(findUpazila(null), isNull);
    });
    test('says when a district is not known', () {
      expect(() => upazilas(district: 'nowhere'), throwsArgumentError);
      expect(() => unions(upazila: 'Kaliganj'), throwsArgumentError);
      expect(() => metroThanas('nowhere'), throwsArgumentError);
    });
    test('lists cannot be changed', () {
      expect(() => divisions().clear(), throwsUnsupportedError);
      expect(() => findDistrict('Cumilla')!.aliases.clear(), throwsUnsupportedError);
    });
  });
}
