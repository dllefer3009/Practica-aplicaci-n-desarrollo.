import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Circle,
  Plus,
  Receipt,
  Trash2,
} from 'lucide-react';
import { HouseholdState, ShoppingAisle, ShoppingItem } from '../types';
import { formatEuros } from '../utils/format';
import { Avatar } from './Avatar';

interface ShoppingViewProps {
  state: HouseholdState;
  onAddShoppingItem: (item: Omit<ShoppingItem, 'id' | 'addedById' | 'bought' | 'addedAt'>) => void;
  onToggleBought: (itemId: string) => void;
  onDeleteItem: (itemId: string) => void;
  onClearBought: () => void;
  onConvertBoughtToBill: () => void;
}

const AISLES: ShoppingAisle[] = [
  'Frutas y verduras',
  'Lácteos y huevos',
  'Despensa',
  'Limpieza',
  'Bebidas',
  'Otros',
];

const QUICK_BASICS: Array<{
  name: string;
  quantity: string;
  aisle: ShoppingAisle;
  estimatedPrice: number;
}> = [
  { name: 'Leche entera', quantity: '6 bricks', aisle: 'Lácteos y huevos', estimatedPrice: 6.3 },
  { name: 'Huevos camperos', quantity: '12 uds', aisle: 'Lácteos y huevos', estimatedPrice: 3.2 },
  { name: 'Papel higiénico', quantity: '12 rollos', aisle: 'Limpieza', estimatedPrice: 5.5 },
  { name: 'Pan de barra', quantity: '2 uds', aisle: 'Despensa', estimatedPrice: 2.0 },
  { name: 'Agua mineral', quantity: '6 x 1.5L', aisle: 'Bebidas', estimatedPrice: 3.6 },
  { name: 'Estropajos y bayetas', quantity: '1 pack', aisle: 'Limpieza', estimatedPrice: 2.9 },
];

