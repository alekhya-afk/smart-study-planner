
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
