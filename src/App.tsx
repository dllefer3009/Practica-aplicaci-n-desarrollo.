import { useEffect, useState } from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import {
  Award,
  CalendarDays,
  CheckCircle2,
  ClipboardList,
  Home,
  Loader2,
  LogOut,
  Menu,
  Plus,
  Receipt,
  ShoppingCart,
  Users,
  X,
} from 'lucide-react';
import {
  BillReminder,
  ChoreTask,
  HouseholdSettings,
  HouseholdState,
  NavSection,
  RewardItem,
  ShoppingItem,
} from './types';
import { auth, signOutUser } from './firebase';
import {
  addMemberInFirestore,
  addRewardInFirestore,
  addShoppingItemInFirestore,
  applyBulkTaskUpdatesInFirestore,
  clearBoughtInFirestore,
  convertBoughtToBillInFirestore,
  deleteBillInFirestore,
  deleteShoppingItemInFirestore,
  deleteTaskInFirestore,
  ensureUserHousehold,
  joinHouseholdByInvite,
  reassignTaskInFirestore,
  redeemRewardInFirestore,
  removeMemberInFirestore,
  resetDemoInFirestore,
  saveBillInFirestore,
  saveTaskInFirestore,
  subscribeToHousehold,
  toggleBillPaidInFirestore,
  toggleShoppingBoughtInFirestore,
  toggleTaskInFirestore,
  updateSettingsInFirestore,
} from './services/householdFirestore';
import { Avatar } from './components/Avatar';
import { AuthScreen } from './components/AuthScreen';
import { OverviewView } from './components/OverviewView';
import { TasksView } from './components/TasksView';
import { CalendarView } from './components/CalendarView';
import { ShoppingView } from './components/ShoppingView';
import { BillsView } from './components/BillsView';
import { PointsView } from './components/PointsView';
import { HouseholdView } from './components/HouseholdView';
import { TaskModal } from './components/TaskModal';
import { BillModal } from './components/BillModal';

const NAV_ITEMS: Array<{
  id: NavSection;
  label: string;
  icon: typeof Home;
}> = [
  { id: 'resumen', label: 'Resumen', icon: Home },
  { id: 'tareas', label: 'Reparto de tareas', icon: ClipboardList },
  { id: 'calendario', label: 'Calendario', icon: CalendarDays },
  { id: 'compra', label: 'Lista de la compra', icon: ShoppingCart },
  { id: 'facturas', label: 'Facturas y recibos', icon: Receipt },
  { id: 'puntos', label: 'Puntos y ranking', icon: Award },
  { id: 'convivientes', label: 'Convivientes', icon: Users },
];

const EMPTY_STATE: HouseholdState = {
  settings: {
    houseName: 'Mi hogar',
    houseMode: 'Piso compartido',
    weeklyGoalPoints: 120,
  },
  activeMemberId: '',
  members: [],
  tasks: [],
  shopping: [],
  bills: [],
  rewards: [],
  activity: [],
};

