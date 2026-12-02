import { useState } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import { useApp } from "../../context/AppContext";
import { supabase } from "../../lib/supabase";
import "../../styles/teacher.css";

export default function TakeAttendance() {
  const { state, auth, syncFromSupabase } = useApp();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const courseCode = searchParams.get("course");
  const course = state.courses.find((c) => c.code === courseCode);
  const enrolledStudents = state.students
    .filter((s) => s.enrolledCourses?.includes(courseCode))
    .sort((a, b) => a.roll.localeCompare(b.roll));

  const [currentIndex, setCurrentIndex] = useState(0);
  const [statuses, setStatuses] = useState({});
  const [sessionId, setSessionId] = useState(null);
  const [isCompleted, setIsCompleted] = useState(false);
  const [saving, setSaving] = useState(false);

  // Late / Missed Roll Call state
  const [lateRoll, setLateRoll] = useState("");
  const [lateFeedback, setLateFeedback] = useState({ type: "", text: "" });
  const [updatingLate, setUpdatingLate] = useState(false);

  if (!course) {
    return (
      <main className="teacher-page">
        <section className="teacher-card">
          <h2>Course not found</h2>
          <button
            type="button"
            className="teacher-primary-btn"
            onClick={() => navigate("/teacher/dashboard")}
          >
            Back to Dashboard
          </button>
        </section>
      </main>
    );
  }

  const currentStudent = enrolledStudents[currentIndex];

  const handleMarkStudent = async (status) => {
    if (!currentStudent || saving) return;

    const updatedStatuses = {
      ...statuses,
      [currentStudent.roll]: status,
    };
    setStatuses(updatedStatuses);

    const isLastStudent = currentIndex + 1 >= enrolledStudents.length;
    if (!isLastStudent) {
      setCurrentIndex((prev) => prev + 1);
      return;
    }

    // All students called -> save session & records to Supabase
    setSaving(true);
    try {
      let activeSessionId = sessionId;

      if (!activeSessionId) {
        const { data: createdSession, error: sessError } = await supabase
          .from("attendance_sessions")
          .insert([
            {
              course_code: course.code,
              teacher_code: auth?.user?.teacher_code || course.teacherId || null,
              completed: true,
            },
          ])
          .select()
          .single();

        if (sessError) throw sessError;
        activeSessionId = createdSession.id;
        setSessionId(activeSessionId);
      }

      const recordsPayload = enrolledStudents.map((stu) => ({
        session_id: activeSessionId,
        student_roll: stu.roll,
        status: updatedStatuses[stu.roll] || "Absent",
      }));

      const { error: recError } = await supabase
        .from("attendance_records")
        .upsert(recordsPayload, { onConflict: "session_id,student_roll" });

      if (recError) throw recError;

      // Increment total_classes on the course
      await supabase
        .from("courses")
        .update({ total_classes: (course.totalClasses || 0) + 1 })
        .eq("code", course.code);

      await syncFromSupabase();
      setIsCompleted(true);
    } catch (err) {
      console.error("Failed to save attendance:", err);
      alert(err.message || "Could not save attendance to Supabase.");
    } finally {
      setSaving(false);
    }
  };

  // Mark a missed/late student Present after roll call finishes
  const handleMarkLatePresent = async (e, rollOverride = null) => {
    if (e) e.preventDefault();
    const targetRoll = (rollOverride ?? lateRoll).trim();
    setLateFeedback({ type: "", text: "" });

    if (!targetRoll) return;

    const student = enrolledStudents.find((s) => s.roll === targetRoll);
    if (!student) {
      setLateFeedback({
        type: "error",
        text: `Roll ${targetRoll} is not enrolled in ${course.code}.`,
      });
      return;
    }

    if (statuses[targetRoll] === "Present") {
      setLateFeedback({
        type: "info",
        text: `${student.name} (${targetRoll}) is already marked Present.`,
      });
      setLateRoll("");
      return;
    }

    setUpdatingLate(true);
    try {
      const { error } = await supabase
        .from("attendance_records")
        .upsert(
          [
            {
              session_id: sessionId,
              student_roll: targetRoll,
              status: "Present",
            },
          ],
          { onConflict: "session_id,student_roll" }
        );

      if (error) throw error;

      setStatuses((prev) => ({
        ...prev,
        [targetRoll]: "Present",
      }));
      setLateRoll("");
      setLateFeedback({
        type: "success",
        text: `Marked ${student.name} (${targetRoll}) as Present.`,
      });
      await syncFromSupabase();
    } catch (err) {
      console.error("Late attendance error:", err);
      setLateFeedback({
        type: "error",
        text: err.message || "Failed to update attendance.",
      });
    } finally {
      setUpdatingLate(false);
    }
  };

  const presentCount = Object.values(statuses).filter((s) => s === "Present").length;
  const absentStudents = enrolledStudents.filter(
    (s) => (statuses[s.roll] || "Absent") === "Absent"
  );

  return (
    <main className="teacher-page">
      <section className="teacher-card" style={{ maxWidth: "560px" }}>
        <div className="teacher-badge">
          {course.code} · {course.title}
        </div>

        {enrolledStudents.length === 0 ? (
          <>
            <h2>No Students Enrolled</h2>
            <p className="teacher-subtitle">
              Ask the department admin to enroll students in {course.code} first.
            </p>
            <button
              type="button"
              className="teacher-primary-btn"
              onClick={() => navigate("/teacher/dashboard")}
            >
              Back to Dashboard
            </button>
          </>
        ) : !isCompleted ? (
          <>
            <h1>Present Call</h1>
            <p className="teacher-subtitle">
              Student {currentIndex + 1} of {enrolledStudents.length}
            </p>

            <div
              style={{
                background: "#0b1612",
                border: "1px solid #244739",
                borderRadius: "14px",
                padding: "24px",
                margin: "20px 0",
                textAlign: "center",
              }}
            >
              <div style={{ fontSize: "13px", color: "#8fb3a3", marginBottom: "6px" }}>
                ROLL NUMBER
              </div>
              <div style={{ fontSize: "32px", fontWeight: 700, color: "#4ade80" }}>
                {currentStudent.roll}
              </div>
              <div style={{ fontSize: "18px", fontWeight: 600, marginTop: "6px" }}>
                {currentStudent.name}
              </div>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
              <button
                type="button"
                className="teacher-primary-btn"
                disabled={saving}
                onClick={() => handleMarkStudent("Present")}
              >
                {saving ? "Saving..." : "Present"}
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={() => handleMarkStudent("Absent")}
                style={{
                  padding: "12px 16px",
                  borderRadius: "10px",
                  border: "1px solid rgba(239, 68, 68, 0.45)",
                  background: "rgba(239, 68, 68, 0.16)",
                  color: "#fca5a5",
                  fontWeight: 600,
                  cursor: "pointer",
                }}
              >
                Absent
              </button>
            </div>
          </>
        ) : (
          <>
            <h1>Attendance Completed</h1>
            <p className="teacher-subtitle">
              Present: <strong>{presentCount}</strong> / {enrolledStudents.length} · Absent:{" "}
              <strong>{absentStudents.length}</strong>
            </p>

            {/* Missed / Late Roll Call Box */}
            <div
              style={{
                background: "#0b1612",
                border: "1px solid #244739",
                borderRadius: "14px",
                padding: "18px",
                margin: "20px 0",
                textAlign: "left",
              }}
            >
              <h3 style={{ fontSize: "16px", marginBottom: "6px", color: "#f0fdf4" }}>
                Anyone missed the roll call?
              </h3>
              <p style={{ fontSize: "13px", color: "#8fb3a3", marginBottom: "12px" }}>
                Enter a student&apos;s roll number below (or tap an absent roll) to mark them
                Present.
              </p>

              <form
                onSubmit={handleMarkLatePresent}
                style={{ display: "flex", gap: "8px", marginBottom: "10px" }}
              >
                <input
                  type="text"
                  inputMode="numeric"
                  value={lateRoll}
                  onChange={(e) => setLateRoll(e.target.value)}
                  placeholder="Enter roll number (e.g., 2107001)"
                  style={{
                    flex: 1,
                    padding: "10px 12px",
                    borderRadius: "8px",
                    border: "1px solid #244739",
                    background: "#101e18",
                    color: "#f0fdf4",
                  }}
                />
                <button
                  type="submit"
                  className="teacher-primary-btn"
                  disabled={updatingLate}
                  style={{ width: "auto", padding: "10px 16px" }}
                >
                  {updatingLate ? "Updating..." : "Mark Present"}
                </button>
              </form>

              {lateFeedback.text && (
                <p
                  style={{
                    fontSize: "13px",
                    marginBottom: "10px",
                    color:
                      lateFeedback.type === "error"
                        ? "#fca5a5"
                        : lateFeedback.type === "success"
                        ? "#4ade80"
                        : "#fde047",
                  }}
                >
                  {lateFeedback.text}
                </p>
              )}

              {absentStudents.length > 0 && (
                <div style={{ marginTop: "10px" }}>
                  <div style={{ fontSize: "12px", color: "#8fb3a3", marginBottom: "6px" }}>
                    Currently Absent (click to mark Present):
                  </div>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: "6px" }}>
                    {absentStudents.map((stu) => (
                      <button
                        key={stu.roll}
                        type="button"
                        disabled={updatingLate}
                        onClick={() => handleMarkLatePresent(null, stu.roll)}
                        style={{
                          padding: "5px 10px",
                          borderRadius: "999px",
                          border: "1px solid #244739",
                          background: "#101e18",
                          color: "#cbe3d8",
                          fontSize: "12px",
                          cursor: "pointer",
                        }}
                        title={stu.name}
                      >
                        {stu.roll} · {stu.name.split(" ")[0]}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <button
              type="button"
              className="teacher-primary-btn"
              onClick={() => navigate("/teacher/dashboard")}
            >
              Done &amp; Back to Dashboard
            </button>
          </>
        )}
      </section>
    </main>
  );
}