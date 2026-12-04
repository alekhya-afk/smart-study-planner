from datetime import date

from models import (
    Course,
    Assignment,
    ScheduleRequest
)

from scheduler import generate_schedule


courses = {
    1: Course(
        name="Physics",
        difficulty=8,
        concern=9,
        grading_categories={
            "Homework": 20,
            "Final Exam": 80
        }
    )
}


def make_assignment(**changes):

    data = {
        "course_id": 1,
        "name": "Final Exam",
        "category": "Final Exam",
        "due_date": date(2026, 12, 10),
        "estimated_hours": 4,
        "category_assignment_count": 1
    }

    data.update(changes)

    return Assignment(**data)


def make_request(hours=2):

    return ScheduleRequest(
        start_date=date(2026, 12, 4),
        days=7,
        daily_hours={
            "Monday": hours,
            "Tuesday": hours,
            "Wednesday": hours,
            "Thursday": hours,
            "Friday": hours,
            "Saturday": hours,
            "Sunday": hours
        },
        session_hours=1
    )


def test_schedule_total_hours():

    assignments = {1: make_assignment()}

    result = generate_schedule(
        courses,
        assignments,
        make_request()
    )

    assert result["total_scheduled_hours"] == 4
    assert result["warnings"] == []


def test_daily_hour_limit():

    assignments = {1: make_assignment()}

    result = generate_schedule(
        courses,
        assignments,
        make_request()
    )

    for day in result["schedule"]:

        assert (
            day["scheduled_hours"]
            <= day["available_hours"]
        )


def test_insufficient_time():

    assignments = {
        1: make_assignment(estimated_hours=20)
    }

    result = generate_schedule(
        courses,
        assignments,
        make_request(hours=1)
    )

    assert len(result["warnings"]) == 1
    assert result["warnings"][0]["remaining_hours"] == 13


def test_completed_assignment():

    assignments = {
        1: make_assignment(completed=True)
    }

    result = generate_schedule(
        courses,
        assignments,
        make_request()
    )

    assert result["total_scheduled_hours"] == 0


def test_deadline_respected():

    assignments = {
        1: make_assignment(
            due_date=date(2026, 12, 5)
        )
    }

    result = generate_schedule(
        courses,
        assignments,
        make_request()
    )

    for day in result["schedule"]:

        if day["date"] > date(2026, 12, 5):

            assert day["sessions"] == []


def test_zero_availability():

    assignments = {1: make_assignment()}

    result = generate_schedule(
        courses,
        assignments,
        make_request(hours=0)
    )

    assert result["total_scheduled_hours"] == 0
    assert len(result["warnings"]) == 1


def test_session_length():

    assignments = {1: make_assignment()}

    result = generate_schedule(
        courses,
        assignments,
        make_request()
    )

    for day in result["schedule"]:

        for session in day["sessions"]:

            assert session["duration_hours"] <= 1


def test_overdue_assignment():

    assignments = {
        1: make_assignment(
            due_date=date(2026, 12, 1)
        )
    }

    result = generate_schedule(
        courses,
        assignments,
        make_request()
    )

    assert result["total_scheduled_hours"] == 0
    assert len(result["warnings"]) == 1

def test_schedule_remaining_work():

    assignments = {
        1: make_assignment(
            estimated_hours=10,
            studied_hours=3
        )
    }

    result = generate_schedule(
        courses,
        assignments,
        make_request()
    )

    assert result["total_scheduled_hours"] == 7
    assert result["warnings"] == []