export default function App() {
  const [authUser, setAuthUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [householdId, setHouseholdId] = useState<string | null>(null);
  const [loadingHousehold, setLoadingHousehold] = useState(false);
  const [fatalError, setFatalError] = useState<Error | null>(null);

  const [state, setState] = useState<HouseholdState>(EMPTY_STATE);
  const [section, setSection] = useState<NavSection>('resumen');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [taskModalOpen, setTaskModalOpen] = useState(false);
  const [taskModalDay, setTaskModalDay] = useState<number | undefined>(undefined);
  const [editingTask, setEditingTask] = useState<ChoreTask | null>(null);
  const [billModalOpen, setBillModalOpen] = useState(false);

  const [notice, setNotice] = useState<string | null>(null);

  if (fatalError) {
    throw fatalError;
  }

  const showNotice = (msg: string) => {
    setNotice(msg);
  };

  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(null), 3200);
    return () => clearTimeout(timer);
  }, [notice]);

  // Auth Readiness Gate
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setAuthUser(user);
      setAuthReady(true);
      if (!user) {
        setHouseholdId(null);
        setState(EMPTY_STATE);
      }
    });
    return unsubscribe;
  }, []);

  // Provision / resolve user's household once authenticated & verified
  const uid = authUser?.uid;
  const emailVerified = authUser?.emailVerified ?? false;

  useEffect(() => {
    if (!authReady || !authUser || !uid || !emailVerified) return;

    let cancelled = false;
    setLoadingHousehold(true);

    ensureUserHousehold(authUser)
      .then((hhId) => {
        if (!cancelled) {
          setHouseholdId(hhId);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setFatalError(err instanceof Error ? err : new Error(String(err)));
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoadingHousehold(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [authReady, authUser, uid, emailVerified]);

  // Real-time Firestore subscription gated on authReady + verified uid + householdId
  useEffect(() => {
    if (!authReady || !uid || !emailVerified || !householdId) return;

    const unsubscribe = subscribeToHousehold(
      householdId,
      (patch) => {
        setState((prev) => {
          const nextMembers = patch.members ?? prev.members;
          let nextActiveId = prev.activeMemberId;

          const savedProfileKey = `clickclean_active_profile_${householdId}`;
          const savedProfileId = localStorage.getItem(savedProfileKey);

          if (!nextMembers.some((m) => m.id === nextActiveId)) {
            if (savedProfileId && nextMembers.some((m) => m.id === savedProfileId)) {
              nextActiveId = savedProfileId;
            } else {
              nextActiveId = nextMembers[0]?.id ?? '';
            }
          }

          return {
            ...prev,
            settings: patch.settings ?? prev.settings,
            members: nextMembers,
            activeMemberId: nextActiveId,
            tasks: patch.tasks ?? prev.tasks,
            shopping: patch.shopping ?? prev.shopping,
            bills: patch.bills ?? prev.bills,
            rewards: patch.rewards ?? prev.rewards,
            activity: patch.activity ?? prev.activity,
          };
        });
      },
      (err) => {
        setFatalError(err);
      }
    );

    return unsubscribe;
  }, [authReady, uid, emailVerified, householdId]);

  if (!authReady) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
        <div className="flex items-center gap-3 text-sm text-slate-600">
          <Loader2 className="w-5 h-5 animate-spin text-blue-600" />
          <span>Comprobando sesión...</span>
        </div>
      </div>
    );
  }

  if (!authUser) {
    return <AuthScreen />;
  }

  if (!authUser.emailVerified) {
    return (
      <AuthScreen
        pendingVerificationUser={authUser}
        onVerificationReloaded={async () => {
          await authUser.reload();
          if (auth.currentUser?.emailVerified) {
            setAuthUser({ ...auth.currentUser } as User);
          } else {
            showNotice('Tu correo aún no aparece como verificado. Revisa tu bandeja.');
          }
        }}
      />
    );
  }

  if (loadingHousehold || !householdId) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
        <div className="flex items-center gap-3 text-sm text-slate-600">
          <Loader2 className="w-5 h-5 animate-spin text-blue-600" />
          <span>Cargando datos de tu hogar...</span>
        </div>
      </div>
    );
  }

  const activeMember =
    state.members.find((m) => m.id === state.activeMemberId) ?? state.members[0];

  const handleSelectActiveMember = (memberId: string) => {
    localStorage.setItem(`clickclean_active_profile_${householdId}`, memberId);
    setState((prev) => ({ ...prev, activeMemberId: memberId }));
  };

  const handleToggleTask = async (taskId: string) => {
    const target = state.tasks.find((t) => t.id === taskId);
    if (!target) return;
    const completing = target.status === 'pending';
    const creditMemberId = completing
      ? target.assigneeId || state.activeMemberId
      : target.lastCompletedById || target.assigneeId;
    const creditMember =
      state.members.find((m) => m.id === creditMemberId) ?? activeMember;
    if (!creditMember) return;

    await toggleTaskInFirestore(householdId, target, creditMember);
    showNotice(
      completing
        ? `${creditMember.name} sumó +${target.points} pts por «${target.title}»`
        : `Tarea «${target.title}» marcada como pendiente`
    );
  };

  const handleSaveTask = async (taskData: Omit<ChoreTask, 'id' | 'status'>) => {
    await saveTaskInFirestore(householdId, taskData, editingTask);
    showNotice(
      editingTask
        ? `Tarea «${taskData.title}» actualizada`
        : `Nueva tarea añadida: «${taskData.title}»`
    );
    setEditingTask(null);
  };

  const handleReassignTask = async (taskId: string, newMemberId: string) => {
    const newOwner = state.members.find((m) => m.id === newMemberId);
    await reassignTaskInFirestore(householdId, taskId, newMemberId);
    if (newOwner) showNotice(`Tarea reasignada a ${newOwner.name}`);
  };

  const handleDeleteTask = async (taskId: string) => {
    await deleteTaskInFirestore(householdId, taskId);
    showNotice('Tarea eliminada');
  };

  const handleFairAssign = async () => {
    if (state.members.length === 0) return;
    const loadByMember = new Map<string, number>();
    state.members.forEach((m) => loadByMember.set(m.id, m.weeklyPoints));

    const pendingTasks = state.tasks
      .filter((t) => t.status === 'pending')
      .sort((a, b) => b.estimatedMinutes - a.estimatedMinutes);

    const updates: Array<{ id: string; assigneeId: string }> = [];
    pendingTasks.forEach((task) => {
      let chosen = state.members[0].id;
      let lowestScore = Infinity;
      state.members.forEach((m) => {
        const score = loadByMember.get(m.id) ?? 0;
        if (score < lowestScore) {
          lowestScore = score;
          chosen = m.id;
        }
      });
      updates.push({ id: task.id, assigneeId: chosen });
      loadByMember.set(chosen, (loadByMember.get(chosen) ?? 0) + task.estimatedMinutes);
    });

    if (updates.length === 0) {
      showNotice('No hay tareas pendientes para repartir');
      return;
    }

    await applyBulkTaskUpdatesInFirestore(
      householdId,
      updates,
      state.activeMemberId || state.members[0].id,
      'aplicó reparto equitativo automático de tareas pendientes'
    );
    showNotice('Reparto equitativo aplicado según carga y puntos semanales');
  };

  const handleRotateWeekly = async () => {
    if (state.members.length < 2) return;
    const memberIds = state.members.map((m) => m.id);
    const updates = state.tasks
      .filter((t) => t.autoRotate)
      .map((t) => {
        const idx = memberIds.indexOf(t.assigneeId);
        const nextMemberId =
          idx === -1 ? memberIds[0] : memberIds[(idx + 1) % memberIds.length];
        return {
          id: t.id,
          assigneeId: nextMemberId,
          status: 'pending' as const,
        };
      });

    if (updates.length === 0) return;
    await applyBulkTaskUpdatesInFirestore(
      householdId,
      updates,
      state.activeMemberId || state.members[0].id,
      'rotó los turnos semanales de limpieza'
    );
    showNotice('Turnos semanales rotados al siguiente conviviente');
  };

  const handleAddShoppingItem = async (
    item: Omit<ShoppingItem, 'id' | 'addedById' | 'bought' | 'addedAt'>
  ) => {
    await addShoppingItemInFirestore(
      householdId,
      item,
      state.activeMemberId || state.members[0]?.id || authUser.uid
    );
    showNotice(`Añadido a la compra: ${item.name}`);
  };

  const handleToggleShoppingBought = async (itemId: string) => {
    const target = state.shopping.find((s) => s.id === itemId);
    if (!target) return;
    const buying = !target.bought;
    const buyerMember =
      (buying
        ? activeMember
        : state.members.find((m) => m.id === target.boughtById) ?? activeMember) ??
      state.members[0];
    if (!buyerMember) return;

    await toggleShoppingBoughtInFirestore(householdId, target, buyerMember);
    showNotice(
      buying
        ? `${buyerMember.name} compró «${target.name}» (+10 pts)`
        : `«${target.name}» devuelto a la lista`
    );
  };

  const handleDeleteShoppingItem = async (itemId: string) => {
    await deleteShoppingItemInFirestore(householdId, itemId);
  };

  const handleClearBought = async () => {
    const boughtIds = state.shopping.filter((s) => s.bought).map((s) => s.id);
    await clearBoughtInFirestore(householdId, boughtIds);
    showNotice('Productos comprados archivados');
  };

  const handleConvertBoughtToBill = async () => {
    const bought = state.shopping.filter((s) => s.bought);
    if (bought.length === 0) return;
    await convertBoughtToBillInFirestore(
      householdId,
      bought,
      state.activeMemberId || state.members[0]?.id || authUser.uid
    );
    setSection('facturas');
    showNotice('Ticket registrado como gasto compartido en Facturas');
  };

  const handleSaveBill = async (billData: Omit<BillReminder, 'id' | 'status'>) => {
    await saveBillInFirestore(householdId, billData);
    showNotice(`Recordatorio de factura guardado: «${billData.title}»`);
  };

  const handleToggleBillPaid = async (billId: string) => {
    const target = state.bills.find((b) => b.id === billId);
    if (!target || !activeMember) return;
    const markingPaid = target.status === 'pending';
    await toggleBillPaidInFirestore(householdId, target, activeMember);
    showNotice(
      markingPaid
        ? `Factura «${target.title}» marcada como pagada por ${activeMember.name}`
        : `Factura «${target.title}» reabierta como pendiente`
    );
  };

  const handleDeleteBill = async (billId: string) => {
    await deleteBillInFirestore(householdId, billId);
    showNotice('Factura eliminada');
  };

  const handleRedeemReward = async (reward: RewardItem) => {
    if (!activeMember || activeMember.points < reward.costPoints) return;
    await redeemRewardInFirestore(householdId, reward, activeMember);
    showNotice(`${activeMember.name} canjeó «${reward.title}»`);
  };

  const handleAddReward = async (reward: Omit<RewardItem, 'id'>) => {
    await addRewardInFirestore(householdId, reward);
    showNotice(`Recompensa añadida: «${reward.title}»`);
  };

  const handleAddMember = async (name: string, roleLabel: string) => {
    await addMemberInFirestore(householdId, name, roleLabel);
    showNotice(`${name} se ha unido al hogar`);
  };

  const handleRemoveMember = async (memberId: string) => {
    if (state.members.length <= 2) return;
    const remaining = state.members.filter((m) => m.id !== memberId);
    const fallbackId = remaining[0].id;
    const tasksToReassign = state.tasks.filter((t) => t.assigneeId === memberId);
    const billsToReassign = state.bills.filter((b) => b.responsibleId === memberId);

    await removeMemberInFirestore(
      householdId,
      memberId,
      fallbackId,
      tasksToReassign,
      billsToReassign
    );
    if (state.activeMemberId === memberId) {
      handleSelectActiveMember(fallbackId);
    }
    showNotice('Conviviente eliminado y tareas reasignadas');
  };

  const handleUpdateSettings = async (settings: HouseholdSettings) => {
    await updateSettingsInFirestore(householdId, settings);
    showNotice('Configuración del hogar guardada');
  };

  const handleJoinHousehold = async (targetHouseholdId: string, inviteCode: string) => {
    const joinedId = await joinHouseholdByInvite(authUser, targetHouseholdId, inviteCode);
    setHouseholdId(joinedId);
    showNotice('Te has unido al hogar compartido');
  };

  const handleResetDemo = async () => {
    await resetDemoInFirestore(householdId);
    showNotice('Datos de ejemplo restablecidos');
  };

  const currentNavLabel = NAV_ITEMS.find((n) => n.id === section)?.label ?? 'Resumen';

  const pendingTaskCount = state.tasks.filter((t) => t.status === 'pending').length;
  const pendingShoppingCount = state.shopping.filter((s) => !s.bought).length;
  const pendingBillsCount = state.bills.filter((b) => b.status === 'pending').length;

  const navCounts: Partial<Record<NavSection, number>> = {
    tareas: pendingTaskCount,
    compra: pendingShoppingCount,
    facturas: pendingBillsCount,
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 bg-white border-r border-slate-200 z-30">
        <div className="h-16 px-6 flex items-center border-b border-slate-200">
          <span className="text-lg font-bold tracking-tight text-slate-900 font-display whitespace-nowrap shrink-0">
            Click&amp;Clean
          </span>
        </div>

        <nav className="flex-1 px-3 py-5 space-y-1 overflow-y-auto" aria-label="Navegación principal">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = section === item.id;
            const count = navCounts[item.id];
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setSection(item.id)}
                className={`w-full flex items-center justify-between px-3 py-2.5 text-sm font-medium rounded-lg transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-blue-50 text-blue-700'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <span className="flex items-center gap-3 min-w-0">
                  <Icon
                    className={`w-4 h-4 shrink-0 ${
                      active ? 'text-blue-600' : 'text-slate-400'
                    }`}
                  />
                  <span className="truncate">{item.label}</span>
                </span>
                {typeof count === 'number' && count > 0 && (
                  <span
                    className={`text-xs font-mono tabular-nums ${
                      active ? 'text-blue-700 font-semibold' : 'text-slate-400'
                    }`}
                  >
                    {count}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Active Profile Switcher + Authenticated Account */}
        <div className="p-4 border-t border-slate-200 bg-slate-50/70 space-y-3">
          <div>
            <label
              htmlFor="active-member-select"
              className="block text-[11px] font-medium text-slate-500 mb-2"
            >
              Perfil activo en el hogar
            </label>
            <div className="flex items-center gap-2.5">
              <Avatar member={activeMember} size="sm" />
              <div className="flex-1 min-w-0">
                <select
                  id="active-member-select"
                  value={state.activeMemberId}
                  onChange={(e) => handleSelectActiveMember(e.target.value)}
                  className="w-full text-sm font-semibold text-slate-900 bg-transparent focus:outline-none cursor-pointer truncate"
                >
                  {state.members.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name}
                    </option>
                  ))}
                </select>
                <p className="text-[11px] text-slate-500 font-mono tabular-nums">
                  {activeMember?.points ?? 0} pts acumulados
                </p>
              </div>
            </div>
          </div>

          <div className="pt-3 border-t border-slate-200 flex items-center justify-between gap-2">
            <span className="text-[11px] text-slate-500 truncate" title={authUser.email || ''}>
              {authUser.email || authUser.displayName}
            </span>
            <button
              type="button"
              onClick={() => void signOutUser()}
              className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-red-600 transition-colors shrink-0"
              aria-label="Cerrar sesión"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Salir</span>
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden bg-slate-900/40"
          onClick={() => setMobileMenuOpen(false)}
        >
          <aside
            className="w-72 h-full bg-white border-r border-slate-200 flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="h-16 px-5 flex items-center justify-between border-b border-slate-200">
              <span className="text-lg font-bold tracking-tight text-slate-900 font-display">
                Click&amp;Clean
              </span>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="p-2 rounded-lg text-slate-500 hover:bg-slate-100"
                aria-label="Cerrar menú"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = section === item.id;
                const count = navCounts[item.id];
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setSection(item.id);
                      setMobileMenuOpen(false);
                    }}
                    className={`w-full flex items-center justify-between px-3 py-2.5 text-sm font-medium rounded-lg transition-colors ${
                      active
                        ? 'bg-blue-50 text-blue-700'
                        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                    }`}
                  >
                    <span className="flex items-center gap-3">
                      <Icon className="w-4 h-4" />
                      <span>{item.label}</span>
                    </span>
                    {typeof count === 'number' && count > 0 && (
                      <span className="text-xs font-mono tabular-nums text-slate-400">
                        {count}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>

            <div className="p-4 border-t border-slate-200 bg-slate-50 space-y-3">
              <div>
                <label
                  htmlFor="mobile-member-select"
                  className="block text-[11px] font-medium text-slate-500 mb-1.5"
                >
                  Perfil activo
                </label>
                <div className="flex items-center gap-2.5">
                  <Avatar member={activeMember} size="sm" />
                  <select
                    id="mobile-member-select"
                    value={state.activeMemberId}
                    onChange={(e) => handleSelectActiveMember(e.target.value)}
                    className="flex-1 text-sm font-semibold text-slate-900 bg-transparent focus:outline-none"
                  >
                    {state.members.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="pt-2.5 border-t border-slate-200 flex items-center justify-between gap-2">
                <span className="text-[11px] text-slate-500 truncate">
                  {authUser.email || authUser.displayName}
                </span>
                <button
                  type="button"
                  onClick={() => void signOutUser()}
                  className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-red-600"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  Salir
                </button>
              </div>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        {/* Top Bar Contract */}
        <header className="h-16 bg-white border-b border-slate-200 px-4 sm:px-8 flex items-center justify-between gap-8 sticky top-0 z-20">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 -ml-2 rounded-lg text-slate-600 hover:bg-slate-100 shrink-0"
              aria-label="Abrir menú"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0 truncate">
              <span className="text-slate-500 truncate hidden sm:inline">
                {state.settings.houseName}
              </span>
              <span className="text-slate-300 hidden sm:inline" aria-hidden="true">
                /
              </span>
              <h1 className="font-semibold text-slate-900 font-display truncate">
                {currentNavLabel}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {section === 'facturas' ? (
              <button
                type="button"
                onClick={() => setBillModalOpen(true)}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 transition-colors whitespace-nowrap shrink-0"
              >
                <Plus className="w-4 h-4" />
                Nueva factura
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setEditingTask(null);
                  setTaskModalDay(undefined);
                  setTaskModalOpen(true);
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 transition-colors whitespace-nowrap shrink-0"
              >
                <Plus className="w-4 h-4" />
                Nueva tarea
              </button>
            )}
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-8 max-w-[1280px] w-full mx-auto">
          {section === 'resumen' && (
            <OverviewView
              state={state}
              onToggleTask={(id) => void handleToggleTask(id)}
              onNavigate={setSection}
              onFairAssign={() => void handleFairAssign()}
              onToggleShoppingBought={(id) => void handleToggleShoppingBought(id)}
            />
          )}

          {section === 'tareas' && (
            <TasksView
              state={state}
              onToggleTask={(id) => void handleToggleTask(id)}
              onReassignTask={(id, mId) => void handleReassignTask(id, mId)}
              onDeleteTask={(id) => void handleDeleteTask(id)}
              onOpenNewTask={() => {
                setEditingTask(null);
                setTaskModalDay(undefined);
                setTaskModalOpen(true);
              }}
              onEditTask={(task) => {
                setEditingTask(task);
                setTaskModalOpen(true);
              }}
              onFairAssign={() => void handleFairAssign()}
            />
          )}

          {section === 'calendario' && (
            <CalendarView
              state={state}
              onToggleTask={(id) => void handleToggleTask(id)}
              onReassignTask={(id, mId) => void handleReassignTask(id, mId)}
              onRotateWeekly={() => void handleRotateWeekly()}
              onOpenNewTaskForDay={(dayIdx) => {
                setEditingTask(null);
                setTaskModalDay(dayIdx);
                setTaskModalOpen(true);
              }}
            />
          )}

          {section === 'compra' && (
            <ShoppingView
              state={state}
              onAddShoppingItem={(item) => void handleAddShoppingItem(item)}
              onToggleBought={(id) => void handleToggleShoppingBought(id)}
              onDeleteItem={(id) => void handleDeleteShoppingItem(id)}
              onClearBought={() => void handleClearBought()}
              onConvertBoughtToBill={() => void handleConvertBoughtToBill()}
            />
          )}

          {section === 'facturas' && (
            <BillsView
              state={state}
              onTogglePaid={(id) => void handleToggleBillPaid(id)}
              onDeleteBill={(id) => void handleDeleteBill(id)}
              onOpenNewBill={() => setBillModalOpen(true)}
            />
          )}

          {section === 'puntos' && (
            <PointsView
              state={state}
              onRedeemReward={(r) => void handleRedeemReward(r)}
              onAddReward={(r) => void handleAddReward(r)}
            />
          )}

          {section === 'convivientes' && (
            <HouseholdView
              state={state}
              onSelectActiveMember={(memberId) => {
                handleSelectActiveMember(memberId);
                const name = state.members.find((m) => m.id === memberId)?.name;
                if (name) showNotice(`Perfil activo cambiado a ${name}`);
              }}
              onAddMember={(n, r) => void handleAddMember(n, r)}
              onRemoveMember={(id) => void handleRemoveMember(id)}
              onUpdateSettings={(s) => void handleUpdateSettings(s)}
              onJoinHousehold={handleJoinHousehold}
              onResetDemo={() => void handleResetDemo()}
            />
          )}
        </main>
      </div>

      {/* Action Confirmation Toast */}
      {notice && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 flex items-center gap-2.5 bg-slate-900 text-white px-4 py-2.5 rounded-lg shadow-lg text-xs font-medium"
        >
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{notice}</span>
        </div>
      )}

      {/* Modals */}
      <TaskModal
        isOpen={taskModalOpen}
        onClose={() => {
          setTaskModalOpen(false);
          setEditingTask(null);
        }}
        onSave={(data) => void handleSaveTask(data)}
        members={state.members}
        initialDayOfWeek={taskModalDay}
        editingTask={editingTask}
      />

      <BillModal
        isOpen={billModalOpen}
        onClose={() => setBillModalOpen(false)}
        onSave={(data) => void handleSaveBill(data)}
        members={state.members}
      />
    </div>
  );
}
