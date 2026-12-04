from fastapi import FastAPI, UploadFile, File, HTTPException

from syllabus_parser import (
    extract_syllabus_text,
    extract_grading_categories
)

app = FastAPI(title="Smart Study Planner")


@app.get("/")
def home():
    return {
        "message": "Welcome to Smart Study Planner!"
    }


@app.get("/health")
def health_check():
    return {"status": "healthy"}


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