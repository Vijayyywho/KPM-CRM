export type ClientStatus = 'Active' | 'Expired' | 'Archived';
export type Platform = 'Instagram' | 'Facebook' | 'LinkedIn' | 'Twitter' | 'YouTube' | 'TikTok';
export type TaskStatus = 'Planning' | 'Planned' | 'In Progress' | 'Review' | 'Changes' | 'Approved' | 'Client Review' | 'Scheduled' | 'Completed' | 'Published' | 'Closed';

export interface Address {
  businessName: string;
  streetAddress: string;
  city: string;
  state: string;
  pincode: string;
}

export interface Task {
  id: string;
  title: string;
  status: TaskStatus;
  clickupStatus?: string;
  clickupUrl?: string;
  createdAt: string;
  completedAt?: string;
  assignees?: { username: string; profilePicture?: string }[];
  dueDate?: string;
  priority?: string;
  tags?: string[];
  description?: string;
}

export interface Shoot {
  id: string;
  title: string;
  date: string;
  status: TaskStatus;
}

export interface AddOn {
  id: string;
  name: string;
  price: number;
  date: string;
}

export interface Client {
  id: string;
  name: string;
  company: string;
  email: string;
  phone: string;
  website: string;
  instagram: string;
  clientType: string;
  status: ClientStatus;
  joinDate: string;
  onboardingDate: string;
  expiryDate: string;
  monthlyAmount: number;
  platforms: Platform[];
  address: Address;

  // Deliverables
  postsPerMonth: number;
  reelsPerMonth: number;
  shootsPerMonth: number;

  // Tracking
  posts: Task[];
  reels: Task[];
  shoots: Shoot[];
  addOns: AddOn[];

  // ClickUp Integration
  clickupListId?: string;

  // Contract Management
  contractStartDate?: string;
  contractEndDate?: string;

  historicalPayments: boolean;
}


export interface DashboardStats {
  totalRevenue: number;
  activeClients: number;
  avgRevenuePerClient: number;
  addOnsPurchased: number;
  revenueGrowth: number;
  clientsGrowth: number;
}

// ==========================================
// NEW KPM MINI-CRM TYPES
// ==========================================

export interface ClientMaster {
  id: string;
  name: string;
  company: string;
  phone?: string;
  email?: string;
  address?: Address;
  socialLinks?: {
    website?: string;
    instagram?: string;
    facebook?: string;
    googleBusiness?: string;
  };
  notes?: string;
  clickupListId?: string;
  status: 'Active' | 'Inactive';
  createdAt: string;
  updatedAt: string;
}

export type ServiceStatus = 'Active' | 'Completed' | 'Cancelled';

export interface ServiceRecord {
  id: string;
  clientId: string;
  serviceName: string;
  startDate: string;
  endDate: string;
  amount: number;
  billingCycle: 'Monthly' | 'Quarterly' | '6 Months' | 'Yearly' | 'One Time';
  assignedTeamMember?: string;
  clickupListId?: string;
  status: ServiceStatus;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface PaymentRecord {
  id: string;
  clientId: string;
  serviceId: string;
  invoiceNumber: string;
  amount: number;
  paidAmount: number;
  pendingAmount: number;
  paymentDate: string;
  paymentMode: string;
  gstIncluded: boolean;
  notes?: string;
  recordType?: 'payment' | 'invoice';
  status?: string;
  createdAt: string;
  updatedAt: string;
}

export interface QuotationLineItem {
  id: string;
  type: 'SocialMedia' | 'SEO' | 'Website' | 'PerformanceMarketing' | 'Photography' | 'Videography' | 'Drone' | 'Custom';
  title: string;
  description: string;
  price: number;
  metadata?: any; // To store toggle states for editing
}

export interface QuotationRecord {
  id: string;
  quotationNumber: string;
  subject?: string;
  clientId: string;
  services: QuotationLineItem[];
  subtotal: number;
  discount: number;
  discountType: 'Percentage' | 'Fixed';
  taxPercentage: number;
  taxAmount: number;
  totalAmount: number; // Final after discount + tax
  notes?: string;
  terms?: string;
  validTill: string;
  status: 'Draft' | 'Sent' | 'Approved' | 'Rejected';
  createdAt: string;
  updatedAt: string;
}

export interface ContractDocument {
  id: string;
  clientId: string;
  serviceId: string;
  startDate: string;
  endDate: string;
  contractValue: number;
  fileUrl?: string;
  renewalReminderDate?: string;
  status: 'Active' | 'Expiring Soon' | 'Expired' | 'Terminated' | 'Draft';
  createdAt: string;
  updatedAt: string;
}

export interface WeeklyContentTracker {
  id: string;
  clientId: string;
  clientName: string;
  weekStartDate: string; // yyyy-MM-dd
  weekEndDate: string;   // yyyy-MM-dd
  monthlyPosts: number;
  monthlyReels: number;
  weeklyPosts: number;
  weeklyReels: number;
  carryForwardPosts: number;
  carryForwardReels: number;
  plannedPosts: number;
  plannedReels: number;
  sentPosts: number;
  sentReels: number;
  approvedPosts: number;
  approvedReels: number;
  publishedPosts: number;
  publishedReels: number;
  pendingPosts: number;
  pendingReels: number;
  status: 'Planned' | 'In Progress' | 'Pending' | 'Completed' | 'Payment Hold' | 'On Hold';
  paymentStatus: 'Pending' | 'Paid' | 'Overdue';
  createdAt: string;
  updatedAt: string;
}

export interface ActivityLog {
  id: string;
  clientId: string;
  date: string;
  message: string;
  type: 'ClickUp' | 'Internal' | 'System';
}

export interface InvoiceRecord {
  id: string;
  invoiceNumber: string;
  clientId: string;
  issueDate: string;
  dueDate: string;
  totalAmount: number;
  serviceId?: string;
  serviceName?: string;
  status: 'Paid' | 'Due' | 'Draft' | 'Sent' | 'Overdue';
  createdAt: string;
  updatedAt: string;
}

export interface AgencySettings {
  id?: string;
  agencyName: string;
  email: string;
  phone: string;
  address: string;
  taxId: string;
  invoicePrefix: string;
  clickupApiKey?: string;
  clickupWorkspaceId?: string;
}


