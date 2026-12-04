from datetime import date

from models import Course, Assignment

from priority import (
    calculate_urgency,
    calculate_grade_impact,
    calculate_priority
)


course = Course(
    name="Physics",
    difficulty=8,
    concern=9,
    grading_categories={
        "Homework": 20,
        "Final Exam": 80
    }
)


def make_assignment(**changes):

    data = {
        "course_id": 1,
        "name": "Final Exam",
        "category": "Final Exam",
        "due_date": date(2026, 12, 14),
        "estimated_hours": 10,
        "category_assignment_count": 1,
        "completed": False
    }

    data.update(changes)

    return Assignment(**data)


def test_urgency():

    assert calculate_urgency(1) == 100
    assert calculate_urgency(2) == 50
    assert calculate_urgency(10) == 10


def test_overdue_urgency():

    assert calculate_urgency(-2) == 100


def test_grade_impact():

    assignment = make_assignment(
        category_assignment_count=2
    )

    result = calculate_grade_impact(
        course, assignment
    )

    assert result == 40


def test_priority_calculation():

    assignment = make_assignment()

    result = calculate_priority(
        course,
        assignment,
        today=date(2026, 12, 4)
    )

    assert result["priority_score"] == 59.2


def test_completed_assignment():

    assignment = make_assignment(
        completed=True
    )

    result = calculate_priority(
        course, assignment
    )

    assert result["priority_score"] == 0


def test_closer_deadline():

    early = make_assignment(
        due_date=date(2026, 12, 5)
    )

    later = make_assignment(
        due_date=date(2026, 12, 14)
    )

    today = date(2026, 12, 4)

    early_result = calculate_priority(
        course, early, today
    )

    later_result = calculate_priority(
        course, later, today
    )

    assert (
        early_result["priority_score"]
        > later_result["priority_score"]
    )


def test_unknown_grade_impact():

    assignment = make_assignment(
        category_assignment_count=None
    )

    result = calculate_priority(
        course, assignment
    )

    assert result["grade_impact"] is None
    assert result["grade_impact_unknown"] is True
    assert result["grade_score"] == 50
