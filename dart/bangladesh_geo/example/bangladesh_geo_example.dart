import 'package:bangladesh_geo/bangladesh_geo.dart';

void main() {
  final savar = findUpazila('Shavar')!;
  print('${savar.bn}: ${unions(upazila: savar.id).length} unions');
  print(searchAreas('Uttara, Dhaka').map((match) => match.place.name).join(', '));
  print(findPostcode('Dhaka-১২০৭')?.office);
}
