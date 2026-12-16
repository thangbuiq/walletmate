"""The user's "today", and a small calendar the model can look dates up in."""

from __future__ import annotations

from datetime import UTC, date, datetime, timedelta
from zoneinfo import ZoneInfo

_EN_WEEKDAYS = ("Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday")
_VI_WEEKDAYS = ("Thứ 2", "Thứ 3", "Thứ 4", "Thứ 5", "Thứ 6", "Thứ 7", "Chủ nhật")


class DateResolver:
    """Works out which day "today" is for the user."""

    def __init__(self, timezone: str) -> None:
        self._zone = ZoneInfo(timezone)

    def today(self, client_today: date | None = None, now: datetime | None = None) -> date:
        """The client's date when plausible, else today in the app's time zone.

        Every time zone is within a day of UTC, so a client date further away
        than that comes from a wrong clock and is ignored.
        """
        now = now or datetime.now(UTC)
        if client_today is not None and abs((client_today - now.date()).days) <= 1:
            return client_today
        return now.astimezone(self._zone).date()

    @staticmethod
    def calendar(today: date) -> str:
        """Reference dates for relative words, so the model looks up, not computes."""
        monday = today - timedelta(days=today.weekday())
        this_week = ", ".join(_label(monday + timedelta(days=i)) for i in range(7))
        last_week = ", ".join(_label(monday - timedelta(days=7 - i)) for i in range(7))
        return "\n".join(
            [
                f"Today (hôm nay): {_label(today)}",
                f"Yesterday (hôm qua): {_label(today - timedelta(days=1))}",
                f"Day before yesterday (hôm kia): {_label(today - timedelta(days=2))}",
                f"Tomorrow (mai / ngày mai): {_label(today + timedelta(days=1))}",
                f"This week (tuần này): {this_week}",
                f"Last week (tuần trước): {last_week}",
                f"One month ago (tháng trước): {_month_ago(today).isoformat()}",
            ]
        )


def _label(day: date) -> str:
    return f"{day.isoformat()} ({_EN_WEEKDAYS[day.weekday()]} / {_VI_WEEKDAYS[day.weekday()]})"


def _month_ago(day: date) -> date:
    year, month = (day.year, day.month - 1) if day.month > 1 else (day.year - 1, 12)
    for candidate in range(day.day, 0, -1):
        try:
            return day.replace(year=year, month=month, day=candidate)
        except ValueError:
            continue
    return day - timedelta(days=30)
