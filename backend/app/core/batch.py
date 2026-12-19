"""Batch label derivation helpers (e.g. '2023-27')."""
import re


def derive_batch(
    roll_number: str | None = None,
    year_of_study: int | None = None,
    programme: str | None = None,
    current_start_year: int = 2026,
) -> str:
    """Derive a batch like '2023-27' from roll number, programme, or year of study."""
    prog = (programme or "").strip().lower()
    duration = 2 if prog in ("m.tech", "m.e.") else 4

    roll = (roll_number or "").strip().upper()
    m = re.match(r"^(?:UE|MT|PHD|CS|EC|ME|DS)(\d{2})", roll)
    if m:
        start_yy = int(m.group(1))
        start_year = 2000 + start_yy
        end_yy = (start_year + duration) % 100
        return f"{start_year}-{end_yy:02d}"

    yr = max(1, min(6, int(year_of_study or 1)))
    start_year = current_start_year - (yr - 1)
    end_yy = (start_year + duration) % 100
    return f"{start_year}-{end_yy:02d}"
