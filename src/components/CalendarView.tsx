import { useMemo, useState } from 'react';
import { CheckCircle2, Circle, Plus, RefreshCw } from 'lucide-react';
import { HouseholdState, RoomName } from '../types';
import { DAYS_OF_WEEK, DAYS_SHORT, getTodayDayIndex } from '../data/initialState';
import { Avatar } from './Avatar';

interface CalendarViewProps {
  state: HouseholdState;
  onToggleTask: (taskId: string) => void;
  onReassignTask: (taskId: string, newMemberId: string) => void;
  onRotateWeekly: () => void;
  onOpenNewTaskForDay: (dayOfWeek: number) => void;
}

const ROOMS: ('Todas' | RoomName)[] = [
  'Todas',
  'Cocina',
  'Baño',
  'Salón',
  'Zonas comunes',
  'Exterior',
  'Dormitorios',
];

export function CalendarView({
  state,
  onToggleTask,
  onReassignTask,
  onRotateWeekly,
  onOpenNewTaskForDay,
}: CalendarViewProps) {
  const [roomFilter, setRoomFilter] = useState<'Todas' | RoomName>('Todas');
  const [memberFilter, setMemberFilter] = useState<string>('all');
  const todayIndex = getTodayDayIndex();

  const memberMap = useMemo(() => {
    const map = new Map<string, (typeof state.members)[number]>();
    state.members.forEach((m) => map.set(m.id, m));
    return map;
  }, [state.members]);

  const tasksByDay = useMemo(() => {
    return DAYS_OF_WEEK.map((_, dayIdx) =>
      state.tasks
        .filter((t) => t.dayOfWeek === dayIdx)
        .filter((t) => (roomFilter === 'Todas' ? true : t.room === roomFilter))
        .filter((t) => (memberFilter === 'all' ? true : t.assigneeId === memberFilter))
    );
  }, [state.tasks, roomFilter, memberFilter]);

  const roomCoverage = useMemo(() => {
    const rooms: RoomName[] = ['Cocina', 'Baño', 'Salón', 'Zonas comunes', 'Exterior'];
    return rooms.map((room) => {
      const roomTasks = state.tasks.filter((t) => t.room === room);
      const pending = roomTasks.filter((t) => t.status === 'pending').length;
      const done = roomTasks.filter((t) => t.status === 'done').length;
      const responsibleIds = Array.from(new Set(roomTasks.map((t) => t.assigneeId)));
      return { room, total: roomTasks.length, pending, done, responsibleIds };
    });
  }, [state.tasks]);

  return (
    <div className="space-y-6">
      {/* Calendar Controls */}
      <section className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <h2 className="text-base font-semibold text-slate-900 font-display">
            Calendario semanal de limpieza
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Visualiza qué día toca cada estancia y rota los turnos automáticamente cada semana
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <select
            value={roomFilter}
            onChange={(e) => setRoomFilter(e.target.value as 'Todas' | RoomName)}
            aria-label="Filtrar calendario por estancia"
            className="px-3 py-2 text-xs font-medium border border-slate-200 rounded-lg bg-white text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-600"
          >
            {ROOMS.map((r) => (
              <option key={r} value={r}>
                Estancia: {r}
              </option>
            ))}
          </select>

          <select
            value={memberFilter}
            onChange={(e) => setMemberFilter(e.target.value)}
            aria-label="Filtrar calendario por conviviente"
            className="px-3 py-2 text-xs font-medium border border-slate-200 rounded-lg bg-white text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-600"
          >
            <option value="all">Todos los convivientes</option>
            {state.members.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={onRotateWeekly}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 transition-colors whitespace-nowrap shrink-0"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Rotar turnos semanales
          </button>
        </div>
      </section>

      {/* 7-Day Schedule Grid */}
      <section className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-7 gap-3">
        {DAYS_OF_WEEK.map((dayName, dayIdx) => {
          const isToday = dayIdx === todayIndex;
          const dayTasks = tasksByDay[dayIdx];
          return (
            <div
              key={dayName}
              className={`bg-white border rounded-xl flex flex-col min-h-[260px] ${
                isToday ? 'border-blue-600 ring-1 ring-blue-600/20' : 'border-slate-200'
              }`}
            >
              <div
                className={`px-3.5 py-3 border-b flex items-center justify-between ${
                  isToday ? 'bg-blue-50/60 border-blue-100' : 'bg-slate-50/70 border-slate-200'
                }`}
              >
                <div>
                  <div className="text-xs font-semibold text-slate-900">
                    <span className="xl:hidden">{dayName}</span>
                    <span className="hidden xl:inline">{DAYS_SHORT[dayIdx]}</span>
                    {isToday && (
                      <span className="ml-1.5 text-blue-700 font-medium">· Hoy</span>
                    )}
                  </div>
                  <div className="text-[11px] text-slate-500 font-mono tabular-nums">
                    {dayTasks.length} tarea{dayTasks.length === 1 ? '' : 's'}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onOpenNewTaskForDay(dayIdx)}
                  className="p-1.5 rounded-md text-slate-500 hover:text-blue-600 hover:bg-white transition-colors"
                  aria-label={`Añadir tarea el ${dayName}`}
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>

              <div className="p-2.5 space-y-2 flex-1">
                {dayTasks.length === 0 ? (
                  <p className="text-xs text-slate-400 text-center py-8">Sin tareas</p>
                ) : (
                  dayTasks.map((task) => {
                    const isDone = task.status === 'done';
                    const assignee = memberMap.get(task.assigneeId);
                    return (
                      <div
                        key={task.id}
                        className={`p-2.5 rounded-lg border transition-colors ${
                          isDone
                            ? 'bg-slate-50 border-slate-200/80 opacity-75'
                            : 'bg-white border-slate-200 hover:border-slate-300'
                        }`}
                      >
                        <div className="flex items-start gap-2">
                          <button
                            type="button"
                            onClick={() => onToggleTask(task.id)}
                            className="mt-0.5 text-slate-400 hover:text-blue-600 shrink-0"
                            aria-label={isDone ? 'Marcar pendiente' : 'Completar'}
                          >
                            {isDone ? (
                              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                            ) : (
                              <Circle className="w-4 h-4" />
                            )}
                          </button>
                          <div className="min-w-0 flex-1">
                            <p
                              className={`text-xs font-medium leading-snug ${
                                isDone ? 'line-through text-slate-400' : 'text-slate-900'
                              }`}
                            >
                              {task.title}
                            </p>
                            <p className="text-[11px] text-slate-500 mt-1">
                              {task.room} · {task.points} pts
                            </p>
                          </div>
                        </div>

                        <div className="mt-2 pt-2 border-t border-slate-100 flex items-center justify-between gap-2">
                          <div className="flex items-center gap-1.5 min-w-0">
                            <Avatar member={assignee} size="xs" />
                            <select
                              value={task.assigneeId}
                              onChange={(e) => onReassignTask(task.id, e.target.value)}
                              aria-label={`Cambiar responsable de ${task.title}`}
                              className="text-[11px] font-medium text-slate-700 bg-transparent focus:outline-none cursor-pointer truncate"
                            >
                              {state.members.map((m) => (
                                <option key={m.id} value={m.id}>
                                  {m.name}
                                </option>
                              ))}
                            </select>
                          </div>
                          {task.autoRotate && (
                            <span className="text-[10px] text-slate-400 shrink-0">Rotativa</span>
                          )}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          );
        })}
      </section>

      {/* Room Coverage Summary */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200">
          <h3 className="text-sm font-semibold text-slate-900 font-display">
            Resumen por estancia de la casa
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                <th className="py-3 pl-6 pr-3">Estancia</th>
                <th className="py-3 px-3">Responsables esta semana</th>
                <th className="py-3 px-3 text-right">Completadas</th>
                <th className="py-3 pl-3 pr-6 text-right">Pendientes</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-sm">
              {roomCoverage.map((row) => (
                <tr key={row.room} className="hover:bg-slate-50/60">
                  <td className="py-3 pl-6 pr-3 font-medium text-slate-900">{row.room}</td>
                  <td className="py-3 px-3">
                    <div className="flex items-center gap-2 flex-wrap">
                      {row.responsibleIds.length === 0 ? (
                        <span className="text-xs text-slate-400">Sin asignar</span>
                      ) : (
                        row.responsibleIds.map((id) => {
                          const m = memberMap.get(id);
                          return (
                            <span key={id} className="inline-flex items-center gap-1.5 text-xs text-slate-700">
                              <Avatar member={m} size="xs" />
                              <span>{m?.name}</span>
                            </span>
                          );
                        })
                      )}
                    </div>
                  </td>
                  <td className="py-3 px-3 text-right font-mono text-xs tabular-nums text-emerald-700">
                    {row.done}
                  </td>
                  <td className="py-3 pl-3 pr-6 text-right font-mono text-xs tabular-nums text-slate-700">
                    {row.pending}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
