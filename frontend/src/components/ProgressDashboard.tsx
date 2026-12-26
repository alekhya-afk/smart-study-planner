
import { useEffect, useState } from "react";

import {
  Clock,
  Target,
  CheckCircle,
  BookOpen,
  TrendingUp,
  CalendarDays
} from "lucide-react";

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend
} from "recharts";

import { getAnalytics } from "../api";

import type {
  AnalyticsResponse
} from "../types";

import "./ProgressDashboard.css";


const COLORS = [
  "#4169d8",
  "#0d9488",
  "#8861c5",
  "#f59e0b",
  "#ec4899",
  "#64748b"
];


function formatDate(date: string) {

  return new Date(
    `${date}T00:00:00`
  ).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric"
  });

}


function ProgressDashboard() {

  const [days, setDays] = useState(7);

  const [analytics, setAnalytics] =
    useState<AnalyticsResponse | null>(null);

  const [loading, setLoading] =
    useState(true);

  const [error, setError] =
    useState("");


  // Retrieve analytics whenever the period changes

  useEffect(() => {

    let cancelled = false;

    async function loadAnalytics() {

      try {

        const response =
          await getAnalytics(days);

        if (cancelled) return;

        setAnalytics(response);

      } catch (err) {

        if (cancelled) return;

        setError(
          err instanceof Error
            ? err.message
            : "Unable to load analytics."
        );

      } finally {

        if (!cancelled) {

          setLoading(false);

        }

      }

    }

    void loadAnalytics();

    return () => {

      cancelled = true;

    };

  }, [days]);


  function changePeriod(period: number) {

    if (period === days) return;

    setLoading(true);
    setError("");
    setDays(period);

  }


  const summary = analytics?.summary;


  const courseChartData =
    analytics?.course_analytics
      .filter(course => course.studied_hours > 0)
      .map(course => ({
        name: course.course,
        value: course.studied_hours
      })) ?? [];


  return (

    <div className="analytics-dashboard">

      <section className="analytics-panel">

        <div className="analytics-header">

          <div>

            <h2>Study Analytics</h2>

            <p>
              Track your academic progress
              and study habits.
            </p>

          </div>

          <select
            aria-label="Analytics period"
            value={days}
            onChange={event =>
              changePeriod(
                Number(event.target.value)
              )
            }
          >

            <option value={7}>
              Last 7 Days
            </option>

            <option value={30}>
              Last 30 Days
            </option>

            <option value={90}>
              Last 90 Days
            </option>

          </select>

        </div>

      </section>


      {loading ? (

        <p>Loading analytics...</p>

      ) : error ? (

        <div className="error-message">

          {error}

        </div>

      ) : analytics && summary ? (

        <>

          <h3>Overall Progress</h3>

          <section className="analytics-stats">

            <div className="analytics-stat">

              <Clock />

              <p>Total Hours Studied</p>

              <h2>
                {summary.total_studied_hours}h
              </h2>

            </div>


            <div className="analytics-stat">

              <Target />

              <p>Completion Rate</p>

              <h2>
                {summary.completion_rate}%
              </h2>

            </div>


            <div className="analytics-stat">

              <CheckCircle />

              <p>Completed Assignments</p>

              <h2>
                {summary.completed_assignments}
                {" / "}
                {summary.total_assignments}
              </h2>

            </div>


            <div className="analytics-stat">

              <BookOpen />

              <p>Remaining Workload</p>

              <h2>
                {summary.remaining_hours}h
              </h2>

            </div>

          </section>


          <h3>Selected Period</h3>

          <section className="analytics-stats">

            <div className="analytics-stat">

              <Clock />

              <p>Hours This Period</p>

              <h2>
                {summary.period_studied_hours}h
              </h2>

            </div>


            <div className="analytics-stat">

              <TrendingUp />

              <p>Average Daily Hours</p>

              <h2>
                {summary.average_daily_hours}h
              </h2>

            </div>


            <div className="analytics-stat">

              <CalendarDays />

              <p>Active Study Days</p>

              <h2>
                {summary.active_study_days}
                {" / "}
                {analytics.period.days}
              </h2>

            </div>


            <div className="analytics-stat">

              <BookOpen />

              <p>Most Studied Course (Overall)</p>

              <h3>
                {summary.most_studied_course
                  ?? "No study activity"}
              </h3>

            </div>

          </section>


          {/* Study activity bar chart */}

          <section className="analytics-panel">

            <h2>Daily Study Activity</h2>

            <p className="analytics-subtitle">

              {analytics.period.start_date}
              {" — "}
              {analytics.period.end_date}

            </p>

            <div className="analytics-chart">

              <ResponsiveContainer
                width="100%"
                height="100%"
              >

                <BarChart
                  data={analytics.study_activity}
                >

                  <CartesianGrid
                    strokeDasharray="3 3"
                    vertical={false}
                  />

                  <XAxis
                    dataKey="date"
                    tickFormatter={formatDate}
                    minTickGap={20}
                    fontSize={12}
                  />

                  <YAxis
                    unit="h"
                    fontSize={12}
                  />

                  <Tooltip
                    labelFormatter={label =>
                      formatDate(String(label))
                    }
                  />

                  <Bar
                    dataKey="hours"
                    name="Study Hours"
                    fill="#4169d8"
                    radius={[5, 5, 0, 0]}
                  />

                </BarChart>

              </ResponsiveContainer>

            </div>

          </section>


          {/* Course distribution pie chart */}

          <section className="analytics-panel">

            <h2>Study Time by Course</h2>

            <p className="analytics-subtitle">
              Overall recorded study hours
            </p>

            {courseChartData.length === 0 ? (

              <p>No study hours recorded.</p>

            ) : (

              <div className="analytics-chart">

                <ResponsiveContainer
                  width="100%"
                  height="100%"
                >

                  <PieChart>

                    <Pie
                      data={courseChartData}
                      dataKey="value"
                      nameKey="name"
                      innerRadius={65}
                      outerRadius={105}
                      paddingAngle={2}
                    >

                      {courseChartData.map(
                        (course, index) => (

                          <Cell
                            key={`${course.name}-${index}`}
                            fill={
                              COLORS[
                                index % COLORS.length
                              ]
                            }
                          />

                        )
                      )}

                    </Pie>

                    <Tooltip />

                    <Legend />

                  </PieChart>

                </ResponsiveContainer>

              </div>

            )}

          </section>


          {/* Course completion progress */}

          <section className="analytics-panel">

            <h2>Course Progress</h2>

            {analytics.course_analytics.length === 0 && (

              <p>No courses registered.</p>

            )}

            {analytics.course_analytics.map(course => (

              <article
                className="course-analytics-row"
                key={course.course_id}
              >

                <div className="course-analytics-header">

                  <h3>{course.course}</h3>

                  <strong>
                    {course.completion_rate}%
                  </strong>

                </div>

                <div className="analytics-progress-track">

                  <div
                    className="analytics-progress-fill"
                    style={{
                      width:
                        `${course.completion_rate}%`
                    }}
                  />

                </div>

                <div className="course-analytics-details">

                  <span>
                    {course.completed_assignments}
                    {" / "}
                    {course.total_assignments}
                    {" completed"}
                  </span>

                  <span>
                    {course.studied_hours}h studied
                  </span>

                  <span>
                    {course.remaining_hours}h remaining
                  </span>

                </div>

              </article>

            ))}

          </section>


          {/* Recent study history */}

          <section className="analytics-panel">

            <h2>Recent Study History</h2>

            <p className="analytics-subtitle">
              Up to 20 recent logs in the selected period
            </p>

            {analytics.recent_logs.length === 0 ? (

              <p>No study sessions recorded.</p>

            ) : (

              <div className="study-history-table">

                <table>

                  <thead>

                    <tr>
                      <th>Assignment</th>
                      <th>Course</th>
                      <th>Hours</th>
                      <th>Date</th>
                    </tr>

                  </thead>

                  <tbody>

                    {analytics.recent_logs.map(log => (

                      <tr key={log.log_id}>

                        <td>{log.assignment}</td>

                        <td>{log.course}</td>

                        <td>{log.hours}h</td>

                        <td>
                          {formatDate(
                            log.created_at.slice(0, 10)
                          )}
                        </td>

                      </tr>

                    ))}

                  </tbody>

                </table>

              </div>

            )}

          </section>

        </>

      ) : null}

    </div>

  );

}

export default ProgressDashboard;
