import 'dart:convert';

/// Reads the text of a data file: rows of fields, each with the "@parent" line above it.
Iterable<(String, List<String>)> rows(String text) sync* {
  var parent = '';
  for (final line in const LineSplitter().convert(text)) {
    if (line.startsWith('@')) {
      parent = line.substring(1);
    } else if (line.isNotEmpty) {
      yield (parent, line.split('|'));
    }
  }
}

/// The aliases in the last field.
List<String> aliases(String field) =>
    field.isEmpty ? const [] : List.unmodifiable(field.split(','));

/// "Alokbali North" becomes "alokbali-north".
String slug(String name) => name.toLowerCase().replaceAll(RegExp('[^a-z0-9]+'), '-');

/// "Savar" in dhaka is "dhaka-savar"; "Dhaka Sadar" would stay "dhaka-sadar".
String areaId(String district, String name) {
  final id = slug(name);
  return id.startsWith(district) ? id : '$district-$id';
}
