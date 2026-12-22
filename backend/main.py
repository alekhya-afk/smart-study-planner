from contextlib import asynccontextmanager
from fastapi.middleware.cors import CORSMiddleware
from analytics import calculate_analytics
from fastapi import Query
from fastapi import (
    FastAPI,
    UploadFile,
    File,
    HTTPException,
    Depends
)

from sqlalchemy.orm import Session

from database import Base, engine, get_db

from models import (
    Course,
    Assignment,
    ScheduleRequest,
    StudyLog,
    CompletionUpdate,
    AssignmentUpdate
)

from syllabus_parser import (
    extract_syllabus_text,
    extract_grading_categories
)

from priority import calculate_priority
from scheduler import generate_schedule
from progress import get_progress

import crud


# Initialize database tables
@asynccontextmanager
async def lifespan(app: FastAPI):

    Base.metadata.create_all(bind=engine)

    yield


app = FastAPI(
    title="Smart Study Planner",
    lifespan=lifespan
)
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173"
    ],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"]
)


# Home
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
async def upload_syllabus(
    file: UploadFile = File(...)
):

    if not file.filename or not file.filename.lower().endswith(".pdf"):

        raise HTTPException(
            status_code=400,
            detail="Please upload a PDF file."
        )

    contents = await file.read(
        10 * 1024 * 1024 + 1
    )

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


# Helper functions
def require_course(db, course_id):

    record = crud.get_course(db, course_id)

    if record is None:

        raise HTTPException(
            status_code=404,
            detail="Course not found"
        )

    return record


def require_assignment(db, assignment_id):

    record = crud.get_assignment(
        db,
        assignment_id
    )

    if record is None:

        raise HTTPException(
            status_code=404,
            detail="Assignment not found"
        )

    return record


# Register course
@app.post("/courses", status_code=201)
def create_course(
    course: Course,
    db: Session = Depends(get_db)
):

    record = crud.create_course(db, course)

    return {
        "course_id": record.id,
        "course": Course.model_validate(record)
    }


# View all courses
@app.get("/courses")
def get_courses(
    db: Session = Depends(get_db)
):

    return {
        record.id: Course.model_validate(record)
        for record in crud.get_courses(db)
    }


# View one course
@app.get("/courses/{course_id}")
def get_course(
    course_id: int,
    db: Session = Depends(get_db)
):

    record = require_course(db, course_id)

    return Course.model_validate(record)


# Register assignment
@app.post("/assignments", status_code=201)
def create_assignment(
    assignment: Assignment,
    db: Session = Depends(get_db)
):

    course = require_course(
        db,
        assignment.course_id
    )

    if assignment.category not in course.grading_categories:

        raise HTTPException(
            status_code=400,
            detail="Invalid assignment category"
        )

    record = crud.create_assignment(
        db,
        assignment
    )

    return {
        "assignment_id": record.id,
        "assignment": Assignment.model_validate(record)
    }


# View assignments
@app.get("/assignments")
def get_assignments(
    db: Session = Depends(get_db)
):

    return {
        record.id: Assignment.model_validate(record)
        for record in crud.get_assignments(db)
    }


# Individual assignment priority
@app.get("/assignments/{assignment_id}/priority")
def get_assignment_priority(
    assignment_id: int,
    db: Session = Depends(get_db)
):

    record = require_assignment(
        db,
        assignment_id
    )

    assignment = Assignment.model_validate(record)

    course = Course.model_validate(record.course)

    return {
        "assignment_id": assignment_id,
        **calculate_priority(course, assignment)
    }


# Rank assignments
@app.get("/priorities")
def get_priorities(
    db: Session = Depends(get_db)
):

    results = []

    for record in crud.get_assignments(db):

        if record.completed:
            continue

        assignment = Assignment.model_validate(record)

        course = Course.model_validate(record.course)

        result = calculate_priority(
            course,
            assignment
        )

        results.append({
            "assignment_id": record.id,
            **result
        })

    results.sort(
        key=lambda item: item["priority_score"],
        reverse=True
    )

    return results


