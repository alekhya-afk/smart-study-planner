import AssignmentForm from
  "./components/AssignmentForm";
import CourseRegistration from
  "./components/CourseRegistration";
import { useEffect, useState } from "react";

import {
  GraduationCap,
  LayoutDashboard,
  BookOpen,
  ClipboardList,
  CalendarDays,
  ChartNoAxesCombined,
  Clock,
  Target,
  RefreshCw
} from "lucide-react";

import {
  getCourses,
  getAssignments,
  getPriorities
} from "./api";

import type {
  Course,
  Assignment,
  Priority
} from "./types";

import "./App.css";


function App() {

  const [courses, setCourses] =
    useState<Record<string, Course>>({});

  const [assignments, setAssignments] =
    useState<Record<string, Assignment>>({});

  const [priorities, setPriorities] =
    useState<Priority[]>([]);

  const [loading, setLoading] = useState(true);

  const [error, setError] = useState("");

  const [activePage, setActivePage] =
    useState("Dashboard");

  const [refreshCount, setRefreshCount] =
    useState(0);


  // Retrieve data from the backend
  useEffect(() => {

    let cancelled = false;

    async function loadDashboard() {

      try {

        const [
          courseData,
          assignmentData,
          priorityData
        ] = await Promise.all([
          getCourses(),
          getAssignments(),
          getPriorities()
        ]);

        if (cancelled) return;

        setCourses(courseData);
        setAssignments(assignmentData);
        setPriorities(priorityData);

      } catch (err) {

        if (cancelled) return;

        setError(
          err instanceof Error
            ? err.message
            : "Unable to connect to backend"
        );

      } finally {

        if (!cancelled) {
          setLoading(false);
        }

      }
    }

    void loadDashboard();

    return () => {
      cancelled = true;
    };

  }, [refreshCount]);


  function refreshDashboard() {

    setLoading(true);
    setError("");
    setRefreshCount(count => count + 1);

  }


  // Calculate dashboard statistics
  const courseList = Object.values(courses);

  const assignmentList =
    Object.values(assignments);

  const pendingAssignments =
    assignmentList.filter(
      assignment => !assignment.completed
    );

  const studiedHours =
    assignmentList.reduce(
      (total, assignment) =>
        total + assignment.studied_hours,
      0
    );

  const remainingHours =
    pendingAssignments.reduce(
      (total, assignment) =>
        total + Math.max(
          0,
          assignment.estimated_hours -
          assignment.studied_hours
        ),
      0
    );


  // Sidebar navigation
  const navigation = [
    {
      name: "Dashboard",
      icon: LayoutDashboard
    },
    {
      name: "Courses",
      icon: BookOpen
    },
    {
      name: "Assignments",
      icon: ClipboardList
    },
    {
      name: "Schedule",
      icon: CalendarDays
    },
    {
      name: "Progress",
      icon: ChartNoAxesCombined
    }
  ];


  return (

    <div className="app-layout">

      {/* Sidebar */}

      <aside className="sidebar">

        <div className="brand">

          <GraduationCap size={30} />

          <span>Study Planner</span>

        </div>

        <nav>

          {navigation.map(item => {

            const Icon = item.icon;

            return (

              <button
                key={item.name}
                className={
                  activePage === item.name
                    ? "nav-item active"
                    : "nav-item"
                }
                onClick={() =>
                  setActivePage(item.name)
                }
              >

                <Icon size={20} />

                {item.name}

              </button>

            );

          })}

        </nav>

        <div className="sidebar-footer">
          Smart Study Planner v0.1
        </div>

      </aside>


      {/* Main content */}

      <main className="main-content">

        <header className="page-header">

          <div>

            <h1>{activePage}</h1>

            <p>Manage your academic workload</p>

          </div>

          <button
            className="refresh-button"
            onClick={refreshDashboard}
            disabled={loading}
          >

            <RefreshCw size={18} />

            Refresh

          </button>

        </header>


        {error && (

          <div className="error-message">

            {error}. Make sure your FastAPI
            backend is running.

          </div>

        )}


        {loading ? (

          <p>Loading your study planner...</p>

        ) : error ? (

          <p>Refresh after checking the backend.</p>

        ) : activePage === "Dashboard" ? (

          <>

            {/* Statistics */}

            <section className="stats-grid">

              <div className="stat-card">

                <BookOpen />

                <p>Active Courses</p>

                <h2>{courseList.length}</h2>

              </div>


              <div className="stat-card">

                <ClipboardList />

                <p>Pending Assignments</p>

                <h2>
                  {pendingAssignments.length}
                </h2>

              </div>


              <div className="stat-card">

                <Clock />

                <p>Hours Studied</p>

                <h2>
                  {studiedHours.toFixed(1)}h
                </h2>

              </div>


              <div className="stat-card">

                <Target />

                <p>Remaining Workload</p>

                <h2>
                  {remainingHours.toFixed(1)}h
                </h2>

              </div>

            </section>


            {/* Priority rankings */}

            <section className="panel">

              <h2>Upcoming Priorities</h2>

              {priorities.length === 0 && (

                <p className="muted">
                  No pending assignments.
                </p>

              )}

              {priorities.map(item => (

                <div
                  className="priority-item"
                  key={item.assignment_id}
                >

                  <div className="priority-header">

                    <div>

                      <h3>{item.assignment}</h3>

                      <p>
                        {item.course} · Due{" "}
                        {item.due_date}
                      </p>

                    </div>

                    <strong>
                      {item.priority_score.toFixed(1)}
                    </strong>

                  </div>

                  <div className="progress-track">

                    <div
                      className="progress-fill"
                      style={{
                        width:
                          `${item.priority_score}%`
                      }}
                    />

                  </div>

                  <p className="muted">

                    {item.remaining_hours.toFixed(1)}
                    {" "}hours remaining

                  </p>

                </div>

              ))}

            </section>

          </>

        ) : activePage === "Courses" ? (

          <>
          <CourseRegistration 
            onCourseCreated={refreshDashboard}
          />
          
          <section className="panel">

            <h2>My Courses</h2>

            {courseList.length === 0 && (
              <p>No courses registered.</p>
            )}

            <div className="course-grid">

              {Object.entries(courses).map(
                ([id, course]) => (

                  <div
                    className="course-card"
                    key={id}
                  >

                    <BookOpen />

                    <h3>{course.name}</h3>

                    <p>
                      Difficulty:{" "}
                      {course.difficulty}/10
                    </p>

                    <p>
                      Concern:{" "}
                      {course.concern}/10
                    </p>

                    {Object.entries(
                      course.grading_categories
                    ).map(([category, weight]) => (

                      <div
                        className="grade-row"
                        key={category}
                      >

                        <span>{category}</span>

                        <strong>{weight}%</strong>

                      </div>

                    ))}

                  </div>

                )
              )}

            </div>

          </section>

</>

) : activePage === "Assignments" ? (

          <>

  <AssignmentForm
    courses={courses}
    onAssignmentCreated={refreshDashboard}
  />

  <section className="panel">

    <h2>My Assignments</h2>

            {assignmentList.length === 0 && (
              <p>No assignments registered.</p>
            )}

            {Object.entries(assignments).map(
              ([id, assignment]) => (

                <div
                  className="assignment-row"
                  key={id}
                >

                  <div>

                    <h3>{assignment.name}</h3>

                    <p>
                      {assignment.category}
                      {" · Due "}
                      {assignment.due_date}
                    </p>

                  </div>

                  <span>

                    {assignment.completed
                      ? "Completed"
                      : "Pending"}

                  </span>

                </div>

              )
            )}

            </section>

</>

) : (

          <section className="panel">

            <h2>{activePage}</h2>

            <p>
              This feature will be implemented
              in an upcoming lesson.
            </p>

          </section>

        )}

      </main>

    </div>

  );

}

export default App;