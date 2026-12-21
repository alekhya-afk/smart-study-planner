import type {
  Course,
  Assignment,
  Priority,
  SyllabusUploadResponse,
  CourseCreateResponse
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
