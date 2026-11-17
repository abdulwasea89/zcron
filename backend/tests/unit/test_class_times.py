from datetime import datetime

from app.schemas.classes import ClassSessionCreate


def test_class_times_are_normalized_to_naive_utc():
    data = ClassSessionCreate(
        title="Class",
        starts_at="2026-11-26T16:23:00+05:00",
        ends_at="2026-11-26T17:23:00+05:00",
    )
    assert data.starts_at == datetime(2026, 11, 26, 11, 23)
    assert data.ends_at == datetime(2026, 11, 26, 12, 23)


def test_naive_class_times_stay_unchanged():
    data = ClassSessionCreate(title="Class", starts_at="2026-11-26T11:23:00")
    assert data.starts_at == datetime(2026, 11, 26, 11, 23)
    assert data.ends_at is None
