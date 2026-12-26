
export interface Course {
  name: string;
  difficulty: number;
  concern: number;
  grading_categories: Record<string, number>;
}

export interface Assignment {
  course_id: number;
  name: string;
  category: string;
  due_date: string;
  estimated_hours: number;
  category_assignment_count: number | null;
  studied_hours: number;
  completed: boolean;
}

export interface Priority {
  assignment_id: number;
  assignment: string;
  course: string;
  category: string;
  due_date: string;
  days_remaining: number;
  estimated_hours: number;
  studied_hours: number;
  remaining_hours: number;
  progress_percentage: number;
  grade_impact: number | null;
  priority_score: number;
  overdue: boolean;
  completed: boolean;
}

export interface SyllabusUploadResponse {
  filename: string;
  grading_categories: Record<string, number>;
  total_weight: number;
  weights_valid: boolean;
  requires_review: boolean;
  extracted_text: string;
}

export interface CourseCreateResponse {
  course_id: number;
  course: Course;
}

export interface GradingCategory {
  name: string;
  weight: number;
}

export interface AssignmentCreate {
  course_id: number;
  name: string;
  category: string;
  due_date: string;
  estimated_hours: number;
  category_assignment_count: number | null;
}

export interface AssignmentCreateResponse {
  assignment_id: number;
  assignment: Assignment;
}

export interface AssignmentUpdate {
  name?: string;
  category?: string;
  due_date?: string;
  estimated_hours?: number;
  category_assignment_count?: number | null;
}

export interface AssignmentProgress {
  assignment_id: number;
  assignment: string;
  estimated_hours: number;
  studied_hours: number;
  remaining_hours: number;
  progress_percentage: number;
  completed: boolean;
}

export interface AssignmentUpdateResponse {
  assignment_id: number;
  assignment: Assignment;
  estimated_hours: number;
  studied_hours: number;
  remaining_hours: number;
  progress_percentage: number;
  completed: boolean;
}

export interface CompletionUpdate {
  completed: boolean;
}

export interface StudyLog {
  hours: number;
}

export interface DeleteResponse {
  message: string;
}

export type Weekday =
  | "Monday"
  | "Tuesday"
  | "Wednesday"
  | "Thursday"
  | "Friday"
  | "Saturday"
  | "Sunday";


export interface ScheduleRequest {
  start_date: string;
  days: number;
  daily_hours: Record<Weekday, number>;
  session_hours: number;
}


export interface StudySession {
  assignment_id: number;
  assignment: string;
  course: string;
  duration_hours: number;
  priority_score: number;
}


export interface ScheduleDay {
  date: string;
  weekday: Weekday;
  available_hours: number;
  scheduled_hours: number;
  unused_hours: number;
  sessions: StudySession[];
}


export interface ScheduleWarning {
  assignment_id: number;
  assignment: string;
  remaining_hours: number;
  reason: string;
}

export interface ScheduleResponse {
  start_date: string;
  end_date: string;
  total_available_hours: number;
  total_scheduled_hours: number;
  schedule: ScheduleDay[];
  warnings: ScheduleWarning[];
}

export interface AnalyticsPeriod {
  days: number;
  start_date: string;
  end_date: string;
}


export interface AnalyticsSummary {
  total_courses: number;
  total_assignments: number;
  completed_assignments: number;
  pending_assignments: number;
  completion_rate: number;
  total_studied_hours: number;
  total_estimated_hours: number;
  remaining_hours: number;
  period_studied_hours: number;
  average_daily_hours: number;
  active_study_days: number;
  most_studied_course: string | null;
}


export interface StudyActivity {
  date: string;
  hours: number;
}


export interface CourseAnalytics {
  course_id: number;
  course: string;
  total_assignments: number;
  completed_assignments: number;
  pending_assignments: number;
  studied_hours: number;
  estimated_hours: number;
  remaining_hours: number;
  completion_rate: number;
}


export interface StudyHistory {
  log_id: number;
  assignment_id: number;
  assignment: string;
  course: string;
  hours: number;
  created_at: string;
}


export interface AnalyticsResponse {
  period: AnalyticsPeriod;
  summary: AnalyticsSummary;
  study_activity: StudyActivity[];
  course_analytics: CourseAnalytics[];
  recent_logs: StudyHistory[];
}
