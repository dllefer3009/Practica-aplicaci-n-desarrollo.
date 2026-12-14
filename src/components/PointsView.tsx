import React, { useMemo, useState } from 'react';
import { Award, Flame, Gift, Plus, Trophy } from 'lucide-react';
import { HouseholdState, RewardItem } from '../types';
import { formatRelativeTime } from '../utils/format';
import { Avatar } from './Avatar';

interface PointsViewProps {
  state: HouseholdState;
  onRedeemReward: (reward: RewardItem) => void;
  onAddReward: (reward: Omit<RewardItem, 'id'>) => void;
}

export function PointsView({ state, onRedeemReward, onAddReward }: PointsViewProps) {
  const [newTitle, setNewTitle] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [newCost, setNewCost] = useState(50);

  const activeMember = state.members.find((m) => m.id === state.activeMemberId);

  const memberMap = useMemo(() => {
    const map = new Map<string, (typeof state.members)[number]>();
    state.members.forEach((m) => map.set(m.id, m));
    return map;
  }, [state.members]);

  const rankedMembers = useMemo(() => {
    return state.members
      .slice()
      .sort((a, b) => b.weeklyPoints - a.weeklyPoints || b.points - a.points);
  }, [state.members]);

  const handleCreateReward = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    onAddReward({
      title: newTitle.trim(),
      description: newDesc.trim() || 'Recompensa acordada por el hogar.',
      costPoints: Math.max(10, Number(newCost) || 50),
    });
    setNewTitle('');
    setNewDesc('');
    setNewCost(50);
  };

  return (
    <div className="space-y-6">
      {/* Leaderboard */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-slate-900 font-display">
              Ranking de colaboración semanal
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Objetivo semanal por persona: {state.settings.weeklyGoalPoints} puntos · Saldo actual de{' '}
              <span className="font-medium text-slate-700">{activeMember?.name}</span>:{' '}
              <span className="font-mono font-semibold text-blue-700 tabular-nums">
                {activeMember?.points ?? 0} pts
              </span>
            </p>
          </div>
          <div className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600">
            <Trophy className="w-4 h-4 text-amber-600" />
            <span>Sistema de incentivos activo</span>
          </div>
        </div>

        <div className="divide-y divide-slate-200">
          {rankedMembers.map((member, idx) => {
            const goalPct = Math.min(
              100,
              Math.round((member.weeklyPoints / Math.max(1, state.settings.weeklyGoalPoints)) * 100)
            );
            const isActive = member.id === state.activeMemberId;
            return (
              <div
                key={member.id}
                className={`px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                  isActive ? 'bg-blue-50/40' : ''
                }`}
              >
                <div className="flex items-center gap-4 min-w-0">
                  <span className="w-6 text-sm font-mono font-semibold tabular-nums text-slate-400">
                    0{idx + 1}
                  </span>
                  <Avatar member={member} size="md" />
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-semibold text-slate-900 truncate">
                        {member.name}
                      </p>
                      {isActive && (
                        <span className="text-xs font-medium text-blue-700">· Tú</span>
                      )}
                    </div>
                    <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                      <span className="tabular-nums">{member.completedCount} tareas</span>
                      <span aria-hidden="true">·</span>
                      <span className="inline-flex items-center gap-1 tabular-nums">
                        <Flame className="w-3.5 h-3.5 text-amber-600" />
                        Racha {member.streakDays} días
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">
                        Acumulado: {member.points} pts
                      </span>
                    </div>
                  </div>
                </div>

                <div className="sm:w-64 space-y-1.5 shrink-0">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-500">Esta semana</span>
                    <span className="font-mono font-semibold tabular-nums text-slate-900">
                      {member.weeklyPoints} / {state.settings.weeklyGoalPoints} pts
                    </span>
                  </div>
                  <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${
                        idx === 0 ? 'bg-blue-600' : 'bg-slate-700'
                      }`}
                      style={{ width: `${goalPct}%` }}
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Rewards + Activity Ledger */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <section className="lg:col-span-7 bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
            <div>
              <h3 className="text-sm font-semibold text-slate-900 font-display">
                Recompensas canjeables en casa
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Canjea tus puntos acumulados como {activeMember?.name}
              </p>
            </div>
            <Gift className="w-4 h-4 text-slate-400" />
          </div>

          <div className="divide-y divide-slate-200">
            {state.rewards.map((reward) => {
              const canAfford = (activeMember?.points ?? 0) >= reward.costPoints;
              return (
                <div
                  key={reward.id}
                  className="px-6 py-4 flex items-center justify-between gap-4 hover:bg-slate-50/70 transition-colors"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-slate-900">{reward.title}</p>
                    <p className="text-xs text-slate-500 mt-0.5">{reward.description}</p>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <span className="text-xs font-mono font-semibold tabular-nums text-slate-700">
                      {reward.costPoints} pts
                    </span>
                    <button
                      type="button"
                      disabled={!canAfford}
                      onClick={() => onRedeemReward(reward)}
                      className={`px-3.5 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap ${
                        canAfford
                          ? 'bg-blue-600 text-white hover:bg-blue-700'
                          : 'bg-slate-100 text-slate-400 cursor-not-allowed'
                      }`}
                    >
                      Canjear
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          <form
            onSubmit={handleCreateReward}
            className="p-5 bg-slate-50 border-t border-slate-200 grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-center"
          >
            <input
              type="text"
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="Nueva recompensa doméstica..."
              className="sm:col-span-5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
            <input
              type="text"
              value={newDesc}
              onChange={(e) => setNewDesc(e.target.value)}
              placeholder="Descripción breve"
              className="sm:col-span-4 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
            <input
              type="number"
              min={10}
              step={10}
              value={newCost}
              onChange={(e) => setNewCost(Number(e.target.value))}
              aria-label="Coste en puntos"
              className="sm:col-span-1 rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-xs font-mono tabular-nums text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
            <button
              type="submit"
              className="sm:col-span-2 inline-flex items-center justify-center gap-1 px-3 py-1.5 text-xs font-medium text-slate-900 bg-white border border-slate-300 rounded-lg hover:bg-slate-100 transition-colors whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" />
              Crear
            </button>
          </form>
        </section>

        {/* Recent Points Activity */}
        <section className="lg:col-span-5 bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
            <h3 className="text-sm font-semibold text-slate-900 font-display">
              Historial de movimientos
            </h3>
            <Award className="w-4 h-4 text-slate-400" />
          </div>

          <ul className="divide-y divide-slate-200">
            {state.activity.slice(0, 10).map((entry) => {
              const member = memberMap.get(entry.memberId);
              return (
                <li key={entry.id} className="px-6 py-3 flex items-start justify-between gap-3">
                  <div className="flex items-start gap-2.5 min-w-0">
                    <Avatar member={member} size="xs" className="mt-0.5" />
                    <div className="min-w-0">
                      <p className="text-xs text-slate-800 leading-snug">
                        <span className="font-semibold">{member?.name ?? 'Hogar'}</span>{' '}
                        {entry.summary}
                      </p>
                      <p className="text-[11px] text-slate-400 mt-0.5">
                        {formatRelativeTime(entry.timestamp)}
                      </p>
                    </div>
                  </div>
                  {entry.pointsDelta !== 0 && (
                    <span
                      className={`text-xs font-mono font-semibold tabular-nums shrink-0 ${
                        entry.pointsDelta > 0 ? 'text-emerald-700' : 'text-amber-700'
                      }`}
                    >
                      {entry.pointsDelta > 0 ? `+${entry.pointsDelta}` : entry.pointsDelta} pts
                    </span>
                  )}
                </li>
              );
            })}
          </ul>
        </section>
      </div>
    </div>
  );
}
