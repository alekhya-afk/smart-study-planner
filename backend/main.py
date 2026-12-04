from fastapi import FastAPI, UploadFile, File, HTTPException

from syllabus_parser import (
    extract_syllabus_text,
    extract_grading_categories
)

from models import Course, Assignment, ScheduleRequest
from scheduler import generate_schedule
from priority import calculate_priority

app = FastAPI(title="Smart Study Planner")

# Temporary data storage
courses = {}
assignments = {}


# Home endpoint
@app.get("/")
def home():
    return {
        "message": "Welcome to Smart Study Planner!"
    }


# Health check
@app.get("/health")
def health_check():
    return {"status": "healthy"}


# Upload syllabus
@app.post("/upload-syllabus")
async def upload_syllabus(file: UploadFile = File(...)):

    if not file.filename or not file.filename.lower().endswith(".pdf"):
        raise HTTPException(
            status_code=400,
            detail="Please upload a PDF file."
        )

    contents = await file.read(10 * 1024 * 1024 + 1)

    if len(contents) > 10 * 1024 * 1024:
        raise HTTPException(
            status_code=413,
            detail="PDF exceeds the 10 MB limit."
        )

    try:
        text = extract_syllabus_text(contents)

    except Exception:
        raise HTTPException(
            status_code=400,
            detail="Unable to read PDF."
        )

    if not text.strip():
        raise HTTPException(
            status_code=422,
            detail="No readable text found."
        )

    categories = extract_grading_categories(text)

    total_weight = sum(categories.values())

    return {
        "filename": file.filename,
        "grading_categories": categories,
        "total_weight": total_weight,
        "weights_valid": abs(total_weight - 100) < 0.01,
        "requires_review": True,
        "extracted_text": text
    }


# Register a course
@app.post("/courses", status_code=201)
def create_course(course: Course):

    course_id = len(courses) + 1

    courses[course_id] = course

    return {
        "course_id": course_id,
        "course": course
    }


# View all courses
@app.get("/courses")
def get_courses():

    return courses


# View a specific course
@app.get("/courses/{course_id}")
def get_course(course_id: int):

    if course_id not in courses:
        raise HTTPException(
            status_code=404,
            detail="Course not found"
        )

    return courses[course_id]


# Register an assignment
@app.post("/assignments", status_code=201)
def create_assignment(assignment: Assignment):

    if assignment.course_id not in courses:
        raise HTTPException(
            status_code=404,
            detail="Course not found"
        )

    course = courses[assignment.course_id]

    if assignment.category not in course.grading_categories:
        raise HTTPException(
            status_code=400,
            detail="Invalid assignment category"
        )

    assignment_id = len(assignments) + 1

    assignments[assignment_id] = assignment

    return {
        "assignment_id": assignment_id,
        "assignment": assignment
    }


# View all assignments
@app.get("/assignments")
def get_assignments():

    return assignments


@app.get("/assignments/{assignment_id}/priority")
def get_assignment_priority(assignment_id: int):

    if assignment_id not in assignments:
        raise HTTPException(
            status_code=404,
            detail="Assignment not found"
        )

    assignment = assignments[assignment_id]

    course = courses[assignment.course_id]

    result = calculate_priority(course, assignment)

    return {
        "assignment_id": assignment_id,
        **result
    }

@app.get("/priorities")
def get_priorities():

    results = []

    for assignment_id, assignment in assignments.items():

        if assignment.completed:
            continue

        course = courses[assignment.course_id]

        result = calculate_priority(
            course, assignment
        )

        results.append({
            "assignment_id": assignment_id,
            **result
        })

    results.sort(
        key=lambda item: item["priority_score"],
        reverse=True
    )

    return results

@app.post("/schedule")
def create_schedule(request: ScheduleRequest):

    return generate_schedule(
        courses,
        assignments,
        request
    )
