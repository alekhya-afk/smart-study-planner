from sqlalchemy import select
from sqlalchemy.orm import Session

from db_models import (
    CourseDB,
    AssignmentDB,
    StudyLogDB
)

from models import Course, Assignment


def create_course(db: Session, course: Course):

    record = CourseDB(
        **course.model_dump()
    )

    db.add(record)
    db.commit()
    db.refresh(record)

    return record


def get_courses(db: Session):

    return db.scalars(
        select(CourseDB).order_by(CourseDB.id)
    ).all()


def get_course(db: Session, course_id: int):

    return db.get(CourseDB, course_id)


def create_assignment(
    db: Session,
    assignment: Assignment
):

    record = AssignmentDB(
        **assignment.model_dump()
    )

    db.add(record)
    db.commit()
    db.refresh(record)

    return record


def get_assignments(db: Session):

    return db.scalars(
        select(AssignmentDB).order_by(
            AssignmentDB.id
        )
    ).all()


def get_assignment(
    db: Session,
    assignment_id: int
):

    return db.get(
        AssignmentDB,
        assignment_id
    )


def update_assignment(
    db: Session,
    record: AssignmentDB,
    assignment: Assignment
):

    for field, value in assignment.model_dump().items():

        setattr(record, field, value)

    db.commit()
    db.refresh(record)

    return record


def record_study_hours(
    db: Session,
    record: AssignmentDB,
    hours: float
):

    if record.completed:
        raise ValueError(
            "Assignment is already completed"
        )

    log = StudyLogDB(
        assignment_id=record.id,
        hours=hours
    )

    record.studied_hours += hours

    db.add(log)

    db.commit()
    db.refresh(record)

    return record


def get_study_logs(
    db: Session,
    assignment_id: int
):

    statement = (
        select(StudyLogDB)
        .where(
            StudyLogDB.assignment_id
            == assignment_id
        )
        .order_by(StudyLogDB.id)
    )

    return db.scalars(statement).all()


def delete_assignment(
    db: Session,
    record: AssignmentDB
):

    db.delete(record)
    db.commit()

def get_all_study_logs(db: Session):

    return (
        db.query(StudyLogDB)
        .order_by(
            StudyLogDB.created_at.desc(),
            StudyLogDB.id.desc()
        )
        .all()
    )
