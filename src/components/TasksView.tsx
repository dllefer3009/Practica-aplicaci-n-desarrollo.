import { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Circle,
  Pencil,
  Plus,
  Scale,
  Search,
  Trash2,
} from 'lucide-react';
import { ChoreTask, HouseholdState, RoomName } from '../types';
import { DAYS_OF_WEEK } from '../data/initialState';
import { Avatar } from './Avatar';

interface TasksViewProps {
  state: HouseholdState;
  onToggleTask: (taskId: string) => void;
  onReassignTask: (taskId: string, newMemberId: string) => void;
  onDeleteTask: (taskId: string) => void;
  onOpenNewTask: () => void;
  onEditTask: (task: ChoreTask) => void;
  onFairAssign: () => void;
}

const ROOM_FILTERS: ('Todas' | RoomName)[] = [
  'Todas',
  'Cocina',
  'Baño',
  'Salón',
  'Zonas comunes',
  'Exterior',
  'Dormitorios',
];

export function TasksView({
  state,
  onToggleTask,
  onReassignTask,
  onDeleteTask,
  onOpenNewTask,
  onEditTask,
  onFairAssign,
}: TasksViewProps) {
  const [search, setSearch] = useState('');
  const [memberFilter, setMemberFilter] = useState<string>('all');
  const [roomFilter, setRoomFilter] = useState<'Todas' | RoomName>('Todas');
  const [statusFilter, setStatusFilter] = useState<'all' | 'pending' | 'done'>('all');

  const memberMap = useMemo(() => {
    const map = new Map<string, (typeof state.members)[number]>();
    state.members.forEach((m) => map.set(m.id, m));
    return map;
  }, [state.members]);

  const filteredTasks = useMemo(() => {
    return state.tasks
      .filter((t) => {
        if (memberFilter !== 'all' && t.assigneeId !== memberFilter) return false;
        if (roomFilter !== 'Todas' && t.room !== roomFilter) return false;
        if (statusFilter !== 'all' && t.status !== statusFilter) return false;
        if (
          search.trim() &&
          !t.title.toLowerCase().includes(search.trim().toLowerCase()) &&
          !t.room.toLowerCase().includes(search.trim().toLowerCase())
        ) {
          return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (a.status !== b.status) return a.status === 'pending' ? -1 : 1;
        return a.dayOfWeek - b.dayOfWeek;
      });
  }, [state.tasks, memberFilter, roomFilter, statusFilter, search]);

  const memberWorkload = useMemo(() => {
    return state.members.map((m) => {
      const assigned = state.tasks.filter((t) => t.assigneeId === m.id && t.status === 'pending');
      const totalMinutes = assigned.reduce((sum, t) => sum + t.estimatedMinutes, 0);
      return {
        member: m,
        pendingCount: assigned.length,
        totalMinutes,
      };
    });
  }, [state.members, state.tasks]);

  return (
    <div className="space-y-6">
      {/* Workload Summary by Member */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {memberWorkload.map(({ member, pendingCount, totalMinutes }) => (
          <button
            key={member.id}
            type="button"
            onClick={() =>
              setMemberFilter((prev) => (prev === member.id ? 'all' : member.id))
            }
            className={`text-left bg-white border rounded-xl p-4 transition-colors flex items-center justify-between gap-3 ${
              memberFilter === member.id
                ? 'border-blue-600 ring-1 ring-blue-600'
                : 'border-slate-200 hover:border-slate-300'
            }`}
          >
            <div className="flex items-center gap-3 min-w-0">
              <Avatar member={member} size="md" />
              <div className="min-w-0">
                <p className="text-sm font-semibold text-slate-900 truncate">{member.name}</p>
                <p className="text-xs text-slate-500 tabular-nums">
                  {pendingCount} pendiente{pendingCount === 1 ? '' : 's'} · {totalMinutes} min
                </p>
              </div>
            </div>
            <span className="text-xs font-mono font-medium text-blue-700 tabular-nums shrink-0">
              {member.weeklyPoints} pts
            </span>
          </button>
        ))}
      </section>

      {/* Filters & Fair Distribution Toolbar */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="flex flex-wrap items-center gap-3">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Buscar tarea o estancia..."
                className="pl-9 pr-3 py-2 text-sm border border-slate-200 rounded-lg bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600 w-60"
              />
            </div>

            <select
              value={roomFilter}
              onChange={(e) => setRoomFilter(e.target.value as 'Todas' | RoomName)}
              aria-label="Filtrar por estancia"
              className="px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-600"
            >
              {ROOM_FILTERS.map((r) => (
                <option key={r} value={r}>
                  Estancia: {r}
                </option>
              ))}
            </select>

            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
              {(
                [
                  ['all', 'Todas'],
                  ['pending', 'Pendientes'],
                  ['done', 'Hechas'],
                ] as const
              ).map(([value, label]) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => setStatusFilter(value)}
                  className={`px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    statusFilter === value
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={onFairAssign}
              className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
            >
              <Scale className="w-4 h-4 text-blue-600" />
              Reparto equitativo automático
            </button>
            <button
              type="button"
              onClick={onOpenNewTask}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 transition-colors whitespace-nowrap shrink-0"
            >
              <Plus className="w-4 h-4" />
              Añadir tarea
            </button>
          </div>
        </div>

        {/* High-Density Task Table */}
        {filteredTasks.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <p className="text-sm font-medium text-slate-700">
              No hay tareas que coincidan con los filtros actuales.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setMemberFilter('all');
                setRoomFilter('Todas');
                setStatusFilter('all');
              }}
              className="mt-3 text-xs font-medium text-blue-600 hover:text-blue-700"
            >
              Limpiar filtros
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                  <th className="py-3 pl-6 pr-3 w-10">Estado</th>
                  <th className="py-3 px-3">Tarea y detalles</th>
                  <th className="py-3 px-3">Día</th>
                  <th className="py-3 px-3">Responsable</th>
                  <th className="py-3 px-3 text-right">Puntos</th>
                  <th className="py-3 pl-3 pr-6 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-sm">
                {filteredTasks.map((task) => {
                  const isDone = task.status === 'done';
                  const assignee = memberMap.get(task.assigneeId);
                  return (
                    <tr
                      key={task.id}
                      className="hover:bg-slate-50/70 transition-colors group"
                    >
                      <td className="py-3 pl-6 pr-3">
                        <button
                          type="button"
                          onClick={() => onToggleTask(task.id)}
                          className="text-slate-400 hover:text-blue-600 transition-colors flex items-center justify-center"
                          aria-label={isDone ? 'Marcar como pendiente' : 'Marcar como completada'}
                        >
                          {isDone ? (
                            <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                          ) : (
                            <Circle className="w-5 h-5" />
                          )}
                        </button>
                      </td>
                      <td className="py-3 px-3 min-w-[240px]">
                        <p
                          className={`font-medium ${
                            isDone ? 'line-through text-slate-400' : 'text-slate-900'
                          }`}
                        >
                          {task.title}
                        </p>
                        <div className="text-xs text-slate-500 mt-0.5 flex flex-wrap items-center gap-1.5">
                          <span>{task.room}</span>
                          <span aria-hidden="true">·</span>
                          <span>{task.category}</span>
                          <span aria-hidden="true">·</span>
                          <span>{task.frequency}</span>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono tabular-nums">{task.estimatedMinutes} min</span>
                          {task.autoRotate && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="text-slate-600">Rotativa</span>
                            </>
                          )}
                        </div>
                      </td>
                      <td className="py-3 px-3 text-xs text-slate-700 whitespace-nowrap">
                        {DAYS_OF_WEEK[task.dayOfWeek]}
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap">
                        <div className="flex items-center gap-2">
                          <Avatar member={assignee} size="xs" />
                          <select
                            value={task.assigneeId}
                            onChange={(e) => onReassignTask(task.id, e.target.value)}
                            aria-label={`Reasignar ${task.title}`}
                            className="text-xs font-medium text-slate-700 bg-transparent border border-transparent hover:border-slate-200 focus:border-blue-600 rounded px-1.5 py-1 focus:outline-none cursor-pointer"
                          >
                            {state.members.map((m) => (
                              <option key={m.id} value={m.id}>
                                {m.name}
                              </option>
                            ))}
                          </select>
                        </div>
                      </td>
                      <td className="py-3 px-3 text-right font-mono text-xs font-medium tabular-nums text-blue-700 whitespace-nowrap">
                        +{task.points} pts
                      </td>
                      <td className="py-3 pl-3 pr-6 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => onEditTask(task)}
                            className="p-1.5 text-slate-400 hover:text-slate-700 rounded-md hover:bg-slate-100 transition-colors"
                            aria-label={`Editar ${task.title}`}
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteTask(task.id)}
                            className="p-1.5 text-slate-400 hover:text-red-600 rounded-md hover:bg-red-50 transition-colors"
                            aria-label={`Eliminar ${task.title}`}
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
