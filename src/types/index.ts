export type UserRole = 'admin' | 'designer' | 'sales';

export interface Profile {
  id: string;
  full_name: string;
  role: UserRole;
  avatar_url: string | null;
  phone: string | null;
  language: string;
  created_at: string;
  updated_at: string;
}

export interface Customer {
  id: string;
  full_name: string;
  email: string | null;
  phone: string | null;
  company: string | null;
  address: string | null;
  city: string | null;
  country: string | null;
  customer_type: 'individual' | 'business';
  notes: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

export type OrderStatus =
  | 'submitted'
  | 'review'
  | 'assigned'
  | 'in_progress'
  | 'approval_pending'
  | 'revision_requested'
  | 'delivered'
  | 'archived'
  | 'cancelled';

export type DesignType =
  | 'logo'
  | 'branding'
  | 'packaging'
  | 'flyer'
  | 'banner'
  | 'social_media'
  | 'business_card'
  | 'brochure'
  | 'poster'
  | 'other';

export type Priority = 'low' | 'medium' | 'high' | 'urgent';
export type PaymentStatus = 'unpaid' | 'partial' | 'paid';
export type OrderSource = 'manual' | 'website' | 'referral' | 'social_media';

export interface Order {
  id: string;
  order_number: string;
  customer_id: string | null;
  status: OrderStatus;
  design_type: DesignType;
  priority: Priority;
  total_amount: number;
  discount: number;
  tax: number;
  payment_status: PaymentStatus;
  deadline: string | null;
  revision_count: number;
  design_notes: string | null;
  reference_files: string[] | null;
  notes: string | null;
  design_file_url: string | null;
  source: OrderSource;
  assigned_to: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
  customers?: Customer;
  profiles?: Profile;
}

export interface DesignRevision {
  id: string;
  order_id: string;
  revision_number: number;
  preview_url: string | null;
  feedback: string | null;
  status: 'pending' | 'submitted' | 'approved' | 'revision_requested';
  submitted_by: string | null;
  reviewed_at: string | null;
  created_at: string;
  updated_at: string;
  profiles?: Profile;
}

export interface Expense {
  id: string;
  title: string;
  amount: number;
  category: string;
  description: string | null;
  expense_date: string;
  receipt_url: string | null;
  created_by: string | null;
  created_at: string;
}

export interface Invoice {
  id: string;
  invoice_number: string;
  order_id: string | null;
  customer_id: string | null;
  amount: number;
  tax: number;
  total: number;
  status: 'draft' | 'sent' | 'paid' | 'overdue' | 'cancelled';
  due_date: string | null;
  paid_at: string | null;
  created_at: string;
}

export interface Notification {
  id: string;
  user_id: string;
  title: string;
  message: string;
  type: 'info' | 'warning' | 'success' | 'error';
  is_read: boolean;
  link: string | null;
  created_at: string;
}

export type TaskLabel = 'red' | 'orange' | 'yellow' | 'green' | 'blue' | 'teal';

export interface BoardColumn {
  id: string;
  title: string;
  position: number;
  color: string;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface BoardTask {
  id: string;
  column_id: string;
  title: string;
  description: string | null;
  position: number;
  priority: Priority;
  label: TaskLabel | null;
  assigned_to: string | null;
  due_date: string | null;
  order_id: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
  profiles?: Profile;
  orders?: Order;
}
