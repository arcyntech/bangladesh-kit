/// Changes every digit 0-9 to a Bangla digit: `2026` becomes `২০২৬`.
String toBanglaDigits(String text) =>
    text.replaceAllMapped(RegExp('[0-9]'), (m) => String.fromCharCode(m[0]!.codeUnitAt(0) + 0x9b6));

/// Changes every Bangla digit to 0-9: `২০২৬` becomes `2026`.
String toEnglishDigits(String text) =>
    text.replaceAllMapped(RegExp('[০-৯]'), (m) => String.fromCharCode(m[0]!.codeUnitAt(0) - 0x9b6));
