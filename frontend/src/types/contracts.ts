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
  hasMovements?: boolean;
}

export interface CreateMaterialRequest {
  name: string;
  category?: string | null;
  unit?: string;
  minStock?: number;
  supplier?: string | null;
}

export type UpdateMaterialRequest = Partial<CreateMaterialRequest>;

export interface DeleteResponse {
  deleted: boolean;
  id: string;
}

export interface MaterialEntryItem {
  id: string;
  date: string;
  materialId: string;
  materialName: string;
  materialUnit: string;
  quantity: number;
  unitCost: number;
  extraCost: number;
  totalAmount: number;
  supplier: string | null;
  isPaid: boolean;
  dueDate: string | null;
  createdById: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CreateMaterialEntryRequest {
  date: string;
  materialId: string;
  quantity: number;
  unitCost: number;
  extraCost?: number;
  supplier?: string | null;
  isPaid?: boolean;
  dueDate?: string | null;
}

export type UpdateMaterialEntryRequest = Partial<CreateMaterialEntryRequest>;

export interface MaterialConsumptionItem {
  id: string;
  date: string;
  materialId: string;
  materialName: string;
  materialUnit: string;
  quantity: number;
  area: string;
  totalCost: number;
  createdById: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CreateMaterialConsumptionRequest {
  date: string;
  materialId: string;
  quantity: number;
  area?: string;
}

export type UpdateMaterialConsumptionRequest = Partial<CreateMaterialConsumptionRequest>;

export type LossKind = 'RECYCLABLE' | 'DEFINITIVE';

export interface MaterialLossItem {
  id: string;
  date: string;
  materialId: string;
  materialName: string;
  materialUnit: string;
  quantity: number;
  area: string;
  kind: LossKind;
  reason: string;
  totalCost: number;
  createdById: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface MaterialLossesSummary {
  recyclableCost: number;
  definitiveCost: number;
  totalCost: number;
}

export interface MaterialLossesResponse {
  items: MaterialLossItem[];
  summary: MaterialLossesSummary;
}

export interface CreateMaterialLossRequest {
  date: string;
  materialId: string;
  quantity: number;
  area?: string;
  kind?: LossKind;
  reason: string;
}

export type UpdateMaterialLossRequest = Partial<CreateMaterialLossRequest>;

export interface LookupsResponse {
  areas: string[];
  customers: string[];
  partners: string[];
  expenseCategories: string[];
  productionLines: string[];
}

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

export interface ProductDto {
  id: string;
  name: string;
  unit: string;
  defaultGoal: number | null;
  createdAt: string;
  updatedAt: string;
}

export interface CreateProductRequest {
  name: string;
  unit?: string;
  defaultGoal?: number | null;
}

export type UpdateProductRequest = Partial<CreateProductRequest>;

export interface ProductionDto {
  id: string;
  date: string;
  line: string;
  productId: string | null;
  productName: string;
  unit: string;
  area: string;
  quantity: number;
  goal: number | null;
  goalAttainmentPct: number | null;
  notes: string | null;
  createdById: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CreateProductionRequest {
  date: string;
  line: string;
  productId?: string;
  productName: string;
  unit?: string;
  area: string;
  quantity: number;
  goal?: number | null;
  notes?: string | null;
}

export type UpdateProductionRequest = Partial<CreateProductionRequest>;

export type FinishedStockStatus = 'AVAILABLE' | 'ZERO' | 'OVER_SOLD';

export interface FinishedStockItemDto {
  productName: string;
  unit: string;
  producedQuantity: number;
  soldQuantity: number;
  stockQuantity: number;
  status: FinishedStockStatus;
}

export interface AreaUnitCostDto {
  area: string;
  producedQuantity: number;
  unit: string | null;
  materialCost: number;
  costPerUnit: number | null;
}

export interface SaleDto {
  id: string;
  date: string;
  productId: string | null;
  productName: string;
  unit: string;
  quantity: number;
  unitPrice: number;
  discount: number;
  grossAmount: number;
  totalAmount: number;
  customer: string | null;
  isPaid: boolean;
  dueDate: string | null;
  notes: string | null;
  createdById: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CreateSaleRequest {
  date: string;
  productId?: string;
  productName: string;
  unit?: string;
  quantity: number;
  unitPrice: number;
  discount?: number;
  customer?: string | null;
  isPaid?: boolean;
  dueDate?: string | null;
  notes?: string | null;
}

export type UpdateSaleRequest = Partial<CreateSaleRequest>;

export type ExpenseKind = 'OPERATIONAL' | 'INVESTMENT';

export interface ExpenseDto {
  id: string;
  date: string;
  kind: ExpenseKind;
  category: string;
  description: string;
  amount: number;
  isPaid: boolean;
  dueDate: string | null;
  createdById: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CreateExpenseRequest {
  date?: string;
  kind: ExpenseKind;
  category: string;
  description: string;
  amount: number;
  isPaid?: boolean;
  dueDate?: string | null;
}

export type UpdateExpenseRequest = Partial<CreateExpenseRequest>;

export interface PartnerCreditDto {
  id: string;
  date: string;
  partnerName: string;
  description: string;
  amount: number;
  createdById: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface PartnerCreditsResponseDto {
  items: PartnerCreditDto[];
  periodTotal: number;
  allTimeTotal: number;
}

export interface CreatePartnerCreditRequest {
  date?: string;
  partnerName?: string;
  description: string;
  amount: number;
}

export type UpdatePartnerCreditRequest = Partial<CreatePartnerCreditRequest>;

export interface DashboardChartItem {
  label: string;
  value: number;
}

export interface LowStockAlertDto {
  materialId: string;
  name: string;
  unit: string;
  stock: number;
  minStock: number;
  deficit: number;
}

export interface DashboardSummaryDto {
  period: {
    from: string | null;
    to: string | null;
  };
  revenue: number;
  materialPurchasesSpend: number;
  materialConsumptionCost: number;
  materialLossCost: number;
  recyclableLossCost: number;
  definitiveLossCost: number;
  operationalExpenses: number;
  investments: number;
  factorySpend: number;
  operationalResult: number;
  profitMarginPct: number | null;
  partnerCreditsPeriod: number;
  netCashWithPartnerAndInvestments: number;
  receivablesTotal: number;
  payablesTotal: number;
  inventoryCostValue: number;
  lowStockAlerts: LowStockAlertDto[];
  charts: {
    productionByLine: DashboardChartItem[];
    productionByProduct: DashboardChartItem[];
    salesByProduct: DashboardChartItem[];
    salesByCustomer: DashboardChartItem[];
    lossesByReason: DashboardChartItem[];
    consumptionByArea: DashboardChartItem[];
    productionByArea: DashboardChartItem[];
  };
}

export interface BackupImportResponseDto {
  imported: boolean;
  counts: {
    materials: number;
    entries: number;
    consumptions: number;
    losses: number;
    products: number;
    productions: number;
    sales: number;
    expenses: number;
    partnerCredits: number;
  };
}

export interface BackupResetResponseDto {
  reset: boolean;
}

export interface AuditLogActorDto {
  id: string;
  name: string;
  email: string;
}

export interface AuditLogDto {
  id: string;
  actorId: string | null;
  actor: AuditLogActorDto | null;
  action: string;
  entity: string;
  entityId: string | null;
  changes: Record<string, unknown> | null;
  createdAt: string;
}
