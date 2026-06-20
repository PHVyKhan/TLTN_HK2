export interface TopProduct {
  productId: number;
  productName: string;
  totalSold: number;
  totalRevenue: number;
  image?: string;
}

export interface TopCustomer {
  userId: number;
  fullName: string;
  email: string;
  ordersCount: number;
  totalSpent: number;
  membershipRank: string;
}

export interface LowStockProduct {
  productId: number;
  variantId: number;
  productName: string;
  color: string;
  ram: number;
  rom: number;
  stock: number;
  image?: string;
}

export interface DashboardSummary {
  revenue: number;
  revenueToday: number;
  revenueWeek: number;
  revenueMonth: number;
  revenueAllTime: number;
  ordersCount: number;
  productsSold: number;
  newCustomers: number;
  previousRevenue: number;
  previousOrdersCount: number;
  previousProductsSold: number;
  previousNewCustomers: number;
  growthRevenue: number | null;
  growthOrders: number | null;
  growthProductsSold: number | null;
  growthCustomers: number | null;
  membershipDistribution: Record<string, number>;
  topProducts: TopProduct[];
  topCustomers?: TopCustomer[];
  lowStockProducts?: LowStockProduct[];
}

export interface RevenuePoint {
  date: string;
  revenue: number;
}

export interface OrderStatusDistribution {
  status: string;
  count: number;
}

export interface CategoryDistribution {
  category: string;
  sales: number;
}

export interface BrandDistribution {
  brand: string;
  sales: number;
}

export interface RecentOrderItem {
  id: number;
  orderCode: string;
  customerName: string;
  createdAt: string;
  total: number;
  orderStatus: string;
  paymentStatus: string;
}

export interface ActivityLog {
  id: number;
  staffName: string;
  action: string;
  module: string;
  entityId: number;
  entityCode: string;
  description: string;
  oldValue: string;
  newValue: string;
  ipAddress: string;
  createdAt: string;
}

export interface ActionType {
  name: string;
  label: string;
}

export interface ModuleType {
  name: string;
  label: string;
}

export interface ChartDataItem {
  name: string;
  value: number;
}

export interface AdminVariant {
  id?: number;
  ram: number;
  rom: number;
  color: string;
  price: number;
  originalPrice: number;
  stock: number;
  image: string;
  deletedAt?: string;
  productName?: string;
}

export interface AdminProduct {
  id: number;
  name: string;
  description: string;
  image: string;
  brandId: number;
  brandName: string;
  categoryId: number;
  categoryName: string;
  screen: string;
  processor: string;
  camera: string;
  battery: string;
  totalStock: number;
  sold: number;
  active: boolean;
  variants: AdminVariant[];
  galleryImages?: string[];
  deletedAt?: string;
}

export interface OptionType { id: number; name: string; }

export interface AdminOrder {
  id: number;
  orderCode: string;
  fullName: string;
  phone: string;
  total: number;
  paymentMethod: string;
  paymentStatus: string;
  orderStatus: string;
  createdAt: string;
}

export interface AdminOrderDetailItem {
  productName: string;
  ram: number;
  rom: number;
  color: string;
  price: number;
  quantity: number;
  image: string;
}

export interface StatusHistory {
  id?: number;
  staffName?: string;
  fromStatus?: string;
  toStatus?: string;
  note?: string;
  createdAt?: string;
  status?: string;
  changedAt?: string;
  changedByName?: string;
}

export interface AdminOrderDetail {
  id: number;
  orderCode: string;
  fullName: string;
  phone: string;
  total: number;
  paymentMethod: string;
  paymentStatus: string;
  orderStatus: string;
  createdAt: string;
  cancelReason?: string;
  returnRequested?: boolean;
  returnReason?: string;
  returnStatus?: string;
  returnEvidenceUrl?: string;
  refundAccountName?: string;
  refundPhone?: string;
  refundBankName?: string;
  refundAccountNumber?: string;
  items: AdminOrderDetailItem[];
  statusHistory: StatusHistory[];
}

export interface AdminVoucher {
  id: number;
  code: string;
  name: string;
  discount: number;
  discountType: string;
  minOrder: number;
  maxDiscount: number;
  quantity: number;
  used: number;
  startDate: string;
  endDate: string;
  status: boolean;
  isPublic: boolean;
  applicationType: string;
  scope: string;
  targetId?: number;
  targetType?: string;
  targetName?: string;
  deletedAt?: string;
}

export interface AdminBrand {
  id: number;
  name: string;
  logo?: string;
}

export interface AdminCategory {
  id: number;
  name: string;
}

export interface AdminUser {
  id: number;
  email: string;
  fullName: string;
  phone: string;
  address: string;
  gender: string;
  birthDate: string;
  enabled: boolean;
  roleName: string;
  createdAt: string;
  totalOrders: number;
  totalSpent: number;
}

export interface AdminReview {
  id: number;
  userId: number;
  userName: string;
  productId: number;
  productName: string;
  rating: number;
  comment: string;
  createdAt: string;
  hidden: boolean;
  deletedAt?: string;
  reply?: string;
  repliedBy?: string;
  repliedAt?: string;
  approved: boolean;
}

export interface AdminRole {
  id: number;
  name: string;
}

export interface AdminStaffMember {
  id: number;
  email: string;
  fullName: string;
  phone: string;
  enabled: boolean;
  roleId: number;
  roleName: string;
  createdAt: string;
  deletedAt?: string;
}

