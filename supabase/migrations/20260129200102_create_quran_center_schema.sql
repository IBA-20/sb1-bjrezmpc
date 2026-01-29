/*
  # Quran Memorization Center Database Schema

  ## Overview
  This migration creates the complete database structure for managing Quran memorization halaqas.
  Teachers can track students, attendance, evaluations, and memorization progress.

  ## New Tables

  ### 1. `teachers`
  - `id` (uuid, primary key) - Links to auth.users
  - `full_name` (text) - Teacher's full name in Arabic
  - `halaqa_name` (text) - Name of the halaqa/study circle
  - `created_at` (timestamptz) - Record creation timestamp

  ### 2. `students`
  - `id` (uuid, primary key) - Student identifier
  - `teacher_id` (uuid, foreign key) - Reference to teachers table
  - `full_name` (text) - Student's full name in Arabic
  - `age` (integer) - Student's age
  - `parent_phone` (text) - Parent contact number
  - `enrollment_date` (date) - Date student joined
  - `is_active` (boolean) - Whether student is currently active
  - `created_at` (timestamptz) - Record creation timestamp

  ### 3. `attendance`
  - `id` (uuid, primary key) - Attendance record identifier
  - `student_id` (uuid, foreign key) - Reference to students table
  - `teacher_id` (uuid, foreign key) - Reference to teachers table
  - `attendance_date` (date) - Date of attendance
  - `status` (text) - Status: 'present', 'absent_excused', 'absent_unexcused'
  - `excuse_note` (text, optional) - Notes for absences
  - `created_at` (timestamptz) - Record creation timestamp

  ### 4. `evaluations`
  - `id` (uuid, primary key) - Evaluation record identifier
  - `student_id` (uuid, foreign key) - Reference to students table
  - `teacher_id` (uuid, foreign key) - Reference to teachers table
  - `evaluation_date` (date) - Date of evaluation
  - `surah_name` (text) - Name of the surah being evaluated
  - `memorization_status` (text) - Status: 'completed', 'under_review'
  - `performance_rating` (text) - Rating: 'excellent', 'good', 'needs_improvement'
  - `notes` (text, optional) - Additional notes
  - `created_at` (timestamptz) - Record creation timestamp

  ### 5. `surah_progress`
  - `id` (uuid, primary key) - Progress record identifier
  - `student_id` (uuid, foreign key) - Reference to students table
  - `teacher_id` (uuid, foreign key) - Reference to teachers table
  - `surah_name` (text) - Name of completed surah
  - `surah_number` (integer) - Surah number (1-114)
  - `completion_date` (date) - Date surah was completed
  - `created_at` (timestamptz) - Record creation timestamp

  ## Security

  ### Row Level Security (RLS)
  All tables have RLS enabled with restrictive policies.

  ### Access Policies
  - Teachers can only access their own data and their students' data
  - All operations require authentication
  - Policies check teacher_id for data ownership

  ## Important Notes
  1. All tables use UUID primary keys with automatic generation
  2. Foreign key constraints ensure data integrity
  3. Indexes on foreign keys optimize query performance
  4. Default values set for timestamps and boolean fields
  5. Attendance has unique constraint on student_id + attendance_date
  6. Surah progress has unique constraint on student_id + surah_number
*/

-- Create teachers table
CREATE TABLE IF NOT EXISTS teachers (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name text NOT NULL,
  halaqa_name text NOT NULL,
  created_at timestamptz DEFAULT now()
);

-- Create students table
CREATE TABLE IF NOT EXISTS students (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  teacher_id uuid NOT NULL REFERENCES teachers(id) ON DELETE CASCADE,
  full_name text NOT NULL,
  age integer,
  parent_phone text,
  enrollment_date date DEFAULT CURRENT_DATE,
  is_active boolean DEFAULT true,
  created_at timestamptz DEFAULT now()
);

-- Create attendance table
CREATE TABLE IF NOT EXISTS attendance (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id uuid NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  teacher_id uuid NOT NULL REFERENCES teachers(id) ON DELETE CASCADE,
  attendance_date date NOT NULL DEFAULT CURRENT_DATE,
  status text NOT NULL CHECK (status IN ('present', 'absent_excused', 'absent_unexcused')),
  excuse_note text,
  created_at timestamptz DEFAULT now(),
  UNIQUE(student_id, attendance_date)
);

-- Create evaluations table
CREATE TABLE IF NOT EXISTS evaluations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id uuid NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  teacher_id uuid NOT NULL REFERENCES teachers(id) ON DELETE CASCADE,
  evaluation_date date NOT NULL DEFAULT CURRENT_DATE,
  surah_name text NOT NULL,
  memorization_status text NOT NULL CHECK (memorization_status IN ('completed', 'under_review')),
  performance_rating text NOT NULL CHECK (performance_rating IN ('excellent', 'good', 'needs_improvement')),
  notes text,
  created_at timestamptz DEFAULT now()
);

