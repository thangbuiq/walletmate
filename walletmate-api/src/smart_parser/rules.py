"""Rule-based fallback parser for typed notes.

Used only when the model cannot answer (down, slow, rate limited or not
configured), so the user still gets a draft to review instead of an error.
It reads amounts and slang ("35k", "15tr2", "5 củ", "2 lít rưỡi"), picks a
category from keywords, and resolves simple date words (hôm nay, hôm qua,
hôm kia, ngày mai). ``confident`` says whether every rule agreed; anything
else is still returned, flagged for review.
"""

from __future__ import annotations

import re
from dataclasses import dataclass, field
from datetime import date, timedelta

from src.config import EXPENSE_CATEGORIES, FALLBACK_CATEGORY, INCOME_CATEGORIES
from src.schemas import Transaction, TransactionType
from src.smart_parser.text import clean_note, fold, has_accents

MIN_AMOUNT = 1_000
MAX_AMOUNT = 10_000_000_000


def _phrase(words: str) -> str:
    return r"(?<![\w])" + re.escape(words).replace(r"\ ", r"\s+") + r"(?![\w])"


def _compile(words: list[str]) -> re.Pattern[str]:
    ordered = sorted(words, key=len, reverse=True)
    return re.compile("|".join(_phrase(w) for w in ordered))


# --- Amounts -----------------------------------------------------------------

_UNITS: dict[str, float] = {
    "trieu": 1e6,
    "triu": 1e6,
    "treo": 1e6,
    "tr": 1e6,
    "cu": 1e6,
    "chai": 1e6,
    "m": 1e6,
    "ty": 1e9,
    "ti": 1e9,
    "toi": 1e9,
    "nghin": 1e3,
    "ngan": 1e3,
    "canh": 1e3,
    "k": 1e3,
    "lit": 1e5,
    "lop": 1e5,
    "soi": 1e5,
    "xich": 1e4,
    "xi": 1e4,
    "vnd": 1,
    "dong": 1,
    "d": 1,
}
_UNIT_RE = "|".join(sorted(_UNITS, key=len, reverse=True))
_AMOUNT = re.compile(
    r"(?<![\w/:.,\-])"
    r"(?P<num>\d+(?:[.,]\d+)*)"
    rf"(?:\s*(?P<unit>{_UNIT_RE})(?![a-z])"
    r"(?P<tail>\d{1,3}(?!\d)|\s\d{1,3}(?![\d\w/:]))?"
    r"(?P<half>\s*ruoi)?)?"
    r"(?![\w/:]|[.,]\d)"
)
_HALF_MILLION = re.compile(r"(?<![\w])nua\s+(?:cu|trieu|tr|chai)(?![\w])")


def _number(raw: str, has_unit: bool) -> float | None:
    if not re.search(r"[.,]", raw):
        return float(raw)
    parts = re.split(r"[.,]", raw)
    if all(len(p) == 3 for p in parts[1:]):
        return float("".join(parts))  # 1.500.000 / 150,000
    if has_unit and len(parts) == 2:
        return float(f"{parts[0]}.{parts[1]}")  # 1.5tr / 1,5tr
    return None


@dataclass
class _Amount:
    value: float
    start: int
    end: int


def find_amounts(folded: str) -> list[_Amount]:
    """Every money amount in a folded segment, in order."""
    found: list[_Amount] = []
    for match in _AMOUNT.finditer(folded):
        unit = match.group("unit")
        number = _number(match.group("num"), unit is not None)
        if number is None:
            continue
        if unit is None:
            # A bare number is money only when it is clearly VND ("35000").
            if number < MIN_AMOUNT:
                continue
            found.append(_Amount(number, match.start(), match.end()))
            continue
        scale = _UNITS[unit]
        value = number * scale
        tail = (match.group("tail") or "").strip()
        if tail:
            if scale < 1e6:
                continue  # "35k5" is not a way people write money
            value += scale * int(tail) / 10 ** len(tail)
        if match.group("half"):
            value += scale / 2
        found.append(_Amount(value, match.start(), match.end()))
    for match in _HALF_MILLION.finditer(folded):
        found.append(_Amount(500_000, match.start(), match.end()))
    found.sort(key=lambda a: a.start)
    return found


# --- Dates -------------------------------------------------------------------

