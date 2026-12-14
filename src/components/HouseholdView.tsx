import React, { useEffect, useState } from 'react';
import { Check, Copy, KeyRound, Plus, RotateCcw, Trash2, Users } from 'lucide-react';
import { HouseholdSettings, HouseholdState } from '../types';
import { Avatar } from './Avatar';

interface HouseholdViewProps {
  state: HouseholdState;
  onSelectActiveMember: (memberId: string) => void;
  onAddMember: (name: string, roleLabel: string) => void;
  onRemoveMember: (memberId: string) => void;
  onUpdateSettings: (settings: HouseholdSettings) => void;
  onJoinHousehold: (householdId: string, inviteCode: string) => Promise<void>;
  onResetDemo: () => void;
}

export function HouseholdView({
  state,
  onSelectActiveMember,
  onAddMember,
  onRemoveMember,
  onUpdateSettings,
  onJoinHousehold,
  onResetDemo,
}: HouseholdViewProps) {
  const [houseName, setHouseName] = useState(state.settings.houseName);
  const [houseMode, setHouseMode] = useState<HouseholdSettings['houseMode']>(
    state.settings.houseMode
  );
  const [weeklyGoalPoints, setWeeklyGoalPoints] = useState(state.settings.weeklyGoalPoints);
  const [newName, setNewName] = useState('');
  const [newRole, setNewRole] = useState('Conviviente');
  const [savedBanner, setSavedBanner] = useState(false);

  const [joinId, setJoinId] = useState('');
  const [joinCode, setJoinCode] = useState('');
  const [joinError, setJoinError] = useState<string | null>(null);
  const [joining, setJoining] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setHouseName(state.settings.houseName);
    setHouseMode(state.settings.houseMode);
    setWeeklyGoalPoints(state.settings.weeklyGoalPoints);
  }, [
    state.settings.houseName,
    state.settings.houseMode,
    state.settings.weeklyGoalPoints,
  ]);

  const handleSaveSettings = (e: React.FormEvent) => {
    e.preventDefault();
    if (!houseName.trim()) return;
    onUpdateSettings({
      ...state.settings,
      houseName: houseName.trim(),
      houseMode,
      weeklyGoalPoints: Math.max(30, Number(weeklyGoalPoints) || 100),
    });
    setSavedBanner(true);
    setTimeout(() => setSavedBanner(false), 2500);
  };

  const handleAddMember = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    onAddMember(newName.trim(), newRole.trim() || 'Conviviente');
    setNewName('');
    setNewRole('Conviviente');
  };

  const handleCopyInvite = async () => {
    if (!state.settings.householdId || !state.settings.inviteCode) return;
    try {
      await navigator.clipboard.writeText(
        `ID del hogar: ${state.settings.householdId}\nCódigo de invitación: ${state.settings.inviteCode}`
      );
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      // Ignore clipboard failures
    }
  };

  const handleJoinSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setJoinError(null);
    if (!joinId.trim() || !joinCode.trim()) return;
    setJoining(true);
    try {
      await onJoinHousehold(joinId.trim(), joinCode.trim());
      setJoinId('');
      setJoinCode('');
    } catch {
      setJoinError('No se pudo unir al hogar. Comprueba que el ID y el código sean exactos.');
    } finally {
      setJoining(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Members list */}
        <section className="lg:col-span-7 bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-slate-900 font-display">
                Convivientes del hogar ({state.members.length})
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Cambia de perfil activo para registrar tareas, compras o canjes como esa persona
              </p>
            </div>
            <Users className="w-4 h-4 text-slate-400" />
          </div>

          <ul className="divide-y divide-slate-200">
            {state.members.map((member) => {
              const isActive = member.id === state.activeMemberId;
              return (
                <li
                  key={member.id}
                  className="px-6 py-4 flex items-center justify-between gap-4 hover:bg-slate-50/70 transition-colors"
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <Avatar member={member} size="md" />
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-900 truncate">
                        {member.name}
                      </p>
                      <p className="text-xs text-slate-500">
                        {member.roleLabel} ·{' '}
                        <span className="font-mono tabular-nums">{member.points} pts</span>
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => onSelectActiveMember(member.id)}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap ${
                        isActive
                          ? 'bg-blue-600 border-blue-600 text-white'
                          : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      {isActive && <Check className="w-3.5 h-3.5" />}
                      {isActive ? 'Perfil activo' : 'Usar este perfil'}
                    </button>

                    {state.members.length > 2 && (
                      <button
                        type="button"
                        onClick={() => onRemoveMember(member.id)}
                        className="p-1.5 text-slate-400 hover:text-red-600 rounded-md hover:bg-red-50 transition-colors"
                        aria-label={`Eliminar a ${member.name}`}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>

          <form
            onSubmit={handleAddMember}
            className="p-5 bg-slate-50 border-t border-slate-200 flex flex-col sm:flex-row gap-2.5"
          >
            <input
              type="text"
              required
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="Nombre del nuevo conviviente..."
              className="flex-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
            <input
              type="text"
              value={newRole}
              onChange={(e) => setNewRole(e.target.value)}
              placeholder="Rol (ej. Pareja, Hijo/a)"
              className="sm:w-44 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
            <button
              type="submit"
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 transition-colors whitespace-nowrap shrink-0"
            >
              <Plus className="w-4 h-4" />
              Añadir persona
            </button>
          </form>
        </section>

        {/* Household Settings */}
        <section className="lg:col-span-5 bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200">
            <h2 className="text-base font-semibold text-slate-900 font-display">
              Configuración de la casa
            </h2>
          </div>

          <form onSubmit={handleSaveSettings} className="p-6 space-y-4">
            <div>
              <label htmlFor="house-name" className="block text-xs font-medium text-slate-600 mb-1.5">
                Nombre del hogar
              </label>
              <input
                id="house-name"
                type="text"
                required
                value={houseName}
                onChange={(e) => setHouseName(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <div>
              <label htmlFor="house-mode" className="block text-xs font-medium text-slate-600 mb-1.5">
                Tipo de convivencia
              </label>
              <select
                id="house-mode"
                value={houseMode}
                onChange={(e) => setHouseMode(e.target.value as HouseholdSettings['houseMode'])}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
              >
                <option value="Piso compartido">Piso compartido</option>
                <option value="Pareja">Pareja</option>
                <option value="Familia">Familia</option>
              </select>
            </div>

            <div>
              <label htmlFor="weekly-goal" className="block text-xs font-medium text-slate-600 mb-1.5">
                Objetivo semanal de puntos por persona
              </label>
              <input
                id="weekly-goal"
                type="number"
                min={30}
                max={1000}
                step={10}
                value={weeklyGoalPoints}
                onChange={(e) => setWeeklyGoalPoints(Number(e.target.value))}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono tabular-nums text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <div className="flex items-center justify-between pt-2">
              {savedBanner ? (
                <span className="text-xs font-medium text-emerald-700">
                  Cambios guardados
                </span>
              ) : (
                <span />
              )}
              <button
                type="submit"
                className="px-4 py-2 text-xs font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors whitespace-nowrap"
              >
                Guardar configuración
              </button>
            </div>
          </form>

          <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between gap-3">
            <div className="text-xs text-slate-500">
              Restaurar datos iniciales de ejemplo
            </div>
            <button
              type="button"
              onClick={onResetDemo}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-100 transition-colors whitespace-nowrap shrink-0"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Restablecer
            </button>
          </div>
        </section>
      </div>

      {/* Multi-device Invite & Join */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-6 space-y-3">
          <div className="flex items-center gap-2">
            <KeyRound className="w-4 h-4 text-blue-600" />
            <h2 className="text-base font-semibold text-slate-900 font-display">
              Invitar a otros convivientes (sincronización en la nube)
            </h2>
          </div>
          <p className="text-xs text-slate-500 leading-relaxed">
            Comparte estos datos con tus compañeros de piso, pareja o familia para que inicien sesión con su propia cuenta de Google/Gmail o Apple y gestionen este mismo hogar en tiempo real.
          </p>
          <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200 flex flex-wrap items-center justify-between gap-3">
            <div className="space-y-1 text-xs">
              <div>
                <span className="text-slate-500">ID del hogar: </span>
                <span className="font-mono font-medium text-slate-900 select-all">
                  {state.settings.householdId || 'Cargando...'}
                </span>
              </div>
              <div>
                <span className="text-slate-500">Código de invitación: </span>
                <span className="font-mono font-semibold text-blue-700 select-all">
                  {state.settings.inviteCode || '—'}
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={handleCopyInvite}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-100 transition-colors whitespace-nowrap"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
              {copied ? 'Copiado' : 'Copiar invitación'}
            </button>
          </div>
        </div>

        <form onSubmit={handleJoinSubmit} className="lg:col-span-6 space-y-3 lg:border-l lg:border-slate-200 lg:pl-6">
          <h3 className="text-sm font-semibold text-slate-900 font-display">
            ¿Te han invitado a otro hogar?
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="join-hh-id" className="block text-xs font-medium text-slate-600 mb-1">
                ID del hogar
              </label>
              <input
                id="join-hh-id"
                type="text"
                required
                value={joinId}
                onChange={(e) => setJoinId(e.target.value)}
                placeholder="hh_..."
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs font-mono text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
            <div>
              <label htmlFor="join-invite-code" className="block text-xs font-medium text-slate-600 mb-1">
                Código de invitación
              </label>
              <input
                id="join-invite-code"
                type="text"
                required
                value={joinCode}
                onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                placeholder="ABCD1234"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs font-mono uppercase text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
          </div>

          {joinError && <p className="text-xs text-red-700">{joinError}</p>}

          <button
            type="submit"
            disabled={joining}
            className="px-4 py-2 text-xs font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-60"
          >
            {joining ? 'Conectando...' : 'Unirme a ese hogar'}
          </button>
        </form>
      </section>
    </div>
  );
}
