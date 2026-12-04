from models import Assignment


def record_study(
    assignment: Assignment,
    hours: float
) -> Assignment:

    if hours <= 0 or hours > 24:
        raise ValueError("Invalid study hours")

    if assignment.completed:
        raise ValueError(
            "Assignment is already completed"
        )

    assignment.studied_hours += hours

    return assignment


def update_completion(
    assignment: Assignment,
    completed: bool
) -> Assignment:

    assignment.completed = completed

    return assignment


def get_progress(assignment: Assignment) -> dict:

    return {
        "assignment": assignment.name,
        "estimated_hours": assignment.estimated_hours,
        "studied_hours": assignment.studied_hours,
        "remaining_hours": assignment.remaining_hours,
        "progress_percentage": assignment.progress_percentage,
        "completed": assignment.completed
    }
