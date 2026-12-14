export type NavSection =
  | 'resumen'
  | 'tareas'
  | 'calendario'
  | 'compra'
  | 'facturas'
  | 'puntos'
  | 'convivientes';

export type RoomName =
  | 'Cocina'
  | 'Baño'
  | 'Salón'
  | 'Dormitorios'
  | 'Zonas comunes'
  | 'Exterior';

export type TaskCategory =
  | 'Limpieza'
  | 'Cocina'
  | 'Compras'
  | 'Mantenimiento'
  | 'Otros';

export type TaskFrequency =
  | 'Diaria'
  | 'Cada 3 días'
  | 'Semanal'
  | 'Quincenal'
  | 'Puntual';

export interface Member {
  id: string;
  name: string;
  roleLabel: string;
  avatarUrl?: string;
  points: number;
  weeklyPoints: number;
  completedCount: number;
  streakDays: number;
}

export interface ChoreTask {
  id: string;
  title: string;
  room: RoomName;
  category: TaskCategory;
  assigneeId: string;
  dayOfWeek: number; // 0 = Lunes .. 6 = Domingo
  frequency: TaskFrequency;
  points: number;
  estimatedMinutes: number;
  status: 'pending' | 'done';
  autoRotate: boolean;
  lastCompletedAt?: string;
  lastCompletedById?: string;
}

export type ShoppingAisle =
  | 'Frutas y verduras'
  | 'Lácteos y huevos'
  | 'Despensa'
  | 'Limpieza'
  | 'Bebidas'
  | 'Otros';

export interface ShoppingItem {
  id: string;
  name: string;
  quantity: string;
  aisle: ShoppingAisle;
  urgent: boolean;
  addedById: string;
  bought: boolean;
  boughtById?: string;
  estimatedPrice: number;
  addedAt: string;
}

export type BillCategory =
  | 'Alquiler'
  | 'Luz'
  | 'Agua'
  | 'Gas'
  | 'Internet'
  | 'Comunidad'
  | 'Compra'
  | 'Otros';

export interface BillReminder {
  id: string;
  title: string;
  category: BillCategory;
  amount: number;
  dueDate: string; // YYYY-MM-DD
  status: 'pending' | 'paid';
  responsibleId: string;
  paidById?: string;
  paidAt?: string;
  recurring: 'Mensual' | 'Bimestral' | 'Puntual';
  splitEqually: boolean;
  notes?: string;
}

export interface RewardItem {
  id: string;
  title: string;
  description: string;
  costPoints: number;
}

export interface ActivityEntry {
  id: string;
  timestamp: string;
  memberId: string;
  type: 'chore' | 'shopping' | 'bill' | 'reward' | 'rotation';
  summary: string;
  pointsDelta: number;
}

export interface HouseholdSettings {
  householdId?: string;
  inviteCode?: string;
  houseName: string;
  houseMode: 'Piso compartido' | 'Pareja' | 'Familia';
  weeklyGoalPoints: number;
}

export interface HouseholdState {
  settings: HouseholdSettings;
  activeMemberId: string;
  members: Member[];
  tasks: ChoreTask[];
  shopping: ShoppingItem[];
  bills: BillReminder[];
  rewards: RewardItem[];
  activity: ActivityEntry[];
}
