
from datetime import date, datetime
from types import SimpleNamespace

import pytest

from analytics import calculate_analytics
from models import Course, Assignment


TODAY = date(2026, 12, 21)


@pytest.fixture
def sample_data():

    courses = {
        1: Course(
            name="Physics",
            difficulty=8,
            concern=7,
            grading_categories={"Exams": 100}
        ),
        2: Course(
            name="Computer Organization",
            difficulty=7,
            concern=6,
            grading_categories={"Projects": 100}
        )
    }

    assignments = {
        1: Assignment(
            course_id=1,
            name="Physics Midterm",
            category="Exams",
            due_date=date(2027, 1, 15),
            estimated_hours=8,
            studied_hours=3,
            completed=False
        ),
        2: Assignment(
            course_id=2,
            name="Programming Project",
            category="Projects",
            due_date=date(2027, 1, 16),
            estimated_hours=5,
            studied_hours=5,
            completed=True
        )
    }

    logs = [
        SimpleNamespace(
            id=1,
            assignment_id=1,
            hours=2,
            created_at=datetime(2026, 12, 20, 10)
        ),
        SimpleNamespace(
            id=2,
            assignment_id=1,
            hours=1,
            created_at=datetime(2026, 12, 20, 14)
        ),
        SimpleNamespace(
            id=3,
            assignment_id=2,
            hours=5,
            created_at=datetime(2026, 12, 21, 12)
        )
    ]

    return courses, assignments, logs


def test_empty_analytics():

    result = calculate_analytics(
        {}, {}, [],
        days=7,
        today=TODAY
    )

    summary = result["summary"]

    assert summary["total_assignments"] == 0
    assert summary["completion_rate"] == 0
    assert summary["total_studied_hours"] == 0
    assert summary["remaining_hours"] == 0
    assert summary["most_studied_course"] is None


def test_assignment_statistics(sample_data):

    courses, assignments, logs = sample_data

    result = calculate_analytics(
        courses, assignments, logs,
        today=TODAY
    )

    summary = result["summary"]

    assert summary["total_assignments"] == 2
    assert summary["completed_assignments"] == 1
    assert summary["pending_assignments"] == 1
    assert summary["completion_rate"] == 50


def test_workload_statistics(sample_data):

    courses, assignments, logs = sample_data

    result = calculate_analytics(
        courses, assignments, logs,
        today=TODAY
    )

    summary = result["summary"]

    assert summary["total_studied_hours"] == 8
    assert summary["total_estimated_hours"] == 13
    assert summary["remaining_hours"] == 5


def test_daily_activity(sample_data):

    courses, assignments, logs = sample_data

    result = calculate_analytics(
        courses, assignments, logs,
        days=7,
        today=TODAY
    )

    activity = {
        item["date"]: item["hours"]
        for item in result["study_activity"]
    }

    assert len(activity) == 7
    assert activity["2026-12-20"] == 3
    assert activity["2026-12-21"] == 5
    assert activity["2026-12-19"] == 0


def test_course_analytics(sample_data):

    courses, assignments, logs = sample_data

    result = calculate_analytics(
        courses, assignments, logs,
        today=TODAY
    )

    analytics = {
        item["course"]: item
        for item in result["course_analytics"]
    }

    assert analytics["Physics"]["remaining_hours"] == 5

    assert (
        analytics["Computer Organization"]
        ["completion_rate"] == 100
    )

    assert (
        result["summary"]["most_studied_course"]
        == "Computer Organization"
    )


def test_analytics_period(sample_data):

    courses, assignments, logs = sample_data

    result = calculate_analytics(
        courses, assignments, logs,
        days=1,
        today=TODAY
    )

    assert len(result["study_activity"]) == 1

    assert (
        result["summary"]["period_studied_hours"]
        == 5
    )

    assert (
        result["summary"]["total_studied_hours"]
        == 8
    )


def test_average_daily_hours(sample_data):

    courses, assignments, logs = sample_data

    result = calculate_analytics(
        courses, assignments, logs,
        days=7,
        today=TODAY
    )

    assert (
        result["summary"]["average_daily_hours"]
        == round(8 / 7, 2)
    )

    assert result["summary"]["active_study_days"] == 2


def test_recent_logs_order(sample_data):

    courses, assignments, logs = sample_data

    result = calculate_analytics(
        courses, assignments, logs,
        today=TODAY
    )

    assert result["recent_logs"][0]["log_id"] == 3
    assert result["recent_logs"][-1]["log_id"] == 1


@pytest.mark.parametrize("days", [0, -1, 91])
def test_invalid_period(days):

    with pytest.raises(ValueError):

        calculate_analytics(
            {}, {}, [],
            days=days,
            today=TODAY
        )
