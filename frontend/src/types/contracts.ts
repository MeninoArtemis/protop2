export interface AuthUser {
  id: string;
  name: string;
  email: string;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface LoginResponse {
  accessToken: string;
  expiresAt: string;
  user: AuthUser;
}

export interface AuthMeResponse {
  user: AuthUser;
  expiresAt: string;
}

export interface ApiErrorBody {
  statusCode?: number;
  code?: string;
  message?: string | string[];
  timestamp?: string;
  path?: string;
}

export interface MaterialItem {
  id: string;
  name: string;
  category: string | null;
  unit: string;
  minStock: number;
  supplier: string | null;
  createdAt: string;
  updatedAt: string;
  boughtQuantity: number;
  boughtCost: number;
  usedQuantity: number;
  lostQuantity: number;
  stock: number;
  averageCost: number;
  stockValue: number;
  isLowStock: boolean;
}

export interface CreateMaterialRequest {
  name: string;
  category?: string | null;
  unit?: string;
  minStock?: number;
  supplier?: string | null;
}

export type UpdateMaterialRequest = Partial<CreateMaterialRequest>;

export type DueStatus = 'OVERDUE' | 'DUE_TODAY' | 'ON_TIME' | 'NO_DUE_DATE';

export type PayableSourceType = 'MATERIAL_ENTRY' | 'EXPENSE' | 'SALE';

export interface PayableItem {
  sourceType: PayableSourceType;
  sourceId: string;
  date: string | null;
  dueDate: string | null;
  dueStatus: DueStatus;
  description: string;
  amount: number;
}

export interface PayablesResponse {
  items: PayableItem[];
  totalPayable: number;
}

export interface CashflowItem extends PayableItem {
  flow: 'RECEIVABLE' | 'PAYABLE';
}

export interface CashflowResponse {
  period: {
    from: string | null;
    to: string | null;
  };
  items: CashflowItem[];
  totalPayable: number;
  totalReceivable: number;
  projectedNet: number;
}
