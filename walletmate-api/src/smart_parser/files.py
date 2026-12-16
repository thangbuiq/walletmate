"""Reads uploaded CSV / XLSX / PDF files into rows for the model."""

from __future__ import annotations

import csv
from dataclasses import dataclass
from datetime import date, datetime
from io import BytesIO, StringIO
from pathlib import Path
from typing import Any, Literal

from src.smart_parser.errors import InvalidFileError

Rows = list[dict[str, str]]
FileKind = Literal["csv", "xlsx", "pdf", "image"]

_KIND_BY_EXTENSION: dict[str, FileKind] = {
    ".csv": "csv",
    ".xlsx": "xlsx",
    ".pdf": "pdf",
    ".jpg": "image",
    ".jpeg": "image",
    ".png": "image",
    ".webp": "image",
    ".gif": "image",
}
_KIND_BY_CONTENT_TYPE: dict[str, FileKind] = {
    "text/csv": "csv",
    "application/csv": "csv",
    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": "xlsx",
    "application/pdf": "pdf",
    "image/jpeg": "image",
    "image/png": "image",
    "image/webp": "image",
    "image/gif": "image",
}
_HEADER_HINTS = {
    "amount",
    "category",
    "date",
    "description",
    "expense",
    "income",
    "note",
    "price",
    "transaction",
    "type",
    "value",
    "chi",
    "danh mục",
    "dien giai",
    "diễn giải",
    "ghi chú",
    "loại",
    "mô tả",
    "ngày",
    "số tiền",
    "thu",
}


def file_kind(filename: str, content_type: str) -> FileKind | None:
    """What an upload is, by extension first, then by content type."""
    return _KIND_BY_EXTENSION.get(Path(filename).suffix.lower()) or _KIND_BY_CONTENT_TYPE.get(
        content_type
    )


@dataclass
class RowSet:
    """Rows read from a file; ``truncated`` when the file had more than allowed."""

    rows: Rows
    truncated: bool
    kind: FileKind


class FileRowReader:
    """Turns a table or PDF into a list of row dicts, keyed by header when found."""

    def __init__(self, *, max_table_rows: int, max_pdf_lines: int) -> None:
        self.max_table_rows = max_table_rows
        self.max_pdf_lines = max_pdf_lines

    def read(self, raw: bytes, kind: FileKind) -> RowSet:
        try:
            if kind == "xlsx":
                rows, truncated = self._from_xlsx(raw)
            elif kind == "pdf":
                rows, truncated = self._from_pdf(raw)
            elif kind == "csv":
                rows, truncated = self._from_csv(raw)
            else:
                raise InvalidFileError(f"Not a table file: {kind}")
        except InvalidFileError:
            raise
        except Exception as exc:
            raise InvalidFileError("Failed to read file") from exc
        return RowSet(rows=rows, truncated=truncated, kind=kind)

    # --- formats ---------------------------------------------------------------

    def _from_csv(self, raw: bytes) -> tuple[Rows, bool]:
        text = _decode(raw)
        try:
            dialect: type[csv.Dialect] | csv.Dialect = csv.Sniffer().sniff(text[:4096])
        except csv.Error:
            dialect = csv.excel

        rows: list[list[str]] = []
        for row in csv.reader(StringIO(text), dialect):
            cells = [cell.strip() for cell in row]
            if any(cells):
                rows.append(cells)
            if len(rows) > self.max_table_rows + 10:  # room for title lines above the header
                break
        return self._to_dicts(rows)

    def _from_xlsx(self, raw: bytes) -> tuple[Rows, bool]:
        from openpyxl import load_workbook  # imported on use: keeps cold starts fast

        workbook = load_workbook(filename=BytesIO(raw), read_only=True, data_only=True)
        rows: list[list[str]] = []
        try:
            sheet = workbook.active
            if sheet is not None:
                for row in sheet.iter_rows(values_only=True):
                    values = [_cell(cell) for cell in row]
                    if any(values):
                        rows.append(values)
                    if len(rows) > self.max_table_rows + 10:
                        break
        finally:
            workbook.close()
        return self._to_dicts(rows)

    def _from_pdf(self, raw: bytes) -> tuple[Rows, bool]:
        from pypdf import PdfReader  # imported on use: keeps cold starts fast

        rows: Rows = []
        for page_index, page in enumerate(PdfReader(BytesIO(raw)).pages, start=1):
            text = page.extract_text() or ""
            lines = [line.strip() for line in text.splitlines() if line.strip()]
            for line_index, line in enumerate(lines, start=1):
                if len(rows) >= self.max_pdf_lines:
                    return rows, True
                rows.append({"page": str(page_index), "line": str(line_index), "text": line})
        return rows, False

    def _to_dicts(self, rows: list[list[str]]) -> tuple[Rows, bool]:
        """Key each row by the header row when there is one; report if rows were cut."""
        if not rows:
            return [], False

        header_index = 0
        has_header = False
        for index, row in enumerate(rows[:10]):
            non_empty = [cell for cell in row if cell]
            if len(non_empty) >= 2:
                header_index = index
                normalized = " ".join(non_empty).lower()
                has_header = any(hint in normalized for hint in _HEADER_HINTS)
                break

        max_columns = max(len(row) for row in rows)
        headers = [f"column_{index + 1}" for index in range(max_columns)]
        start_index = 0
        if has_header:
            headers = [
                value if value else f"column_{index + 1}"
                for index, value in enumerate(rows[header_index])
            ]
            start_index = header_index + 1

        output: Rows = []
        for row in rows[start_index:]:
            item = {
                headers[index] if index < len(headers) else f"column_{index + 1}": value
                for index, value in enumerate(row)
                if value
            }
            if not item:
                continue
            if len(output) >= self.max_table_rows:
                return output, True
            output.append(item)
        return output, False


def _decode(raw: bytes) -> str:
    for encoding in ("utf-8-sig", "utf-8", "cp1258", "latin-1"):
        try:
            return raw.decode(encoding)
        except UnicodeDecodeError:
            continue
    return raw.decode("utf-8", errors="replace")


def _cell(value: Any) -> str:
    if value is None:
        return ""
    if isinstance(value, datetime):
        return value.date().isoformat()
    if isinstance(value, date):
        return value.isoformat()
    return str(value).strip()
