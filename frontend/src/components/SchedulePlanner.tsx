
import { useState } from "react";
import type { FormEvent } from "react";

import {
  CalendarDays,
  CalendarCheck,
  Clock,
  ChevronLeft,
  ChevronRight,
  AlertTriangle
} from "lucide-react";

import { generateSchedule } from "../api";

import type {
  Weekday,
  ScheduleRequest,
  ScheduleResponse
} from "../types";

import "./SchedulePlanner.css";


const WEEKDAYS: Weekday[] = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday"
];


const DEFAULT_AVAILABILITY: Record<Weekday, number> = {
  Monday: 2,
  Tuesday: 2,
  Wednesday: 2,
  Thursday: 2,
  Friday: 1,
  Saturday: 3,
  Sunday: 2
};


// Return today's date in the user's local timezone

function getToday(): string {

  const now = new Date();

  const year = now.getFullYear();

  const month = String(
    now.getMonth() + 1
  ).padStart(2, "0");

  const day = String(
    now.getDate()
  ).padStart(2, "0");

  return `${year}-${month}-${day}`;

}


// Format dates for display

function formatDate(date: string): string {

  return new Date(
    `${date}T00:00:00`
  ).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric"
  });

}


// Format hours without unnecessary decimals

function formatHours(hours: number): string {

  return `${Number(hours.toFixed(2))}h`;

}


