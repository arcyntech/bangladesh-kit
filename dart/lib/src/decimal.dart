/// An exact decimal number, because 1.005 as a double is a little less than 1.005.
class Decimal {
  Decimal._(this._unscaled, this._scale);

  /// The number as it prints, so 1.005 is exactly 1.005. Throws for NaN and infinity.
  factory Decimal.from(num value) {
    if (!value.isFinite) throw ArgumentError.value(value, 'amount', 'must be a finite number');
    final parts = value.toString().toLowerCase().split('e');
    final number = parts[0].split('.');
    final fraction = number.length > 1 ? number[1] : '';
    final exponent = parts.length > 1 ? int.parse(parts[1]) : 0;
    return Decimal._(BigInt.parse(number[0] + fraction), fraction.length - exponent);
  }

  final BigInt _unscaled;
  final int _scale;

  /// Whether it is below zero.
  bool get isNegative => _unscaled.isNegative;

  /// Divides by 10 to the power of [zeros].
  Decimal shift(int zeros) => Decimal._(_unscaled, _scale + zeros);

  /// Rounds to exactly [decimals] places, halves away from zero.
  Decimal round(int decimals) {
    final ten = BigInt.from(10);
    if (_scale <= decimals) {
      return Decimal._(_unscaled * ten.pow(decimals - _scale), decimals);
    }
    final divisor = ten.pow(_scale - decimals);
    final size = (_unscaled.abs() * BigInt.two + divisor) ~/ (divisor * BigInt.two);
    return Decimal._(_unscaled.isNegative ? -size : size, decimals);
  }

  /// The digits without the sign, such as "1234.50". Use it after [round].
  String get digits {
    final text = _unscaled.abs().toString().padLeft(_scale + 1, '0');
    final point = text.length - _scale;
    return _scale == 0 ? text : '${text.substring(0, point)}.${text.substring(point)}';
  }
}
