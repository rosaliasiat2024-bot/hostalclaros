/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Payment, Guest, Room, RoomType, ROOM_TYPE_LABELS, ROOM_TYPE_PRICES } from '../types';
import { 
  DollarSign, Calendar, TrendingUp, BarChart3, PieChart, Info, 
  ArrowRight, Landmark, Coins, FileText, CheckCircle2 
} from 'lucide-react';

interface IncomeReportsProps {
  payments: Payment[];
  rooms: Room[];
  guests: Guest[];
}

type PeriodPreset = 'today' | 'weekly' | 'monthly' | 'custom';

export default function IncomeReports({ payments, rooms, guests }: IncomeReportsProps) {
  const [preset, setPreset] = useState<PeriodPreset>('monthly');
  
  // Current date for default ranges (2026-05-26 as per user metadata)
  const today = new Date(2026, 4, 26); // May 26 2026
  
  const [startDateStr, setStartDateStr] = useState('2026-05-01');
  const [endDateStr, setEndDateStr] = useState('2026-05-31');

  // Helper date parsing with midnight safety
  const getPeriodRange = () => {
    let start: Date;
    let end: Date = new Date(today);
    end.setHours(23, 59, 59, 999);

    if (preset === 'today') {
      start = new Date(today);
      start.setHours(0, 0, 0, 0);
    } else if (preset === 'weekly') {
      start = new Date(today);
      start.setDate(today.getDate() - 7);
      start.setHours(0, 0, 0, 0);
    } else if (preset === 'monthly') {
      start = new Date(today);
      start.setDate(today.getDate() - 30);
      start.setHours(0, 0, 0, 0);
    } else {
      start = new Date(startDateStr + 'T00:00:00');
      end = new Date(endDateStr + 'T23:59:59');
    }

    return { start, end };
  };

  const { start: activeStart, end: activeEnd } = getPeriodRange();

  // Filter payments in scope
  const filteredPayments = payments.filter(p => {
    const paymentDate = new Date(p.date);
    return paymentDate >= activeStart && paymentDate <= activeEnd;
  });

  // Financial breakdown
  const totalRevenue = filteredPayments.reduce((sum, p) => sum + p.amount, 0);
  const cashRevenue = filteredPayments.filter(p => p.method === 'efectivo').reduce((sum, p) => sum + p.amount, 0);
  const qrRevenue = filteredPayments.filter(p => p.method === 'qr').reduce((sum, p) => sum + p.amount, 0);

  // Revenue by room type breakdown
  const revenueByRoomType: Record<RoomType, { total: number; paymentsCount: number }> = {
    sencilla_1_2: { total: 0, paymentsCount: 0 },
    sencilla_3: { total: 0, paymentsCount: 0 },
    privada_1: { total: 0, paymentsCount: 0 },
    privada_2: { total: 0, paymentsCount: 0 },
    especial: { total: 0, paymentsCount: 0 }
  };

  filteredPayments.forEach(p => {
    const room = rooms.find(r => r.id === p.roomId);
    if (room && revenueByRoomType[room.type]) {
      revenueByRoomType[room.type].total += p.amount;
      revenueByRoomType[room.type].paymentsCount += 1;
    }
  });

  // Calculate percentages
  const breakdownReport = Object.entries(revenueByRoomType).map(([type, stats]) => {
    const roomType = type as RoomType;
    const percentage = totalRevenue > 0 ? Math.round((stats.total / totalRevenue) * 100) : 0;
    return {
      type: roomType,
      label: ROOM_TYPE_LABELS[roomType],
      total: stats.total,
      count: stats.paymentsCount,
      percentage
    };
  }).sort((a, b) => b.total - a.total);

  return (
    <div className="flex flex-col flex-1 p-4 overflow-y-auto">
      {/* Date Range Selector Panel */}
      <div className="bg-white p-3 rounded-2xl border border-slate-200/80 shadow-xs mb-4 space-y-3">
        <div className="flex justify-between items-center">
          <span className="text-xs font-bold text-slate-700 font-sans flex items-center gap-1">
            <Calendar className="w-4 h-4 text-indigo-600" />
            Parámetros del Reporte
          </span>
          <span className="text-[10px] bg-indigo-50 text-indigo-700 px-2 py-0.5 rounded-full font-bold font-mono">
            {filteredPayments.length} transacciones
          </span>
        </div>

        {/* Preset slider selection */}
        <div className="flex gap-1">
          {(['today', 'weekly', 'monthly', 'custom'] as const).map(pPreset => {
            let label = 'Mensual';
            if (pPreset === 'today') label = 'Hoy ⏰';
            if (pPreset === 'weekly') label = '7 Días 🗓️';
            if (pPreset === 'custom') label = 'Filtro ⚙️';

            return (
              <button
                key={pPreset}
                onClick={() => setPreset(pPreset)}
                className={`flex-1 text-[10px] font-bold py-1.5 rounded-lg border text-center transition-all ${
                  preset === pPreset
                    ? 'bg-slate-800 border-slate-900 text-white shadow-xs'
                    : 'bg-slate-50 border-slate-200 text-slate-500 hover:bg-slate-100'
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>

        {/* Custom Input boxes */}
        {preset === 'custom' && (
          <div className="grid grid-cols-2 gap-2 pt-1 animate-fade-in text-[11px]">
            <div>
              <label className="block text-[9px] uppercase font-bold text-slate-400 font-mono mb-0.5">Fecha Inicial</label>
              <input 
                type="date"
                value={startDateStr}
                onChange={(e) => setStartDateStr(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-lg p-1.5 font-mono text-[11px] font-bold text-slate-700" 
              />
            </div>
            <div>
              <label className="block text-[9px] uppercase font-bold text-slate-400 font-mono mb-0.5">Fecha Final</label>
              <input 
                type="date"
                value={endDateStr}
                onChange={(e) => setEndDateStr(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-lg p-1.5 font-mono text-[11px] font-bold text-slate-700" 
              />
            </div>
          </div>
        )}
      </div>

      {/* Hero Financial Banner */}
      <div className="bg-gradient-to-br from-indigo-950 to-indigo-900 text-white p-4.5 rounded-3xl shadow-md mb-4 select-none relative overflow-hidden">
        <div className="absolute right-0 bottom-0 translate-x-4 translate-y-4 opacity-10">
          <TrendingUp className="w-40 h-40" />
        </div>

        <div>
          <span className="bg-indigo-500/25 text-[9px] font-mono px-2 py-0.5 rounded-full border border-indigo-400/20 uppercase font-bold tracking-wider">
            Reporte de Ingresos Totales
          </span>
          <p className="text-[10px] text-indigo-350 mt-1 font-mono">
            Período: {activeStart.toLocaleDateString('es-ES')} al {activeEnd.toLocaleDateString('es-ES')}
          </p>
          <p className="text-3xl font-black font-mono mt-1 text-indigo-100">
            {totalRevenue} Bs.
          </p>
        </div>

        <div className="grid grid-cols-2 gap-4 pt-3.5 mt-3 border-t border-indigo-800/60 text-center font-mono text-[10px]">
          <div className="bg-white/5 py-1.5 pb-2 rounded-xl border border-white/5">
            <p className="text-indigo-300 font-semibold mb-0.5">En Efectivo 💵</p>
            <p className="font-extrabold text-white text-[12px]">{cashRevenue} Bs</p>
            <p className="text-[8px] text-indigo-400 font-mono">
              {totalRevenue > 0 ? Math.round((cashRevenue / totalRevenue) * 100) : 0}% participación
            </p>
          </div>
          <div className="bg-white/5 py-1.5 pb-2 rounded-xl border border-white/5">
            <p className="text-indigo-300 font-semibold mb-0.5">QR Bancario 💻</p>
            <p className="font-extrabold text-white text-[12px]">{qrRevenue} Bs</p>
            <p className="text-[8px] text-indigo-400 font-mono">
              {totalRevenue > 0 ? Math.round((qrRevenue / totalRevenue) * 100) : 0}% participación
            </p>
          </div>
        </div>
      </div>

      {/* Revenue breakdown by room type card lists */}
      <div className="bg-white p-4 rounded-3xl border border-slate-200/80 mb-4 shadow-xs">
        <h3 className="text-xs font-black uppercase tracking-wider text-slate-500 font-mono mb-3 flex items-center gap-1.5">
          <BarChart3 className="w-4 h-4 text-indigo-600" />
          Ingresos Mapeados por Habitación
        </h3>

        {totalRevenue === 0 ? (
          <div className="text-center py-6 bg-slate-50/50 border border-dashed rounded-2xl p-4">
            <Info className="w-5 h-5 text-slate-300 mx-auto mb-1" />
            <p className="text-xs font-bold text-slate-500">Sin ingresos en este período</p>
            <p className="text-[10px] text-slate-400 mt-0.5">Intenta modificar la selección de fechas en el panel superior.</p>
          </div>
        ) : (
          <div className="space-y-4">
            {breakdownReport.map((item) => (
              <div key={item.type} className="space-y-1.5">
                <div className="flex justify-between text-xs font-bold text-slate-700">
                  <span className="truncate max-w-[190px]">{item.label}</span>
                  <span className="font-mono text-slate-800">{item.total} Bs <span className="text-slate-400 font-normal text-[10px]">({item.count} pagos)</span></span>
                </div>

                {/* Simulated CSS graphical bar */}
                <div className="w-full bg-slate-100 h-2.5 rounded-full overflow-hidden flex">
                  <div 
                    className="bg-indigo-600 rounded-full h-full transition-all duration-500"
                    style={{ width: `${item.percentage}%` }}
                  />
                </div>

                <div className="flex justify-between items-center text-[10px] text-slate-400 font-mono">
                  <span>Precio Cat: {ROOM_TYPE_PRICES[item.type]} Bs</span>
                  <span className="font-bold text-indigo-600">{item.percentage}% del total</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Table of Ledger Transactions list inside selected interval */}
      <div className="bg-white p-4 rounded-3xl border border-slate-200/80 shadow-xs">
        <div className="flex justify-between items-center mb-2.5">
          <p className="text-xs font-black uppercase tracking-wider text-slate-500 font-mono">
            Libro Diario del Período ({filteredPayments.length})
          </p>
        </div>

        {filteredPayments.length === 0 ? (
          <p className="text-[10px] text-slate-400 italic text-center py-2">No se realizaron transacciones.</p>
        ) : (
          <div className="divide-y divide-slate-100 max-h-[220px] overflow-y-auto pr-1">
            {filteredPayments.map(p => {
              const r = rooms.find(room => room.id === p.roomId);
              const g = guests.find(guest => guest.id === p.guestId);
              
              return (
                <div key={p.id} className="py-2.5 flex items-center justify-between text-[11px] hover:bg-slate-50 pr-1 truncate">
                  <div className="max-w-[70%]">
                    <p className="font-bold text-slate-800 truncate">{p.concept}</p>
                    <p className="text-[9px] text-slate-400 font-mono flex items-center gap-1.5 flex-wrap mt-0.5">
                      <span>{new Date(p.date).toLocaleDateString('es-ES', {month: 'numeric', day: 'numeric'})}</span>
                      <span>•</span>
                      <span>Hab {r?.number || '?'}</span>
                      <span>•</span>
                      <span className="font-bold text-slate-500">{g?.name || 'Invitado'}</span>
                    </p>
                  </div>

                  <div className="text-right shrink-0">
                    <p className="font-black text-emerald-800 font-mono">+{p.amount} Bs</p>
                    <span className="text-[9px] px-1 py-0.2 rounded bg-indigo-50 text-indigo-700 font-mono font-bold uppercase tracking-wider scale-90">
                      {p.method === 'qr' ? 'QR' : 'Efectivo'}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
