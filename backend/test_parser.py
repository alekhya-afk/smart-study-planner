import pymupdf

from syllabus_parser import (
    extract_syllabus_text,
    extract_grading_categories
)


def test_grading_categories():

    text = """
    Homework: 10%
    Labs: 20%
    Midterms: 40%
    Final Exam: 30%
    """

    result = extract_grading_categories(text)

    assert result == {
        "Homework": 10.0,
        "Labs": 20.0,
        "Midterms": 40.0,
        "Final Exam": 30.0
    }


def test_empty_syllabus():
    assert extract_grading_categories("") == {}


def test_decimal_percentage():
    result = extract_grading_categories(
        "Homework: 12.5%"
    )

    assert result["Homework"] == 12.5


def test_pdf_extraction():
    with pymupdf.open() as document:
        page = document.new_page()
        page.insert_text((72, 72), "Homework: 10%")
        pdf_bytes = document.tobytes()

    result = extract_syllabus_text(pdf_bytes)

    assert "Homework: 10%" in result

def test_physics_grading_table():

    text = """
    Component
    Weight
    Discussion Participation
    5%
    Lecture Participation
    5%
    Homework
    5%
    Quizzes
    30%
    Exams
    35%
    Final Exam
    20%
    Total
    100%
    """

    result = extract_grading_categories(text)

    assert result == {
        "Discussion Participation": 5.0,
        "Lecture Participation": 5.0,
        "Homework": 5.0,
        "Quizzes": 30.0,
        "Exams": 35.0,
        "Final Exam": 20.0
    }

    assert sum(result.values()) == 100


def test_ignore_total():

    text = """
    Homework: 20%
    Exams: 80%
    Total: 100%
    """

    result = extract_grading_categories(text)

    assert "Total" not in result
    assert sum(result.values()) == 100

