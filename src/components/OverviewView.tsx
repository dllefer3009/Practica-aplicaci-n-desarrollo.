import { useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  Circle,
  Scale,
  ShoppingBag,
} from 'lucide-react';
import { HouseholdState, NavSection } from '../types';
import { DAYS_OF_WEEK, getTodayDayIndex } from '../data/initialState';
import { formatEuros, formatShortDate, getDaysUntil } from '../utils/format';
import { Avatar } from './Avatar';

interface OverviewViewProps {
  state: HouseholdState;
  onToggleTask: (taskId: string) => void;
  onNavigate: (section: NavSection) => void;
  onFairAssign: () => void;
  onToggleShoppingBought: (itemId: string) => void;
}

export function OverviewView({
  state,
  onToggleTask,
  onNavigate,
  onFairAssign,
  onToggleShoppingBought,
}: OverviewViewProps) {
  const [scope, setScope] = useState<'all' | 'mine'>('all');
  const todayIndex = getTodayDayIndex();
  const activeMember = state.members.find((m) => m.id === state.activeMemberId);

  const memberMap = useMemo(() => {
    const map = new Map<string, (typeof state.members)[number]>();
    state.members.forEach((m) => map.set(m.id, m));
    return map;
  }, [state.members]);

  const todayTasks = useMemo(() => {
    return state.tasks
      .filter((t) => t.dayOfWeek === todayIndex)
      .filter((t) => (scope === 'mine' ? t.assigneeId === state.activeMemberId : true))
      .sort((a, b) => Number(a.status === 'done') - Number(b.status === 'done'));
  }, [state.tasks, todayIndex, scope, state.activeMemberId]);

  const weekPendingCount = state.tasks.filter((t) => t.status === 'pending').length;
  const weekDoneCount = state.tasks.filter((t) => t.status === 'done').length;
  const weekTotalCount = state.tasks.length;
  const completionPct = weekTotalCount > 0 ? Math.round((weekDoneCount / weekTotalCount) * 100) : 0;

  const pendingShopping = state.shopping.filter((item) => !item.bought);
  const urgentShoppingCount = pendingShopping.filter((item) => item.urgent).length;

  const pendingBills = useMemo(() => {
    return state.bills
      .filter((b) => b.status === 'pending')
      .sort((a, b) => a.dueDate.localeCompare(b.dueDate));
  }, [state.bills]);

  const nextBill = pendingBills[0];
  const totalWeeklyPoints = state.members.reduce((sum, m) => sum + m.weeklyPoints, 0);
  const idealSharePct = state.members.length > 0 ? Math.round(100 / state.members.length) : 25;

  return (
    <div className="space-y-8">
      {/* 4-Column KPI Strip */}
      <section aria-label="Indicadores del hogar" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="text-xs font-medium text-slate-500">Hoy · {DAYS_OF_WEEK[todayIndex]}</div>
          <div className="mt-2 flex items-baseline justify-between gap-2">
            <span className="text-2xl font-semibold text-slate-900 font-display tabular-nums">
              {todayTasks.filter((t) => t.status === 'pending').length} pendientes
            </span>
            <span className="text-xs text-slate-500 font-mono tabular-nums">
              {todayTasks.filter((t) => t.status === 'done').length}/{todayTasks.length} hechas
            </span>
          </div>
          <p className="mt-2 text-xs text-slate-500">
            {scope === 'mine' ? `Filtrado para ${activeMember?.name}` : 'Todas las estancias del hogar'}
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="text-xs font-medium text-slate-500">Progreso semanal</div>
          <div className="mt-2 flex items-baseline justify-between gap-2">
            <span className="text-2xl font-semibold text-slate-900 font-display tabular-nums">
              {completionPct}%
            </span>
            <span className="text-xs text-slate-500 font-mono tabular-nums">
              {weekPendingCount} por hacer
            </span>
          </div>
          <div className="mt-3 h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
            <div
              className="h-full bg-blue-600 rounded-full transition-all duration-300"
              style={{ width: `${completionPct}%` }}
            />
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="text-xs font-medium text-slate-500">Lista de la compra</div>
          <div className="mt-2 flex items-baseline justify-between gap-2">
            <span className="text-2xl font-semibold text-slate-900 font-display tabular-nums">
              {pendingShopping.length} artículos
            </span>
            {urgentShoppingCount > 0 && (
              <span className="text-xs font-medium text-amber-700 font-mono tabular-nums">
                {urgentShoppingCount} urgentes
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={() => onNavigate('compra')}
            className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-blue-600 hover:text-blue-700"
          >
            Abrir lista compartida
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="text-xs font-medium text-slate-500">Próxima factura</div>
          {nextBill ? (
            <>
              <div className="mt-2 flex items-baseline justify-between gap-2">
                <span className="text-2xl font-semibold text-slate-900 font-display tabular-nums">
                  {formatEuros(nextBill.amount)}
                </span>
                <span className="text-xs font-mono tabular-nums text-slate-500">
                  {formatShortDate(nextBill.dueDate)}
                </span>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('facturas')}
                className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-slate-700 hover:text-blue-600 truncate max-w-full"
              >
                <span className="truncate">{nextBill.title}</span>
                <ArrowRight className="w-3.5 h-3.5 shrink-0" />
              </button>
            </>
          ) : (
            <div className="mt-2 text-sm text-emerald-700 font-medium">
              Todas las facturas al día
            </div>
          )}
        </div>
      </section>

      {/* Main Split Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Today's Tasks */}
        <section className="lg:col-span-7 bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold text-slate-900 font-display">
                ¿Quién hace qué hoy?
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                {DAYS_OF_WEEK[todayIndex]} · Marca las tareas completadas para sumar puntos
              </p>
            </div>

            <div className="flex items-center gap-2">
              <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
                <button
                  type="button"
                  onClick={() => setScope('all')}
                  className={`px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    scope === 'all'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Todas
                </button>
                <button
                  type="button"
                  onClick={() => setScope('mine')}
                  className={`px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    scope === 'mine'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Solo las mías
                </button>
              </div>
            </div>
          </div>

          {todayTasks.length === 0 ? (
            <div className="px-6 py-12 text-center">
              <p className="text-sm font-medium text-slate-700">
                No hay tareas asignadas para hoy en esta vista.
              </p>
              <p className="text-xs text-slate-500 mt-1">
                Puedes revisar el calendario semanal o crear una tarea nueva.
              </p>
              <button
                type="button"
                onClick={() => onNavigate('tareas')}
                className="mt-4 px-4 py-2 text-xs font-medium text-blue-600 border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors"
              >
                Ver todas las tareas
              </button>
            </div>
          ) : (
            <ul className="divide-y divide-slate-200">
              {todayTasks.map((task) => {
                const assignee = memberMap.get(task.assigneeId);
                const isDone = task.status === 'done';
                return (
                  <li
                    key={task.id}
                    className="px-6 py-3.5 flex items-center justify-between gap-4 hover:bg-slate-50/70 transition-colors"
                  >
                    <div className="flex items-start gap-3.5 min-w-0">
                      <button
                        type="button"
                        onClick={() => onToggleTask(task.id)}
                        className="mt-0.5 text-slate-400 hover:text-blue-600 transition-colors shrink-0"
                        aria-label={
                          isDone
                            ? `Marcar «${task.title}» como pendiente`
                            : `Completar «${task.title}»`
                        }
                      >
                        {isDone ? (
                          <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                        ) : (
                          <Circle className="w-5 h-5" />
                        )}
                      </button>

                      <div className="min-w-0">
                        <p
                          className={`text-sm font-medium truncate ${
                            isDone ? 'line-through text-slate-400' : 'text-slate-900'
                          }`}
                        >
                          {task.title}
                        </p>
                        <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs text-slate-500">
                          <span>{task.room}</span>
                          <span aria-hidden="true">·</span>
                          <span>{task.frequency}</span>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono tabular-nums">{task.estimatedMinutes} min</span>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono tabular-nums font-medium text-blue-700">
                            +{task.points} pts
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <Avatar member={assignee} size="xs" />
                      <span className="text-xs font-medium text-slate-700 hidden sm:inline">
                        {assignee?.name ?? 'Sin asignar'}
                      </span>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}

          <div className="px-6 py-3 bg-slate-50 border-t border-slate-200 flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={onFairAssign}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-700 hover:text-blue-600 transition-colors whitespace-nowrap"
            >
              <Scale className="w-3.5 h-3.5" />
              Equilibrar reparto semanal
            </button>
            <button
              type="button"
              onClick={() => onNavigate('calendario')}
              className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 hover:text-blue-700 whitespace-nowrap"
            >
              Abrir calendario
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </section>

        {/* Right: Collaboration Equity + Quick Shopping & Bills */}
        <div className="lg:col-span-5 space-y-6">
          {/* Fair Balance */}
          <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-semibold text-slate-900 font-display">
                  Balance de colaboración
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Reparto ideal: {idealSharePct}% por persona esta semana
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('puntos')}
                className="text-xs font-medium text-blue-600 hover:text-blue-700 whitespace-nowrap shrink-0"
              >
                Ver ranking
              </button>
            </div>

            <div className="p-6 space-y-4">
              {state.members
                .slice()
                .sort((a, b) => b.weeklyPoints - a.weeklyPoints)
                .map((member) => {
                  const sharePct =
                    totalWeeklyPoints > 0
                      ? Math.round((member.weeklyPoints / totalWeeklyPoints) * 100)
                      : 0;
                  return (
                    <div key={member.id} className="space-y-1.5">
                      <div className="flex items-center justify-between text-sm">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <Avatar member={member} size="xs" />
                          <span className="font-medium text-slate-900 truncate">{member.name}</span>
                          <span className="text-xs text-slate-400">·</span>
                          <span className="text-xs text-slate-500 tabular-nums">
                            {member.completedCount} tareas
                          </span>
                        </div>
                        <div className="flex items-center gap-2 font-mono text-xs tabular-nums shrink-0">
                          <span className="font-semibold text-slate-900">
                            {member.weeklyPoints} pts
                          </span>
                          <span className="text-slate-500">({sharePct}%)</span>
                        </div>
                      </div>
                      <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-slate-800 rounded-full transition-all duration-300"
                          style={{ width: `${Math.min(100, sharePct * 2)}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
            </div>
          </section>

          {/* Urgent Shopping & Upcoming Bills */}
          <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <h2 className="text-base font-semibold text-slate-900 font-display">
                Compra urgente y recibos
              </h2>
              <button
                type="button"
                onClick={() => onNavigate('compra')}
                className="text-xs font-medium text-blue-600 hover:text-blue-700 whitespace-nowrap"
              >
                Ir a compra
              </button>
            </div>

            <div className="divide-y divide-slate-200">
              {pendingShopping.slice(0, 3).map((item) => (
                <div
                  key={item.id}
                  className="px-6 py-3 flex items-center justify-between gap-3 hover:bg-slate-50/70 transition-colors"
                >
                  <button
                    type="button"
                    onClick={() => onToggleShoppingBought(item.id)}
                    className="flex items-center gap-3 text-left min-w-0 flex-1"
                  >
                    <ShoppingBag className="w-4 h-4 text-slate-400 shrink-0" />
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-slate-900 truncate">{item.name}</p>
                      <p className="text-xs text-slate-500">
                        {item.quantity} · {item.aisle}
                        {item.urgent ? ' · Prioritario' : ''}
                      </p>
                    </div>
                  </button>
                  <span className="text-xs font-mono tabular-nums text-slate-500 shrink-0">
                    {formatEuros(item.estimatedPrice)}
                  </span>
                </div>
              ))}

              {pendingBills.slice(0, 2).map((bill) => {
                const daysLeft = getDaysUntil(bill.dueDate);
                const isOverdue = daysLeft < 0;
                const isSoon = daysLeft >= 0 && daysLeft <= 3;
                return (
                  <div
                    key={bill.id}
                    className="px-6 py-3 flex items-center justify-between gap-3 bg-slate-50/50"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      {isOverdue ? (
                        <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
                      ) : (
                        <CalendarClock
                          className={`w-4 h-4 shrink-0 ${
                            isSoon ? 'text-amber-600' : 'text-slate-400'
                          }`}
                        />
                      )}
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-slate-900 truncate">{bill.title}</p>
                        <p
                          className={`text-xs ${
                            isOverdue
                              ? 'text-red-700 font-medium'
                              : isSoon
                              ? 'text-amber-700 font-medium'
                              : 'text-slate-500'
                          }`}
                        >
                          {isOverdue
                            ? `Vencida hace ${Math.abs(daysLeft)} día(s)`
                            : daysLeft === 0
                            ? 'Vence hoy'
                            : `Vence en ${daysLeft} día(s)`}{' '}
                          · {formatShortDate(bill.dueDate)}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onNavigate('facturas')}
                      className="text-xs font-mono font-semibold tabular-nums text-slate-900 hover:text-blue-600 shrink-0"
                    >
                      {formatEuros(bill.amount)}
                    </button>
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
