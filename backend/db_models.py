
from datetime import date, datetime, timezone

from sqlalchemy import (
    String,
    Integer,
    Float,
    Boolean,
    Date,
    DateTime,
    JSON,
    ForeignKey
)

from sqlalchemy.orm import (
    Mapped,
    mapped_column,
    relationship
)

from database import Base


class CourseDB(Base):

    __tablename__ = "courses"

    __table_args__ = {
        "sqlite_autoincrement": True
    }

    id: Mapped[int] = mapped_column(
        Integer,
        primary_key=True
    )

    name: Mapped[str] = mapped_column(String)

    difficulty: Mapped[int] = mapped_column(Integer)

    concern: Mapped[int] = mapped_column(Integer)

    grading_categories: Mapped[dict] = mapped_column(
        JSON
    )

    assignments = relationship(
        "AssignmentDB",
        back_populates="course",
        cascade="all, delete-orphan"
    )


class AssignmentDB(Base):

    __tablename__ = "assignments"

    __table_args__ = {
        "sqlite_autoincrement": True
    }

    id: Mapped[int] = mapped_column(
        Integer,
        primary_key=True
    )

    course_id: Mapped[int] = mapped_column(
        ForeignKey("courses.id"),
        nullable=False,
        index=True
    )

    name: Mapped[str] = mapped_column(String)

    category: Mapped[str] = mapped_column(String)

    due_date: Mapped[date] = mapped_column(Date)

    estimated_hours: Mapped[float] = mapped_column(
        Float
    )

    category_assignment_count: Mapped[int | None] = (
        mapped_column(Integer, nullable=True)
    )

    studied_hours: Mapped[float] = mapped_column(
        Float,
        default=0.0
    )

    completed: Mapped[bool] = mapped_column(
        Boolean,
        default=False
    )

    course = relationship(
        "CourseDB",
        back_populates="assignments"
    )

    study_logs = relationship(
        "StudyLogDB",
        back_populates="assignment",
        cascade="all, delete-orphan"
    )


class StudyLogDB(Base):

    __tablename__ = "study_logs"

    id: Mapped[int] = mapped_column(
        Integer,
        primary_key=True
    )

    assignment_id: Mapped[int] = mapped_column(
        ForeignKey("assignments.id"),
        nullable=False,
        index=True
    )

    hours: Mapped[float] = mapped_column(Float)

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc)
    )

    assignment = relationship(
        "AssignmentDB",
        back_populates="study_logs"
    )
