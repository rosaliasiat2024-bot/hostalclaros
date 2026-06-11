/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Guest, Room, ROOM_TYPE_LABELS } from '../types';
import { Search, UserCheck, Calendar, ArrowRight, UserX, ToggleLeft, Users, Filter } from 'lucide-react';

interface GuestListProps {
  guests: Guest[];
  rooms: Room[];
  onSelectRoomById: (roomId: string) => void;
}

export default function GuestList({ guests, rooms, onSelectRoomById }: GuestListProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'completed'>('all');

  // Helpers
  const getRoomNumber = (roomId: string) => {
    const r = rooms.find(room => room.id === roomId);
    return r ? `Hab ${r.number}` : `Habitación ${roomId}`;
  };

  const getRoomType = (roomId: string) => {
    const r = rooms.find(room => room.id === roomId);
    return r ? ROOM_TYPE_LABELS[r.type] : '';
  };

  // Filtered lists
  const sortedGuests = [...guests].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  const filteredGuests = sortedGuests.filter(g => {
    const matchesSearch = 
      g.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      g.documentId.toLowerCase().includes(searchTerm.toLowerCase()) ||
      getRoomNumber(g.roomId).includes(searchTerm);
    
    const matchesStatus = statusFilter === 'all' || g.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  return (
    <div className="flex flex-col flex-1 p-4 overflow-y-auto">
      {/* Mini search & filters */}
      <div className="bg-white p-3 rounded-2xl border border-slate-200/80 mb-4 shadow-xs space-y-2">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
          <input
            type="text"
            className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 pl-9 pr-4 text-xs font-semibold focus:outline-none focus:ring-1 focus:ring-indigo-600"
            placeholder="Buscar por huésped, CI, habitación..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>

        {/* Guest Status Filters */}
        <div className="flex gap-1">
          <button
            onClick={() => setStatusFilter('all')}
            className={`flex-1 text-[10px] font-bold py-1.5 rounded-lg border text-center transition-all ${
              statusFilter === 'all'
                ? 'bg-slate-800 border-slate-900 text-white'
                : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
            }`}
          >
            Todos
          </button>
          <button
            onClick={() => setStatusFilter('active')}
            className={`flex-1 text-[10px] font-bold py-1.5 rounded-lg border text-center transition-all ${
              statusFilter === 'active'
                ? 'bg-amber-100 border-amber-200 text-amber-800'
                : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
            }`}
          >
            Activos
          </button>
          <button
            onClick={() => setStatusFilter('completed')}
            className={`flex-1 text-[10px] font-bold py-1.5 rounded-lg border text-center transition-all ${
              statusFilter === 'completed'
                ? 'bg-emerald-100 border-emerald-200 text-emerald-800'
                : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
            }`}
          >
            Historial / Salidas
          </button>
        </div>
      </div>

      {/* Guest Count */}
      <p className="text-xs font-bold uppercase tracking-wider text-slate-500 font-mono mb-2 px-1">
        Huéspedes del Hostal ({filteredGuests.length})
      </p>

      {/* Grid of Guests */}
      {filteredGuests.length === 0 ? (
        <div className="bg-white rounded-3xl border border-slate-200/80 p-8 text-center flex-1 flex flex-col items-center justify-center">
          <Users className="w-8 h-8 text-slate-300 mb-1" />
          <p className="text-slate-500 font-medium text-sm">No se encontraron huéspedes</p>
          <p className="text-[11px] text-slate-400 mt-0.5">Intenta buscar con otros términos o filtros.</p>
        </div>
      ) : (
        <div className="space-y-2.5 pb-8">
          {filteredGuests.map(guest => {
            const isActive = guest.status === 'active';

            return (
              <div
                key={guest.id}
                className="bg-white border border-slate-200 rounded-2xl p-3 shadow-xs flex items-center justify-between"
              >
                <div className="space-y-1 max-w-[70%]">
                  <div className="flex items-center gap-1.5">
                    {/* Status Badge */}
                    <span className={`text-[9px] font-black px-1.5 py-0.2 rounded-md ${
                      isActive 
                        ? 'bg-amber-100 text-amber-800' 
                        : 'bg-emerald-100 text-emerald-800'
                    }`}>
                      {isActive ? 'Activo' : 'Check-Out Realizado'}
                    </span>
                    <span className="text-[10px] bg-slate-800 text-white font-mono px-1.5 py-0.2 rounded-md">
                      {getRoomNumber(guest.roomId)}
                    </span>
                  </div>

                  <h3 className="text-xs font-bold text-slate-800 leading-tight">
                    {guest.name}
                  </h3>

                  <div className="space-y-0.5 text-[10px] text-slate-500">
                    <p className="font-semibold text-slate-600">Doc: {guest.documentId} | Tel: {guest.phone}</p>
                    <p className="font-mono flex items-center gap-1">
                      <Calendar className="w-3 h-3 text-slate-400" />
                      <span>{guest.checkIn} al {guest.checkOut} ({guest.nights} noches)</span>
                    </p>
                  </div>
                </div>

                <div className="shrink-0">
                  {isActive ? (
                    <button
                      onClick={() => onSelectRoomById(guest.roomId)}
                      className="bg-indigo-650 hover:bg-indigo-750 border border-indigo-900/40 text-white font-bold text-[10px] py-1.5 px-2.5 rounded-xl flex items-center gap-1 active:scale-95 transition-all shadow-xs"
                    >
                      <span>Administrar</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  ) : (
                    <div className="text-right">
                      <span className="text-[10px] text-slate-400 font-mono block">Tarifa</span>
                      <span className="text-xs font-bold text-slate-500 font-mono">{guest.pricePerNight * guest.nights} Bs</span>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
