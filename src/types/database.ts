export type GlobalUserRole = "SUPER_ADMIN" | "TEAM_MEMBER" | "CLIENT_USER";
export type ProductStatus = "ACTIVE" | "BETA" | "IN_DEVELOPMENT" | "ARCHIVED";
export type BillingCycle = "MONTHLY" | "ANNUAL" | "ONE_TIME";
export type SubscriptionStatus =
  | "TRIAL"
  | "ACTIVE"
  | "PAST_DUE"
  | "SUSPENDED"
  | "CANCELLED";
export type LeadStatus = "NEW" | "CONTACTED" | "PROPOSAL_SENT" | "WON" | "LOST";
export type SdrAgent =
  | "SARA_REDESIGN_PE"
  | "SILVIA_NEW_PE"
  | "SOL_LATAM"
  | "DIRECT";

export interface Profile {
  user_id: string;
  email: string;
  full_name: string | null;
  phone: string | null;
  global_role: GlobalUserRole;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface Product {
  id: string;
  code: string;
  slug: string;
  name: string;
  tagline: string | null;
  description: string | null;
  schema_name: string | null;
  status: ProductStatus;
  tech_stack: string[];
  demo_url: string | null;
  app_url: string | null;
  thumbnail_url: string | null;
  gallery_urls: string[];
  brand_color: string | null;
  resend_from_name: string | null;
  resend_from_email: string | null;
  is_published: boolean;
  sort_order: number;
  created_at: string;
  updated_at: string;
}

export interface Plan {
  id: string;
  product_id: string;
  code: string;
  name: string;
  price: number;
  currency: "PEN" | "USD";
  billing_cycle: BillingCycle;
  features: string[];
  is_featured: boolean;
  is_active: boolean;
  sort_order: number;
  created_at: string;
}

export interface UserProductAccess {
  id: string;
  user_id: string;
  product_code: string;
  role_in_product: string;
  is_active: boolean;
  granted_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface Tenant {
  id: string;
  product_code: string;
  external_tenant_id: string | null;
  slug: string;
  business_name: string;
  owner_user_id: string | null;
  city: string | null;
  phone: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface Subscription {
  id: string;
  tenant_id: string;
  product_code: string;
  plan_id: string | null;
  status: SubscriptionStatus;
  monthly_amount: number;
  currency: "PEN" | "USD";
  trial_ends_at: string | null;
  current_period_start: string;
  current_period_end: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface BillingPayment {
  id: string;
  subscription_id: string;
  tenant_id: string;
  amount: number;
  currency: "PEN" | "USD";
  payment_method: "YAPE" | "PLIN" | "TRANSFERENCIA" | "EFECTIVO";
  operation_code: string | null;
  receipt_url: string | null;
  paid_at: string;
  recorded_by: string | null;
  notes: string | null;
  created_at: string;
}

export interface CompanySettings {
  id: number;
  company_name: string;
  mission: string | null;
  vision: string | null;
  purpose: string | null;
  values_json: { title: string; description: string }[];
  whatsapp_phone: string | null;
  primary_color: string | null;
  logo_url: string | null;
  social_links: Record<string, string>;
  seo_title: string | null;
  seo_description: string | null;
  maintenance_mode: boolean;
  updated_at: string;
}

export interface TeamMember {
  id: string;
  name: string;
  role: string;
  area: string;
  description: string | null;
  avatar_url: string | null;
  sort_order: number;
  is_active: boolean;
  created_at: string;
}

export interface Lead {
  id: string;
  full_name: string;
  business_name: string | null;
  city: string | null;
  phone: string | null;
  email: string | null;
  source_channel: string | null;
  product_interest: string | null;
  estimated_value: number;
  currency: "PEN" | "USD";
  status: LeadStatus;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface SdrPipelineItem {
  id: string;
  sdr_agent: SdrAgent;
  segment: string | null;
  business_name: string;
  city: string | null;
  country: string;
  current_website: string | null;
  detected_pain: string | null;
  proposal_summary: string | null;
  estimated_value: number;
  currency: "PEN" | "USD";
  status: LeadStatus;
  notes: string | null;
  created_at: string;
  updated_at: string;
}
