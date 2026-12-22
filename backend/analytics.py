
from datetime import date, timedelta


def calculate_analytics(
    courses,
    assignments,
    study_logs,
    days=7,
    today=None
):

    if not 1 <= days <= 90:
        raise ValueError(
            "Analytics period must be between 1 and 90 days."
        )

    if today is None:
        today = date.today()

    start_date = today - timedelta(days=days - 1)


    # 1. Overall assignment statistics

    total_assignments = len(assignments)

    completed_assignments = sum(
        1
        for assignment in assignments.values()
        if assignment.completed
    )

    pending_assignments = (
        total_assignments - completed_assignments
    )

    completion_rate = (
        completed_assignments / total_assignments * 100
        if total_assignments > 0
        else 0
    )


    # 2. Overall study workload

    total_studied_hours = sum(
        assignment.studied_hours
        for assignment in assignments.values()
    )

    total_estimated_hours = sum(
        assignment.estimated_hours
        for assignment in assignments.values()
    )

    remaining_hours = sum(
        assignment.remaining_hours
        for assignment in assignments.values()
    )


    # 3. Initialize daily study activity

    daily_activity = {
        (start_date + timedelta(days=i)).isoformat(): 0.0
        for i in range(days)
    }

    recent_logs = []

    period_studied_hours = 0.0


    # 4. Process study logs

    for log in study_logs:

        assignment = assignments.get(
            log.assignment_id
        )

        if assignment is None:
            continue

        course = courses.get(
            assignment.course_id
        )

        if course is None:
            continue

        log_date = log.created_at.date()

        date_key = log_date.isoformat()

        if start_date <= log_date <= today:

            daily_activity[date_key] += log.hours

            period_studied_hours += log.hours

            recent_logs.append({
                "log_id": log.id,
                "assignment_id": log.assignment_id,
                "assignment": assignment.name,
                "course": course.name,
                "hours": round(log.hours, 2),
                "created_at": log.created_at.isoformat()
            })


    # 5. Convert activity into chart data

    study_activity = [
        {
            "date": day,
            "hours": round(hours, 2)
        }
        for day, hours in daily_activity.items()
    ]


    # 6. Calculate course-level statistics

    course_analytics = []

    for course_id, course in courses.items():

        course_assignments = [
            assignment
            for assignment in assignments.values()
            if assignment.course_id == course_id
        ]

        course_total = len(course_assignments)

        course_completed = sum(
            1
            for assignment in course_assignments
            if assignment.completed
        )

        course_studied = sum(
            assignment.studied_hours
            for assignment in course_assignments
        )

        course_estimated = sum(
            assignment.estimated_hours
            for assignment in course_assignments
        )

        course_remaining = sum(
            assignment.remaining_hours
            for assignment in course_assignments
        )

        course_completion_rate = (
            course_completed / course_total * 100
            if course_total > 0
            else 0
        )

        course_analytics.append({
            "course_id": course_id,
            "course": course.name,
            "total_assignments": course_total,
            "completed_assignments": course_completed,
            "pending_assignments": (
                course_total - course_completed
            ),
            "studied_hours": round(course_studied, 2),
            "estimated_hours": round(course_estimated, 2),
            "remaining_hours": round(course_remaining, 2),
            "completion_rate": round(
                course_completion_rate, 2
            )
        })


    # 7. Sort courses by study hours

    course_analytics.sort(
        key=lambda course: course["studied_hours"],
        reverse=True
    )

    most_studied_course = (
        course_analytics[0]["course"]
        if course_analytics
        and course_analytics[0]["studied_hours"] > 0
        else None
    )


    # 8. Calculate daily averages

    average_daily_hours = (
        period_studied_hours / days
    )

    active_study_days = sum(
        1
        for hours in daily_activity.values()
        if hours > 0
    )


    # 9. Sort recent study history

    recent_logs.sort(
        key=lambda log: (
            log["created_at"],
            log["log_id"]
        ),
        reverse=True
    )


    # 10. Return the complete analytics response

    return {

        "period": {
            "days": days,
            "start_date": start_date.isoformat(),
            "end_date": today.isoformat()
        },

        "summary": {
            "total_courses": len(courses),
            "total_assignments": total_assignments,
            "completed_assignments": completed_assignments,
            "pending_assignments": pending_assignments,
            "completion_rate": round(completion_rate, 2),
            "total_studied_hours": round(
                total_studied_hours, 2
            ),
            "total_estimated_hours": round(
                total_estimated_hours, 2
            ),
            "remaining_hours": round(remaining_hours, 2),
            "period_studied_hours": round(
                period_studied_hours, 2
            ),
            "average_daily_hours": round(
                average_daily_hours, 2
            ),
            "active_study_days": active_study_days,
            "most_studied_course": most_studied_course
        },

        "study_activity": study_activity,

        "course_analytics": course_analytics,

        "recent_logs": recent_logs[:20]

    }
