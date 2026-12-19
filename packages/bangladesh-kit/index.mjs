import cjs from './index.cjs';

export const {
  // bd-taka
  TAKA_SIGN, toBanglaDigits, toEnglishDigits, formatNumber, formatTaka, parseTaka,
  numberToWords, takaInWords, compact,
  // bd-phone
  OPERATORS, normalize, isValid, toE164, operator, format, maskPhone, parse,
  // bangladesh-geo
  divisions, districts, findDivision, findDistrict, divisionOf, search,
  // namespaces
  taka, phone, geo,
} = cjs;

export default cjs;
