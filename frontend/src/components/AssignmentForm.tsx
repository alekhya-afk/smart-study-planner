
import { useState } from "react";

import type { FormEvent } from "react";

import {
  ClipboardList,
  Plus,
  CheckCircle
} from "lucide-react";

import { createAssignment } from "../api";

import type {
  Course,
  AssignmentCreate
} from "../types";

import "./AssignmentForm.css";


interface AssignmentFormProps {

  courses: Record<string, Course>;

  onAssignmentCreated: () => void;

}


function AssignmentForm({
  courses,
  onAssignmentCreated
}: AssignmentFormProps) {

  // Form state

  const [courseId, setCourseId] =
    useState("");

  const [name, setName] =
    useState("");

  const [category, setCategory] =
    useState("");

  const [dueDate, setDueDate] =
    useState("");

  const [estimatedHours, setEstimatedHours] =
    useState("");

  const [assignmentCount, setAssignmentCount] =
    useState("");

  const [saving, setSaving] =
    useState(false);

  const [error, setError] =
    useState("");

  const [success, setSuccess] =
    useState("");


  // Retrieve the selected course

  const selectedCourse = courses[courseId];


  // Retrieve available grading categories

  const availableCategories = selectedCourse
    ? Object.entries(
        selectedCourse.grading_categories
      )
    : [];


  // Calculate individual grade impact

  const categoryWeight =
    selectedCourse?.grading_categories[category];

  const count = Number(assignmentCount);

  const countValid =
    assignmentCount.trim() === "" ||
    (
      Number.isInteger(count) &&
      count >= 1
    );

  const gradeImpact =
    categoryWeight !== undefined &&
    assignmentCount.trim() !== "" &&
    countValid
      ? categoryWeight / count
      : null;


  // Validate estimated study hours

  const hours = Number(estimatedHours);

  const hoursValid =
    Number.isFinite(hours) &&
    hours > 0;


  // Handle course selection

  function handleCourseChange(id: string) {

    setCourseId(id);

    setCategory("");

    setAssignmentCount("");

    setError("");

    setSuccess("");

  }


  // Save assignment

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>
  ) {

    event.preventDefault();

    setError("");
    setSuccess("");


    if (!selectedCourse) {

      setError("Please select a course.");

      return;

    }


    if (!name.trim()) {

      setError("Enter an assignment name.");

      return;

    }


    if (
      !category ||
      categoryWeight === undefined
    ) {

      setError("Select a valid grading category.");

      return;

    }


    if (!dueDate) {

      setError("Select a due date.");

      return;

    }


    if (!hoursValid) {

      setError(
        "Estimated hours must be greater than zero."
      );

      return;

    }


    if (!countValid) {

      setError(
        "Assignment count must be a positive integer."
      );

      return;

    }


    // Construct the assignment object

    const assignment: AssignmentCreate = {

      course_id: Number(courseId),

      name: name.trim(),

      category,

      due_date: dueDate,

      estimated_hours: hours,

      category_assignment_count:
        assignmentCount.trim() === ""
          ? null
          : count

    };


    setSaving(true);


    try {

      await createAssignment(assignment);

      setSuccess(
        "Assignment created successfully!"
      );

      setName("");

      setDueDate("");

      setEstimatedHours("");

      setAssignmentCount("");

      onAssignmentCreated();

    } catch (err) {

      setError(
        err instanceof Error
          ? err.message
          : "Unable to create assignment."
      );

    } finally {

      setSaving(false);

    }

  }


  return (

    <section className="assignment-form-panel">

      <div className="assignment-form-heading">

        <ClipboardList size={26} />

        <h2>Create New Assignment</h2>

      </div>

      <p className="assignment-form-description">

        Enter assignment details to calculate
        priorities and generate your study schedule.

      </p>


      {error && (

        <div
          className="error-message"
          role="alert"
        >

          {error}

        </div>

      )}


      {success && (

        <div
          className="assignment-success"
          role="status"
        >

          <CheckCircle size={20} />

          {success}

        </div>

      )}


      {Object.keys(courses).length === 0 ? (

        <p>

          Register a course before creating
          an assignment.

        </p>

      ) : (

        <form onSubmit={handleSubmit}>

          <fieldset disabled={saving}>


            {/* Course selection */}

            <div className="assignment-field">

              <label htmlFor="assignment-course">

                Course

              </label>

              <select
                id="assignment-course"
                value={courseId}
                onChange={event =>
                  handleCourseChange(
                    event.target.value
                  )
                }
                required
              >

                <option value="">

                  Select a course

                </option>

                {Object.entries(courses).map(
                  ([id, course]) => (

                    <option
                      key={id}
                      value={id}
                    >

                      {course.name}

                    </option>

                  )
                )}

              </select>

            </div>


            {/* Assignment name */}

            <div className="assignment-field">

              <label htmlFor="assignment-name">

                Assignment Name

              </label>

              <input
                id="assignment-name"
                type="text"
                placeholder="e.g. Physics Midterm"
                value={name}
                onChange={event =>
                  setName(event.target.value)
                }
                required
              />

            </div>


            {/* Grading category */}

            <div className="assignment-field">

              <label htmlFor="assignment-category">

                Grading Category

              </label>

              <select
                id="assignment-category"
                value={category}
                onChange={event => {

                  setCategory(event.target.value);

                  setAssignmentCount("");

                }}
                disabled={!selectedCourse}
                required
              >

                <option value="">

                  Select a category

                </option>

                {availableCategories.map(
                  ([categoryName, weight]) => (

                    <option
                      key={categoryName}
                      value={categoryName}
                    >

                      {categoryName} ({weight}%)

                    </option>

                  )
                )}

              </select>

            </div>


            {/* Due date */}

            <div className="assignment-field">

              <label htmlFor="assignment-due-date">

                Due Date

              </label>

              <input
                id="assignment-due-date"
                type="date"
                value={dueDate}
                onChange={event =>
                  setDueDate(event.target.value)
                }
                required
              />

            </div>


            {/* Estimated hours and assignment count */}

            <div className="assignment-input-grid">

              <div className="assignment-field">

                <label htmlFor="estimated-hours">

                  Estimated Study Hours

                </label>

                <input
                  id="estimated-hours"
                  type="number"
                  min="0.01"
                  step="any"
                  placeholder="e.g. 8"
                  value={estimatedHours}
                  onChange={event =>
                    setEstimatedHours(
                      event.target.value
                    )
                  }
                  required
                />

              </div>


              <div className="assignment-field">

                <label htmlFor="assignment-count">

                  Assignments in Category

                </label>

                <input
                  id="assignment-count"
                  type="number"
                  min="1"
                  step="1"
                  placeholder="Optional"
                  value={assignmentCount}
                  onChange={event =>
                    setAssignmentCount(
                      event.target.value
                    )
                  }
                />

                <small>

                  Total number of equally weighted
                  assignments in this category.

                </small>

              </div>

            </div>


            {/* Grade impact preview */}

            <div className="grade-impact-preview">

              <div>

                <p>Category Weight</p>

                <h3>

                  {categoryWeight !== undefined
                    ? `${categoryWeight}%`
                    : "—"}

                </h3>

              </div>

              <div>

                <p>Estimated Grade Impact</p>

                <h3>

                  {gradeImpact !== null
                    ? `${gradeImpact.toFixed(2)}%`
                    : "Unknown"}

                </h3>

              </div>

              <div>

                <p>Estimated Workload</p>

                <h3>

                  {hoursValid
                    ? `${hours}h`
                    : "—"}

                </h3>

              </div>

            </div>


            {/* Submit button */}

            <button
              type="submit"
              className="assignment-submit"
              disabled={
                saving ||
                !selectedCourse ||
                !name.trim() ||
                !category ||
                categoryWeight === undefined ||
                !dueDate ||
                !hoursValid ||
                !countValid
              }
            >

              <Plus size={20} />

              {saving
                ? "Creating assignment..."
                : "Create Assignment"}

            </button>

          </fieldset>

        </form>

      )}

    </section>

  );

}

export default AssignmentForm;
