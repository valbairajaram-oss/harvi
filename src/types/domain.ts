export type UserRole = 'super_admin' | 'admin' | 'user';
export type BusinessType = 'LIC' | 'Mutual Fund' | 'Vehicle Insurance';
export type VisitBusinessType = BusinessType | 'General';
export type InteractionType = 'In-Person Visit' | 'Phone Call' | 'WhatsApp' | 'Note';
export type ReminderType = 'Call' | 'Follow-Up' | 'Remember';
export type PortfolioFrequency = 'monthly' | 'quarterly' | 'half_yearly' | 'yearly' | 'one_time';
export type PolicyStatus =
  | 'paid'
  | 'due_soon'
  | 'in_grace'
  | 'overdue'
  | 'lapsed'
  | 'matured'
  | 'closed';
export type DocumentType =
  | 'PAN Card'
  | 'Aadhaar Card'
  | 'Photo'
  | 'Policy Copy'
  | 'KYC / Cheque'
  | 'RC / Vehicle'
  | 'Other';

export interface UserPermissions {
  can_view_all_customers?: boolean;
  can_export?: boolean;
  can_delete?: boolean;
  can_edit_settings?: boolean;
}

export interface AuthUser {
  id: string;
  name: string;
  login_id: string;
  role: UserRole;
  permissions: UserPermissions;
  is_active?: boolean;
  customer_count?: number;
  created_at?: string;
}

export interface AppSettings {
  id: string;
  call_reminder_advance_days: number;
  birthday_advance_days: number;
  due_alert_days_lic: number;
  due_alert_days_sip: number;
  default_language: 'gu' | 'en';
  alarm_tone: string;
  public_contact_name?: string;
  public_whatsapp_phone?: string;
  public_whatsapp_phone_2?: string;
  public_website_label?: string;
  office_address?: string;
  office_map_url?: string;
  show_web_app_category?: boolean;
}

export interface Customer {
  id: string;
  owner_user_id: string;
  owner_name?: string;
  name: string;
  mobile: string;
  alternate_mobile?: string | null;
  village?: string | null;
  address?: string | null;
  birth_date?: string | null;
  anniversary_date?: string | null;
  pan_number?: string | null;
  aadhaar_number?: string | null;
  business_tags: string[];
  notes?: string | null;
  last_visited_at?: string | null;
  total_portfolios?: number;
  overdue_count?: number;
  due_soon_count?: number;
  created_at?: string;
  updated_at?: string;
}

export interface Visit {
  id: string;
  customer_id: string;
  created_by_user_id: string;
  created_by_name?: string;
  customer_name?: string;
  customer_mobile?: string;
  customer_village?: string;
  business_type: VisitBusinessType;
  interaction_type: InteractionType;
  visited_at: string;
  discussion_notes: string;
  reminder_at?: string | null;
  reminder_type?: ReminderType | null;
  followup_note?: string | null;
  followup_status: 'pending' | 'completed' | 'rescheduled';
  alarm_status: 'pending' | 'confirmed' | 'snoozed';
  alarm_confirmed_at?: string | null;
}

export interface InstallmentItem {
  dueDate: string;
  label: string;
  amount: number;
}

export interface PortfolioMeta {
  term?: number;
  ppt?: number;
  grace_days?: number;
  insurer?: string;
  cover_type?: 'Comprehensive' | 'Third Party' | 'OD';
  vehicle_type?: 'Two Wheeler' | 'Car' | 'Commercial';
  ncb?: string;
  investment_type?: 'SIP' | 'Lumpsum' | 'STP' | 'SWP';
  kyc_status?: 'Validated' | 'Pending';
  nominee_updated?: boolean;
}

export interface Portfolio {
  id: string;
  customer_id: string;
  holder_name?: string | null;
  customer_name?: string;
  customer_mobile?: string;
  customer_village?: string;
  business_type: BusinessType;
  reference_number: string;
  plan_or_fund_name?: string | null;
  amount: number | string;
  sum_assured?: number | string | null;
  nominee_name?: string | null;
  frequency: PortfolioFrequency;
  start_date?: string | null;
  paid_upto_date?: string | null;
  due_date: string;
  expiry_date?: string | null;
  is_sip_topup_eligible: boolean | number;
  meta_details?: PortfolioMeta | null;
  status: PolicyStatus | 'active';
  computed_status?: PolicyStatus;
  pendingInstallments?: InstallmentItem[];
  upcomingInstallments?: InstallmentItem[];
  pendingCount?: number;
  pendingTotalAmount?: number;
  last_paid_date?: string | null;
}

export interface PaymentLog {
  id: string;
  portfolio_id: string;
  paid_date: string;
  amount: number | string;
  remarks?: string | null;
}

export interface CustomerDocument {
  id: string;
  customer_id: string;
  uploaded_by_name?: string;
  document_type: DocumentType;
  document_title: string;
  document_number?: string | null;
  file_name: string;
  file_type: string;
  file_size: number;
  notes?: string | null;
  uploaded_at: string;
}

export interface MessageTemplate {
  id: string;
  business_type: BusinessType | 'Birthday' | 'Anniversary';
  language: 'gu' | 'en';
  title: string;
  body_template: string;
  payment_steps?: string | null;
}

export interface CelebrationItem {
  id: string;
  name: string;
  mobile: string;
  village?: string | null;
  birth_date?: string | null;
  anniversary_date?: string | null;
  birth_mmdd?: string | null;
  anniversary_mmdd?: string | null;
}

export interface DashboardData {
  advanceDays: number;
  todayReminders: Visit[];
  advanceReminders: Visit[];
  dueAlarms: Visit[];
  celebrations: CelebrationItem[];
}

export interface BulkImportResult {
  totalRows: number;
  createdCustomers: number;
  matchedCustomers: number;
  createdPortfolios: number;
  skippedRows: number;
}

export interface LedgerEntry {
  id: string;
  entry_type: 'income' | 'expense';
  category: string;
  title: string;
  amount: number | string;
  payment_mode: 'Cash' | 'UPI' | 'Bank';
  entry_date: string;
  notes?: string | null;
}

export interface LedgerSummary {
  totalIncome: number;
  totalExpense: number;
  netBalance: number;
  byCategory: { category: string; income: number; expense: number }[];
}

export interface FarmSeasonSummary {
  totalIncome: number;
  totalExpense: number;
  netProfit: number;
  bhagiyaShareAmount: number;
  bhagiyaPaidExpense: number;
  totalUpad: number;
  finalBalancePayableToBhagiya: number;
}

export interface FarmSeason {
  id: string;
  season_name: string;
  farm_name: string;
  crop_name?: string | null;
  bhagiya_name: string;
  bhagiya_mobile?: string | null;
  bhagiya_share_percent: number;
  status: 'active' | 'settled';
  notes?: string | null;
  summary?: FarmSeasonSummary;
}

export interface FarmEntry {
  id: string;
  season_id: string;
  entry_type: 'expense' | 'income' | 'upad';
  category: string;
  paid_by: 'owner' | 'bhagiya' | 'shared';
  quantity_note?: string | null;
  amount: number | string;
  entry_date: string;
  notes?: string | null;
}

export interface RelativeItem {
  id: string;
  name: string;
  mobile?: string | null;
  relation: string;
  village?: string | null;
  address?: string | null;
  family_members_count: number;
  invite_mode: string;
  group_tag: string;
  is_invited: boolean;
  notes?: string | null;
}

export interface RelativesTotals {
  totalFamilies: number;
  totalPersons: number;
  invitedCount: number;
  pendingCount: number;
}
