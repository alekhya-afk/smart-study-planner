import type { AnalyticsResponse } from "./types";
import type {
  Course,
  Assignment,
  Priority,
  SyllabusUploadResponse,
  CourseCreateResponse,
  AssignmentCreate,
  AssignmentCreateResponse,
  AssignmentUpdate,
  AssignmentUpdateResponse,
  AssignmentProgress,
  CompletionUpdate,
  StudyLog,
  DeleteResponse,
  ScheduleRequest,
  ScheduleResponse
} from "./types";

const API_URL =
  import.meta.env.VITE_API_URL ||
  "http://127.0.0.1:8000";


// General API request function
async function request<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {

  const response = await fetch(
    `${API_URL}${endpoint}`,
    options
  );

  if (!response.ok) {

    const errorData = await response
      .json()
      .catch(() => null);

    const message =
      typeof errorData?.detail === "string"
        ? errorData.detail
        : `Request failed: ${response.status}`;

    throw new Error(message);

  }

  return response.json();

}


// Check backend health
export function getHealth() {

  return request<{ status: string }>(
    "/health"
  );

}


// Retrieve courses
export function getCourses() {

  return request<Record<string, Course>>(
    "/courses"
  );

}


// Retrieve assignments
export function getAssignments() {

  return request<Record<string, Assignment>>(
    "/assignments"
  );

}


// Retrieve priorities
export function getPriorities() {

  return request<Priority[]>(
    "/priorities"
  );

}


// Upload syllabus PDF
export function uploadSyllabus(file: File) {

  const formData = new FormData();

  formData.append("file", file);

  return request<SyllabusUploadResponse>(
    "/upload-syllabus",
    {
      method: "POST",
      body: formData
    }
  );

}


// Register a new course
export function createCourse(course: Course) {

  return request<CourseCreateResponse>(
    "/courses",
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify(course)
    }
  );

}

export function createAssignment(
  assignment: AssignmentCreate
) {

  return request<AssignmentCreateResponse>(
    "/assignments",
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify(assignment)
    }
  );

}

export function updateAssignment(
  assignmentId: number,
  update: AssignmentUpdate
) {

  return request<AssignmentUpdateResponse>(
    `/assignments/${assignmentId}`,
    {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify(update)
    }
  );

}

export function deleteAssignment(
  assignmentId: number
) {

  return request<DeleteResponse>(
    `/assignments/${assignmentId}`,
    {
      method: "DELETE"
    }
  );

}

export function updateCompletion(
  assignmentId: number,
  update: CompletionUpdate
) {

  return request<AssignmentProgress>(
    `/assignments/${assignmentId}/completion`,
    {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify(update)
    }
  );

}

export function logStudyHours(
  assignmentId: number,
  log: StudyLog
) {

  return request<AssignmentProgress>(
    `/assignments/${assignmentId}/study`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify(log)
    }
  );

}

export function getAssignmentProgress(
  assignmentId: number
) {

  return request<AssignmentProgress>(
    `/assignments/${assignmentId}/progress`
  );

}

export function generateSchedule(
  scheduleRequest: ScheduleRequest
) {

  return request<ScheduleResponse>(
    "/schedule",
    {
      method: "POST",

      headers: {
        "Content-Type": "application/json"
      },

      body: JSON.stringify(scheduleRequest)
    }
  );

}

export function getAnalytics(days: number = 7) {

  return request<AnalyticsResponse>(
    `/analytics?days=${days}`
  );

}
