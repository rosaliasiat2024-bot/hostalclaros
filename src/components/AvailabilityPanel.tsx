/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Room, RoomType, ROOM_TYPE_LABELS, ROOM_TYPE_PRICES } from '../types';
import { Bed, Users, Shield, BookOpen, Ban, Hammer, Eye } from 'lucide-react';

interface AvailabilityPanelProps {
  rooms: Room[];
  guests: Record<string, string>; // Maps roomId/roomNumber to guest name
  onSelectRoom: (room: Room) => void;
}

export default function AvailabilityPanel({ rooms, guests, onSelectRoom }: AvailabilityPanelProps) {
  const [filterType, setFilterType] = useState<RoomType | 'all'>('all');
  const [filterStatus, setFilterStatus] = useState<'all' | 'available' | 'occupied' | 'maintenance' | 'reserved'>('all');

  // Compute Statistics
  const totalRooms = rooms.length;
  const occupiedCount = rooms.filter(r => r.status === 'occupied').length;
  const availableCount = rooms.filter(r => r.status === 'available').length;
  const maintenanceCount = rooms.filter(r => r.status === 'maintenance').length;
  const reservedCount = rooms.filter(r => r.status === 'reserved').length;
  const occupancyRate = totalRooms > 0 ? Math.round((occupiedCount / totalRooms) * 100) : 0;

  // Filter lists
  const filteredRooms = rooms.filter(room => {
    const matchesType = filterType === 'all' || room.type === filterType;
    const matchesStatus = filterStatus === 'all' || room.status === filterStatus;
    return matchesType && matchesStatus;
  });

  const getRoomTypeIcon = (type: RoomType) => {
    switch (type) {
      case 'sencilla_1_2':
        return <Bed className="w-4 h-4 text-emerald-600" title="Sencilla (1 y 2 Camas)" />;
      case 'sencilla_3':
        return <Users className="w-4 h-4 text-teal-600" title="Sencilla (3 Camas)" />;
      case 'privada_1':
        return <Shield className="w-4 h-4 text-blue-600" title="Privada (1 Cama)" />;
      case 'privada_2':
        return <Users className="w-4 h-4 text-indigo-600" title="Privada (2 Camas)" />;
      case 'especial':
        return <Users className="w-4 h-4 text-purple-600" title="Pieza Especial (3 y 4 Camas)" />;
    }
  };

  const getStatusBadge = (status: Room['status']) => {
    switch (status) {
      case 'available':
        return <span className="bg-emerald-100 text-emerald-800 text-[10px] font-bold px-1.5 py-0.5 rounded-full">Disponible</span>;
      case 'occupied':
        return <span className="bg-amber-100 text-amber-800 text-[10px] font-bold px-1.5 py-0.5 rounded-full">Ocupada</span>;
      case 'maintenance':
        return <span className="bg-sky-100 text-sky-850 text-[10px] font-bold px-1.5 py-0.5 rounded-full flex items-center gap-0.5">🧹 Limpieza</span>;
      case 'reserved':
        return <span className="bg-orange-100 text-orange-900 border border-orange-200 text-[10px] font-bold px-1.5 py-0.5 rounded-full flex items-center gap-0.5">📅 Reservada</span>;
    }
  };

  return (
    <div className="flex flex-col flex-1 p-4 overflow-y-auto">
      {/* Mini Dashboard Highlights */}
      <div className="grid grid-cols-5 gap-1.5 mb-4">
        <div className="bg-emerald-50 border border-emerald-100 p-2 rounded-xl text-center shadow-2xs">
          <p className="text-[9px] text-emerald-700 font-bold uppercase truncate">Libres</p>
          <p className="text-base font-black text-emerald-900 mt-0.5">{availableCount}</p>
        </div>
        <div className="bg-amber-50 border border-amber-100 p-2 rounded-xl text-center shadow-2xs">
          <p className="text-[9px] text-amber-700 font-bold uppercase truncate">Ocupadas</p>
          <p className="text-base font-black text-amber-900 mt-0.5">{occupiedCount}</p>
        </div>
        <div className="bg-sky-50 border border-sky-100 p-2 rounded-xl text-center shadow-2xs">
          <p className="text-[9px] text-sky-700 font-bold uppercase truncate">Limpieza</p>
          <p className="text-base font-black text-sky-900 mt-0.5">{maintenanceCount}</p>
        </div>
        <div className="bg-orange-50 border border-orange-100 p-2 rounded-xl text-center shadow-2xs">
          <p className="text-[9px] text-orange-700 font-bold uppercase truncate">Reservas</p>
          <p className="text-base font-black text-orange-900 mt-0.5">{reservedCount}</p>
        </div>
        <div className="bg-blue-50 border border-blue-100 p-2 rounded-xl text-center shadow-2xs">
          <p className="text-[9px] text-blue-700 font-bold uppercase truncate">% Ocupa.</p>
          <p className="text-base font-black text-blue-900 mt-0.5">{occupancyRate}%</p>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="bg-white p-3 rounded-2xl border border-slate-200/80 mb-4 shadow-xs space-y-2 shrink-0">
        <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-700">
          <span className="w-1.5 h-3 bg-indigo-600 rounded-full animate-bounce"></span>
          <span>Categorías de Habitación</span>
        </div>
        <div className="flex flex-wrap gap-1">
          <button
            onClick={() => setFilterType('all')}
            className={`text-[11px] font-medium px-2.5 py-1 rounded-lg transition-all ${
              filterType === 'all'
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            Todas
          </button>
          <button
            onClick={() => setFilterType('sencilla_1_2')}
            className={`text-[11px] font-medium px-2.5 py-1 rounded-lg transition-all ${
              filterType === 'sencilla_1_2'
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            Sencilla 1-2 Camas (60-80 Bs)
          </button>
          <button
            onClick={() => setFilterType('sencilla_3')}
            className={`text-[11px] font-medium px-2.5 py-1 rounded-lg transition-all ${
              filterType === 'sencilla_3'
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            Sencilla 3 Camas (120 Bs)
          </button>
          <button
            onClick={() => setFilterType('privada_1')}
            className={`text-[11px] font-medium px-2.5 py-1 rounded-lg transition-all ${
              filterType === 'privada_1'
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            Privada 1 Cama (150 Bs)
          </button>
          <button
            onClick={() => setFilterType('privada_2')}
            className={`text-[11px] font-medium px-2.5 py-1 rounded-lg transition-all ${
              filterType === 'privada_2'
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            Privada 2 Camas (180 Bs)
          </button>
          <button
            onClick={() => setFilterType('especial')}
            className={`text-[11px] font-medium px-2.5 py-1 rounded-lg transition-all ${
              filterType === 'especial'
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            Especial 3-4 Camas (180-250 Bs)
          </button>
        </div>

        <div className="h-[1px] bg-slate-100 my-1"></div>

        {/* Status filters */}
        <div className="flex gap-1 flex-wrap md:flex-nowrap">
          {(['all', 'available', 'occupied', 'maintenance', 'reserved'] as const).map(st => (
            <button
              key={st}
              onClick={() => setFilterStatus(st)}
              className={`flex-1 text-[10px] font-bold py-1.5 px-1 rounded-md border text-center transition-all cursor-pointer ${
                filterStatus === st
                  ? 'bg-slate-800 border-slate-900 text-white shadow-xs'
                  : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
              }`}
            >
              {st === 'all' && 'Todos'}
              {st === 'available' && 'Libres'}
              {st === 'occupied' && 'Ocupadas'}
              {st === 'maintenance' && 'Limpieza 🧹'}
              {st === 'reserved' && 'Reservas 📅'}
            </button>
          ))}
        </div>
      </div>

      {/* Main Grid Title */}
      <div className="flex justify-between items-center mb-2 px-1">
        <span className="text-xs font-bold uppercase tracking-wider text-slate-500 font-mono">
          Habitaciones ({filteredRooms.length})
        </span>
        <span className="text-[10px] text-slate-400 font-mono">Toque para gestionar</span>
      </div>

      {/* Grid */}
      {filteredRooms.length === 0 ? (
        <div className="bg-white rounded-3xl border border-slate-200/80 p-8 text-center flex-1 flex flex-col items-center justify-center">
          <Ban className="w-8 h-8 text-slate-300 mb-2" />
          <p className="text-slate-500 font-medium text-sm">No hay habitaciones coincidentes</p>
          <p className="text-[11px] text-slate-400 mt-1">Intente cambiar sus filtros de búsqueda</p>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3 pb-8">
          {filteredRooms.map(room => {
            const guestName = guests[room.id];
            
            // Color schemes based on status
            let cardBg = '';
            let borderCol = '';
            let shadowSt = '';
            
            if (room.status === 'available') {
              cardBg = 'bg-emerald-50/70 hover:bg-emerald-50';
              borderCol = 'border-emerald-200';
              shadowSt = 'hover:shadow-emerald-100/50';
            } else if (room.status === 'occupied') {
              cardBg = 'bg-amber-50/70 hover:bg-amber-50';
              borderCol = 'border-amber-200';
              shadowSt = 'hover:shadow-amber-100/50';
            } else if (room.status === 'reserved') {
              cardBg = 'bg-orange-50/80 hover:bg-orange-100/80';
              borderCol = 'border-orange-300';
              shadowSt = 'hover:shadow-orange-100/55';
            } else {
              cardBg = 'bg-sky-50/70 hover:bg-sky-50';
              borderCol = 'border-sky-200';
              shadowSt = 'hover:shadow-sky-100/50';
            }

            return (
              <button
                key={room.id}
                onClick={() => onSelectRoom(room)}
                className={`flex flex-col text-left rounded-2xl border p-3.5 transition-all outline-none md:cursor-pointer shadow-xs active:scale-98 ${cardBg} ${borderCol} ${shadowSt}`}
              >
                {/* Header: Room Number and Badge */}
                <div className="flex justify-between items-start w-full gap-1 mb-1.5">
                  <span className="text-lg font-extrabold text-slate-800 font-sans tracking-tight">
                    {room.number}
                  </span>
                  {getRoomTypeIcon(room.type)}
                </div>

                {/* Room Info */}
                <p className="text-[11px] font-bold text-slate-700 truncate leading-tight">
                  {ROOM_TYPE_LABELS[room.type]}
                </p>
                {room.beds && (
                  <p className="text-[10px] text-slate-500 font-medium truncate mb-1">
                    🛏️ {room.beds}
                  </p>
                )}

                {/* Price tag */}
                <p className="text-xs font-mono font-bold text-emerald-800 mb-3">
                  {room.price} Bs <span className="text-[9px] font-normal text-slate-400">/ noche</span>
                </p>

                {/* Space Fill / Guest Name / Status bar */}
                <div className="mt-auto pt-1.5 border-t border-slate-100/70 w-full flex flex-col justify-end">
                  {room.status === 'occupied' && guestName ? (
                    <div className="truncate">
                      <p className="text-[9px] text-amber-600 font-bold uppercase tracking-wider">Huésped</p>
                      <p className="text-xs font-bold text-slate-800 truncate" title={guestName}>
                        {guestName}
                      </p>
                    </div>
                  ) : room.status === 'reserved' ? (
                    <div className="truncate">
                      <p className="text-[9px] text-orange-600 font-bold uppercase tracking-wider">📅 Reservado</p>
                      <p className="text-xs font-bold text-slate-800 truncate" title={room.reservationName}>
                        {room.reservationName || 'S/N'}
                      </p>
                    </div>
                  ) : room.status === 'maintenance' ? (
                    <div className="flex items-center gap-1 text-sky-600">
                      <span className="text-[12px]">🧹</span>
                      <span className="text-xs font-bold text-sky-800">En Limpieza</span>
                    </div>
                  ) : (
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-extrabold text-emerald-700 tracking-wider font-mono uppercase">DISPONIBLE</span>
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                    </div>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
