import type {
  Course,
  Assignment,
  Priority
} from "./types";

const API_URL =
  import.meta.env.VITE_API_URL ||
  "http://127.0.0.1:8000";


async function request<T>(
  endpoint: string
): Promise<T> {

  const response = await fetch(
    `${API_URL}${endpoint}`
  );

  if (!response.ok) {
    throw new Error(
      `Request failed: ${response.status}`
    );
  }

  return response.json();
}


export function getHealth() {
  return request<{ status: string }>(
    "/health"
  );
}


export function getCourses() {
  return request<Record<string, Course>>(
    "/courses"
  );
}


export function getAssignments() {
  return request<Record<string, Assignment>>(
    "/assignments"
  );
}


export function getPriorities() {
  return request<Priority[]>(
    "/priorities"
  );
}