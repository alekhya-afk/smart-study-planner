import { useState } from "react";
import type { FormEvent } from "react";

import {
  Pencil,
  Trash2,
  Clock,
  CheckCircle,
  RotateCcw,
  Save,
  X
} from "lucide-react";

import {
  updateAssignment,
  deleteAssignment,
  updateCompletion,
  logStudyHours
} from "../api";

import type {
  Course,
  Assignment,
  AssignmentUpdate
} from "../types";

import "./AssignmentList.css";


interface AssignmentListProps {
  courses: Record<string, Course>;
  assignments: Record<string, Assignment>;
  onAssignmentsChanged: () => void;
}


function AssignmentList({
  courses,
  assignments,
  onAssignmentsChanged
}: AssignmentListProps) {

  const [editingId, setEditingId] =
    useState<number | null>(null);

  const [loggingId, setLoggingId] =
    useState<number | null>(null);

  const [editName, setEditName] =
    useState("");

  const [editCategory, setEditCategory] =
    useState("");

  const [editDueDate, setEditDueDate] =
    useState("");

  const [editHours, setEditHours] =
    useState("");

  const [editCount, setEditCount] =
    useState("");

  const [studyHours, setStudyHours] =
    useState("");

  const [busy, setBusy] =
    useState(false);

  const [error, setError] =
    useState("");


  // Start editing an assignment

  function startEditing(
    id: number,
    assignment: Assignment
  ) {

    setEditingId(id);
    setLoggingId(null);

    setEditName(assignment.name);
    setEditCategory(assignment.category);
    setEditDueDate(assignment.due_date);

    setEditHours(
      String(assignment.estimated_hours)
    );

    setEditCount(
      assignment.category_assignment_count === null
        ? ""
        : String(
            assignment.category_assignment_count
          )
    );

    setError("");

  }


  // Save edited assignment

  async function handleEdit(
    event: FormEvent<HTMLFormElement>,
    id: number
  ) {

    event.preventDefault();

    const hours = Number(editHours);
    const count = Number(editCount);

    if (
      !editName.trim() ||
      !editCategory ||
      !editDueDate ||
      !Number.isFinite(hours) ||
      hours <= 0
    ) {
      setError("Enter valid assignment details.");
      return;
    }

    if (
      editCount.trim() !== "" &&
      (
        !Number.isInteger(count) ||
        count < 1
      )
    ) {
      setError(
        "Assignment count must be a positive integer."
      );
      return;
    }

    const update: AssignmentUpdate = {
      name: editName.trim(),
      category: editCategory,
      due_date: editDueDate,
      estimated_hours: hours,
      category_assignment_count:
        editCount.trim() === ""
          ? null
          : count
    };

    setBusy(true);
    setError("");

    try {

      await updateAssignment(id, update);

      setEditingId(null);

      onAssignmentsChanged();

    } catch (err) {

      setError(
        err instanceof Error
          ? err.message
          : "Unable to update assignment."
      );

    } finally {

      setBusy(false);

    }

  }


  // Delete assignment

  async function handleDelete(
    id: number,
    name: string
  ) {

    const confirmed = window.confirm(
      `Delete "${name}" and its study logs? ` +
      "This action cannot be undone."
    );

    if (!confirmed) return;

    setBusy(true);
    setError("");

    try {

      await deleteAssignment(id);

      onAssignmentsChanged();

    } catch (err) {

      setError(
        err instanceof Error
          ? err.message
          : "Unable to delete assignment."
      );

    } finally {

      setBusy(false);

    }

  }


  // Complete or reopen assignment

  async function handleCompletion(
    id: number,
    completed: boolean
  ) {

    setBusy(true);
    setError("");

    try {

      await updateCompletion(id, {
        completed: !completed
      });

      onAssignmentsChanged();

    } catch (err) {

      setError(
        err instanceof Error
          ? err.message
          : "Unable to update completion."
      );

    } finally {

      setBusy(false);

    }

  }


  // Open study logging form

  function startLogging(id: number) {

    setLoggingId(id);
    setEditingId(null);
    setStudyHours("");
    setError("");

  }


  // Record study hours

  async function handleLogHours(
    event: FormEvent<HTMLFormElement>,
    id: number
  ) {

    event.preventDefault();

    const hours = Number(studyHours);

    if (
      !Number.isFinite(hours) ||
      hours <= 0 ||
      hours > 24
    ) {
      setError(
        "Enter study hours greater than 0 " +
        "and no more than 24."
      );
      return;
    }

    setBusy(true);
    setError("");

    try {

      await logStudyHours(id, {
        hours
      });

      setLoggingId(null);
      setStudyHours("");

      onAssignmentsChanged();

    } catch (err) {

      setError(
        err instanceof Error
          ? err.message
          : "Unable to record study hours."
      );

    } finally {

      setBusy(false);

    }

  }


  // Sort incomplete assignments first,
  // then by due date

  const assignmentEntries =
    Object.entries(assignments).sort(
      ([, a], [, b]) => {

        if (a.completed !== b.completed) {

          return Number(a.completed) -
            Number(b.completed);

        }

        return a.due_date.localeCompare(
          b.due_date
        );

      }
    );


  return (

    <section className="assignment-list-panel">

      <div className="assignment-list-heading">

        <h2>My Assignments</h2>

        <span>
          {assignmentEntries.length} assignments
        </span>

      </div>


      {error && (

        <div className="error-message" role="alert">

          {error}

        </div>

      )}


      {assignmentEntries.length === 0 && (

        <p>No assignments registered.</p>

      )}


      {assignmentEntries.map(
        ([id, assignment]) => {

          const assignmentId = Number(id);

          const course =
            courses[String(assignment.course_id)];

          const remainingHours =
            assignment.completed
              ? 0
              : Math.max(
                  0,
                  assignment.estimated_hours -
                    assignment.studied_hours
                );

          const progress =
            assignment.completed
              ? 100
              : Math.min(
                  100,
                  (
                    assignment.studied_hours /
                    assignment.estimated_hours
                  ) * 100
                );


          return (

            <article
              key={id}
              className="managed-assignment"
            >

              {/* Assignment information */}

              <div className="managed-header">

                <div>

                  <h3>{assignment.name}</h3>

                  <p>
                    {course?.name || "Unknown course"}
                    {" · "}
                    {assignment.category}
                  </p>

                  <p>
                    Due: {assignment.due_date}
                  </p>

                </div>


                <span
                  className={
                    assignment.completed
                      ? "status-completed"
                      : "status-pending"
                  }
                >

                  {assignment.completed
                    ? "Completed"
                    : "Pending"}

                </span>

              </div>


              {/* Progress bar */}

              <div className="study-progress-heading">

                <span>Study Progress</span>

                <strong>
                  {progress.toFixed(1)}%
                </strong>

              </div>

              <div
                className="study-progress-track"
                role="progressbar"
                aria-label="Study progress"
                aria-valuenow={progress}
                aria-valuemin={0}
                aria-valuemax={100}
              >

                <div
                  className={
                    assignment.completed
                      ? "study-progress-fill finished"
                      : "study-progress-fill"
                  }
                  style={{
                    width: `${progress}%`
                  }}
                />

              </div>


              {/* Study statistics */}

              <div className="study-statistics">

                <div>

                  <small>Estimated</small>

                  <strong>
                    {assignment.estimated_hours.toFixed(1)}h
                  </strong>

                </div>

                <div>

                  <small>Studied</small>

                  <strong>
                    {assignment.studied_hours.toFixed(1)}h
                  </strong>

                </div>

                <div>

                  <small>Remaining</small>

                  <strong>
                    {remainingHours.toFixed(1)}h
                  </strong>

                </div>

              </div>


              {/* Assignment action buttons */}

              <div className="assignment-actions">

                <button
                  type="button"
                  disabled={busy}
                  onClick={() =>
                    startEditing(
                      assignmentId,
                      assignment
                    )
                  }
                >

                  <Pencil size={16} />

                  Edit

                </button>


                <button
                  type="button"
                  disabled={
                    busy || assignment.completed
                  }
                  onClick={() =>
                    startLogging(assignmentId)
                  }
                >

                  <Clock size={16} />

                  Log Hours

                </button>


                <button
                  type="button"
                  disabled={busy}
                  className="complete-action"
                  onClick={() =>
                    handleCompletion(
                      assignmentId,
                      assignment.completed
                    )
                  }
                >

                  {assignment.completed
                    ? <RotateCcw size={16} />
                    : <CheckCircle size={16} />}

                  {assignment.completed
                    ? "Reopen"
                    : "Complete"}

                </button>


                <button
                  type="button"
                  disabled={busy}
                  className="delete-action"
                  onClick={() =>
                    handleDelete(
                      assignmentId,
                      assignment.name
                    )
                  }
                >

                  <Trash2 size={16} />

                  Delete

                </button>

              </div>


              {/* Edit form */}

              {editingId === assignmentId && (

                <form
                  className="assignment-edit-form"
                  onSubmit={event =>
                    handleEdit(
                      event,
                      assignmentId
                    )
                  }
                >

                  <h3>Edit Assignment</h3>

                  <label>

                    Assignment Name

                    <input
                      type="text"
                      value={editName}
                      onChange={event =>
                        setEditName(
                          event.target.value
                        )
                      }
                      required
                    />

                  </label>


                  <label>

                    Grading Category

                    <select
                      value={editCategory}
                      onChange={event => {
                        setEditCategory(
                          event.target.value
                        );
                        setEditCount("");
                      }}
                      required
                    >

                      {Object.entries(
                        course?.grading_categories || {}
                      ).map(([category, weight]) => (

                        <option
                          key={category}
                          value={category}
                        >

                          {category} ({weight}%)

                        </option>

                      ))}

                    </select>

                  </label>


                  <label>

                    Due Date

                    <input
                      type="date"
                      value={editDueDate}
                      onChange={event =>
                        setEditDueDate(
                          event.target.value
                        )
                      }
                      required
                    />

                  </label>


                  <label>

                    Estimated Study Hours

                    <input
                      type="number"
                      min="0.01"
                      step="any"
                      value={editHours}
                      onChange={event =>
                        setEditHours(
                          event.target.value
                        )
                      }
                      required
                    />

                  </label>


                  <label>

                    Assignments in Category

                    <input
                      type="number"
                      min="1"
                      step="1"
                      placeholder="Optional"
                      value={editCount}
                      onChange={event =>
                        setEditCount(
                          event.target.value
                        )
                      }
                    />

                  </label>


                  <div className="inline-form-actions">

                    <button
                      type="submit"
                      className="inline-save"
                      disabled={busy}
                    >

                      <Save size={16} />

                      Save Changes

                    </button>

                    <button
                      type="button"
                      disabled={busy}
                      onClick={() =>
                        setEditingId(null)
                      }
                    >

                      <X size={16} />

                      Cancel

                    </button>

                  </div>

                </form>

              )}


              {/* Study logging form */}

              {loggingId === assignmentId &&
                !assignment.completed && (

                <form
                  className="assignment-edit-form"
                  onSubmit={event =>
                    handleLogHours(
                      event,
                      assignmentId
                    )
                  }
                >

                  <h3>Record Study Hours</h3>

                  <label>

                    Hours Studied

                    <input
                      type="number"
                      min="0.01"
                      max="24"
                      step="any"
                      placeholder="e.g. 1.5"
                      value={studyHours}
                      onChange={event =>
                        setStudyHours(
                          event.target.value
                        )
                      }
                      required
                    />

                  </label>

                  <div className="inline-form-actions">

                    <button
                      type="submit"
                      className="inline-save"
                      disabled={busy}
                    >

                      <Clock size={16} />

                      Record Hours

                    </button>

                    <button
                      type="button"
                      disabled={busy}
                      onClick={() =>
                        setLoggingId(null)
                      }
                    >

                      <X size={16} />

                      Cancel

                    </button>

                  </div>

                </form>

              )}

            </article>

          );

        }
      )}

    </section>

  );

}

export default AssignmentList;
