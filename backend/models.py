from pydantic import BaseModel, Field, model_validator
from datetime import date
from pydantic import (
    BaseModel,
    Field,
    model_validator,
    ConfigDict
)


class Course(BaseModel):

    model_config = ConfigDict(from_attributes=True)

    name: str = Field(min_length=1)

    difficulty: int = Field(ge=1, le=10)

    concern: int = Field(ge=1, le=10)

    grading_categories: dict[str, float]

    @model_validator(mode="after")
    def validate_weights(self):

        weights = self.grading_categories.values()

        if any(not 0 <= weight <= 100 for weight in weights):
            raise ValueError("Invalid grading weight")

        if abs(sum(weights) - 100) >= 0.01:
            raise ValueError("Grading weights must total 100%")

        return self

class Assignment(BaseModel):

    model_config = ConfigDict(from_attributes=True)

    course_id: int

    name: str = Field(min_length=1)

    category: str = Field(min_length=1)

    due_date: date

    estimated_hours: float = Field(gt=0)

    category_assignment_count: int | None = Field(
        default=None, ge=1
    )

    studied_hours: float = Field(
        default=0, ge=0
    )

    completed: bool = False

    @property
    def remaining_hours(self) -> float:

        if self.completed:
            return 0.0

        return max(
            0.0,
            self.estimated_hours - self.studied_hours
        )

    @property
    def progress_percentage(self) -> float:

        if self.completed:
            return 100.0

        return round(
            min(
                100,
                self.studied_hours
                / self.estimated_hours * 100
            ),
            2
        )

class ScheduleRequest(BaseModel):

    start_date: date

    days: int = Field(
        default=7,
        ge=1,
        le=90
    )

    daily_hours: dict[str, float]

    session_hours: float = Field(
        default=1.0,
        gt=0,
        le=4
    )

    @model_validator(mode="after")
    def validate_availability(self):

        valid_days = {
            "Monday", "Tuesday", "Wednesday",
            "Thursday", "Friday", "Saturday",
            "Sunday"
        }

        for day, hours in self.daily_hours.items():

            if day not in valid_days:
                raise ValueError("Invalid weekday")

            if not 0 <= hours <= 24:
                raise ValueError(
                    "Daily hours must be between 0 and 24"
                )

        return self

class StudyLog(BaseModel):

    hours: float = Field(
        gt=0,
        le=24
    )


class CompletionUpdate(BaseModel):

    completed: bool


class AssignmentUpdate(BaseModel):

    name: str | None = Field(
        default=None,
        min_length=1
    )

    category: str | None = Field(
        default=None,
        min_length=1
    )

    due_date: date | None = None

    estimated_hours: float | None = Field(
        default=None,
        gt=0
    )

    category_assignment_count: int | None = Field(
        default=None,
        ge=1
    )
