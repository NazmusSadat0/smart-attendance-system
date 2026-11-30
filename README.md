# KUET Smart Attendance System

A modern, role-based web application for managing university course attendance at **Khulna University of Engineering & Technology (KUET)**, built with **React**, **Vite**, and **React Router**. Originally modeled after a structured C programming lab system, it features a unified **Dark Emerald & Pine Slate** UI, responsive mobile adaptation, and three interconnected portals (Admin, Teacher, and Student) sharing centralized state.

---

## Key Features

### 1. Multi-Department & Role Portal (`/`)
* Supports **14 KUET academic departments** (CSE, EEE, ME, CE, ECE, BME, MSE, IEM, LE, TE, ChE, BECM, URP, Architecture).
* Routes users directly to the **Student**, **Teacher**, or **Admin** portal.

### 2. Admin Portal (`/admin`)
* **Academic Context Setup:** Configure active Session, Term/Semester, and Section (with support for adding custom entries).
* **Course Management:** Create and remove courses, set course access passwords, inspect course-wise attendance modals, and enroll students individually or in bulk.
* **Teacher Management:** Register/remove teachers and assign or unassign them to courses.
* **Student Management:** Register/remove students, search the student directory, and inspect individual student attendance report cards with eligibility status (`Eligible`, `Warning`, `Shortage`).
* **Admin Profile:** View and update administrator details.

### 3. Teacher Portal (`/teacher`)
* **Authentication:** Direct Sign In and Self-Signup for instructors.
* **Assigned Courses Dashboard:** View assigned courses, enrolled student counts, and total classes held.
* **Interactive "Present Call" (`/attendance`):** Take attendance student-by-student with real-time progress tracking, ability to pause/resume unfinished sessions, and instant synchronization with student records.
* **Course Reports (`/reports`):** View course-wide attendance rankings (highest to lowest), average attendance stats, and individual student lookups by roll number.

### 4. Student Portal (`/student`)
* **Authentication:** Direct Sign In and Self-Signup using student roll number and password.
* **My Attendance:** Visual overall attendance ring, course-by-course progress bars, status badges (`Good Standing`, `Warning`, `Low Attendance`), and teacher remarks.
* **My Courses & Details:** Inspect individual course attendance breakdowns and instructor comments.
* **Notifications:** Automated alerts for low attendance (below 75%) and teacher comments.
* **My Profile:** Edit personal details and upload/manage a profile photo.

---

## Tech Stack

* **Frontend:** React 18+, Vite, React Router (`react-router-dom`)
* **Styling:** Custom CSS (`dark-theme.css`, `admin.css`, `teacher.css`, `student.css`), FontAwesome, Plus Jakarta Sans & Fraunces fonts
* **State & Persistence:** React Context API (`AppContext.jsx`) with `localStorage` / `sessionStorage` (architected for **Supabase** PostgreSQL integration)

---

## Project Structure

```text
src/
├── context/
│   └── AppContext.jsx          # Centralized state & auth session management
├── lib/
│   └── supabase.js             # Supabase client configuration
├── pages/
│   ├── Landing.jsx             # 14-department & role selector
│   ├── admin/
│   │   ├── AdminSetup.jsx      # Session, term, and section selector
│   │   ├── AdminLayout.jsx     # Admin sidebar & topbar wrapper
│   │   ├── AdminCourses.jsx    # Course CRUD, bulk enrollment & attendance modal
│   │   ├── AdminTeachers.jsx   # Teacher directory & course assignment
│   │   ├── AdminStudents.jsx   # Student directory & roll-based report cards
│   │   └── AdminProfile.jsx    # Admin profile settings
│   ├── teacher/
│   │   ├── TeacherLogin.jsx    # Teacher sign-in & self-signup
│   │   ├── TeacherDashboard.jsx
│   │   ├── TeacherCourseDetails.jsx
│   │   ├── TakeAttendance.jsx  # Step-by-step Present Call & session resume
│   │   └── TeacherReports.jsx  # Course rankings & individual roll search
│   └── student/
│       ├── StudentLogin.jsx    # Student sign-in & self-signup
│       └── StudentDashboard.jsx # Attendance overview, courses, alerts & profile
├── styles/
│   ├── dark-theme.css          # Global Dark Emerald theme & mobile overrides
│   ├── admin.css
│   ├── teacher.css
│   └── student.css
├── App.jsx                     # SPA route definitions
└── main.jsx