_DAY_OFFSETS: dict[str, int] = {
    "hom nay": 0,
    "today": 0,
    "hom qua": -1,
    "toi qua": -1,
    "dem qua": -1,
    "trua qua": -1,
    "chieu qua": -1,
    "sang qua": -1,
    "yesterday": -1,
    "hom kia": -2,
    "ngay mai": 1,
    "tomorrow": 1,
}
_DAY_RE = _compile(list(_DAY_OFFSETS))
# Date words the rules do not resolve: leave these notes to the model.
_OTHER_DATES = re.compile(
    r"(?<![\w])(?:thu\s*[2-8]|thu\s+(?:hai|ba|tu|nam|sau|bay)|chu\s+nhat|cn|"
    r"tuan|thang|nam\s+ngoai|nam\s+truoc|mai|last|ago|week|month|"
    r"monday|tuesday|wednesday|thursday|friday|saturday|sunday)(?![\w])"
    r"|\d{1,2}\s*[/\-]\s*\d{1,2}"
)

# --- Type and category -------------------------------------------------------

# Folded keywords; matched on the note with accents removed.
_CATEGORY_WORDS: dict[str, list[str]] = {
    "Ăn uống": [
        "cafe",
        "ca phe",
        "cf",
        "coffee",
        "tra sua",
        "tra da",
        "tra chanh",
        "banh mi",
        "com",
        "an com",
        "an sang",
        "an trua",
        "an toi",
        "an vat",
        "an dem",
        "di an",
        "an uong",
        "do an",
        "pho",
        "bun",
        "mi",
        "hu tieu",
        "chao",
        "an lau",
        "lau nuong",
        "nhau",
        "bia",
        "ruou",
        "nuoc ngot",
        "sinh to",
        "highlands",
        "starbucks",
        "phuc long",
        "kfc",
        "lotteria",
        "mcdonald",
        "pizza",
        "grabfood",
        "shopeefood",
        "baemin",
        "banh",
        "trai cay",
        "breakfast",
        "lunch",
        "dinner",
        "food",
        "drink",
        "snack",
        "milk tea",
        "tea",
    ],
    "Di chuyển": [
        "grab",
        "grabbike",
        "grabcar",
        "xanh sm",
        "gojek",
        "taxi",
        "xe om",
        "xang",
        "do xang",
        "gui xe",
        "giu xe",
        "ve xe",
        "xe buyt",
        "bus",
        "metro",
        "ve tau",
        "may bay",
        "ve may bay",
        "parking",
        "uber",
        "fuel",
        "rua xe",
        "sua xe",
        "phi cau duong",
    ],
    "Mua sắm": [
        "mua sam",
        "quan ao",
        "ao",
        "giay",
        "dep",
        "tui xach",
        "shopee",
        "lazada",
        "tiki",
        "sendo",
        "my pham",
        "nuoc hoa",
        "do dung",
        "gia dung",
        "clothes",
        "shoes",
        "shopping",
    ],
    "Giải trí": [
        "phim",
        "xem phim",
        "cgv",
        "lotte cinema",
        "karaoke",
        "game",
        "netflix",
        "spotify",
        "du lich",
        "concert",
        "movie",
        "bida",
        "bowling",
    ],
    "Hóa đơn": [
        "tien dien",
        "tien nuoc",
        "internet",
        "wifi",
        "cuoc dien thoai",
        "nap the",
        "tien nha",
        "thue nha",
        "tien phong",
        "phi quan ly",
        "rent",
        "electricity",
        "bill",
        "hoa don",
    ],
    "Sức khỏe": [
        "thuoc",
        "benh vien",
        "kham benh",
        "kham",
        "nha khoa",
        "gym",
        "yoga",
        "vitamin",
        "pharmacy",
        "hospital",
        "doctor",
        "clinic",
    ],
    "Học tập": [
        "sach",
        "hoc phi",
        "khoa hoc",
        "hoc them",
        "gia su",
        "udemy",
        "coursera",
        "book",
        "course",
        "tuition",
    ],
    "Lương": ["luong", "salary", "payroll"],
    "Thưởng": ["bonus"],
    "Kinh doanh": ["ban hang", "doanh thu", "freelance"],
    "Đầu tư": ["co tuc", "chung khoan", "co phieu", "dividend"],
    "Quà tặng": ["li xi", "me cho", "bo cho", "ba cho", "gift"],
}
# Words that only mean this category with their accents ("thưởng", not "thương").
_ACCENTED_CATEGORY_WORDS: dict[str, list[str]] = {
    "Thưởng": ["thưởng"],
    "Kinh doanh": ["bán được"],
    "Đầu tư": ["lãi", "tiền lãi"],
    "Quà tặng": ["quà", "được cho", "mừng tuổi"],
}
_INCOME_WORDS = _compile(["salary", "received", "income", "refund", "thu nhap", "kiem duoc"])
_ACCENTED_INCOME_WORDS = re.compile(
    "|".join(
        _phrase(w) for w in ["nhận", "tiền về", "tiền vào", "hoàn tiền", "được cho", "bán được"]
    )
)
# Typed without accents, these could be income or not ("nhan" = nhận / nhân).
_AMBIGUOUS_WORDS = _compile(
    ["nhan", "thuong", "lai", "qua tang", "duoc cho", "ban duoc", "tien ve"]
)

