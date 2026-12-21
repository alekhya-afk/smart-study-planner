
import { useState } from "react";

import type {
  ChangeEvent,
  FormEvent
} from "react";

import {
  FileUp,
  Plus,
  Trash2,
  Save,
  CheckCircle
} from "lucide-react";

import {
  uploadSyllabus,
  createCourse
} from "../api";

import type {
  Course,
  GradingCategory
} from "../types";

import "./CourseRegistration.css";


interface CourseRegistrationProps {
  onCourseCreated: () => void;
}


function CourseRegistration({
  onCourseCreated
}: CourseRegistrationProps) {

  const [file, setFile] =
    useState<File | null>(null);

  const [courseName, setCourseName] =
    useState("");

  const [difficulty, setDifficulty] =
    useState(5);

  const [concern, setConcern] =
    useState(5);

  const [categories, setCategories] =
    useState<GradingCategory[]>([]);

  const [uploading, setUploading] =
    useState(false);

  const [saving, setSaving] =
    useState(false);

  const [error, setError] =
    useState("");

  const [success, setSuccess] =
    useState("");

  const [filename, setFilename] =
    useState("");


  // Calculate total grading weight
  const totalWeight = categories.reduce(
    (total, category) =>
      total + category.weight,
    0
  );

  const weightsValid =
    Math.abs(totalWeight - 100) < 0.01;

  const categoryNames = categories.map(
    category =>
      category.name.trim().toLowerCase()
  );

  const categoriesValid =
    categories.length > 0 &&
    categories.every(category =>
      category.name.trim() !== "" &&
      Number.isFinite(category.weight) &&
      category.weight >= 0 &&
      category.weight <= 100
    ) &&
    new Set(categoryNames).size ===
      categories.length;


  // Handle PDF selection
  function handleFileChange(
    event: ChangeEvent<HTMLInputElement>
  ) {

    const selectedFile =
      event.target.files?.[0];

    setError("");
    setSuccess("");

    if (!selectedFile) {
      setFile(null);
      return;
    }

    if (
      !selectedFile.name
        .toLowerCase()
        .endsWith(".pdf")
    ) {
      setError("Please select a PDF file.");
      setFile(null);
      return;
    }

    if (
      selectedFile.size >
      10 * 1024 * 1024
    ) {
      setError("PDF exceeds the 10 MB limit.");
      setFile(null);
      return;
    }

    setFile(selectedFile);

  }


  // Upload syllabus to FastAPI
  async function handleUpload() {

    if (!file) {
      setError("Please select a syllabus.");
      return;
    }

    setUploading(true);
    setError("");
    setSuccess("");

    try {

      const response =
        await uploadSyllabus(file);

      setFilename(response.filename);

      const extractedCategories =
        Object.entries(
          response.grading_categories
        ).map(([name, weight]) => ({
          name,
          weight
        }));

      setCategories(extractedCategories);

      if (extractedCategories.length === 0) {

        setError(
          "No grading categories were found. " +
          "Please enter them manually."
        );

      } else {

        setSuccess(
          "Syllabus processed successfully. " +
          "Review the extracted categories."
        );

      }

    } catch (err) {

      setError(
        err instanceof Error
          ? err.message
          : "Unable to upload syllabus."
      );

    } finally {

      setUploading(false);

    }

  }


  // Add grading category
  function addCategory() {

    setCategories(previous => [
      ...previous,
      {
        name: "",
        weight: 0
      }
    ]);

  }


  // Remove grading category
  function removeCategory(index: number) {

    setCategories(previous =>
      previous.filter(
        (_, currentIndex) =>
          currentIndex !== index
      )
    );

  }


  // Update category name
  function updateCategoryName(
    index: number,
    name: string
  ) {

    setCategories(previous =>
      previous.map((category, i) =>
        i === index
          ? { ...category, name }
          : category
      )
    );

  }


  // Update category weight
  function updateCategoryWeight(
    index: number,
    weight: number
  ) {

    setCategories(previous =>
      previous.map((category, i) =>
        i === index
          ? { ...category, weight }
          : category
      )
    );

  }


  // Save course to database
  async function handleSave(
    event: FormEvent<HTMLFormElement>
  ) {

    event.preventDefault();

    setError("");
    setSuccess("");

    if (!courseName.trim()) {
      setError("Enter a course name.");
      return;
    }

    if (!categoriesValid) {
      setError(
        "Enter valid, unique grading categories."
      );
      return;
    }

    if (!weightsValid) {
      setError(
        "Grading weights must total 100%."
      );
      return;
    }

    const course: Course = {

      name: courseName.trim(),

      difficulty,

      concern,

      grading_categories:
        Object.fromEntries(
          categories.map(category => [
            category.name.trim(),
            category.weight
          ])
        )

    };

    setSaving(true);

    try {

      await createCourse(course);

      setSuccess(
        "Course registered successfully!"
      );

      setCourseName("");
      setDifficulty(5);
      setConcern(5);
      setCategories([]);
      setFile(null);
      setFilename("");

      onCourseCreated();

    } catch (err) {

      setError(
        err instanceof Error
          ? err.message
          : "Unable to register course."
      );

    } finally {

      setSaving(false);

    }

  }


  return (

    <section className="registration-panel">

      <h2>Register a New Course</h2>

      <p className="registration-description">
        Upload your syllabus or manually enter
        your course information.
      </p>


      {error && (
        <div className="error-message" role="alert">
          {error}
        </div>
      )}


      {success && (

        <div className="success-message" role="status">

          <CheckCircle size={20} />

          {success}

        </div>

      )}


      {/* PDF upload */}

      <div className="upload-area">

        <FileUp size={36} />

        <h3>Upload Syllabus PDF</h3>

        <p>Maximum file size: 10 MB</p>

        <input
          aria-label="Select syllabus PDF"
          type="file"
          accept=".pdf,application/pdf"
          onChange={handleFileChange}
          disabled={uploading || saving}
        />

        <button
          type="button"
          className="primary-button"
          onClick={handleUpload}
          disabled={!file || uploading || saving}
        >

          {uploading
            ? "Processing syllabus..."
            : "Upload and Extract"}

        </button>

        {filename && (
          <p>Processed: {filename}</p>
        )}

      </div>


      <form onSubmit={handleSave}>

        <fieldset disabled={saving || uploading}>

          {/* Course name */}

          <div className="form-group">

            <label htmlFor="course-name">
              Course Name
            </label>

            <input
              id="course-name"
              type="text"
              placeholder="e.g. Computer Organization"
              value={courseName}
              onChange={event =>
                setCourseName(event.target.value)
              }
              required
            />

          </div>


          {/* Difficulty */}

          <div className="form-group">

            <label htmlFor="difficulty">

              Course Difficulty: {difficulty}/10

            </label>

            <input
              id="difficulty"
              type="range"
              min="1"
              max="10"
              value={difficulty}
              onChange={event =>
                setDifficulty(
                  Number(event.target.value)
                )
              }
            />

            <div className="range-labels">
              <span>Very easy</span>
              <span>Very difficult</span>
            </div>

          </div>


          {/* Concern */}

          <div className="form-group">

            <label htmlFor="concern">

              Course Concern: {concern}/10

            </label>

            <input
              id="concern"
              type="range"
              min="1"
              max="10"
              value={concern}
              onChange={event =>
                setConcern(
                  Number(event.target.value)
                )
              }
            />

            <div className="range-labels">
              <span>Not concerned</span>
              <span>Very concerned</span>
            </div>

          </div>


          {/* Grading categories */}

          <div className="grading-section">

            <h3>Grading Categories</h3>

            <p>
              Review and correct the extracted
              grading percentages.
            </p>

            {categories.map((category, index) => (

              <div
                className="category-row"
                key={index}
              >

                <input
                  aria-label={`Category ${index + 1} name`}
                  type="text"
                  placeholder="Category name"
                  value={category.name}
                  onChange={event =>
                    updateCategoryName(
                      index,
                      event.target.value
                    )
                  }
                  required
                />

                <input
                  aria-label={`Category ${index + 1} weight`}
                  type="number"
                  min="0"
                  max="100"
                  step="any"
                  value={category.weight}
                  onChange={event =>
                    updateCategoryWeight(
                      index,
                      Number(event.target.value)
                    )
                  }
                  required
                />

                <span>%</span>

                <button
                  type="button"
                  className="delete-button"
                  aria-label={`Remove category ${index + 1}`}
                  onClick={() =>
                    removeCategory(index)
                  }
                >

                  <Trash2 size={18} />

                </button>

              </div>

            ))}


            <button
              type="button"
              className="secondary-button"
              onClick={addCategory}
            >

              <Plus size={18} />

              Add Category

            </button>


            <div className="weight-summary">

              <strong>Total Grading Weight</strong>

              <strong
                className={
                  weightsValid
                    ? "valid-weight"
                    : "invalid-weight"
                }
              >

                {totalWeight.toFixed(2)}%

              </strong>

            </div>

            {!weightsValid && (

              <p className="validation-message">
                Grading weights must total 100%.
              </p>

            )}

          </div>


          {/* Save button */}

          <button
            type="submit"
            className="primary-button save-button"
            disabled={
              saving ||
              uploading ||
              !weightsValid ||
              !categoriesValid ||
              !courseName.trim()
            }
          >

            <Save size={18} />

            {saving ? "Saving..." : "Save Course"}

          </button>

        </fieldset>

      </form>

    </section>

  );

}

export default CourseRegistration;
