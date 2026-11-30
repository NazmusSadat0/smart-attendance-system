import { createContext, useContext, useState, useEffect, useCallback } from "react";
import { supabase } from "../lib/supabase";

const AppContext = createContext();

const DEFAULT_STATE = {
  selectedDept: "Computer Science and Engineering (CSE)",
  context: { session: "24-25", term: "3.1", section: "A" },
  courses: [],
  teachers: [],
  students: [],
  adminProfile: {
    name: "Department Admin",
    empId: "",
    email: "",
    contact: "",
    superAdminPassword: "",
  },
  sessions: {},
};

export function AppProvider({ children }) {
  const [state, setState] = useState(() => {
    try {
      const saved = localStorage.getItem("kuetSmartAttendanceV1");
      return saved ? { ...DEFAULT_STATE, ...JSON.parse(saved) } : DEFAULT_STATE;
    } catch {
      return DEFAULT_STATE;
    }
  });

  const [auth, setAuth] = useState(() => {
    try {
      const savedAuth = sessionStorage.getItem("kuetAuth");
      return savedAuth ? JSON.parse(savedAuth) : { role: null, user: null };
    } catch {
      return { role: null, user: null };
    }
  });

  const [dbLoading, setDbLoading] = useState(false);

  const syncFromSupabase = useCallback(async () => {
    if (!supabase) return;
    setDbLoading(true);

    try {
      const [coursesRes, teachersRes, studentsRes, enrollmentsRes, sessionsRes, recordsRes] =
        await Promise.all([
          supabase.from("courses").select("*"),
          supabase.from("teachers").select("*"),
          supabase.from("students").select("*"),
          supabase.from("enrollments").select("*"),
          supabase.from("attendance_sessions").select("*"),
          supabase.from("attendance_records").select("*"),
        ]);

      if (
        coursesRes.error ||
        teachersRes.error ||
        studentsRes.error ||
        enrollmentsRes.error
      ) {
        console.error("Supabase fetch error:", {
          coursesError: coursesRes.error,
          teachersError: teachersRes.error,
          studentsError: studentsRes.error,
          enrollmentsError: enrollmentsRes.error,
        });
        return;
      }

      const coursesData = coursesRes.data || [];
      const teachersData = teachersRes.data || [];
      const studentsData = studentsRes.data || [];
      const enrollmentsData = enrollmentsRes.data || [];
      const sessionsData = !sessionsRes.error ? sessionsRes.data || [] : [];
      const recordsData = !recordsRes.error ? recordsRes.data || [] : [];

      const mappedCourses = coursesData.map((c) => ({
        code: c.code,
        title: c.title,
        teacherId: c.teacher_code || null,
        semester: c.semester || (c.term ? `Term ${c.term}` : ""),
        totalClasses: c.total_classes ?? 0,
        password: c.access_code || "",
      }));

      const mappedTeachers = teachersData.map((t) => ({
        id: t.teacher_code,
        name: t.name,
        email: t.email,
        password: t.password,
      }));

      const mappedStudents = studentsData.map((s) => {
        const stuEnrollments = enrollmentsData.filter((e) => e.student_roll === s.roll);
        const comments = {};
        const attendance = {};

        stuEnrollments.forEach((e) => {
          if (e.teacher_comment) comments[e.course_code] = e.teacher_comment;
          attendance[e.course_code] = 0;
        });

        // Count 'Present' records per course for this student
        recordsData.forEach((rec) => {
          if (rec.student_roll !== s.roll || rec.status !== "Present") return;
          const parentSession = sessionsData.find((sess) => sess.id === rec.session_id);
          if (parentSession?.course_code) {
            attendance[parentSession.course_code] =
              (attendance[parentSession.course_code] || 0) + 1;
          }
        });

        return {
          roll: s.roll,
          name: s.name,
          dept: s.department || "CSE",
          session: s.session || "",
          email: s.email,
          password: s.password,
          enrolledCourses: stuEnrollments.map((e) => e.course_code),
          attendance,
          comments,
        };
      });

      const mappedSessions = {};
      sessionsData.forEach((sess) => {
        if (!mappedSessions[sess.course_code]) {
          mappedSessions[sess.course_code] = [];
        }
        const statuses = {};
        recordsData
          .filter((r) => r.session_id === sess.id)
          .forEach((r) => {
            statuses[r.student_roll] = r.status;
          });

        mappedSessions[sess.course_code].push({
          id: sess.id,
          date: sess.session_date || sess.created_at,
          students: [],
          statuses,
          completed: Boolean(sess.completed),
        });
      });

      setState((prev) => ({
        ...prev,
        courses: mappedCourses,
        teachers: mappedTeachers,
        students: mappedStudents,
        sessions: mappedSessions,
      }));
    } catch (err) {
      console.error("Unexpected Supabase sync error:", err);
    } finally {
      setDbLoading(false);
    }
  }, []);

  useEffect(() => {
    syncFromSupabase();
  }, [syncFromSupabase]);

  useEffect(() => {
    try {
      localStorage.setItem("kuetSmartAttendanceV1", JSON.stringify(state));
    } catch {
      // Ignore storage errors
    }
  }, [state]);

  useEffect(() => {
    try {
      sessionStorage.setItem("kuetAuth", JSON.stringify(auth));
    } catch {
      // Ignore storage errors
    }
  }, [auth]);

  const logout = () => setAuth({ role: null, user: null });

  return (
    <AppContext.Provider
      value={{ state, setState, auth, setAuth, logout, dbLoading, syncFromSupabase }}
    >
      {children}
    </AppContext.Provider>
  );
}

export const useApp = () => useContext(AppContext);