
import pytest

from datetime import date

from models import Assignment

from progress import (
    record_study,
    update_completion,
    get_progress
)


def make_assignment():

    return Assignment(
        course_id=1,
        name="Physics Final Exam",
        category="Final Exam",
        due_date=date(2026, 12, 14),
        estimated_hours=10,
        category_assignment_count=1
    )


def test_initial_progress():

    assignment = make_assignment()

    assert assignment.studied_hours == 0
    assert assignment.remaining_hours == 10
    assert assignment.progress_percentage == 0


def test_record_study():

    assignment = make_assignment()

    record_study(assignment, 3)

    assert assignment.studied_hours == 3
    assert assignment.remaining_hours == 7


def test_multiple_study_sessions():

    assignment = make_assignment()

    record_study(assignment, 3)
    record_study(assignment, 2)

    assert assignment.studied_hours == 5
    assert assignment.remaining_hours == 5


def test_progress_percentage():

    assignment = make_assignment()

    record_study(assignment, 4)

    assert assignment.progress_percentage == 40


def test_completion():

    assignment = make_assignment()

    update_completion(assignment, True)

    assert assignment.completed is True
    assert assignment.remaining_hours == 0
    assert assignment.progress_percentage == 100


def test_reopen_assignment():

    assignment = make_assignment()

    record_study(assignment, 3)

    update_completion(assignment, True)
    update_completion(assignment, False)

    assert assignment.remaining_hours == 7


def test_negative_hours():

    assignment = make_assignment()

    with pytest.raises(ValueError):
        record_study(assignment, -2)


def test_study_beyond_estimate():

    assignment = make_assignment()

    record_study(assignment, 12)

    assert assignment.studied_hours == 12
    assert assignment.remaining_hours == 0
    assert assignment.progress_percentage == 100
    assert assignment.completed is False


def test_completed_study_log():

    assignment = make_assignment()

    update_completion(assignment, True)

    with pytest.raises(ValueError):
        record_study(assignment, 2)


def test_progress_response():

    assignment = make_assignment()

    record_study(assignment, 3)

    result = get_progress(assignment)

    assert result["remaining_hours"] == 7
    assert result["progress_percentage"] == 30
