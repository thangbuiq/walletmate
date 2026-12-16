# ruff: noqa: E501
"""Real-world notes and what they should parse to.

Shared by the rule tests (offline) and the live eval against the real model.
Each expected item: (type, amount, category, days from today).
"""

from __future__ import annotations

from dataclasses import dataclass

Expected = tuple[str, float, str, int]


@dataclass(frozen=True)
class Case:
    text: str
    expected: list[Expected]  # empty: not a transaction
    language: str = "vi"


CASES: list[Case] = [
    Case("cafe 35k", [("expense", 35000, "Ăn uống", 0)]),
    Case("cà phê sữa 29k", [("expense", 29000, "Ăn uống", 0)]),
    Case("grab 45k", [("expense", 45000, "Di chuyển", 0)]),
    Case(
        "hom qua do xang 80k, gui xe 5k",
        [("expense", 80000, "Di chuyển", -1), ("expense", 5000, "Di chuyển", -1)],
    ),
    Case("nhận lương 15tr2", [("income", 15200000, "Lương", 0)]),
    Case("nhan luong 15tr2", [("income", 15200000, "Lương", 0)]),
    Case("mẹ cho 5 xị", [("income", 50000, "Quà tặng", 0)]),
    Case(
        "tiền điện 750k, tiền nhà 4 củ",
        [("expense", 750000, "Hóa đơn", 0), ("expense", 4000000, "Hóa đơn", 0)],
    ),
    Case("mua sách 2 lít rưỡi", [("expense", 250000, "Học tập", 0)]),
    Case("grabfood 120.000đ", [("expense", 120000, "Ăn uống", 0)]),
    Case("1,5tr tiền nhà", [("expense", 1500000, "Hóa đơn", 0)]),
    Case("thưởng tết 5 củ", [("income", 5000000, "Thưởng", 0)]),
    Case("nửa củ tiền phòng", [("expense", 500000, "Hóa đơn", 0)]),
    Case("tiền phòng 1tr 200", [("expense", 1200000, "Hóa đơn", 0)]),
    Case("netflix 260000", [("expense", 260000, "Giải trí", 0)]),
    Case("gym 500k hôm qua", [("expense", 500000, "Sức khỏe", -1)]),
    Case("li xi 500k", [("income", 500000, "Quà tặng", 0)]),
    Case("hôm kia mua thuốc 120k", [("expense", 120000, "Sức khỏe", -2)]),
    Case("tối qua karaoke 3 lít", [("expense", 300000, "Giải trí", -1)]),
    Case("coffee 35k", [("expense", 35000, "Ăn uống", 0)], language="en"),
    Case("salary 20tr", [("income", 20000000, "Lương", 0)], language="en"),
    # Harder: the rules are not sure, the model should be.
    Case("đổ 3 lít xăng 80k", [("expense", 80000, "Di chuyển", 0)]),
    Case("ăn trưa với team 1tr rưỡi", [("expense", 1500000, "Ăn uống", 0)]),
    Case(
        "cafe 35k và bánh mì 20k",
        [("expense", 35000, "Ăn uống", 0), ("expense", 20000, "Ăn uống", 0)],
    ),
    Case("bán được cái áo cũ 200k", [("income", 200000, "Kinh doanh", 0)]),
    Case("2M tai nghe", [("expense", 2000000, "Mua sắm", 0)]),
    # Not transactions.
    Case("ăn trưa", []),
    Case("hello bạn khỏe không", []),
    Case("hôm nay trời đẹp quá", []),
]
