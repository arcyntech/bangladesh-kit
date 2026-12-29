# bangladesh-kit for Kotlin and Android

Taka amounts, mobile numbers and places of Bangladesh. It reads whatever people type, in English, Bangla or Banglish, and gives you one value to store.

- **Taka:** lakh and crore grouping, Bangla digits, parsing, and amounts in words in English and Bangla.
- **Mobile numbers:** normalize, check, format and mask them, and see the operator.
- **Places:** divisions, districts, upazilas, thanas, city corporations, metropolitan areas, municipalities, unions and postcodes, with English and Bangla names.

Works offline, in Android apps and on any JVM from Java 8, with Kotlin 2.0 or newer. The libraries need nothing but the Kotlin standard library, and you can call them from Java too.

## Install

```kotlin
dependencies {
    implementation("com.arcyntech:bangladesh-kit:0.8.0")
}
```

It is on Maven Central, so `mavenCentral()` has to be in your `repositories`.

`bangladesh-kit` brings in the three libraries. You can also take only what you need:

| Package | What is in it |
| --- | --- |
| `com.arcyntech:bangladesh-kit:0.8.0` | The three libraries below |
| `com.arcyntech:bd-taka:0.8.0` | Taka and Bangla digits |
| `com.arcyntech:bd-phone:0.8.0` | Mobile numbers |
| `com.arcyntech:bangladesh-geo:0.8.0` | Places and postcodes |
| `com.arcyntech:bangladesh-mcp:0.8.0` | An [MCP server](#mcp-server) for AI assistants |

The import is the same for all of them:

```kotlin
import com.arcyntech.bangladesh.*
```

## Taka

```kotlin
formatTaka(1234567.5)                     // ৳12,34,567.50
formatTaka(1234567.5, bangla = true)      // ৳১২,৩৪,৫৬৭.৫০
formatTaka(950, decimals = 0, symbol = "Tk", space = true) // Tk 950
compactTaka(1250000)                      // 12.5 Lakh
takaInWords(500.5)                        // Five Hundred Taka and Fifty Paisa
takaInWords(500, TakaLang.BN, only = true) // পাঁচশত টাকা মাত্র
parseTaka("৳১২,৩৪৫")                      // 12345, as a BigDecimal
parseTaka("call me")                      // null
```

Amounts can be `Int`, `Long`, `Double` or `BigDecimal`. A `BigDecimal` stays exact.

## Mobile numbers

```kotlin
isValidPhone("+880 1712-345678")          // true
normalizePhone("০১৭১২৩৪৫৬৭৮")             // 01712345678
phoneToE164("01712-345678")               // +8801712345678
phoneOperator("01812345678")              // Robi
formatPhone("8801712345678")              // 01712-345678
maskPhone("01712345678")                  // 017*****678
```

`phoneOperator` tells you who the prefix was first given to. People can keep their number when they switch operator, so don't route SMS or payments by it.

## Places

```kotlin
findDistrict("Comilla")?.id               // cumilla
findUpazila("Shavar")?.id                 // dhaka-savar
findUpazila("Kaliganj")                   // null, four districts have one
findUpazila("Kaliganj", district = "Gazipur")?.id // gazipur-kaliganj
findCityCorporation("DNCC")?.name         // Dhaka North
findMunicipality("সাভার পৌরসভা")?.id       // dhaka-savar
findUnion("Ashulia, Savar")?.id           // dhaka-savar-ashulia
findPostcode("Dhaka-১৩৪০")?.office         // Savar

searchAreas("Uttara, Dhaka").map { it.place.name } // [Uttara East, Uttara West]
```

For an address form, fill one list from the one before it:

```kotlin
districts(division = "dhaka")
upazilas(district = "gazipur")
unions(upazila = "gazipur-kaliganj")
```

Store the `id`. It stays the same whichever spelling the customer used. The `find` functions return null when nothing matches, and also when more than one place does. A district or upazila that is not known throws an `IllegalArgumentException`.

The first lookup of a union prepares an index of all 4,567, so do it away from the main thread.

Where the data comes from, and what is checked, is described in the [`bangladesh-geo` README](https://github.com/arcyntech/bangladesh-kit/tree/main/packages/bangladesh-geo#data). Wards and neighbourhoods are not included.

## From Java

```java
String price = Taka.formatTaka(1234567.5);
Upazila savar = Areas.findUpazila("Shavar");
```

The classes are `Taka`, `Phone`, `Digits`, `Districts`, `Areas`, `Cities`, `Unions` and `Postcodes`.

The libraries share one Java package, `com.arcyntech.bangladesh`. Put them on the class path, as Android and most projects do. The Java module path does not allow a package in more than one library.

## MCP server

`bangladesh-mcp` gives Claude and other AI assistants the same eight tools as the [npm package](https://www.npmjs.com/package/bangladesh-mcp). It needs Java 11 or newer. With [JBang](https://www.jbang.dev) you can add it to Claude Code without a project:

```bash
claude mcp add bangladesh -- jbang com.arcyntech:bangladesh-mcp:0.8.0
```

For any other MCP client, run `jbang com.arcyntech:bangladesh-mcp:0.8.0` as a stdio server.

To put the tools in your own server, use `createServer()`, `tools` and `callTool()` from `com.arcyntech.bangladesh.mcp`.

## Other languages

The same kit is on [npm](https://www.npmjs.com/package/bangladesh-kit) for JavaScript and React Native and on [PyPI](https://pypi.org/project/bangladesh-kit/) for Python, and there is one for [Flutter](https://github.com/arcyntech/bangladesh-kit/tree/main/dart/bangladesh_kit). A test checks that these packages give the same answers as the JavaScript one.

## License

MIT © 2026 [Arcyn Tech](https://arcyntech.com)
