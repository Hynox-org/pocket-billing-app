export type UserRole = 'vendor' | 'admin' | 'waiter' | 'chef';
export type AccountStatus = 'Trial' | 'Active' | 'Inactive';
export type PaymentMethod = 'Cash' | 'Card' | 'UPI / QR' | 'Pay Later';
export type PaymentStatus = 'Paid' | 'Pending';
export type MonthlyPaymentStatus = 'Pending' | 'Received' | 'Failed' | 'Waived';
export type TicketStatus = 'Open' | 'In progress' | 'Resolved';
export type KitchenStatus = 'New' | 'Preparing' | 'Ready' | 'Delivered';

export interface VoicePreferences {
  language: 'en-IN' | 'ta-IN' | 'en-US';
  style: 'natural' | 'clear' | 'bright';
  speed: number;
  voiceURI: string;
}

export interface StoreProfile {
  name: string;
  type: string;
  branch: string;
  cashier: string;
  terminal: string;
  address: string;
  city: string;
  state: string;
  stateCode: string;
  postal: string;
  country: string;
  countryCode?: string;
  currency: string;
  whatsapp: string;
  gstin: string;
  taxLabel: string;
  taxRate: number;
  taxMode: 'inclusive' | 'exclusive';
  taxEnabled: boolean;
  showGST: boolean;
  reviewURL: string;
  showReview: boolean;
  vendorLink: string;
  showVendorLink: boolean;
  upiId: string;
  upiMobile: string;
  upiPayee: string;
  upiQRImage: string;
  defaultOrderType?: string;
  printWidth?: 'a4' | '80' | '58';
  [key: string]: unknown;
}

export interface Product {
  id: string;
  name: string;
  category: string;
  price: number;
  sku?: string;
  description?: string;
  icon?: string;
  available: boolean;
  tracking: boolean;
  stock: number;
  minOrderQty?: number;
  unit?: string;
  details?: Record<string, string>;
  [key: string]: unknown;
}

export interface OrderItem {
  id: string;
  name: string;
  category?: string;
  price: number;
  qty: number;
  unit?: string;
  sessionId?: string;
  sessionMinutes?: number;
  playerId?: string;
  groupSession?: boolean;
  lastStaff?: string;
  lastStaffId?: string;
}

export interface OrderReward {
  ruleId: string;
  label: string;
  discountPaise: number;
  minutesUsed?: number;
}

export interface GroupPlayer {
  id: string;
  name: string;
  phone: string;
}

export interface Order {
  id: string;
  createdAt: string;
  items: OrderItem[];
  subtotal: number;
  discount: number;
  taxable: number;
  tax: number;
  total: number;
  qty?: number;
  rate: number;
  taxMode?: 'inclusive' | 'exclusive';
  orderType?: string;
  groupPlayers?: GroupPlayer[];
  reference?: string;
  customer: string;
  phone: string;
  method: PaymentMethod;
  status: PaymentStatus;
  profile: Partial<StoreProfile>;
  reward?: OrderReward;
  tableId?: string;
  staffHandlers?: string[];
  preparedBy?: string;
  preparedById?: string;
  paidBy?: string;
  paidById?: string;
  demo?: boolean;
  [key: string]: unknown;
}

export interface TableRecord {
  id: string;
  name: string;
  items: OrderItem[];
  cycleId?: string | null;
  kitchenSent?: Record<string, number>;
  lastStaff?: string | null;
  lastStaffId?: string | null;
  staffHandlers?: string[];
}

export interface KitchenTicket {
  id: string;
  tableId: string;
  cycleId?: string;
  tableName: string;
  items: Array<{
    id: string;
    name: string;
    qty: number;
    lastStaff?: string;
    note?: string;
    modifiers?: string[];
  }>;
  allergies?: string;
  status: KitchenStatus;
  staff?: string;
  staffHandlers?: string[];
  createdAt: string;
  updatedAt?: string;
  updatedBy?: string;
}

export interface SupportReply {
  id: string;
  text: string;
  date: string;
}

export interface SupportTicket {
  id: string;
  subject: string;
  issue: string;
  createdAt: string;
  status: TicketStatus;
  replies: SupportReply[];
}

export interface AuditEntry {
  date: string;
  action: string;
  detail: string;
}

export interface RewardRule {
  id: string;
  name: string;
  trigger: 'purchases' | 'streak' | 'minutes';
  threshold: number;
  kind: 'percent' | 'credit' | 'item' | 'minutes';
  value: number;
  productId?: string;
  enabled: boolean;
}

