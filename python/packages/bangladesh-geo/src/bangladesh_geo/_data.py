"""Generated from packages/bangladesh-geo/data.cjs by python/scripts/sync_data.mjs. Do not edit."""

from __future__ import annotations

# (id, English, Bangla, aliases)
Row = tuple[str, str, str, tuple[str, ...]]

DIVISIONS: tuple[Row, ...] = (
    ("barishal", "Barishal", "বরিশাল", ("Barisal",)),
    ("chattogram", "Chattogram", "চট্টগ্রাম", ("Chittagong", "Chatgaon")),
    ("dhaka", "Dhaka", "ঢাকা", ("Dacca",)),
    ("khulna", "Khulna", "খুলনা", ()),
    ("mymensingh", "Mymensingh", "ময়মনসিংহ", ("Maimansingh",)),
    ("rajshahi", "Rajshahi", "রাজশাহী", ()),
    ("rangpur", "Rangpur", "রংপুর", ()),
    ("sylhet", "Sylhet", "সিলেট", ("Shylet", "Silet")),
)

DISTRICTS: dict[str, tuple[Row, ...]] = {
    "barishal": (
        ("barguna", "Barguna", "বরগুনা", ()),
        ("barishal", "Barishal", "বরিশাল", ("Barisal",)),
        ("bhola", "Bhola", "ভোলা", ()),
        ("jhalokati", "Jhalokati", "ঝালকাঠি", ("Jhalakati", "Jhalokathi", "Jhalakathi", "ঝালকাঠী")),
        ("patuakhali", "Patuakhali", "পটুয়াখালী", ()),
        ("pirojpur", "Pirojpur", "পিরোজপুর", ()),
    ),
    "chattogram": (
        ("bandarban", "Bandarban", "বান্দরবান", ()),
        ("brahmanbaria", "Brahmanbaria", "ব্রাহ্মণবাড়িয়া", ("B. Baria",)),
        ("chandpur", "Chandpur", "চাঁদপুর", ()),
        ("chattogram", "Chattogram", "চট্টগ্রাম", ("Chittagong", "Ctg", "Chatgaon")),
        ("cumilla", "Cumilla", "কুমিল্লা", ("Comilla",)),
        ("coxs-bazar", "Cox's Bazar", "কক্সবাজার", ("Coxs Bazar", "Coxsbazar")),
        ("feni", "Feni", "ফেনী", ()),
        ("khagrachhari", "Khagrachhari", "খাগড়াছড়ি", ("Khagrachari",)),
        ("lakshmipur", "Lakshmipur", "লক্ষ্মীপুর", ("Laxmipur", "Lakshipur")),
        ("noakhali", "Noakhali", "নোয়াখালী", ()),
        ("rangamati", "Rangamati", "রাঙ্গামাটি", ("রাঙামাটি",)),
    ),
    "dhaka": (
        ("dhaka", "Dhaka", "ঢাকা", ("Dacca",)),
        ("faridpur", "Faridpur", "ফরিদপুর", ()),
        ("gazipur", "Gazipur", "গাজীপুর", ()),
        ("gopalganj", "Gopalganj", "গোপালগঞ্জ", ()),
        ("kishoreganj", "Kishoreganj", "কিশোরগঞ্জ", ("Kishorganj",)),
        ("madaripur", "Madaripur", "মাদারীপুর", ()),
        ("manikganj", "Manikganj", "মানিকগঞ্জ", ()),
        ("munshiganj", "Munshiganj", "মুন্সীগঞ্জ", ("Munshigonj", "মুন্সিগঞ্জ")),
        ("narayanganj", "Narayanganj", "নারায়ণগঞ্জ", ("Narayangonj",)),
        ("narsingdi", "Narsingdi", "নরসিংদী", ("Narshingdi",)),
        ("rajbari", "Rajbari", "রাজবাড়ী", ()),
        ("shariatpur", "Shariatpur", "শরীয়তপুর", ()),
        ("tangail", "Tangail", "টাঙ্গাইল", ()),
    ),
    "khulna": (
        ("bagerhat", "Bagerhat", "বাগেরহাট", ()),
        ("chuadanga", "Chuadanga", "চুয়াডাঙ্গা", ()),
        ("jashore", "Jashore", "যশোর", ("Jessore", "Joshor")),
        ("jhenaidah", "Jhenaidah", "ঝিনাইদহ", ("Jhenaidaha",)),
        ("khulna", "Khulna", "খুলনা", ()),
        ("kushtia", "Kushtia", "কুষ্টিয়া", ()),
        ("magura", "Magura", "মাগুরা", ()),
        ("meherpur", "Meherpur", "মেহেরপুর", ()),
        ("narail", "Narail", "নড়াইল", ()),
        ("satkhira", "Satkhira", "সাতক্ষীরা", ()),
    ),
    "mymensingh": (
        ("jamalpur", "Jamalpur", "জামালপুর", ()),
        ("mymensingh", "Mymensingh", "ময়মনসিংহ", ("Maimansingh",)),
        ("netrokona", "Netrokona", "নেত্রকোণা", ("Netrakona", "নেত্রকোনা")),
        ("sherpur", "Sherpur", "শেরপুর", ()),
    ),
    "rajshahi": (
        ("bogura", "Bogura", "বগুড়া", ("Bogra",)),
        ("chapai-nawabganj", "Chapai Nawabganj", "চাঁপাইনবাবগঞ্জ", ("Chapainawabganj", "Nawabganj", "চাঁপাই নবাবগঞ্জ")),
        ("joypurhat", "Joypurhat", "জয়পুরহাট", ("Jaipurhat",)),
        ("naogaon", "Naogaon", "নওগাঁ", ()),
        ("natore", "Natore", "নাটোর", ()),
        ("pabna", "Pabna", "পাবনা", ()),
        ("rajshahi", "Rajshahi", "রাজশাহী", ()),
        ("sirajganj", "Sirajganj", "সিরাজগঞ্জ", ("Sirajgonj",)),
    ),
    "rangpur": (
        ("dinajpur", "Dinajpur", "দিনাজপুর", ()),
        ("gaibandha", "Gaibandha", "গাইবান্ধা", ()),
        ("kurigram", "Kurigram", "কুড়িগ্রাম", ()),
        ("lalmonirhat", "Lalmonirhat", "লালমনিরহাট", ()),
        ("nilphamari", "Nilphamari", "নীলফামারী", ()),
        ("panchagarh", "Panchagarh", "পঞ্চগড়", ("Panchagar",)),
        ("rangpur", "Rangpur", "রংপুর", ()),
        ("thakurgaon", "Thakurgaon", "ঠাকুরগাঁও", ()),
    ),
    "sylhet": (
        ("habiganj", "Habiganj", "হবিগঞ্জ", ()),
        ("moulvibazar", "Moulvibazar", "মৌলভীবাজার", ("Moulvi Bazar", "Maulvibazar")),
        ("sunamganj", "Sunamganj", "সুনামগঞ্জ", ()),
        ("sylhet", "Sylhet", "সিলেট", ("Shylet", "Silet")),
    ),
}
