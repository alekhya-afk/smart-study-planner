
import re
import pymupdf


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

    # Look for the grading table header
    header = re.search(
        r"\bComponent\s+Weight\b",
        text,
        re.IGNORECASE
    )

    if header:
        text = text[header.end():]

        # Stop at the total row
        text = re.split(
            r"\bTotal\s+\d+(?:\.\d+)?\s*%",
            text,
            maxsplit=1,
            flags=re.IGNORECASE
        )[0]

    # Find category names followed by percentages
    pattern = (
        r"^[ \t]*"
        r"([A-Za-z][A-Za-z0-9 /&()\-]*?)"
        r"[ \t]*[:–-]?\s*"
        r"(\d+(?:\.\d+)?)"
        r"[ \t]*%[ \t]*$"
    )

    matches = re.findall(
        pattern,
        text,
        re.MULTILINE
    )

    categories = {}

    for category, percentage in matches:

        category = category.strip()
        weight = float(percentage)

        if category.lower() == "total":
            continue

        if 0 <= weight <= 100:
            categories[category] = weight

    return categories