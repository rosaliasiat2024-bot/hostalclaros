/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Payment, Guest, Room, ROOM_TYPE_LABELS } from '../types';
import { DollarSign, Search, Calendar, FileText, ArrowUpRight, TrendingUp, Filter, CheckCircle2 } from 'lucide-react';

interface CajaChicaProps {
  payments: Payment[];
  guests: Guest[];
  rooms: Room[];
}

export default function CajaChica({ payments, guests, rooms }: CajaChicaProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [methodFilter, setMethodFilter] = useState<'all' | Payment['method']>('all');

  // Find info helpers
  const getGuestInfo = (guestId: string) => {
    return guests.find(g => g.id === guestId);
  };

  const getRoomInfo = (roomId: string) => {
    return rooms.find(r => r.id === roomId);
  };

  // Financial statistics
  const totalRevenue = payments.reduce((sum, p) => sum + p.amount, 0);
  const totalEfectivo = payments.filter(p => p.method === 'efectivo').reduce((sum, p) => sum + p.amount, 0);
  const totalQr = payments.filter(p => p.method === 'qr').reduce((sum, p) => sum + p.amount, 0);

  // Filter and searches
  const filteredPayments = [...payments]
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
    .filter(p => {
      const guest = getGuestInfo(p.guestId);
      const room = getRoomInfo(p.roomId);
      const matchesSearch = 
        (guest?.name || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
        (room?.number || '').includes(searchTerm) ||
        p.concept.toLowerCase().includes(searchTerm.toLowerCase());
      
      const matchesMethod = methodFilter === 'all' || p.method === methodFilter;
      return matchesSearch && matchesMethod;
    });

  return (
    <div className="flex flex-col flex-1 p-4 overflow-y-auto">
      {/* Revenue summary banner */}
      <div className="bg-indigo-955 text-white p-4 rounded-3xl shadow-md space-y-3.5 mb-4 select-none relative overflow-hidden">
        <div className="absolute right-0 bottom-0 translate-x-4 translate-y-4 opacity-10">
          <TrendingUp className="w-40 h-40" />
        </div>

        <div className="flex justify-between items-center z-10 relative">
          <span className="text-[10px] uppercase font-bold tracking-wider text-indigo-200 font-mono">Caja General del Hostal</span>
          <span className="bg-indigo-600/40 text-[10px] font-mono px-2 py-0.5 rounded-full border border-indigo-500/30">Total Recaudado</span>
        </div>

        <div className="z-10 relative">
          <p className="text-[10px] text-indigo-200">Ingresos Totales Registrados</p>
          <p className="text-3xl font-black font-mono mt-0.5">{totalRevenue} Bs.</p>
        </div>

        <div className="grid grid-cols-2 gap-4 pt-2 border-t border-indigo-700/50 text-[11px] text-indigo-200 text-center font-mono">
          <div>
            <p className="text-indigo-300">Efectivo 💵</p>
            <p className="font-extrabold text-white text-xs mt-0.5">{totalEfectivo} Bs</p>
          </div>
          <div className="border-l border-indigo-700/50">
            <p className="text-indigo-300">QR Bancario 💻</p>
            <p className="font-extrabold text-white text-xs mt-0.5">{totalQr} Bs</p>
          </div>
        </div>
      </div>

      {/* Control panel: Search and Filters */}
      <div className="bg-white p-3 rounded-2xl border border-slate-200/80 mb-4 shadow-xs space-y-2.5">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
          <input
            type="text"
            className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 pl-9 pr-4 text-xs font-semibold focus:outline-none focus:ring-1 focus:ring-indigo-600"
            placeholder="Buscar por huésped, hab, o glosa..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>

        {/* Method filter slider */}
        <div className="flex gap-1">
          {(['all', 'efectivo', 'qr'] as const).map(m => (
            <button
              key={m}
              onClick={() => setMethodFilter(m)}
              className={`flex-1 text-[10px] font-bold py-1.5 rounded-lg border text-center transition-all capitalize ${
                methodFilter === m
                  ? 'bg-slate-800 border-slate-900 text-white'
                  : 'bg-slate-50 border-slate-200 text-slate-500 hover:bg-slate-100'
              }`}
            >
              {m === 'all' ? 'Ver Todos' : m === 'qr' ? 'QR Bancario' : 'Efectivo'}
            </button>
          ))}
        </div>
      </div>

      {/* Title */}
      <p className="text-xs font-bold uppercase tracking-wider text-slate-500 font-mono mb-2 px-1">
        Historial de Transacciones ({filteredPayments.length})
      </p>

      {/* Ledger lists */}
      {filteredPayments.length === 0 ? (
        <div className="bg-white rounded-3xl border border-slate-200/80 p-8 text-center flex-1 flex flex-col items-center justify-center">
          <FileText className="w-8 h-8 text-slate-300 mb-1" />
          <p className="text-slate-500 font-medium text-sm">No se encontraron pagos</p>
          <p className="text-[11px] text-slate-400 mt-0.5">La consulta no arrojó resultados coincidente</p>
        </div>
      ) : (
        <div className="space-y-2 pb-8">
          {filteredPayments.map(pay => {
            const guest = getGuestInfo(pay.guestId);
            const room = getRoomInfo(pay.roomId);

            return (
              <div 
                key={pay.id}
                className="bg-white border border-slate-200/80 p-3 rounded-2xl flex items-center justify-between shadow-xs"
              >
                <div className="space-y-1 max-w-[70%]">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="bg-slate-800 text-white text-[10px] font-black px-1.5 py-0.5 rounded-md font-mono">
                      Hab {room?.number || 'N/A'}
                    </span>
                    <span className="text-[10px] font-bold bg-emerald-100 text-emerald-800 px-1.5 py-0.5 rounded-full capitalize">
                      {pay.method}
                    </span>
                  </div>

                  <p className="text-xs font-bold text-slate-800 leading-tight">
                    {pay.concept}
                  </p>

                  <div className="flex items-center gap-1 text-[10px] text-slate-400">
                    <span className="font-semibold text-slate-500">{guest?.name || 'Huésped histórico'}</span>
                    <span>•</span>
                    <span className="font-mono">{new Date(pay.date).toLocaleDateString('es-ES')} {new Date(pay.date).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' })}</span>
                  </div>
                </div>

                <div className="text-right shrink-0">
                  <p className="text-sm font-black text-emerald-800 font-mono">
                    +{pay.amount} Bs
                  </p>
                  <p className="text-[9px] text-slate-400 uppercase tracking-widest font-mono flex items-center gap-0.5 justify-end">
                    <CheckCircle2 className="w-3 h-3 text-emerald-500" />
                    <span>RECIBIDO</span>
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
