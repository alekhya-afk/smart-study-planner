from datetime import timedelta

from models import ScheduleRequest
from priority import calculate_priority


def generate_schedule(
    courses: dict,
    assignments: dict,
    request: ScheduleRequest
) -> dict:

    schedule = []
    warnings = []
    tasks = {}

    # Prepare incomplete assignments
    for assignment_id, assignment in assignments.items():

        if assignment.completed:
            continue

        if assignment.remaining_hours <= 0.000001:
            continue

        if assignment.due_date < request.start_date:
            warnings.append({
                "assignment_id": assignment_id,
                "assignment": assignment.name,
                "reason": "Assignment is already overdue",
                "remaining_hours": assignment.remaining_hours
            })
            continue

        tasks[assignment_id] = {
            "assignment": assignment,
            "course": courses[assignment.course_id],
            "remaining_hours": assignment.remaining_hours
        }

    # Generate available hours for each date
    availability = {}

    for offset in range(request.days):

        current_date = (
            request.start_date
            + timedelta(days=offset)
        )

        weekday = current_date.strftime("%A")

        availability[current_date] = (
            request.daily_hours.get(weekday, 0)
        )

    # Schedule each day
    for current_date, available_hours in availability.items():

        remaining_today = available_hours
        sessions = []

        while remaining_today > 0.000001:

            candidates = []

            for assignment_id, task in tasks.items():

                assignment = task["assignment"]

                if task["remaining_hours"] <= 0.000001:
                    continue

                if assignment.due_date < current_date:
                    continue

                priority = calculate_priority(
                    task["course"],
                    assignment,
                    today=current_date
                )

                future_hours = sum(
                    hours
                    for day, hours in availability.items()
                    if current_date < day <= assignment.due_date
                )

                required_today = max(
                    0,
                    task["remaining_hours"] - future_hours
                )

                candidates.append({
                    "assignment_id": assignment_id,
                    "priority": priority["priority_score"],
                    "required_today": required_today,
                    "due_date": assignment.due_date
                })

            if not candidates:
                break

            # Protect urgent deadlines before using priority
            candidates.sort(
                key=lambda item: (
                    item["required_today"] <= 0.000001,
                    item["due_date"]
                    if item["required_today"] > 0.000001
                    else current_date,
                    -item["priority"],
                    item["due_date"]
                )
            )

            selected = candidates[0]

            assignment_id = selected["assignment_id"]

            task = tasks[assignment_id]

            duration = min(
                request.session_hours,
                remaining_today,
                task["remaining_hours"]
            )

            sessions.append({
                "assignment_id": assignment_id,
                "assignment": task["assignment"].name,
                "course": task["course"].name,
                "duration_hours": round(duration, 4),
                "priority_score": selected["priority"]
            })

            task["remaining_hours"] -= duration

            remaining_today -= duration

        schedule.append({
            "date": current_date,
            "weekday": current_date.strftime("%A"),
            "available_hours": available_hours,
            "scheduled_hours": round(
                available_hours - remaining_today, 4
            ),
            "unused_hours": round(remaining_today, 4),
            "sessions": sessions
        })

    # Identify unfinished assignments
    end_date = (
        request.start_date
        + timedelta(days=request.days - 1)
    )

    for assignment_id, task in tasks.items():

        if task["remaining_hours"] > 0.000001:

            if task["assignment"].due_date <= end_date:
                reason = "Insufficient scheduled time before deadline"
            else:
                reason = "Work remains beyond planning period"

            warnings.append({
                "assignment_id": assignment_id,
                "assignment": task["assignment"].name,
                "remaining_hours": round(
                    task["remaining_hours"], 4
                ),
                "reason": reason
            })

    return {
        "start_date": request.start_date,
        "end_date": end_date,
        "total_available_hours": round(
            sum(availability.values()), 4
        ),
        "total_scheduled_hours": round(
            sum(day["scheduled_hours"] for day in schedule),
            4
        ),
        "schedule": schedule,
        "warnings": warnings
    }
