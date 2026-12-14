import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import {
  ChoreTask,
  Member,
  RoomName,
  TaskCategory,
  TaskFrequency,
} from '../types';
import { DAYS_OF_WEEK, getTodayDayIndex } from '../data/initialState';

interface TaskModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (taskData: Omit<ChoreTask, 'id' | 'status'>) => void;
  members: Member[];
  initialDayOfWeek?: number;
  editingTask?: ChoreTask | null;
}

const ROOMS: RoomName[] = [
  'Cocina',
  'Baño',
  'Salón',
  'Dormitorios',
  'Zonas comunes',
  'Exterior',
];

const CATEGORIES: TaskCategory[] = [
  'Limpieza',
  'Cocina',
  'Compras',
  'Mantenimiento',
  'Otros',
];

const FREQUENCIES: TaskFrequency[] = [
  'Diaria',
  'Cada 3 días',
  'Semanal',
  'Quincenal',
  'Puntual',
];

export function TaskModal({
  isOpen,
  onClose,
  onSave,
  members,
  initialDayOfWeek,
  editingTask,
}: TaskModalProps) {
  const [title, setTitle] = useState('');
  const [room, setRoom] = useState<RoomName>('Cocina');
  const [category, setCategory] = useState<TaskCategory>('Limpieza');
  const [assigneeId, setAssigneeId] = useState(members[0]?.id ?? '');
  const [dayOfWeek, setDayOfWeek] = useState<number>(initialDayOfWeek ?? getTodayDayIndex());
  const [frequency, setFrequency] = useState<TaskFrequency>('Semanal');
  const [points, setPoints] = useState(20);
  const [estimatedMinutes, setEstimatedMinutes] = useState(20);
  const [autoRotate, setAutoRotate] = useState(true);

  useEffect(() => {
    if (!isOpen) return;
    if (editingTask) {
      setTitle(editingTask.title);
      setRoom(editingTask.room);
      setCategory(editingTask.category);
      setAssigneeId(editingTask.assigneeId);
      setDayOfWeek(editingTask.dayOfWeek);
      setFrequency(editingTask.frequency);
      setPoints(editingTask.points);
      setEstimatedMinutes(editingTask.estimatedMinutes);
      setAutoRotate(editingTask.autoRotate);
    } else {
      setTitle('');
      setRoom('Cocina');
      setCategory('Limpieza');
      setAssigneeId(members[0]?.id ?? '');
      setDayOfWeek(initialDayOfWeek ?? getTodayDayIndex());
      setFrequency('Semanal');
      setPoints(20);
      setEstimatedMinutes(20);
      setAutoRotate(true);
    }
  }, [isOpen, editingTask, initialDayOfWeek, members]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    onSave({
      title: title.trim(),
      room,
      category,
      assigneeId,
      dayOfWeek,
      frequency,
      points: Math.max(5, Number(points) || 15),
      estimatedMinutes: Math.max(5, Number(estimatedMinutes) || 15),
      autoRotate,
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-[2px] p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="task-modal-title"
    >
      <div
        className="w-full max-w-lg rounded-xl bg-white border border-slate-200 shadow-lg overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
          <h2 id="task-modal-title" className="text-lg font-semibold text-slate-900 font-display">
            {editingTask ? 'Editar tarea doméstica' : 'Nueva tarea doméstica'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors"
            aria-label="Cerrar ventana"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label htmlFor="task-title" className="block text-sm font-medium text-slate-700 mb-1.5">
              Nombre de la tarea
            </label>
            <input
              id="task-title"
              type="text"
              required
              autoFocus
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ej. Limpiar ducha y mampara del baño"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-transparent"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="task-room" className="block text-sm font-medium text-slate-700 mb-1.5">
                Estancia
              </label>
              <select
                id="task-room"
                value={room}
                onChange={(e) => setRoom(e.target.value as RoomName)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
              >
                {ROOMS.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="task-category" className="block text-sm font-medium text-slate-700 mb-1.5">
                Categoría
              </label>
              <select
                id="task-category"
                value={category}
                onChange={(e) => setCategory(e.target.value as TaskCategory)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="task-assignee" className="block text-sm font-medium text-slate-700 mb-1.5">
                Responsable asignado
              </label>
              <select
                id="task-assignee"
                value={assigneeId}
                onChange={(e) => setAssigneeId(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
              >
                {members.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="task-day" className="block text-sm font-medium text-slate-700 mb-1.5">
                Día en calendario
              </label>
              <select
                id="task-day"
                value={dayOfWeek}
                onChange={(e) => setDayOfWeek(Number(e.target.value))}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
              >
                {DAYS_OF_WEEK.map((d, idx) => (
                  <option key={d} value={idx}>
                    {d}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-4">
            <div>
              <label htmlFor="task-freq" className="block text-sm font-medium text-slate-700 mb-1.5">
                Frecuencia
              </label>
              <select
                id="task-freq"
                value={frequency}
                onChange={(e) => setFrequency(e.target.value as TaskFrequency)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
              >
                {FREQUENCIES.map((f) => (
                  <option key={f} value={f}>
                    {f}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="task-points" className="block text-sm font-medium text-slate-700 mb-1.5">
                Puntos
              </label>
              <input
                id="task-points"
                type="number"
                min={5}
                max={150}
                step={5}
                value={points}
                onChange={(e) => setPoints(Number(e.target.value))}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono tabular-nums text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <div>
              <label htmlFor="task-minutes" className="block text-sm font-medium text-slate-700 mb-1.5">
                Duración (min)
              </label>
              <input
                id="task-minutes"
                type="number"
                min={5}
                max={180}
                step={5}
                value={estimatedMinutes}
                onChange={(e) => setEstimatedMinutes(Number(e.target.value))}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono tabular-nums text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
          </div>

          <label className="flex items-start gap-3 pt-1 cursor-pointer">
            <input
              type="checkbox"
              checked={autoRotate}
              onChange={(e) => setAutoRotate(e.target.checked)}
              className="mt-0.5 h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-600"
            />
            <span className="text-sm text-slate-600">
              Incluir en rotación semanal automática entre convivientes
            </span>
          </label>

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-200">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-slate-700 rounded-lg border border-slate-200 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 transition-colors whitespace-nowrap shrink-0"
            >
              {editingTask ? 'Guardar cambios' : 'Crear tarea'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
