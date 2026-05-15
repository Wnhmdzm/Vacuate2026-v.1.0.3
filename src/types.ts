export enum UserRole {
  ADMIN = "admin",
  MANAGER = "manager",
  STAFF = "staff",
}

export enum SubscriptionPlan {
  FREE = "free", // Max 10
  PLAN_30 = "30",
  PLAN_50 = "50",
  PLAN_100 = "100",
  PLAN_500 = "500",
  PLAN_1000 = "1000",
  CUSTOM = "custom",
}

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  department?: string;
  role: UserRole;
  qrCode?: string;
  qrExpiresAt?: number;
  lastScannedAt?: number;
  isPresent?: boolean;
  qrSecret?: string;
}

export interface AttendanceRecord {
  id: string;
  userId: string;
  scannedAt: number;
  scannedBy: string; // Manager ID
  method: "qr" | "manual";
}

export interface EmergencyEvent {
  id: string;
  title: string;
  description: string;
  type: "drill" | "real";
  status: "active" | "completed";
  createdAt: number;
  completedAt?: number;
  totalMembers: number;
  scannedMembers: number;
}

export interface AuditLog {
  id: string;
  userId: string;
  userName: string;
  action: string;
  details: string;
  timestamp: number;
  organizationId: string;
}

export enum PaymentStatus {
  PENDING = "pending",
  VERIFIED = "verified",
  FAILED = "failed",
}

export interface PaymentRecord {
  id: string;
  plan: string;
  amount: string;
  txId: string;
  status: PaymentStatus | string;
  timestamp: number;
  reference: string;
}
