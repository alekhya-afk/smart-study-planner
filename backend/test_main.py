
import pymupdf
from fastapi.testclient import TestClient
from main import app

client = TestClient(app)


def test_home():
    response = client.get("/")

    assert response.status_code == 200
    assert response.json() == {
        "message": "Welcome to Smart Study Planner!"
    }


def test_health():
    response = client.get("/health")

    assert response.status_code == 200
    assert response.json() == {"status": "healthy"}


def test_upload_syllabus():
    with pymupdf.open() as document:
        page = document.new_page()
        page.insert_text((72, 72), "Homework: 10%")
        pdf_bytes = document.tobytes()

    response = client.post(
        "/upload-syllabus",
        files={
            "file": (
                "syllabus.pdf",
                pdf_bytes,
                "application/pdf"
            )
        }
    )

    assert response.status_code == 200
    assert "Homework: 10%" in response.json()["extracted_text"]


def test_invalid_file():
    response = client.post(
        "/upload-syllabus",
        files={
            "file": (
                "example.txt",
                b"Hello",
                "text/plain"
            )
        }
    )

    assert response.status_code == 400