export function ShoppingView({
  state,
  onAddShoppingItem,
  onToggleBought,
  onDeleteItem,
  onClearBought,
  onConvertBoughtToBill,
}: ShoppingViewProps) {
  const [name, setName] = useState('');
  const [quantity, setQuantity] = useState('1 ud');
  const [aisle, setAisle] = useState<ShoppingAisle>('Despensa');
  const [estimatedPrice, setEstimatedPrice] = useState('4.00');
  const [urgent, setUrgent] = useState(false);
  const [aisleFilter, setAisleFilter] = useState<'Todos' | ShoppingAisle>('Todos');

  const memberMap = useMemo(() => {
    const map = new Map<string, (typeof state.members)[number]>();
    state.members.forEach((m) => map.set(m.id, m));
    return map;
  }, [state.members]);

  const pendingItems = useMemo(() => {
    return state.shopping
      .filter((item) => !item.bought)
      .filter((item) => (aisleFilter === 'Todos' ? true : item.aisle === aisleFilter))
      .sort((a, b) => Number(b.urgent) - Number(a.urgent));
  }, [state.shopping, aisleFilter]);

  const boughtItems = useMemo(
    () => state.shopping.filter((item) => item.bought),
    [state.shopping]
  );

  const pendingTotal = pendingItems.reduce((sum, item) => sum + item.estimatedPrice, 0);
  const boughtTotal = boughtItems.reduce((sum, item) => sum + item.estimatedPrice, 0);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    const price = parseFloat(estimatedPrice.replace(',', '.'));
    onAddShoppingItem({
      name: name.trim(),
      quantity: quantity.trim() || '1 ud',
      aisle,
      urgent,
      estimatedPrice: isNaN(price) || price < 0 ? 0 : Math.round(price * 100) / 100,
    });
    setName('');
    setQuantity('1 ud');
    setUrgent(false);
  };

  return (
    <div className="space-y-6">
      {/* Add Item Form */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold text-slate-900 font-display">
              Lista de la compra compartida
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Cualquier conviviente puede añadir productos al instante; quien compra suma +10 puntos
            </p>
          </div>
          <div className="text-xs font-mono tabular-nums text-slate-600">
            Estimado pendiente: <span className="font-semibold text-slate-900">{formatEuros(pendingTotal)}</span>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
          <div className="sm:col-span-4">
            <label htmlFor="shop-name" className="block text-xs font-medium text-slate-600 mb-1">
              Producto
            </label>
            <input
              id="shop-name"
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ej. Papel de cocina, yogures..."
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>

          <div className="sm:col-span-2">
            <label htmlFor="shop-qty" className="block text-xs font-medium text-slate-600 mb-1">
              Cantidad
            </label>
            <input
              id="shop-qty"
              type="text"
              value={quantity}
              onChange={(e) => setQuantity(e.target.value)}
              placeholder="2 packs"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>

          <div className="sm:col-span-2">
            <label htmlFor="shop-aisle" className="block text-xs font-medium text-slate-600 mb-1">
              Pasillo
            </label>
            <select
              id="shop-aisle"
              value={aisle}
              onChange={(e) => setAisle(e.target.value as ShoppingAisle)}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
            >
              {AISLES.map((a) => (
                <option key={a} value={a}>
                  {a}
                </option>
              ))}
            </select>
          </div>

          <div className="sm:col-span-2">
            <label htmlFor="shop-price" className="block text-xs font-medium text-slate-600 mb-1">
              Precio est. (€)
            </label>
            <input
              id="shop-price"
              type="number"
              step="0.05"
              min="0"
              value={estimatedPrice}
              onChange={(e) => setEstimatedPrice(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono tabular-nums text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>

          <div className="sm:col-span-2 flex items-center gap-2">
            <button
              type="button"
              onClick={() => setUrgent((u) => !u)}
              aria-pressed={urgent}
              className={`px-3 py-2 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
                urgent
                  ? 'bg-amber-50 border-amber-300 text-amber-800'
                  : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
              }`}
            >
              Urgente
            </button>
            <button
              type="submit"
              className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 transition-colors whitespace-nowrap shrink-0"
            >
              <Plus className="w-4 h-4" />
              Añadir
            </button>
          </div>
        </form>

        {/* Quick Basics */}
        <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center gap-2">
          <span className="text-xs text-slate-500 mr-1">Básicos frecuentes:</span>
          {QUICK_BASICS.map((preset) => (
            <button
              key={preset.name}
              type="button"
              onClick={() =>
                onAddShoppingItem({
                  name: preset.name,
                  quantity: preset.quantity,
                  aisle: preset.aisle,
                  urgent: false,
                  estimatedPrice: preset.estimatedPrice,
                })
              }
              className="px-2.5 py-1 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors whitespace-nowrap"
            >
              + {preset.name}
            </button>
          ))}
        </div>
      </section>

      {/* Main Shopping List */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <section className="lg:col-span-8 bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
            <h3 className="text-sm font-semibold text-slate-900 font-display">
              Por comprar ({pendingItems.length})
            </h3>

            <select
              value={aisleFilter}
              onChange={(e) => setAisleFilter(e.target.value as 'Todos' | ShoppingAisle)}
              aria-label="Filtrar por pasillo"
              className="px-3 py-1.5 text-xs font-medium border border-slate-200 rounded-lg bg-white text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-600"
            >
              <option value="Todos">Todos los pasillos</option>
              {AISLES.map((a) => (
                <option key={a} value={a}>
                  {a}
                </option>
              ))}
            </select>
          </div>

          {pendingItems.length === 0 ? (
            <div className="px-6 py-12 text-center">
              <p className="text-sm font-medium text-slate-700">
                No quedan productos pendientes en esta categoría.
              </p>
              <p className="text-xs text-slate-500 mt-1">
                Añade un artículo arriba o selecciona uno de los básicos frecuentes.
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-slate-200">
              {pendingItems.map((item) => {
                const addedBy = memberMap.get(item.addedById);
                return (
                  <li
                    key={item.id}
                    className="px-6 py-3.5 flex items-center justify-between gap-4 hover:bg-slate-50/70 transition-colors"
                  >
                    <div className="flex items-start gap-3.5 min-w-0">
                      <button
                        type="button"
                        onClick={() => onToggleBought(item.id)}
                        className="mt-0.5 text-slate-400 hover:text-emerald-600 transition-colors shrink-0"
                        aria-label={`Marcar «${item.name}» como comprado`}
                      >
                        <Circle className="w-5 h-5" />
                      </button>

                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <p className="text-sm font-medium text-slate-900 truncate">
                            {item.name}
                          </p>
                          {item.urgent && (
                            <span className="inline-flex items-center gap-1 text-xs font-medium text-amber-700 shrink-0">
                              <AlertTriangle className="w-3.5 h-3.5" />
                              Urgente
                            </span>
                          )}
                        </div>
                        <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs text-slate-500">
                          <span>{item.quantity}</span>
                          <span aria-hidden="true">·</span>
                          <span>{item.aisle}</span>
                          <span aria-hidden="true">·</span>
                          <span>Añadido por {addedBy?.name ?? 'conviviente'}</span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-3 shrink-0">
                      <span className="text-xs font-mono tabular-nums text-slate-700">
                        {formatEuros(item.estimatedPrice)}
                      </span>
                      <button
                        type="button"
                        onClick={() => onDeleteItem(item.id)}
                        className="p-1.5 text-slate-400 hover:text-red-600 rounded-md hover:bg-red-50 transition-colors"
                        aria-label={`Eliminar ${item.name}`}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        {/* Bought Items & Receipt Conversion */}
        <section className="lg:col-span-4 bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-semibold text-slate-900 font-display">
                Comprados ({boughtItems.length})
              </h3>
              <p className="text-xs text-slate-500 font-mono tabular-nums mt-0.5">
                Total carrito: {formatEuros(boughtTotal)}
              </p>
            </div>
            {boughtItems.length > 0 && (
              <button
                type="button"
                onClick={onClearBought}
                className="text-xs font-medium text-slate-500 hover:text-red-600 transition-colors whitespace-nowrap"
              >
                Vaciar
              </button>
            )}
          </div>

          {boughtItems.length === 0 ? (
            <div className="px-6 py-10 text-center text-xs text-slate-400">
              Marca los productos conforme los metas al carrito para llevar el control.
            </div>
          ) : (
            <>
              <ul className="divide-y divide-slate-200">
                {boughtItems.map((item) => {
                  const buyer = memberMap.get(item.boughtById ?? '');
                  return (
                    <li
                      key={item.id}
                      className="px-6 py-3 flex items-center justify-between gap-3 bg-slate-50/40"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <button
                          type="button"
                          onClick={() => onToggleBought(item.id)}
                          className="text-emerald-600 hover:text-slate-500 shrink-0"
                          aria-label={`Devolver ${item.name} a pendientes`}
                        >
                          <CheckCircle2 className="w-4 h-4" />
                        </button>
                        <div className="min-w-0">
                          <p className="text-xs font-medium text-slate-500 line-through truncate">
                            {item.name}
                          </p>
                          <div className="flex items-center gap-1.5 text-[11px] text-slate-400">
                            <Avatar member={buyer} size="xs" className="w-4 h-4 text-[8px]" />
                            <span>Comprado por {buyer?.name ?? 'hogar'}</span>
                          </div>
                        </div>
                      </div>
                      <span className="text-xs font-mono tabular-nums text-slate-500 shrink-0">
                        {formatEuros(item.estimatedPrice)}
                      </span>
                    </li>
                  );
                })}
              </ul>

              <div className="p-4 bg-slate-50 border-t border-slate-200">
                <button
                  type="button"
                  onClick={onConvertBoughtToBill}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 text-xs font-medium text-slate-900 bg-white border border-slate-300 rounded-lg hover:bg-slate-100 transition-colors"
                >
                  <Receipt className="w-4 h-4 text-blue-600" />
                  Registrar ticket ({formatEuros(boughtTotal)}) en Facturas
                </button>
              </div>
            </>
          )}
        </section>
      </div>
    </div>
  );
}
