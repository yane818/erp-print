/*
  # Create Board Tasks Table (Trello-like Task Management)

  1. New Tables
    - `board_columns`
      - `id` (uuid, primary key)
      - `title` (text) - Column name (e.g., To Do, In Progress)
      - `position` (integer) - Column order on the board
      - `color` (text) - Column header accent color
      - `created_by` (uuid, FK to auth.users)
      - `created_at` (timestamptz)
      - `updated_at` (timestamptz)

    - `board_tasks`
      - `id` (uuid, primary key)
      - `column_id` (uuid, FK to board_columns)
      - `title` (text) - Task title
      - `description` (text) - Task description
      - `position` (integer) - Task order within column
      - `priority` (text) - low, medium, high, urgent
      - `label` (text) - Color label for visual categorization
      - `assigned_to` (uuid, FK to profiles)
      - `due_date` (timestamptz) - Optional deadline
      - `order_id` (uuid, FK to orders) - Optional link to an order
      - `created_by` (uuid, FK to auth.users)
      - `created_at` (timestamptz)
      - `updated_at` (timestamptz)

  2. Security
    - Enable RLS on both tables
    - Authenticated users can read all columns and tasks
    - Only task creators or admins can update/delete tasks
    - Only admins can manage columns

  3. Default Data
    - Seed 4 default columns: To Do, In Progress, Review, Done
*/

-- Board Columns table
CREATE TABLE IF NOT EXISTS board_columns (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  position integer NOT NULL DEFAULT 0,
  color text NOT NULL DEFAULT '#0d9488',
  created_by uuid REFERENCES auth.users(id),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE board_columns ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated users can view board columns"
  ON board_columns FOR SELECT
  TO authenticated
  USING (auth.uid() IS NOT NULL);

CREATE POLICY "Admins can insert board columns"
  ON board_columns FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role = 'admin'
    )
  );

CREATE POLICY "Admins can update board columns"
  ON board_columns FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role = 'admin'
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role = 'admin'
    )
  );

CREATE POLICY "Admins can delete board columns"
  ON board_columns FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role = 'admin'
    )
  );

-- Board Tasks table
CREATE TABLE IF NOT EXISTS board_tasks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  column_id uuid NOT NULL REFERENCES board_columns(id) ON DELETE CASCADE,
  title text NOT NULL,
  description text DEFAULT '',
  position integer NOT NULL DEFAULT 0,
  priority text NOT NULL DEFAULT 'medium' CHECK (priority IN ('low', 'medium', 'high', 'urgent')),
  label text DEFAULT NULL CHECK (label IS NULL OR label IN ('red', 'orange', 'yellow', 'green', 'blue', 'teal')),
  assigned_to uuid REFERENCES profiles(id),
  due_date timestamptz DEFAULT NULL,
  order_id uuid REFERENCES orders(id),
  created_by uuid REFERENCES auth.users(id),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE board_tasks ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated users can view board tasks"
  ON board_tasks FOR SELECT
  TO authenticated
  USING (auth.uid() IS NOT NULL);

CREATE POLICY "Authenticated users can create board tasks"
  ON board_tasks FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() IS NOT NULL);

CREATE POLICY "Task creators and admins can update tasks"
  ON board_tasks FOR UPDATE
  TO authenticated
  USING (
    created_by = auth.uid()
    OR assigned_to = auth.uid()
    OR EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role = 'admin'
    )
  )
  WITH CHECK (
    created_by = auth.uid()
    OR assigned_to = auth.uid()
    OR EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role = 'admin'
    )
  );

CREATE POLICY "Task creators and admins can delete tasks"
  ON board_tasks FOR DELETE
  TO authenticated
  USING (
    created_by = auth.uid()
    OR EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role = 'admin'
    )
  );

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_board_tasks_column_id ON board_tasks(column_id);
CREATE INDEX IF NOT EXISTS idx_board_tasks_assigned_to ON board_tasks(assigned_to);
CREATE INDEX IF NOT EXISTS idx_board_tasks_position ON board_tasks(column_id, position);
CREATE INDEX IF NOT EXISTS idx_board_columns_position ON board_columns(position);

-- Seed default columns
INSERT INTO board_columns (title, position, color)
VALUES
  ('To Do', 0, '#64748b'),
  ('In Progress', 1, '#0ea5e9'),
  ('Review', 2, '#f59e0b'),
  ('Done', 3, '#10b981')
ON CONFLICT DO NOTHING;