_CATEGORY_RES = {name: _compile(words) for name, words in _CATEGORY_WORDS.items()}
_ACCENTED_CATEGORY_RES = {
    name: re.compile("|".join(_phrase(w) for w in words))
    for name, words in _ACCENTED_CATEGORY_WORDS.items()
}


# --- Parsing -----------------------------------------------------------------

_SPLIT = re.compile(r"[;\n+]|,(?!\d)|(?<!\d),|\s(?:và|va|and)\s", re.IGNORECASE)


@dataclass
class RuleResult:
    """What the rules found, and whether they are sure about all of it."""

    transactions: list[Transaction] = field(default_factory=list)
    confident: bool = False


class RuleBasedParser:
    """Parses a typed note with fixed rules only. See the module docstring."""

    def parse(self, text: str, today: date, *, limit: int) -> RuleResult:
        note = clean_note(text)
        when, confident = self._note_date(fold(note), today)

        transactions: list[Transaction] = []
        pending = ""  # words before an amount-less separator belong to the next item
        for raw in _SPLIT.split(note):
            segment = f"{pending} {raw}".strip() if pending else raw.strip()
            if not segment:
                continue
            parsed = self._parse_segment(segment, when)
            if parsed is None:
                pending = segment
                continue
            pending = ""
            transaction, segment_confident = parsed
            transactions.append(transaction)
            confident = confident and segment_confident

        if pending and transactions:
            confident = False  # trailing words without an amount: unclear
        if not transactions or len(transactions) > limit:
            return RuleResult(transactions=transactions[:limit], confident=False)
        if not confident:
            transactions = [t.model_copy(update={"needsReview": True}) for t in transactions]
        return RuleResult(transactions=transactions, confident=confident)

    @staticmethod
    def _note_date(folded: str, today: date) -> tuple[date, bool]:
        """The date a whole note is about, and whether it is certain."""
        hits = {re.sub(r"\s+", " ", m.group(0)) for m in _DAY_RE.finditer(folded)}
        offsets = {_DAY_OFFSETS[hit] for hit in hits}
        other_dates = bool(_OTHER_DATES.search(_DAY_RE.sub(" ", folded)))
        if len(offsets) == 1:
            return today + timedelta(days=next(iter(offsets))), not other_dates
        return today, not offsets and not other_dates

    def _parse_segment(self, segment: str, when: date) -> tuple[Transaction, bool] | None:
        lower = segment.lower()
        folded = fold(segment)
        amounts = [a for a in find_amounts(folded) if MIN_AMOUNT <= a.value <= MAX_AMOUNT]
        if not amounts:
            return None
        amount = amounts[-1]  # notes put the price last: "2 chai nước 20k"
        confident = len(amounts) == 1

        income = bool(_INCOME_WORDS.search(folded) or _ACCENTED_INCOME_WORDS.search(lower))
        hits = self._categories(lower, folded)
        income_hits = hits & set(INCOME_CATEGORIES)
        expense_hits = hits & set(EXPENSE_CATEGORIES)
        if income_hits and not expense_hits:
            income = True
        type_: TransactionType = "income" if income else "expense"
        fitting = income_hits if income else expense_hits

        if len(hits) != 1 or len(fitting) != 1:
            confident = False
        if not has_accents(segment) and _AMBIGUOUS_WORDS.search(folded):
            confident = False
        category = next(iter(fitting)) if len(fitting) == 1 else FALLBACK_CATEGORY

        spans = [(amount.start, amount.end)]
        spans += [(m.start(), m.end()) for m in _DAY_RE.finditer(folded)]
        description = self._description(segment, spans) or category

        transaction = Transaction(
            type=type_,
            amount=amount.value,
            category=category,
            description=description,
            transactionDate=when.isoformat(),
        )
        return transaction, confident

    @staticmethod
    def _categories(lower: str, folded: str) -> set[str]:
        hits = {name for name, rx in _CATEGORY_RES.items() if rx.search(folded)}
        hits |= {name for name, rx in _ACCENTED_CATEGORY_RES.items() if rx.search(lower)}
        return hits

    @staticmethod
    def _description(segment: str, spans: list[tuple[int, int]]) -> str:
        keep = list(segment)
        for start, end in spans:
            for i in range(start, end):
                keep[i] = " "
        text = re.sub(r"\s+", " ", "".join(keep)).strip(" -:.,;")[:60].strip()
        return text[:1].upper() + text[1:]
