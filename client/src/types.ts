export type UserRole = 'ADMIN' | 'SALES' | 'WAREHOUSE' | 'ACCOUNTS';

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
}

export type CustomerType = 'RETAIL' | 'WHOLESALE' | 'DISTRIBUTOR';
export type CustomerStatus = 'LEAD' | 'ACTIVE' | 'INACTIVE';

export interface CustomerNote {
  id: string;
  customerId: string;
  note: string;
  createdByUserId: string;
  createdBy?: {
    id: string;
    name: string;
    email: string;
  };
  createdAt: string;
}

export interface Customer {
  id: string;
  name: string;
  mobile: string;
  email: string;
  businessName: string;
  gstNumber?: string | null;
  customerType: CustomerType;
  address: string;
  status: CustomerStatus;
  followUpDate?: string | null;
  notes?: string | null;
  customerNotes?: CustomerNote[];
  createdAt: string;
  updatedAt: string;
}

export interface Product {
  id: string;
  name: string;
  sku: string;
  category: string;
  unitPrice: number;
  currentStock: number;
  minStockAlert: number;
  location: string;
  createdAt: string;
  updatedAt: string;
}

export interface StockLog {
  id: string;
  productId: string;
  quantityChanged: number;
  movementType: 'IN' | 'OUT';
  reason: string;
  createdByUserId: string;
  createdAt: string;
  product?: {
    name: string;
    sku: string;
  };
  createdBy?: {
    name: string;
    email: string;
    role: string;
  };
}

export interface ChallanLineItem {
  productId: string;
  name: string;
  sku: string;
  category?: string;
  unitPrice: number;
  quantity: number;
  total: number;
}

export type ChallanStatus = 'DRAFT' | 'CONFIRMED' | 'CANCELLED';

export interface SalesChallan {
  id: string;
  challanNumber: string;
  customerId: string;
  customerSnapshot: Customer;
  itemsSnapshot: ChallanLineItem[];
  totalQuantity: number;
  totalAmount: number;
  status: ChallanStatus;
  createdByUserId: string;
  createdBy?: {
    name: string;
    email: string;
    role: string;
  };
  createdAt: string;
  updatedAt: string;
}
