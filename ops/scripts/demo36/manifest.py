from datetime import datetime, timedelta
from uuid import NAMESPACE_URL, UUID, uuid5


def uid(table: str, key: object) -> UUID:
    return uuid5(NAMESPACE_URL, f"urn:uda:demo36:v1/{table}/{key}")


def build(anchor: datetime) -> dict:
    if anchor.tzinfo is None:
        raise ValueError("Use a timezone-aware anchor")
    cases = []
    for n in range(1, 37):
        days = 0 if n <= 20 else (37 - n if n > 30 else 51 - n)
        cases.append(dict(n=n, key=f"SYN36-{n:03}", study_id=uid("study", n),
                          patient_id=uid("patient", n if n <= 30 else n - 6),
                          at=anchor - timedelta(days=days, minutes=120-n*3)))
    return dict(anchor=anchor, cases=cases)