export interface GameSession {
  id: string;
  pc: string;
  name: string;
  customer: string;
  phone: string;
  players?: Array<GroupPlayer & { phoneCountry?: string }>;
  group?: boolean;
  start: number;
  end: number | null;
  rate: number;
  minutes?: number;
  cost?: number;
  totalCost?: number;
  invoiceIds?: string[];
}

export interface WorkspaceData {
  profile: StoreProfile;
  products: Product[];
  categories: string[];
  orders: Order[];
  audit: AuditEntry[];
  counter: number;
  sessions: GameSession[];
  tables: TableRecord[];
  kitchenTickets: KitchenTicket[];
  categoryFeatures: Record<string, unknown>;
  rewards: RewardRule[];
  supportTickets: SupportTicket[];
  voicePrefs: VoicePreferences;
  [key: string]: unknown;
}

export interface MonthlyAdminEntry {
  fee: number | null;
  paymentStatus: MonthlyPaymentStatus;
  reason: string;
  costs: number | null;
  categoryAtIssue?: string;
  currencyAtIssue?: string | null;
  countryAtIssue?: string;
}

export interface MarketOverride {
  currency: string;
  fee: number | null;
  trialDays?: number;
  enabled?: boolean;
}

export interface CategoryPlan {
  name: string;
  fee: number | null;
  enabled: boolean;
  trialDays: number;
  note: string;
  updatedAt?: string;
  markets?: Record<string, MarketOverride>;
  regions?: Record<string, MarketOverride>;
}

export interface SubscriptionQuote {
  base: number | null;
  seatFee: number;
  staffCount: number;
  chefCount: number;
  seats: number;
  addOns: number;
  subtotal: number | null;
  tax: number | null;
  total: number | null;
  currency: string | null;
  taxLabel: string;
}

export interface VendorRecord {
  id: string;
  name: string;
  type: string;
  createdAt: string;
  country: string;
  referralAffiliateId?: string | null;
  referralCode?: string | null;
  trialEnd: number;
  archived: boolean;
  accountStatus: AccountStatus;
  monthlyAdmin: Record<string, MonthlyAdminEntry>;
  data: WorkspaceData;
  revision: number;
  staffCount?: number;
  chefCount?: number;
  newOwnerMobile?: string;
  newOwnerName?: string;
  newOwnerPassword?: string;
  phoneCountry?: string;
}

export interface PublicCategory {
  name: string;
  enabled: boolean;
  fee: number | null;
  trialDays: number;
  currency: string | null;
  country: string;
  marketConfigured: boolean;
  pricingScope?: string | null;
  quote?: SubscriptionQuote;
}

export interface EnquiryRecord {
  id: string;
  name: string;
  business_name: string;
  mobile: string;
  business_type: string;
  email: string | null;
  contact_method: 'whatsapp' | 'phone' | 'email';
  created_at: string;
  status: string;
  country: string;
}

export interface StaffAccount {
  id: string;
  login: string;
  name: string;
  role: 'waiter' | 'chef';
  active: number | boolean;
  mustChange: number | boolean;
}

export interface AffiliateAccount {
  id: string;
  name: string;
  email: string;
  referralCode: string;
  referralLink: string;
  createdAt: string;
}

export interface AffiliateReferral {
  vendorId: string;
  vendorName: string;
  country: string;
  category: string;
  registeredAt: string;
  firstSubscriptionMonth: string | null;
  lastCommissionMonth: string | null;
  accountStatus: string;
}

export interface AffiliateCommission {
  affiliateId: string;
  vendorId: string;
  vendorName: string;
  month: string;
  fee: number;
  currency: string;
  commission: number;
  status: 'Earned' | 'Paid';
  payoutReference: string | null;
  paidAt: string | null;
}

export interface AffiliateCurrencyTotals {
  currency: string;
  subscriptionSales: number;
  earned: number;
  paid: number;
  unpaid: number;
}

export interface AffiliateSummary {
  affiliate: AffiliateAccount;
  commissionRate: number;
  commissionMonths: number;
  referralCount: number;
  referrals: AffiliateReferral[];
  commissions: AffiliateCommission[];
  totals: AffiliateCurrencyTotals[];
}

export interface RegistryPayload {
  categoryPlans: CategoryPlan[];
  revision: number;
  vendors: VendorRecord[];
}

export interface SubscriptionInfo {
  plan: PublicCategory;
  status: AccountStatus | 'Archived';
  quote: SubscriptionQuote;
  monthly: Record<string, unknown>;
}
