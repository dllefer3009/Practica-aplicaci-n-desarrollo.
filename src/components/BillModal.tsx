import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { BillCategory, BillReminder, Member } from '../types';

interface BillModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (bill: Omit<BillReminder, 'id' | 'status'>) => void;
  members: Member[];
}

const BILL_CATEGORIES: BillCategory[] = [
  'Alquiler',
  'Luz',
  'Agua',
  'Gas',
  'Internet',
  'Comunidad',
  'Compra',
  'Otros',
];

export function BillModal({ isOpen, onClose, onSave, members }: BillModalProps) {
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<BillCategory>('Luz');
  const [amount, setAmount] = useState('');
  const [dueDate, setDueDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [responsibleId, setResponsibleId] = useState(members[0]?.id ?? '');
  const [recurring, setRecurring] = useState<'Mensual' | 'Bimestral' | 'Puntual'>('Mensual');
  const [splitEqually, setSplitEqually] = useState(true);
  const [notes, setNotes] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setTitle('');
    setCategory('Luz');
    setAmount('');
    setDueDate(new Date().toISOString().slice(0, 10));
    setResponsibleId(members[0]?.id ?? '');
    setRecurring('Mensual');
    setSplitEqually(true);
    setNotes('');
  }, [isOpen, members]);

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
    const parsedAmount = parseFloat(amount.replace(',', '.'));
    if (!title.trim() || isNaN(parsedAmount) || parsedAmount <= 0) return;
    onSave({
      title: title.trim(),
      category,
      amount: Math.round(parsedAmount * 100) / 100,
      dueDate,
      responsibleId,
      recurring,
      splitEqually,
      notes: notes.trim() || undefined,
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-[2px] p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="bill-modal-title"
    >
      <div
        className="w-full max-w-lg rounded-xl bg-white border border-slate-200 shadow-lg overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
          <h2 id="bill-modal-title" className="text-lg font-semibold text-slate-900 font-display">
            Añadir factura o recibo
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
            <label htmlFor="bill-title" className="block text-sm font-medium text-slate-700 mb-1.5">
              Concepto de la factura o recibo
            </label>
            <input
              id="bill-title"
              type="text"
              required
              autoFocus
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ej. Factura gas natural diciembre"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="bill-category" className="block text-sm font-medium text-slate-700 mb-1.5">
                Categoría
              </label>
              <select
                id="bill-category"
                value={category}
                onChange={(e) => setCategory(e.target.value as BillCategory)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
              >
                {BILL_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="bill-amount" className="block text-sm font-medium text-slate-700 mb-1.5">
                Importe total (€)
              </label>
              <input
                id="bill-amount"
                type="number"
                step="0.01"
                min="0.01"
                required
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="64.50"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono tabular-nums text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label htmlFor="bill-due" className="block text-sm font-medium text-slate-700 mb-1.5">
                Fecha límite
              </label>
              <input
                id="bill-due"
                type="date"
                required
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono tabular-nums text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <div>
              <label htmlFor="bill-resp" className="block text-sm font-medium text-slate-700 mb-1.5">
                Titular / Gestiona
              </label>
              <select
                id="bill-resp"
                value={responsibleId}
                onChange={(e) => setResponsibleId(e.target.value)}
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
              <label htmlFor="bill-rec" className="block text-sm font-medium text-slate-700 mb-1.5">
                Periodicidad
              </label>
              <select
                id="bill-rec"
                value={recurring}
                onChange={(e) => setRecurring(e.target.value as 'Mensual' | 'Bimestral' | 'Puntual')}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
              >
                <option value="Mensual">Mensual</option>
                <option value="Bimestral">Bimestral</option>
                <option value="Puntual">Puntual</option>
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="bill-notes" className="block text-sm font-medium text-slate-700 mb-1.5">
              Nota opcional
            </label>
            <input
              id="bill-notes"
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Ej. Domiciliado en cuenta común, revisar lectura"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>

          <label className="flex items-start gap-3 pt-1 cursor-pointer">
            <input
              type="checkbox"
              checked={splitEqually}
              onChange={(e) => setSplitEqually(e.target.checked)}
              className="mt-0.5 h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-600"
            />
            <span className="text-sm text-slate-600">
              Dividir a partes iguales entre todos los convivientes ({members.length} personas)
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
              Guardar factura
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
