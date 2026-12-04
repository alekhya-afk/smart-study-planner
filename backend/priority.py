from datetime import date
from models import Course, Assignment


# Algorithm weights
URGENCY_WEIGHT = 0.40
GRADE_WEIGHT = 0.30
DIFFICULTY_WEIGHT = 0.18
CONCERN_WEIGHT = 0.12


def calculate_urgency(days_remaining: int) -> float:

    return 100 / max(1, days_remaining)


def calculate_grade_impact(
    course: Course,
    assignment: Assignment
) -> float | None:

    category_weight = course.grading_categories[
        assignment.category
    ]

    count = assignment.category_assignment_count

    if count is None:
        return None

    return category_weight / count


def calculate_priority(
    course: Course,
    assignment: Assignment,
    today: date | None = None
) -> dict:

    if today is None:
        today = date.today()

    days_remaining = (
        assignment.due_date - today
    ).days

    urgency = calculate_urgency(days_remaining)

    grade_impact = calculate_grade_impact(
        course, assignment
    )

    # Neutral score when assignment count is unknown
    if grade_impact is None:
        grade_score = 50.0
    else:
        grade_score = min(100, grade_impact * 5)

    difficulty_score = course.difficulty * 10

    concern_score = course.concern * 10

    priority_score = (
        URGENCY_WEIGHT * urgency
        + GRADE_WEIGHT * grade_score
        + DIFFICULTY_WEIGHT * difficulty_score
        + CONCERN_WEIGHT * concern_score
    )

    if assignment.completed:
        priority_score = 0

    return {
        "assignment": assignment.name,
        "course": course.name,
        "category": assignment.category,
        "due_date": assignment.due_date,
        "days_remaining": days_remaining,
        "estimated_hours": assignment.estimated_hours,
        "studied_hours": assignment.studied_hours,
        "remaining_hours": assignment.remaining_hours,
        "progress_percentage": assignment.progress_percentage,
        "grade_impact": grade_impact,
        "grade_impact_unknown": grade_impact is None,
        "urgency_score": round(urgency, 2),
        "grade_score": round(grade_score, 2),
        "difficulty_score": difficulty_score,
        "concern_score": concern_score,
        "priority_score": round(priority_score, 2),
        "overdue": days_remaining < 0,
        "completed": assignment.completed
    }