function SchedulePlanner() {

  // Schedule preferences

  const [startDate, setStartDate] =
    useState(getToday);

  const [planningDays, setPlanningDays] =
    useState(7);

  const [sessionHours, setSessionHours] =
    useState(1);

  const [dailyHours, setDailyHours] =
    useState<Record<Weekday, number>>(
      DEFAULT_AVAILABILITY
    );


  // Generated schedule

  const [schedule, setSchedule] =
    useState<ScheduleResponse | null>(null);

  const [currentWeek, setCurrentWeek] =
    useState(0);

  const [loading, setLoading] =
    useState(false);

  const [error, setError] =
    useState("");

  const [settingsChanged, setSettingsChanged] =
    useState(false);


  // Calculate weekly availability

  const weeklyHours = Object.values(
    dailyHours
  ).reduce(
    (total, hours) => total + hours,
    0
  );


  // Update availability for one weekday

  function updateAvailability(
    day: Weekday,
    hours: number
  ) {

    setDailyHours(previous => ({
      ...previous,
      [day]: hours
    }));

    setSettingsChanged(true);

  }


  // Generate a schedule using FastAPI

  async function handleGenerate(
    event: FormEvent<HTMLFormElement>
  ) {

    event.preventDefault();

    setError("");


    if (!startDate) {

      setError("Please select a start date.");

      return;

    }


    if (
      !Number.isInteger(planningDays) ||
      planningDays < 1 ||
      planningDays > 90
    ) {

      setError(
        "Planning duration must be between 1 and 90 days."
      );

      return;

    }


    if (
      !Number.isFinite(sessionHours) ||
      sessionHours <= 0 ||
      sessionHours > 4
    ) {

      setError(
        "Session length must be greater than 0 and no more than 4 hours."
      );

      return;

    }


    const availabilityValid =
      Object.values(dailyHours).every(
        hours =>
          Number.isFinite(hours) &&
          hours >= 0 &&
          hours <= 24
      );


    if (!availabilityValid) {

      setError(
        "Daily availability must be between 0 and 24 hours."
      );

      return;

    }


    const request: ScheduleRequest = {

      start_date: startDate,

      days: planningDays,

      daily_hours: dailyHours,

      session_hours: sessionHours

    };


    setLoading(true);


    try {

      const response =
        await generateSchedule(request);

      setSchedule(response);

      setCurrentWeek(0);

      setSettingsChanged(false);

    } catch (err) {

      setError(
        err instanceof Error
          ? err.message
          : "Unable to generate schedule."
      );

    } finally {

      setLoading(false);

    }

  }


  // Calendar navigation

  const totalWeeks = schedule
    ? Math.ceil(schedule.schedule.length / 7)
    : 0;


  const visibleDays = schedule
    ? schedule.schedule.slice(
        currentWeek * 7,
        currentWeek * 7 + 7
      )
    : [];


  // Schedule statistics

  const unusedHours = schedule
    ? Math.max(
        0,
        schedule.total_available_hours -
          schedule.total_scheduled_hours
      )
    : 0;


  const utilization = schedule &&
    schedule.total_available_hours > 0

      ? Math.min(
          100,
          (
            schedule.total_scheduled_hours /
            schedule.total_available_hours
          ) * 100
        )

      : 0;


  return (

    <div className="schedule-planner">

      {/* Schedule settings */}

      <section className="schedule-panel">

        <div className="schedule-heading">

          <CalendarDays size={26} />

          <h2>Study Schedule Generator</h2>

        </div>

        <p className="schedule-description">

          Customize your availability and generate
          a personalized study plan.

        </p>


        {error && (

          <div
            className="error-message"
            role="alert"
          >

            {error}

          </div>

        )}


        <form onSubmit={handleGenerate}>

          <fieldset disabled={loading}>

            <div className="schedule-settings-grid">

              <label>

                Start Date

                <input
                  type="date"
                  value={startDate}
                  onChange={event => {
                    setStartDate(event.target.value);
                    setSettingsChanged(true);
                  }}
                  required
                />

              </label>


              <label>

                Planning Duration

                <select
                  value={planningDays}
                  onChange={event => {
                    setPlanningDays(
                      Number(event.target.value)
                    );
                    setSettingsChanged(true);
                  }}
                >

                  <option value={7}>
                    1 Week
                  </option>

                  <option value={14}>
                    2 Weeks
                  </option>

                  <option value={21}>
                    3 Weeks
                  </option>

                  <option value={28}>
                    4 Weeks
                  </option>

                  <option value={60}>
                    60 Days
                  </option>

                  <option value={90}>
                    90 Days
                  </option>

                </select>

              </label>


              <label>

                Maximum Session Length

                <select
                  value={sessionHours}
                  onChange={event => {
                    setSessionHours(
                      Number(event.target.value)
                    );
                    setSettingsChanged(true);
                  }}
                >

                  <option value={0.25}>
                    15 Minutes
                  </option>

                  <option value={0.5}>
                    30 Minutes
                  </option>

                  <option value={1}>
                    1 Hour
                  </option>

                  <option value={1.5}>
                    1.5 Hours
                  </option>

                  <option value={2}>
                    2 Hours
                  </option>

                  <option value={3}>
                    3 Hours
                  </option>

                  <option value={4}>
                    4 Hours
                  </option>

                </select>

              </label>

            </div>


            {/* Daily availability */}

            <div className="availability-section">

              <h3>Weekly Availability</h3>

              <p>
                How many hours can you study each day?
              </p>


              {WEEKDAYS.map(day => (

                <div
                  className="availability-row"
                  key={day}
                >

                  <label htmlFor={`hours-${day}`}>

                    {day}

                  </label>

                  <input
                    id={`hours-${day}`}
                    type="range"
                    min="0"
                    max="24"
                    step="0.5"
                    value={dailyHours[day]}
                    onChange={event =>
                      updateAvailability(
                        day,
                        Number(event.target.value)
                      )
                    }
                  />

                  <strong>

                    {formatHours(dailyHours[day])}

                  </strong>

                </div>

              ))}


              <div className="availability-total">

                <span>Total Weekly Availability</span>

                <strong>

                  {formatHours(weeklyHours)}

                </strong>

              </div>

            </div>


            <button
              type="submit"
              className="generate-schedule-button"
              disabled={loading}
            >

              <CalendarCheck size={20} />

              {loading
                ? "Generating Schedule..."
                : schedule
                  ? "Regenerate Schedule"
                  : "Generate Study Schedule"}

            </button>

          </fieldset>

        </form>

      </section>


      {/* Generated schedule */}

      {schedule && (

        <>

          {settingsChanged && (

            <div className="schedule-notice">

              <AlertTriangle size={20} />

              Settings have changed.
              Regenerate to update your schedule.

            </div>

          )}


          {/* Summary statistics */}

          <section className="schedule-summary-grid">

            <div className="schedule-stat">

              <p>Available Hours</p>

              <h2>
                {formatHours(
                  schedule.total_available_hours
                )}
              </h2>

            </div>


            <div className="schedule-stat">

              <p>Scheduled Hours</p>

              <h2>
                {formatHours(
                  schedule.total_scheduled_hours
                )}
              </h2>

            </div>


            <div className="schedule-stat">

              <p>Unused Hours</p>

              <h2>
                {formatHours(unusedHours)}
              </h2>

            </div>


            <div className="schedule-stat">

              <p>Time Utilization</p>

              <h2>
                {utilization.toFixed(1)}%
              </h2>

            </div>

          </section>


          {/* Calendar */}

          <section className="schedule-panel">

            <div className="calendar-header">

              <div>

                <h2>Study Calendar</h2>

                <p>
                  {formatDate(schedule.start_date)}
                  {" – "}
                  {formatDate(schedule.end_date)}
                </p>

              </div>


              <div className="calendar-navigation">

                <button
                  type="button"
                  aria-label="Previous week"
                  disabled={currentWeek === 0}
                  onClick={() =>
                    setCurrentWeek(
                      previous => previous - 1
                    )
                  }
                >

                  <ChevronLeft size={20} />

                </button>


                <span>

                  Week {currentWeek + 1}
                  {" of "}
                  {totalWeeks}

                </span>


                <button
                  type="button"
                  aria-label="Next week"
                  disabled={
                    currentWeek + 1 >= totalWeeks
                  }
                  onClick={() =>
                    setCurrentWeek(
                      previous => previous + 1
                    )
                  }
                >

                  <ChevronRight size={20} />

                </button>

              </div>

            </div>


            <div className="study-calendar">

              {visibleDays.map(day => {

                const dayUtilization =
                  day.available_hours > 0

                    ? Math.min(
                        100,
                        (
                          day.scheduled_hours /
                          day.available_hours
                        ) * 100
                      )

                    : 0;


                return (

                  <article
                    className="calendar-day"
                    key={day.date}
                  >

                    <div className="calendar-day-header">

                      <h3>{day.weekday}</h3>

                      <p>{formatDate(day.date)}</p>

                    </div>


                    <div className="day-capacity">

                      <span>
                        {formatHours(
                          day.scheduled_hours
                        )}
                        {" / "}
                        {formatHours(
                          day.available_hours
                        )}
                      </span>

                      <div className="day-progress-track">

                        <div
                          className="day-progress-fill"
                          style={{
                            width: `${dayUtilization}%`
                          }}
                        />

                      </div>

                    </div>


                    {day.sessions.length === 0 && (

                      <p className="empty-study-day">

                        {day.available_hours === 0
                          ? "No availability"
                          : "No study sessions"}

                      </p>

                    )}


                    {day.sessions.map(
                      (session, index) => (

                        <div
                          className="study-session"
                          key={
                            `${day.date}-${session.assignment_id}-${index}`
                          }
                        >

                          <h4>
                            {session.assignment}
                          </h4>

                          <p>{session.course}</p>

                          <div className="session-duration">

                            <Clock size={14} />

                            {formatHours(
                              session.duration_hours
                            )}

                          </div>

                          <small>

                            Priority:{" "}

                            {session.priority_score.toFixed(1)}

                          </small>

                        </div>

                      )
                    )}


                    <div className="day-unused">

                      {formatHours(day.unused_hours)}
                      {" unused"}

                    </div>

                  </article>

                );

              })}

            </div>

          </section>


          {/* Scheduling warnings */}

          <section className="schedule-panel">

            <h2>Scheduling Warnings</h2>


            {schedule.warnings.length === 0 ? (

              <p className="no-schedule-warnings">

                No scheduling warnings reported.

              </p>

            ) : (

              <div className="schedule-warning-list">

                {schedule.warnings.map(
                  (warning, index) => (

                    <div
                      className="schedule-warning"
                      key={
                        `${warning.assignment_id}-${index}`
                      }
                    >

                      <AlertTriangle size={22} />

                      <div>

                        <h3>
                          {warning.assignment}
                        </h3>

                        <p>{warning.reason}</p>

                        <strong>

                          Unscheduled work:{" "}

                          {formatHours(
                            warning.remaining_hours
                          )}

                        </strong>

                      </div>

                    </div>

                  )
                )}

              </div>

            )}

          </section>

        </>

      )}

    </div>

  );

}

export default SchedulePlanner;
