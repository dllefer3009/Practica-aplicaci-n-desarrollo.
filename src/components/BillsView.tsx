import { useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  Plus,
  Trash2,
} from 'lucide-react';
import { HouseholdState } from '../types';
import { formatEuros, formatShortDate, getDaysUntil } from '../utils/format';
import { Avatar } from './Avatar';

interface BillsViewProps {
  state: HouseholdState;
  onTogglePaid: (billId: string) => void;
  onDeleteBill: (billId: string) => void;
  onOpenNewBill: () => void;
}

interface SettlementTransfer {
  fromId: string;
  toId: string;
  amount: number;
}

export function BillsView({
  state,
  onTogglePaid,
  onDeleteBill,
  onOpenNewBill,
}: BillsViewProps) {
  const [statusFilter, setStatusFilter] = useState<'all' | 'pending' | 'paid'>('all');

  const memberMap = useMemo(() => {
    const map = new Map<string, (typeof state.members)[number]>();
    state.members.forEach((m) => map.set(m.id, m));
    return map;
  }, [state.members]);

  const pendingBills = state.bills.filter((b) => b.status === 'pending');
  const paidBills = state.bills.filter((b) => b.status === 'paid');

  const pendingTotal = pendingBills.reduce((sum, b) => sum + b.amount, 0);
  const paidTotal = paidBills.reduce((sum, b) => sum + b.amount, 0);
  const memberCount = Math.max(1, state.members.length);
  const pendingPerPerson = pendingTotal / memberCount;

  // Calculate net balances from paid shared bills
  const settlements = useMemo<SettlementTransfer[]>(() => {
    const sharedPaid = paidBills.filter((b) => b.splitEqually);
    if (sharedPaid.length === 0 || state.members.length < 2) return [];

    const paidByMember = new Map<string, number>();
    state.members.forEach((m) => paidByMember.set(m.id, 0));

    let totalShared = 0;
    sharedPaid.forEach((bill) => {
      const payer = bill.paidById || bill.responsibleId;
      if (paidByMember.has(payer)) {
        paidByMember.set(payer, (paidByMember.get(payer) ?? 0) + bill.amount);
        totalShared += bill.amount;
      }
    });

    const equalShare = totalShared / state.members.length;
    const debtors: Array<{ id: string; amount: number }> = [];
    const creditors: Array<{ id: string; amount: number }> = [];

    state.members.forEach((m) => {
      const net = (paidByMember.get(m.id) ?? 0) - equalShare;
      if (net < -0.5) debtors.push({ id: m.id, amount: -net });
      else if (net > 0.5) creditors.push({ id: m.id, amount: net });
    });

    debtors.sort((a, b) => b.amount - a.amount);
    creditors.sort((a, b) => b.amount - a.amount);

    const transfers: SettlementTransfer[] = [];
    let i = 0;
    let j = 0;
    while (i < debtors.length && j < creditors.length) {
      const transfer = Math.min(debtors[i].amount, creditors[j].amount);
      if (transfer > 0.5) {
        transfers.push({
          fromId: debtors[i].id,
          toId: creditors[j].id,
          amount: Math.round(transfer * 100) / 100,
        });
      }
      debtors[i].amount -= transfer;
      creditors[j].amount -= transfer;
      if (debtors[i].amount < 0.5) i++;
      if (creditors[j].amount < 0.5) j++;
    }
    return transfers;
  }, [paidBills, state.members]);

  const filteredBills = useMemo(() => {
    return state.bills
      .filter((b) => (statusFilter === 'all' ? true : b.status === statusFilter))
      .sort((a, b) => {
        if (a.status !== b.status) return a.status === 'pending' ? -1 : 1;
        return a.dueDate.localeCompare(b.dueDate);
      });
  }, [state.bills, statusFilter]);

  return (
    <div className="space-y-6">
      {/* Financial KPIs */}
      <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="text-xs font-medium text-slate-500">Pendiente por pagar</div>
          <div className="mt-2 text-2xl font-semibold text-slate-900 font-display tabular-nums">
            {formatEuros(pendingTotal)}
          </div>
          <p className="mt-1 text-xs text-slate-500 tabular-nums">
            {pendingBills.length} recibo{pendingBills.length === 1 ? '' : 's'} activo{pendingBills.length === 1 ? '' : 's'}
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="text-xs font-medium text-slate-500">Cuota pendiente por persona</div>
          <div className="mt-2 text-2xl font-semibold text-blue-700 font-display tabular-nums">
            {formatEuros(pendingPerPerson)}
          </div>
          <p className="mt-1 text-xs text-slate-500">
            Dividido entre {memberCount} convivientes
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="text-xs font-medium text-slate-500">Ya pagado este mes</div>
          <div className="mt-2 text-2xl font-semibold text-emerald-700 font-display tabular-nums">
            {formatEuros(paidTotal)}
          </div>
          <p className="mt-1 text-xs text-slate-500 tabular-nums">
            {paidBills.length} factura{paidBills.length === 1 ? '' : 's'} liquidada{paidBills.length === 1 ? '' : 's'}
          </p>
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Bills Table */}
        <section className="lg:col-span-8 bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
              {(
                [
                  ['all', 'Todas'],
                  ['pending', 'Pendientes'],
                  ['paid', 'Pagadas'],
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

            <button
              type="button"
              onClick={onOpenNewBill}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 transition-colors whitespace-nowrap shrink-0"
            >
              <Plus className="w-4 h-4" />
              Nueva factura
            </button>
          </div>

          {filteredBills.length === 0 ? (
            <div className="px-6 py-12 text-center">
              <p className="text-sm font-medium text-slate-700">
                No hay facturas en esta vista.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                    <th className="py-3 pl-6 pr-3">Factura / Recibo</th>
                    <th className="py-3 px-3">Estado y plazo</th>
                    <th className="py-3 px-3">Titular</th>
                    <th className="py-3 px-3 text-right">Importe</th>
                    <th className="py-3 pl-3 pr-6 text-right">Acción</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 text-sm">
                  {filteredBills.map((bill) => {
                    const responsible = memberMap.get(bill.responsibleId);
                    const paidBy = bill.paidById ? memberMap.get(bill.paidById) : undefined;
                    const daysLeft = getDaysUntil(bill.dueDate);
                    const isPaid = bill.status === 'paid';
                    const isOverdue = !isPaid && daysLeft < 0;
                    const isSoon = !isPaid && daysLeft >= 0 && daysLeft <= 3;

                    return (
                      <tr key={bill.id} className="hover:bg-slate-50/60 transition-colors">
                        <td className="py-3.5 pl-6 pr-3 min-w-[220px]">
                          <p className="font-medium text-slate-900">{bill.title}</p>
                          <div className="text-xs text-slate-500 mt-0.5 flex flex-wrap items-center gap-1.5">
                            <span>{bill.category}</span>
                            <span aria-hidden="true">·</span>
                            <span>{bill.recurring}</span>
                            {bill.splitEqually && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span className="font-mono tabular-nums">
                                  {formatEuros(bill.amount / memberCount)}/pers.
                                </span>
                              </>
                            )}
                          </div>
                          {bill.notes && (
                            <p className="text-[11px] text-slate-400 mt-1">{bill.notes}</p>
                          )}
                        </td>

                        <td className="py-3.5 px-3 whitespace-nowrap">
                          {isPaid ? (
                            <div className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700">
                              <CheckCircle2 className="w-4 h-4 shrink-0" />
                              <span>
                                Pagada {paidBy ? `por ${paidBy.name}` : ''}
                              </span>
                            </div>
                          ) : isOverdue ? (
                            <div className="inline-flex items-center gap-1.5 text-xs font-medium text-red-700">
                              <AlertCircle className="w-4 h-4 shrink-0" />
                              <span>
                                Vencida ({Math.abs(daysLeft)} d) · {formatShortDate(bill.dueDate)}
                              </span>
                            </div>
                          ) : (
                            <div
                              className={`inline-flex items-center gap-1.5 text-xs font-medium ${
                                isSoon ? 'text-amber-700' : 'text-slate-600'
                              }`}
                            >
                              <CalendarClock className="w-4 h-4 shrink-0" />
                              <span>
                                {daysLeft === 0
                                  ? 'Vence hoy'
                                  : `En ${daysLeft} día${daysLeft === 1 ? '' : 's'}`}{' '}
                                · {formatShortDate(bill.dueDate)}
                              </span>
                            </div>
                          )}
                        </td>

                        <td className="py-3.5 px-3 whitespace-nowrap">
                          <div className="flex items-center gap-2">
                            <Avatar member={responsible} size="xs" />
                            <span className="text-xs font-medium text-slate-700">
                              {responsible?.name ?? 'Hogar'}
                            </span>
                          </div>
                        </td>

                        <td className="py-3.5 px-3 text-right font-mono text-sm font-semibold tabular-nums text-slate-900 whitespace-nowrap">
                          {formatEuros(bill.amount)}
                        </td>

                        <td className="py-3.5 pl-3 pr-6 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => onTogglePaid(bill.id)}
                              className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap ${
                                isPaid
                                  ? 'border-slate-200 text-slate-600 hover:bg-slate-50'
                                  : 'border-blue-600 text-blue-700 bg-blue-50/50 hover:bg-blue-50'
                              }`}
                            >
                              {isPaid ? 'Reabrir' : 'Marcar pagada'}
                            </button>
                            <button
                              type="button"
                              onClick={() => onDeleteBill(bill.id)}
                              className="p-1.5 text-slate-400 hover:text-red-600 rounded-md hover:bg-red-50 transition-colors"
                              aria-label={`Eliminar ${bill.title}`}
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

        {/* Simplified Debt Settlement */}
        <section className="lg:col-span-4 bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200">
            <h3 className="text-sm font-semibold text-slate-900 font-display">
              Ajuste de cuentas entre convivientes
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Calculado automáticamente según los recibos compartidos ya pagados
            </p>
          </div>

          <div className="p-6">
            {settlements.length === 0 ? (
              <p className="text-xs text-slate-500 text-center py-6">
                Las cuentas compartidas están equilibradas en este momento.
              </p>
            ) : (
              <ul className="space-y-3">
                {settlements.map((s, idx) => {
                  const from = memberMap.get(s.fromId);
                  const to = memberMap.get(s.toId);
                  return (
                    <li
                      key={`${s.fromId}-${s.toId}-${idx}`}
                      className="p-3.5 rounded-lg border border-slate-200 bg-slate-50/60 flex items-center justify-between gap-2"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <Avatar member={from} size="xs" />
                        <span className="text-xs font-medium text-slate-900 truncate">
                          {from?.name}
                        </span>
                        <ArrowRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <Avatar member={to} size="xs" />
                        <span className="text-xs font-medium text-slate-900 truncate">
                          {to?.name}
                        </span>
                      </div>
                      <span className="text-xs font-mono font-semibold tabular-nums text-blue-700 shrink-0">
                        {formatEuros(s.amount)}
                      </span>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
