
import pymupdf
import re


def extract_syllabus_text(pdf_bytes: bytes) -> str:
    pages = []

    with pymupdf.open(
        stream=pdf_bytes,
        filetype="pdf"
    ) as document:

        for page in document:
            pages.append(page.get_text())

    return "\n".join(pages)


def extract_grading_categories(text: str) -> dict:

    pattern = r"^\s*([A-Za-z][A-Za-z0-9 /&()\-]*?)\s*[:–-]?\s+(\d+(?:\.\d+)?)\s*%\s*$"

    matches = re.findall(pattern, text, re.MULTILINE)

    categories = {}

    for category, percentage in matches:
        weight = float(percentage)

        if 0 <= weight <= 100:
            categories[category.strip()] = weight

    return categories
