/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Room, Guest, RoomType, ROOM_TYPE_LABELS } from '../types';
import { ChevronLeft, ChevronRight, Calendar as CalendarIcon, Bed, User, ArrowRight, Info, CheckCircle } from 'lucide-react';

interface VisualCalendarProps {
  rooms: Room[];
  guests: Guest[];
  onSelectRoomById: (roomId: string) => void;
}

export default function VisualCalendar({ rooms, guests, onSelectRoomById }: VisualCalendarProps) {
  // Navigation for current month displayed
  const [currentDate, setCurrentDate] = useState(() => {
    // Default to the current date mentioned in metadata (2026-05)
    return new Date(2026, 4, 1); // May 2026 (0-indexed month 4 is May)
  });

  const [selectedRoomType, setSelectedRoomType] = useState<RoomType | 'all'>('all');
  const [selectedRoomId, setSelectedRoomId] = useState<string | 'all'>('all');
  const [selectedDay, setSelectedDay] = useState<number | null>(26); // Default select current Day 26

  // Get month information
  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();

  // Month labels
  const MONTHS_ES = [
    'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
    'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'
  ];

  // Logic to calculate days in the month
  const firstDayIndex = new Date(year, month, 1).getDay(); // Day of week (0 = Sun, 1 = Mon...)
  const daysInMonth = new Date(year, month + 1, 0).getDate(); // Total days
  
  const prevMonthDays = new Date(year, month, 0).getDate();

  // Shift Sunday start to Monday start for Latin-American standard
  const startOffset = firstDayIndex === 0 ? 6 : firstDayIndex - 1;

  const handlePrevMonth = () => {
    setCurrentDate(new Date(year, month - 1, 1));
    setSelectedDay(null);
  };

  const handleNextMonth = () => {
    setCurrentDate(new Date(year, month + 1, 1));
    setSelectedDay(null);
  };

  // Filter rooms according to current selections
  const filteredRooms = rooms.filter(r => {
    const matchesType = selectedRoomType === 'all' || r.type === selectedRoomType;
    const matchesRoom = selectedRoomId === 'all' || r.id === selectedRoomId;
    return matchesType && matchesRoom;
  });

  // Check state of a specific date (YYYY-MM-DD)
  const getDayStatus = (dayNum: number) => {
    const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(dayNum).padStart(2, '0')}`;
    const checkDate = new Date(year, month, dayNum);

    let totalSelectedRooms = filteredRooms.filter(r => r.status !== 'maintenance').length;
    let occupiedCount = 0;
    let maintenanceCount = filteredRooms.filter(r => r.status === 'maintenance').length;

    // Filter active and completed guests whose ranges contain checkDate
    const dateGuests = guests.filter(g => {
      if (g.status === 'cancelled') return false;
      
      const inDate = new Date(g.checkIn + 'T00:00:00');
      // Excluding exact checkout day if nights count is respected
      const outDate = new Date(g.checkOut + 'T00:00:00');
      
      // Is checkDate between inDate and outDate (strictly speaking, checking sleeping nights)?
      // For a guest, they sleep overnight on dates where checkIn <= checkDate < checkOut
      return checkDate >= inDate && checkDate < outDate;
    });

    // Count how many of the currently filtered rooms are booked for this day
    filteredRooms.forEach(room => {
      const isRoomOccupied = dateGuests.some(g => g.roomId === room.id);
      if (isRoomOccupied) {
        occupiedCount++;
      }
    });

    const isAvailable = occupiedCount < totalSelectedRooms;
    const isFullyOccupied = totalSelectedRooms > 0 && occupiedCount === totalSelectedRooms;
    
    return {
      occupiedCount,
      totalCount: totalSelectedRooms,
      maintenanceCount,
      isAvailable,
      isFullyOccupied,
      activeGuestsOnDay: dateGuests,
    };
  };

  // Build calendar matrix
  const daysGrid: Array<{ day: number; isCurrentMonth: boolean; key: string }> = [];

  // Previous month padding
  for (let i = startOffset - 1; i >= 0; i--) {
    daysGrid.push({
      day: prevMonthDays - i,
      isCurrentMonth: false,
      key: `prev-${prevMonthDays - i}`,
    });
  }

  // Current month days
  for (let d = 1; d <= daysInMonth; d++) {
    daysGrid.push({
      day: d,
      isCurrentMonth: true,
      key: `curr-${d}`,
    });
  }

  // Next month padding to fill grid rows (multiple of 7)
  const totalSlotsNeeded = Math.ceil(daysGrid.length / 7) * 7;
  const nextMonthPadding = totalSlotsNeeded - daysGrid.length;
  for (let n = 1; n <= nextMonthPadding; n++) {
    daysGrid.push({
      day: n,
      isCurrentMonth: false,
      key: `next-${n}`,
    });
  }

  // Details for the selected day in current month
  const selectedDayInfo = selectedDay ? getDayStatus(selectedDay) : null;
  const selectedDayDateStr = selectedDay 
    ? `${year}-${String(month + 1).padStart(2, '0')}-${String(selectedDay).padStart(2, '0')}`
    : '';

  // Get guests arriving, in-house, or departing on the selected day
  const getSelectedDayGuestsSummary = () => {
    if (!selectedDay) return [];
    const checkDateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(selectedDay).padStart(2, '0')}`;
    
    return guests.filter(g => {
      if (g.status === 'cancelled') return false;
      return g.checkIn === checkDateStr || g.checkOut === checkDateStr || (checkDateStr >= g.checkIn && checkDateStr < g.checkOut);
    });
  };

  const dayGuestsSummary = getSelectedDayGuestsSummary();

  const resetFilters = () => {
    setSelectedRoomType('all');
    setSelectedRoomId('all');
  };

  return (
    <div className="flex flex-col flex-1 p-4 overflow-y-auto">
      {/* Calendar Config Controls */}
      <div className="bg-white p-3 rounded-2xl border border-slate-200/85 shadow-xs mb-3 space-y-2.5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5 text-xs font-bold text-slate-700">
            <Bed className="w-4 h-4 text-indigo-600" />
            <span>Filtro de Calendario</span>
          </div>
          <button
            onClick={resetFilters}
            className="text-[10px] text-indigo-600 font-extrabold hover:underline"
          >
            Limpiar Filtros
          </button>
        </div>

        <div className="grid grid-cols-2 gap-2">
          {/* Room Type Selector */}
          <div>
            <label className="block text-[9px] uppercase font-bold tracking-wider text-slate-400 font-mono mb-1">Categoría</label>
            <select
              value={selectedRoomType}
              onChange={(e) => {
                setSelectedRoomType(e.target.value as RoomType | 'all');
                setSelectedRoomId('all'); // Reset specific room
              }}
              className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2 text-[11px] font-bold text-slate-700 focus:outline-none focus:ring-1 focus:ring-indigo-500"
            >
              <option value="all">Todas las Categorías</option>
              {Object.entries(ROOM_TYPE_LABELS).map(([type, label]) => (
                <option key={type} value={type}>{label}</option>
              ))}
            </select>
          </div>

          {/* Specific Room Selector */}
          <div>
            <label className="block text-[9px] uppercase font-bold tracking-wider text-slate-400 font-mono mb-1">Habitación Específica</label>
            <select
              value={selectedRoomId}
              onChange={(e) => setSelectedRoomId(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2 text-[11px] font-bold text-slate-700 focus:outline-none focus:ring-1 focus:ring-indigo-500"
            >
              <option value="all">Ver Todas</option>
              {rooms
                .filter(r => selectedRoomType === 'all' || r.type === selectedRoomType)
                .map(room => (
                  <option key={room.id} value={room.id}>Hab. {room.number} ({room.price} Bs)</option>
                ))}
            </select>
          </div>
        </div>
      </div>

      {/* Main Calendar Viewport Card */}
      <div className="bg-white rounded-3xl border border-slate-200/80 shadow-xs overflow-hidden flex flex-col mb-4">
        {/* Calendar Month Header */}
        <div className="bg-indigo-950 text-white p-3.5 flex items-center justify-between">
          <button 
            onClick={handlePrevMonth}
            className="p-1 hover:bg-white/10 active:bg-white/20 rounded-full transition-colors text-indigo-200"
            title="Mes Anterior"
          >
            <ChevronLeft className="w-5 h-5 text-white" />
          </button>

          <div className="flex items-center gap-1.5">
            <CalendarIcon className="w-4 h-4 text-indigo-400" />
            <h3 className="font-bold text-xs uppercase tracking-wider font-mono">
              {MONTHS_ES[month]} {year}
            </h3>
          </div>

          <button 
            onClick={handleNextMonth}
            className="p-1 hover:bg-white/10 active:bg-white/20 rounded-full transition-colors text-indigo-200"
            title="Siguiente Mes"
          >
            <ChevronRight className="w-5 h-5 text-white" />
          </button>
        </div>

        {/* Days of Week (Mon - Sun) */}
        <div className="grid grid-cols-7 text-center py-1.5 bg-slate-50 border-b border-slate-100 text-[10px] font-black uppercase text-slate-400 font-mono">
          <span>Lun</span>
          <span>Mar</span>
          <span>Mié</span>
          <span>Jue</span>
          <span>Vie</span>
          <span>Sáb</span>
          <span>Dom</span>
        </div>

        {/* Calendar Days Board Grid */}
        <div className="grid grid-cols-7 gap-px bg-slate-200/70 p-1 font-mono text-xs">
          {daysGrid.map(({ day, isCurrentMonth, key }) => {
            if (!isCurrentMonth) {
              // Dimmed padding day
              return (
                <div 
                  key={key} 
                  className="bg-slate-50 text-slate-300 min-h-[44px] p-1 flex items-start justify-center text-[10px]"
                >
                  {day}
                </div>
              );
            }

            const status = getDayStatus(day);
            const isSelected = selectedDay === day;

            // Compute background and border styles
            let statusBg = 'bg-white hover:bg-slate-100';
            let dotColor = 'bg-slate-300';
            let borderStyle = 'border-transparent';

            if (status.isFullyOccupied) {
              statusBg = isSelected ? 'bg-rose-50 border-rose-600' : 'bg-rose-50/70 hover:bg-rose-100/80 text-rose-900';
              dotColor = 'bg-rose-500';
            } else if (status.occupiedCount > 0) {
              statusBg = isSelected ? 'bg-amber-50 border-amber-600' : 'bg-amber-50/60 hover:bg-amber-100/80 text-amber-900';
              dotColor = 'bg-amber-500';
            } else {
              statusBg = isSelected ? 'bg-emerald-50 border-indigo-600' : 'bg-white hover:bg-emerald-50/45 text-slate-800';
              dotColor = 'bg-emerald-500';
            }

            return (
              <button
                key={key}
                onClick={() => setSelectedDay(day)}
                className={`min-h-[44px] p-1 flex flex-col items-center justify-between rounded-md transition-all border ${borderStyle} ${statusBg} ${
                  isSelected ? 'ring-2 ring-indigo-600 font-black scale-102 z-10' : ''
                }`}
              >
                <div className="flex items-center justify-between w-full">
                  <span className={`text-[11px] font-semibold ${isSelected ? 'text-indigo-950 font-black' : ''}`}>{day}</span>
                  <div className={`w-1.5 h-1.5 rounded-full ${dotColor}`} />
                </div>

                {/* Micro indicators */}
                <span className="text-[8px] scale-90 text-slate-500 leading-none">
                  {status.occupiedCount} / {status.totalCount}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Selected Day Agenda Information Sheet */}
      {selectedDay && (
        <div className="bg-white p-4 rounded-3xl border border-slate-200/80 shadow-md flex-1">
          <div className="flex items-center justify-between border-b border-slate-100 pb-2 mb-3">
            <div>
              <p className="text-[10px] font-mono font-bold text-slate-400 uppercase">Actividad de la Fecha</p>
              <h4 className="text-xs font-black text-slate-800 flex items-center gap-1.5 uppercase font-mono mt-0.5">
                <CalendarIcon className="w-3.5 h-3.5 text-indigo-600" />
                {selectedDay} de {MONTHS_ES[month]}, {year}
              </h4>
            </div>

            {selectedDayInfo && (
              <span className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded-full ${
                selectedDayInfo.isFullyOccupied 
                  ? 'bg-rose-100 text-rose-800' 
                  : selectedDayInfo.occupiedCount > 0 
                  ? 'bg-amber-100 text-amber-800' 
                  : 'bg-emerald-100 text-emerald-800'
              }`}>
                {selectedDayInfo.occupiedCount} Ocupados / {selectedDayInfo.totalCount} Cat.
              </span>
            )}
          </div>

          {/* Quick Stats Panel */}
          <div className="grid grid-cols-2 gap-2 mb-3">
            <div className="bg-indigo-50/50 p-2 rounded-xl text-center border border-indigo-100/50">
              <span className="text-[9px] text-indigo-600/80 uppercase font-mono font-bold block">Disponibilidad real</span>
              <span className="text-sm font-black text-indigo-900 font-mono">
                {selectedDayInfo ? selectedDayInfo.totalCount - selectedDayInfo.occupiedCount : 0} Libres
              </span>
            </div>
            <div className="bg-slate-50 p-2 rounded-xl text-center border border-slate-100">
              <span className="text-[9px] text-sky-600 uppercase font-mono font-bold block">En Limpieza</span>
              <span className="text-sm font-black text-slate-700 font-mono">
                {selectedDayInfo?.maintenanceCount || 0} Hab.
              </span>
            </div>
          </div>

          {/* Guest schedules details list */}
          <div className="space-y-2">
            <p className="text-[10px] uppercase font-bold tracking-wider text-slate-400 mb-1 font-mono">Huéspedes del Día ({dayGuestsSummary.length})</p>
            {dayGuestsSummary.length === 0 ? (
              <div className="py-8 bg-slate-50 border border-dashed border-slate-200 p-4 rounded-2xl text-center text-slate-400">
                <Info className="w-5 h-5 mx-auto mb-1 text-slate-300" />
                <p className="text-[11px] font-bold">No hay huéspedes registrados en esta fecha</p>
                <p className="text-[9px] text-slate-400">Todas las habitaciones para los filtros actuales están libres.</p>
              </div>
            ) : (
              <div className="space-y-1.5 max-h-[170px] overflow-y-auto pr-1">
                {dayGuestsSummary.map((guest) => {
                  const room = rooms.find(r => r.id === guest.roomId);
                  const isCheckInDay = guest.checkIn === selectedDayDateStr;
                  const isCheckOutDay = guest.checkOut === selectedDayDateStr;

                  let badgeColor = 'bg-slate-100 text-slate-700';
                  let badgeLabel = 'En Hospedaje';
                  if (isCheckInDay) {
                    badgeColor = 'bg-emerald-100 text-emerald-800 animate-pulse';
                    badgeLabel = 'Check-In hoy';
                  } else if (isCheckOutDay) {
                    badgeColor = 'bg-amber-100 text-amber-800';
                    badgeLabel = 'Check-Out hoy';
                  }

                  return (
                    <div 
                      key={guest.id}
                      className="bg-white border border-slate-200/90 rounded-xl p-2.5 flex items-center justify-between hover:border-indigo-300 transition-all"
                    >
                      <div className="max-w-[70%]">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="text-xs font-bold text-slate-800 truncate block max-w-[120px]">{guest.name}</span>
                          <span className={`text-[8px] font-bold px-1.5 py-0.5 rounded-full uppercase ${badgeColor}`}>
                            {badgeLabel}
                          </span>
                        </div>
                        <p className="text-[10px] text-slate-500 font-sans mt-0.5 font-mono">
                          Hab. {room?.number || '?'}: {ROOM_TYPE_LABELS[room?.type || 'sencilla_1_2']}
                        </p>
                        <p className="text-[9px] text-slate-400 font-mono mt-0.5">
                          {new Date(guest.checkIn + 'T00:00:00').toLocaleDateString('es-ES', {month: 'short', day: 'numeric'})} al {new Date(guest.checkOut + 'T00:00:00').toLocaleDateString('es-ES', {month: 'short', day: 'numeric'})}
                        </p>
                      </div>

                      <div className="text-right">
                        <button
                          onClick={() => onSelectRoomById(guest.roomId)}
                          className="bg-indigo-50 hover:bg-indigo-100 text-indigo-700 p-1 px-2.5 rounded-lg text-[10px] font-extrabold transition-all flex items-center gap-0.5 active:scale-95"
                        >
                          <span>Ver Ficha</span>
                          <ArrowRight className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
