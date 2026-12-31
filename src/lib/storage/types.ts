import type {
  AffiliateSummary,
  CategoryPlan,
  EnquiryRecord,
  PublicCategory,
  RegistryPayload,
  StaffAccount,
  SubscriptionInfo,
  UserRole,
  VendorRecord,
  WorkspaceData,
} from '@/lib/shared/types';

export interface AuthMeResponse {
  id: string;
  role: UserRole;
  name: string;
  login: string;
  email?: string | null;
  emailVerified?: boolean;
  mustChange: boolean;
}

export interface VendorWorkspaceResponse {
  vendor: VendorRecord;
  subscription: SubscriptionInfo;
}

export interface RegisterPayload {
  name: string;
  business_name: string;
  mobile: string;
  country?: string;
  phone_country?: string;
  business_type: string;
  email?: string | null;
  password: string;
  referral_code?: string;
}

export interface LoginPayload {
  login: string;
  password: string;
  role?: 'vendor' | 'admin' | 'staff';
  phone_country?: string;
}

export interface EnquiryPayload {
  name: string;
  business_name: string;
  mobile: string;
  country?: string;
  phone_country?: string;
  business_type: string;
  email?: string | null;
  contact_method?: 'whatsapp' | 'phone' | 'email';
}

export interface PocketBillingApiClient {
  health(): Promise<{ ok: boolean }>;
  categories(country?: string): Promise<{ categories: PublicCategory[] }>;
  register(payload: RegisterPayload): Promise<{ redirect: string }>;
  login(payload: LoginPayload): Promise<{ redirect: string }>;
  logout(): Promise<{ ok: boolean }>;
  me(): Promise<AuthMeResponse>;
  changePassword(currentPassword: string, newPassword: string): Promise<{ redirect: string }>;
  getVendorWorkspace(): Promise<VendorWorkspaceResponse>;
  saveVendorWorkspace(revision: number, data: WorkspaceData): Promise<VendorWorkspaceResponse>;
  listStaff(): Promise<{ staff: StaffAccount[] }>;
  manageStaff(payload: { action?: 'disable'; id?: string; name?: string; role?: 'waiter' | 'chef' }): Promise<unknown>;
  getStaffWorkspace(): Promise<Record<string, unknown>>;
  staffAction(payload: Record<string, unknown>): Promise<Record<string, unknown>>;
  createEnquiry(payload: EnquiryPayload): Promise<{ ok: boolean }>;
  getAdminRegistry(): Promise<RegistryPayload>;
  saveAdminRegistry(payload: { revision: number; categoryPlans: CategoryPlan[]; vendors: VendorRecord[] }): Promise<RegistryPayload>;
  getAdminEnquiries(): Promise<{ enquiries: EnquiryRecord[] }>;
  getAdminAffiliates(): Promise<{ affiliates: AffiliateSummary[] }>;
  markAffiliatePayout(payload: { affiliateId: string; vendorId: string; month: string; reference: string }): Promise<AffiliateSummary>;
  affiliateRegister(payload: { name: string; email: string; password: string }): Promise<{ affiliate: unknown; redirect: string }>;
  affiliateLogin(payload: { email: string; password: string }): Promise<{ affiliate: unknown; redirect: string }>;
  affiliateLogout(): Promise<{ ok: boolean }>;
  getAffiliateDashboard(): Promise<AffiliateSummary>;
}

/**
 * Storage adapter contract for future server-side database integrations (e.g. Supabase).
 * Implement this interface in `src/lib/server/repository.ts` when switching
 * `NEXT_PUBLIC_STORAGE_MODE=api`.
 */
export interface ServerRepository {
  readonly kind: 'unconfigured' | 'supabase';
  getCategories(country?: string): Promise<PublicCategory[]>;
  createEnquiry(payload: EnquiryPayload): Promise<{ ok: boolean }>;
  listEnquiries(): Promise<EnquiryRecord[]>;
  updateEnquiryStatus(id: string, status: string): Promise<EnquiryRecord>;
  registerVendor(payload: RegisterPayload): Promise<{ userId: string; email: string; name: string; businessName: string; verifyId: string; verifyToken: string; redirect: string }>;
  createActivationEmailToken(userId: string, newEmail?: string): Promise<{ alreadyVerified: boolean; email: string; id?: string; token?: string; name?: string; expiresAt?: number }>;
  deleteEmailVerification(id: string): Promise<void>;
  confirmEmailVerification(token: string): Promise<{ ok: boolean; email: string; name: string; businessName: string; shouldSendWelcome: boolean }>;
  createPasswordResetToken(input: { userId?: string; identifier?: string; phoneCountry?: string }): Promise<{ id: string; token: string; email: string; name: string; expiresAt: number } | null>;
  deletePasswordResetToken(id: string): Promise<void>;
  confirmPasswordReset(token: string, newPassword: string): Promise<{ email: string | null; name: string; redirect: string }>;
  authenticateUser(payload: LoginPayload): Promise<{ userId: string; redirect: string } | null>;
  getUserById(userId: string): Promise<AuthMeResponse | null>;
  changePassword(userId: string, currentPassword: string, newPassword: string): Promise<{ redirect: string }>;
  getVendorWorkspace(userId: string, knownVendorId?: string | null): Promise<VendorWorkspaceResponse>;
  saveVendorWorkspace(userId: string, revision: number, data: WorkspaceData, knownUser?: { vendor_id: string | null; display_name: string }): Promise<VendorWorkspaceResponse>;
  listVendorStaff(userId: string, knownVendorId?: string | null): Promise<StaffAccount[]>;
  createVendorStaff(userId: string, name: string, role: 'waiter' | 'chef', knownVendorId?: string | null): Promise<Record<string, unknown>>;
  disableVendorStaff(userId: string, staffId: string, knownVendorId?: string | null): Promise<StaffAccount[]>;
  getStaffWorkspace(userId: string, knownUser?: { vendor_id: string | null; display_name: string; role: UserRole }): Promise<Record<string, unknown>>;
  runStaffAction(userId: string, payload: Record<string, unknown>, knownUser?: { id: string; vendor_id: string | null; display_name: string; role: UserRole }): Promise<Record<string, unknown>>;
  getRegistry(): Promise<RegistryPayload>;
  saveRegistry(payload: { revision: number; categoryPlans: CategoryPlan[]; vendors: VendorRecord[] }): Promise<RegistryPayload>;
  getAffiliates(): Promise<{ affiliates: AffiliateSummary[] }>;
  markAffiliatePaid(adminId: string, payload: { affiliateId: string; vendorId: string; month: string; reference: string }): Promise<AffiliateSummary>;
  registerAffiliate(payload: { name: string; email: string; password: string }): Promise<{ affiliateId: string; summary: AffiliateSummary }>;
  loginAffiliate(payload: { email: string; password: string }): Promise<{ affiliateId: string; summary: AffiliateSummary } | null>;
  getAffiliateDashboard(affiliateId: string): Promise<AffiliateSummary>;
}
