/*
  # DesignFlow ERP - Graphic Design Shop Schema

  Transforms PrintFlow into a graphic design shop ERP.

  1. Modified Tables
    - `profiles` - Roles: admin, designer, sales
    - `orders` - Design workflow with new statuses and fields

  2. New Tables
    - `design_revisions` - Tracks design previews and client approval

  3. Security
    - RLS on all new/modified tables
    - Staff read, admin delete
*/

-- ============================================
-- STEP 1: DROP OLD CONSTRAINTS FIRST
-- ============================================
ALTER TABLE orders DROP CONSTRAINT IF EXISTS orders_status_check;
ALTER TABLE orders DROP CONSTRAINT IF EXISTS orders_source_check;
ALTER TABLE profiles DROP CONSTRAINT IF EXISTS profiles_role_check;

-- ============================================
-- STEP 2: MIGRATE DATA
-- ============================================
UPDATE profiles SET role = 'sales' WHERE role = 'sales_staff';
UPDATE profiles SET role = 'admin' WHERE role = 'production_manager';

UPDATE orders SET status = 'submitted' WHERE status = 'new';
UPDATE orders SET status = 'in_progress' WHERE status IN ('in_design', 'in_production');
UPDATE orders SET status = 'delivered' WHERE status IN ('printed', 'shipped', 'completed');

UPDATE orders SET source = 'manual' WHERE source NOT IN ('manual', 'website', 'referral', 'social_media');

-- ============================================
-- STEP 3: ADD NEW CONSTRAINTS
-- ============================================
ALTER TABLE profiles ADD CONSTRAINT profiles_role_check
  CHECK (role IN ('admin', 'designer', 'sales'));

ALTER TABLE orders ADD CONSTRAINT orders_status_check
  CHECK (status IN ('submitted', 'review', 'assigned', 'in_progress', 'approval_pending', 'revision_requested', 'delivered', 'archived', 'cancelled'));

ALTER TABLE orders ADD CONSTRAINT orders_source_check
  CHECK (source IN ('manual', 'website', 'referral', 'social_media'));

-- ============================================
-- STEP 4: ADD NEW ORDER COLUMNS
-- ============================================
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'orders' AND column_name = 'design_type'
  ) THEN
    ALTER TABLE orders ADD COLUMN design_type text NOT NULL DEFAULT 'logo';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'orders' AND column_name = 'priority'
  ) THEN
    ALTER TABLE orders ADD COLUMN priority text NOT NULL DEFAULT 'medium';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'orders' AND column_name = 'deadline'
  ) THEN
    ALTER TABLE orders ADD COLUMN deadline timestamptz;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'orders' AND column_name = 'payment_status'
  ) THEN
    ALTER TABLE orders ADD COLUMN payment_status text NOT NULL DEFAULT 'unpaid';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'orders' AND column_name = 'revision_count'
  ) THEN
    ALTER TABLE orders ADD COLUMN revision_count integer NOT NULL DEFAULT 0;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'orders' AND column_name = 'design_notes'
  ) THEN
    ALTER TABLE orders ADD COLUMN design_notes text;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'orders' AND column_name = 'reference_files'
  ) THEN
    ALTER TABLE orders ADD COLUMN reference_files text[];
  END IF;
END $$;

ALTER TABLE orders DROP CONSTRAINT IF EXISTS orders_design_type_check;
ALTER TABLE orders ADD CONSTRAINT orders_design_type_check
  CHECK (design_type IN ('logo', 'branding', 'packaging', 'flyer', 'banner', 'social_media', 'business_card', 'brochure', 'poster', 'other'));

ALTER TABLE orders DROP CONSTRAINT IF EXISTS orders_priority_check;
ALTER TABLE orders ADD CONSTRAINT orders_priority_check
  CHECK (priority IN ('low', 'medium', 'high', 'urgent'));

ALTER TABLE orders DROP CONSTRAINT IF EXISTS orders_payment_status_check;
ALTER TABLE orders ADD CONSTRAINT orders_payment_status_check
  CHECK (payment_status IN ('unpaid', 'partial', 'paid'));

-- ============================================
-- STEP 5: CREATE DESIGN REVISIONS TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS design_revisions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  revision_number integer NOT NULL DEFAULT 1,
  preview_url text,
  feedback text,
  status text NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'submitted', 'approved', 'revision_requested')),
  submitted_by uuid REFERENCES profiles(id),
  reviewed_at timestamptz,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE design_revisions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Staff can view design revisions"
  ON design_revisions FOR SELECT
  TO authenticated
  USING (EXISTS (SELECT 1 FROM profiles WHERE profiles.id = auth.uid()));

CREATE POLICY "Staff can create design revisions"
  ON design_revisions FOR INSERT
  TO authenticated
  WITH CHECK (EXISTS (SELECT 1 FROM profiles WHERE profiles.id = auth.uid()));

CREATE POLICY "Staff can update design revisions"
  ON design_revisions FOR UPDATE
  TO authenticated
  USING (EXISTS (SELECT 1 FROM profiles WHERE profiles.id = auth.uid()))
  WITH CHECK (EXISTS (SELECT 1 FROM profiles WHERE profiles.id = auth.uid()));

CREATE POLICY "Admin can delete design revisions"
  ON design_revisions FOR DELETE
  TO authenticated
  USING (EXISTS (SELECT 1 FROM profiles WHERE profiles.id = auth.uid() AND profiles.role = 'admin'));

-- ============================================
-- STEP 6: UPDATE HANDLE_NEW_USER FUNCTION
-- ============================================
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER SET search_path = ''
AS $$
DECLARE
  profile_count integer;
BEGIN
  SELECT COUNT(*) INTO profile_count FROM public.profiles;

  INSERT INTO public.profiles (id, full_name, role)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'full_name', ''),
    CASE
      WHEN profile_count = 0 THEN 'admin'
      ELSE COALESCE(NEW.raw_user_meta_data->>'role', 'sales')
    END
  );
  RETURN NEW;
END;
$$;

-- ============================================
-- STEP 7: NEW INDEXES
-- ============================================
CREATE INDEX IF NOT EXISTS idx_orders_design_type ON orders(design_type);
CREATE INDEX IF NOT EXISTS idx_orders_priority ON orders(priority);
CREATE INDEX IF NOT EXISTS idx_orders_deadline ON orders(deadline);
CREATE INDEX IF NOT EXISTS idx_orders_payment_status ON orders(payment_status);
CREATE INDEX IF NOT EXISTS idx_orders_assigned ON orders(assigned_to);

CREATE INDEX IF NOT EXISTS idx_design_revisions_order ON design_revisions(order_id);
CREATE INDEX IF NOT EXISTS idx_design_revisions_number ON design_revisions(revision_number);
CREATE INDEX IF NOT EXISTS idx_design_revisions_status ON design_revisions(status);