-- Create surah_progress table
CREATE TABLE IF NOT EXISTS surah_progress (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id uuid NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  teacher_id uuid NOT NULL REFERENCES teachers(id) ON DELETE CASCADE,
  surah_name text NOT NULL,
  surah_number integer NOT NULL CHECK (surah_number >= 1 AND surah_number <= 114),
  completion_date date DEFAULT CURRENT_DATE,
  created_at timestamptz DEFAULT now(),
  UNIQUE(student_id, surah_number)
);

-- Create indexes for better query performance
CREATE INDEX IF NOT EXISTS idx_students_teacher_id ON students(teacher_id);
CREATE INDEX IF NOT EXISTS idx_attendance_student_id ON attendance(student_id);
CREATE INDEX IF NOT EXISTS idx_attendance_teacher_id ON attendance(teacher_id);
CREATE INDEX IF NOT EXISTS idx_attendance_date ON attendance(attendance_date);
CREATE INDEX IF NOT EXISTS idx_evaluations_student_id ON evaluations(student_id);
CREATE INDEX IF NOT EXISTS idx_evaluations_teacher_id ON evaluations(teacher_id);
CREATE INDEX IF NOT EXISTS idx_surah_progress_student_id ON surah_progress(student_id);
CREATE INDEX IF NOT EXISTS idx_surah_progress_teacher_id ON surah_progress(teacher_id);

-- Enable Row Level Security
ALTER TABLE teachers ENABLE ROW LEVEL SECURITY;
ALTER TABLE students ENABLE ROW LEVEL SECURITY;
ALTER TABLE attendance ENABLE ROW LEVEL SECURITY;
ALTER TABLE evaluations ENABLE ROW LEVEL SECURITY;
ALTER TABLE surah_progress ENABLE ROW LEVEL SECURITY;

-- RLS Policies for teachers table
CREATE POLICY "Teachers can view own profile"
  ON teachers FOR SELECT
  TO authenticated
  USING (auth.uid() = id);

CREATE POLICY "Teachers can update own profile"
  ON teachers FOR UPDATE
  TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

CREATE POLICY "Teachers can insert own profile"
  ON teachers FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = id);

-- RLS Policies for students table
CREATE POLICY "Teachers can view own students"
  ON students FOR SELECT
  TO authenticated
  USING (teacher_id = auth.uid());

CREATE POLICY "Teachers can insert own students"
  ON students FOR INSERT
  TO authenticated
  WITH CHECK (teacher_id = auth.uid());

CREATE POLICY "Teachers can update own students"
  ON students FOR UPDATE
  TO authenticated
  USING (teacher_id = auth.uid())
  WITH CHECK (teacher_id = auth.uid());

CREATE POLICY "Teachers can delete own students"
  ON students FOR DELETE
  TO authenticated
  USING (teacher_id = auth.uid());

-- RLS Policies for attendance table
CREATE POLICY "Teachers can view own attendance records"
  ON attendance FOR SELECT
  TO authenticated
  USING (teacher_id = auth.uid());

CREATE POLICY "Teachers can insert own attendance records"
  ON attendance FOR INSERT
  TO authenticated
  WITH CHECK (teacher_id = auth.uid());

CREATE POLICY "Teachers can update own attendance records"
  ON attendance FOR UPDATE
  TO authenticated
  USING (teacher_id = auth.uid())
  WITH CHECK (teacher_id = auth.uid());

CREATE POLICY "Teachers can delete own attendance records"
  ON attendance FOR DELETE
  TO authenticated
  USING (teacher_id = auth.uid());

-- RLS Policies for evaluations table
CREATE POLICY "Teachers can view own evaluations"
  ON evaluations FOR SELECT
  TO authenticated
  USING (teacher_id = auth.uid());

CREATE POLICY "Teachers can insert own evaluations"
  ON evaluations FOR INSERT
  TO authenticated
  WITH CHECK (teacher_id = auth.uid());

CREATE POLICY "Teachers can update own evaluations"
  ON evaluations FOR UPDATE
  TO authenticated
  USING (teacher_id = auth.uid())
  WITH CHECK (teacher_id = auth.uid());

CREATE POLICY "Teachers can delete own evaluations"
  ON evaluations FOR DELETE
  TO authenticated
  USING (teacher_id = auth.uid());

-- RLS Policies for surah_progress table
CREATE POLICY "Teachers can view own surah progress"
  ON surah_progress FOR SELECT
  TO authenticated
  USING (teacher_id = auth.uid());

CREATE POLICY "Teachers can insert own surah progress"
  ON surah_progress FOR INSERT
  TO authenticated
  WITH CHECK (teacher_id = auth.uid());

CREATE POLICY "Teachers can update own surah progress"
  ON surah_progress FOR UPDATE
  TO authenticated
  USING (teacher_id = auth.uid())
  WITH CHECK (teacher_id = auth.uid());

CREATE POLICY "Teachers can delete own surah progress"
  ON surah_progress FOR DELETE
  TO authenticated
  USING (teacher_id = auth.uid());