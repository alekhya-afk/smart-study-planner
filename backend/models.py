from pydantic import BaseModel, Field, model_validator
from datetime import date


class Course(BaseModel):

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

    course_id: int

    name: str = Field(min_length=1)

    category: str = Field(min_length=1)

    due_date: date

    estimated_hours: float = Field(gt=0)

    category_assignment_count: int | None = Field(
        default=None, ge=1
    )

    completed: bool = False
