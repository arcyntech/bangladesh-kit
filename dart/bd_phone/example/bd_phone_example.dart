import 'package:bd_phone/bd_phone.dart';

void main() {
  print(isValidPhone('+880 1712-345678')); // true
  print(normalizePhone('০১৭১২৩৪৫৬৭৮')); // 01712345678
  print(phoneOperator('01812345678')); // Robi
}
