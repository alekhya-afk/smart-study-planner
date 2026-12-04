from datetime import date

import pytest

from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

from database import Base

from models import Course, Assignment

import crud


@pytest.fixture
def session_factory(tmp_path):

    path = tmp_path / "test.db"

    engine = create_engine(
        f"sqlite:///{path}"
    )

    Base.metadata.create_all(bind=engine)

    factory = sessionmaker(
        bind=engine,
        expire_on_commit=False
    )

    yield factory

    engine.dispose()


@pytest.fixture
def db(session_factory):

    with session_factory() as session:

        yield session


def make_course():

    return Course(
        name="Physics",
        difficulty=8,
        concern=9,
        grading_categories={
            "Homework": 20,
            "Final Exam": 80
        }
    )


def make_assignment(course_id):

    return Assignment(
        course_id=course_id,
        name="Physics Final",
        category="Final Exam",
        due_date=date(2026, 12, 14),
        estimated_hours=10,
        category_assignment_count=1
    )


def test_create_course(db):

    record = crud.create_course(
        db,
        make_course()
    )

    assert record.id is not None
    assert record.name == "Physics"


def test_get_course(db):

    record = crud.create_course(
        db,
        make_course()
    )

    result = crud.get_course(
        db,
        record.id
    )

    assert result.name == "Physics"


def test_create_assignment(db):

    course = crud.create_course(
        db,
        make_course()
    )

    assignment = crud.create_assignment(
        db,
        make_assignment(course.id)
    )

    assert assignment.course_id == course.id
    assert assignment.estimated_hours == 10


def test_record_study_hours(db):

    course = crud.create_course(
        db,
        make_course()
    )

    assignment = crud.create_assignment(
        db,
        make_assignment(course.id)
    )

    crud.record_study_hours(
        db,
        assignment,
        3
    )

    assert assignment.studied_hours == 3

    result = Assignment.model_validate(
        assignment
    )

    assert result.remaining_hours == 7


def test_study_log_history(db):

    course = crud.create_course(
        db,
        make_course()
    )

    assignment = crud.create_assignment(
        db,
        make_assignment(course.id)
    )

    crud.record_study_hours(db, assignment, 3)
    crud.record_study_hours(db, assignment, 2)

    logs = crud.get_study_logs(
        db,
        assignment.id
    )

    assert len(logs) == 2
    assert sum(log.hours for log in logs) == 5


def test_update_assignment(db):

    course = crud.create_course(
        db,
        make_course()
    )

    record = crud.create_assignment(
        db,
        make_assignment(course.id)
    )

    assignment = Assignment.model_validate(
        record
    )

    assignment.estimated_hours = 12

    result = crud.update_assignment(
        db,
        record,
        assignment
    )

    assert result.estimated_hours == 12


def test_delete_assignment(db):

    course = crud.create_course(
        db,
        make_course()
    )

    assignment = crud.create_assignment(
        db,
        make_assignment(course.id)
    )

    assignment_id = assignment.id

    crud.delete_assignment(db, assignment)

    assert crud.get_assignment(
        db,
        assignment_id
    ) is None


def test_persistent_storage(session_factory):

    with session_factory() as first_session:

        course = crud.create_course(
            first_session,
            make_course()
        )

        course_id = course.id

    with session_factory() as second_session:

        result = crud.get_course(
            second_session,
            course_id
        )

        assert result is not None
        assert result.name == "Physics"