# Generate schedule
@app.post("/schedule")
def create_schedule(
    request: ScheduleRequest,
    db: Session = Depends(get_db)
):

    courses = {
        record.id: Course.model_validate(record)
        for record in crud.get_courses(db)
    }

    assignments = {
        record.id: Assignment.model_validate(record)
        for record in crud.get_assignments(db)
    }

    return generate_schedule(
        courses,
        assignments,
        request
    )


# Record study hours
@app.post("/assignments/{assignment_id}/study")
def log_study_hours(
    assignment_id: int,
    log: StudyLog,
    db: Session = Depends(get_db)
):

    record = require_assignment(
        db,
        assignment_id
    )

    try:

        record = crud.record_study_hours(
            db,
            record,
            log.hours
        )

    except ValueError as error:

        raise HTTPException(
            status_code=400,
            detail=str(error)
        )

    assignment = Assignment.model_validate(record)

    return {
        "assignment_id": assignment_id,
        **get_progress(assignment)
    }


# View progress
@app.get("/assignments/{assignment_id}/progress")
def view_progress(
    assignment_id: int,
    db: Session = Depends(get_db)
):

    record = require_assignment(
        db,
        assignment_id
    )

    assignment = Assignment.model_validate(record)

    return {
        "assignment_id": assignment_id,
        **get_progress(assignment)
    }


# View study session history
@app.get("/assignments/{assignment_id}/study-logs")
def view_study_logs(
    assignment_id: int,
    db: Session = Depends(get_db)
):

    require_assignment(db, assignment_id)

    logs = crud.get_study_logs(
        db,
        assignment_id
    )

    return [
        {
            "log_id": log.id,
            "assignment_id": log.assignment_id,
            "hours": log.hours,
            "created_at": log.created_at
        }
        for log in logs
    ]


# Update completion
@app.patch("/assignments/{assignment_id}/completion")
def change_completion(
    assignment_id: int,
    update: CompletionUpdate,
    db: Session = Depends(get_db)
):

    record = require_assignment(
        db,
        assignment_id
    )

    record.completed = update.completed

    db.commit()
    db.refresh(record)

    assignment = Assignment.model_validate(record)

    return {
        "assignment_id": assignment_id,
        **get_progress(assignment)
    }


# Edit assignment
@app.patch("/assignments/{assignment_id}")
def edit_assignment(
    assignment_id: int,
    update: AssignmentUpdate,
    db: Session = Depends(get_db)
):

    record = require_assignment(
        db,
        assignment_id
    )

    assignment = Assignment.model_validate(record)

    data = assignment.model_dump()

    data.update(
        update.model_dump(exclude_unset=True)
    )

    try:

        updated = Assignment.model_validate(data)

    except ValueError as error:

        raise HTTPException(
            status_code=422,
            detail=str(error)
        )

    if updated.category not in record.course.grading_categories:

        raise HTTPException(
            status_code=400,
            detail="Invalid assignment category"
        )

    record = crud.update_assignment(
        db,
        record,
        updated
    )

    assignment = Assignment.model_validate(record)

    return {
        **get_progress(assignment),
        "assignment_id": assignment_id,
        "assignment": assignment
    }


# Delete assignment
@app.delete("/assignments/{assignment_id}")
def delete_assignment(
    assignment_id: int,
    db: Session = Depends(get_db)
):

    record = require_assignment(
        db,
        assignment_id
    )

    crud.delete_assignment(db, record)

    return {
        "message": "Assignment deleted successfully"
    }

@app.get("/analytics")
def get_analytics(
    days: int = Query(default=7, ge=1, le=90),
    db: Session = Depends(get_db)
):

    courses = {
        record.id: Course.model_validate(record)
        for record in crud.get_courses(db)
    }

    assignments = {
        record.id: Assignment.model_validate(record)
        for record in crud.get_assignments(db)
    }

    study_logs = crud.get_all_study_logs(db)

    return calculate_analytics(
        courses=courses,
        assignments=assignments,
        study_logs=study_logs,
        days=days
    )
