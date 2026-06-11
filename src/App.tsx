/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import AndroidFrame from './components/AndroidFrame';
import AvailabilityPanel from './components/AvailabilityPanel';
import RoomDetailModal from './components/RoomDetailModal';
import CajaChica from './components/CajaChica';
import GuestList from './components/GuestList';
import GoogleSyncPanel from './components/GoogleSyncPanel';

import { Room, Guest, CreditPurchase, Payment, ROOM_TYPE_LABELS } from './types';
import { INITIAL_ROOMS, INITIAL_GUESTS, INITIAL_PURCHASES, INITIAL_PAYMENTS } from './initialData';
import { Bed, Users, Wallet, Calendar, BarChart3 } from 'lucide-react';
import VisualCalendar from './components/VisualCalendar';
import IncomeReports from './components/IncomeReports';

export default function App() {
  // --- Persistent Local Database State ---
  const [rooms, setRooms] = useState<Room[]>(() => {
    try {
      const local = localStorage.getItem('hostal_rooms');
      if (local) {
        const parsed = JSON.parse(local);
        // Clean migration if legacy data starting with 101 exists
        if (parsed.length > 0 && (parsed[0].id === '101' || !parsed[0].beds)) {
          localStorage.removeItem('hostal_rooms');
          localStorage.removeItem('hostal_guests');
          localStorage.removeItem('hostal_purchases');
          localStorage.removeItem('hostal_payments');
          return INITIAL_ROOMS;
        }
        return parsed;
      }
      return INITIAL_ROOMS;
    } catch {
      return INITIAL_ROOMS;
    }
  });

  const [guests, setGuests] = useState<Guest[]>(() => {
    try {
      const local = localStorage.getItem('hostal_guests');
      // If rooms was outdated, we fell back to INITIAL_ROOMS in the initializer above.
      // We check if the storage key for rooms was invalidated to sync guests.
      const roomsLocal = localStorage.getItem('hostal_rooms');
      if (!roomsLocal) return INITIAL_GUESTS;
      return local ? JSON.parse(local) : INITIAL_GUESTS;
    } catch {
      return INITIAL_GUESTS;
    }
  });

  const [purchases, setPurchases] = useState<CreditPurchase[]>(() => {
    try {
      const local = localStorage.getItem('hostal_purchases');
      const roomsLocal = localStorage.getItem('hostal_rooms');
      if (!roomsLocal) return INITIAL_PURCHASES;
      return local ? JSON.parse(local) : INITIAL_PURCHASES;
    } catch {
      return INITIAL_PURCHASES;
    }
  });

  const [payments, setPayments] = useState<Payment[]>(() => {
    try {
      const local = localStorage.getItem('hostal_payments');
      const roomsLocal = localStorage.getItem('hostal_rooms');
      if (!roomsLocal) return INITIAL_PAYMENTS;
      return local ? JSON.parse(local) : INITIAL_PAYMENTS;
    } catch {
      return INITIAL_PAYMENTS;
    }
  });

  // Target Room Selected for Details Modal
  const [selectedRoom, setSelectedRoom] = useState<Room | null>(null);

  // Active Bottom Navigation Tab
  const [activeTab, setActiveTab] = useState<'habitaciones' | 'huespedes' | 'calendario' | 'caja' | 'reportes'>('habitaciones');

  // Google Sync Settings Modal
  const [showGoogleSyncModal, setShowGoogleSyncModal] = useState(false);

  // Restore everything from Google Drive cloud backup
  const handleRestoreData = (restored: {
    rooms: Room[];
    guests: Guest[];
    purchases: CreditPurchase[];
    payments: Payment[];
  }) => {
    setRooms(restored.rooms);
    setGuests(restored.guests);
    setPurchases(restored.purchases);
    setPayments(restored.payments);
  };

  // Custom Android Toast Alerts
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [toastType, setToastType] = useState<'success' | 'info' | 'warning'>('success');

  const triggerToast = (message: string, type: 'success' | 'info' | 'warning' = 'success') => {
    setToastMessage(message);
    setToastType(type);
    setTimeout(() => {
      setToastMessage(null);
    }, 4000);
  };

  // --- Auto-Save to LocalStorage ---
  useEffect(() => {
    localStorage.setItem('hostal_rooms', JSON.stringify(rooms));
  }, [rooms]);

  useEffect(() => {
    localStorage.setItem('hostal_guests', JSON.stringify(guests));
  }, [guests]);

  useEffect(() => {
    localStorage.setItem('hostal_purchases', JSON.stringify(purchases));
  }, [purchases]);

  useEffect(() => {
    localStorage.setItem('hostal_payments', JSON.stringify(payments));
  }, [payments]);

  // --- Active State Selectors ---
  // Returns roomId mapped to name of active guest (used for quick dashboard view)
  const getActiveGuestNamesMap = () => {
    const map: Record<string, string> = {};
    guests.forEach(g => {
      if (g.status === 'active') {
        map[g.roomId] = g.name;
      }
    });
    return map;
  };

  // Safe fetch active guest for selected room
  const getActiveGuestForRoom = (roomId: string) => {
    return guests.find(g => g.roomId === roomId && g.status === 'active') || null;
  };

  // Fetch purchases for specific guest stay
  const getPurchasesForGuest = (guestId: string) => {
    return purchases.filter(p => p.guestId === guestId);
  };

  // Fetch payments for specific guest stay
  const getPaymentsForGuest = (guestId: string) => {
    return payments.filter(p => p.guestId === guestId);
  };

  // --- Operational Click Handlers ---

  // CheckIn Guest
  const handleCheckIn = (newGuestData: Omit<Guest, 'id' | 'createdAt'>) => {
    const newId = `g_${Date.now()}`;
    const freshGuest: Guest = {
      ...newGuestData,
      id: newId,
      createdAt: new Date().toISOString(),
    };

    // Update States
    setGuests(prev => [...prev, freshGuest]);
    setRooms(prev => prev.map(r => r.id === newGuestData.roomId ? { 
      ...r, 
      status: 'occupied',
      reservationName: undefined,
      reservationPhone: undefined 
    } : r));
    
    // Auto-update selected modal reference
    if (selectedRoom) {
      setSelectedRoom(prev => prev ? { 
        ...prev, 
        status: 'occupied',
        reservationName: undefined,
        reservationPhone: undefined
      } : null);
    }

    triggerToast(`¡Huésped ${newGuestData.name} hospedado con éxito!`, 'success');
  };

  // Add Credit Purchase
  const handleAddPurchase = (roomId: string, guestId: string, item: string, amount: number) => {
    const newPurchase: CreditPurchase = {
      id: `purch_${Date.now()}`,
      guestId,
      roomId,
      item,
      amount,
      date: new Date().toISOString(),
    };

    setPurchases(prev => [...prev, newPurchase]);
    triggerToast(`Cargado: ${item} (+${amount} Bs.)`, 'success');
  };

  // Add Payment Abono
  const handleAddPayment = (roomId: string, guestId: string, amount: number, method: Payment['method'], concept: string, receiptImage?: string) => {
    const newPayment: Payment = {
      id: `pay_${Date.now()}`,
      guestId,
      roomId,
      amount,
      date: new Date().toISOString(),
      method,
      concept,
      receiptImage,
    };

    setPayments(prev => [...prev, newPayment]);
    triggerToast(`Recibido pago de ${amount} Bs. (${method === 'qr' ? 'con comprobante QR 📲' : 'Efectivo 💵'})`, 'success');
  };

  // Complete Check-out (Reverts room to available, completes stay)
  const handleCheckout = (guestId: string, roomId: string) => {
    const activeGuest = guests.find(g => g.id === guestId);
    if (!activeGuest) return;

    // Financial calculations
    const accommPrice = activeGuest.pricePerNight * activeGuest.nights;
    const purchasesSum = purchases.filter(p => p.guestId === guestId).reduce((sum, p) => sum + p.amount, 0);
    const paymentsSum = payments.filter(p => p.guestId === guestId).reduce((sum, p) => sum + p.amount, 0);
    const remainingDebt = (accommPrice + purchasesSum) - paymentsSum;

    // If remaining debt is positive, automatically register a final clearance payment
    if (remainingDebt > 0) {
      const clearancePayment: Payment = {
        id: `pay_clear_${Date.now()}`,
        guestId,
        roomId,
        amount: remainingDebt,
        date: new Date().toISOString(),
        method: 'efectivo',
        concept: 'Liquidación Final Check-Out',
      };
      setPayments(prev => [...prev, clearancePayment]);
    }

    // Set guest as completed
    setGuests(prev => prev.map(g => g.id === guestId ? { ...g, status: 'completed' } : g));
    
    // Set room automatically to cleaning (maintenance)
    setRooms(prev => prev.map(r => r.id === roomId ? { ...r, status: 'maintenance' } : r));

    setSelectedRoom(null);
    triggerToast(`Salida procesada. Cuenta saldada por ${remainingDebt > 0 ? remainingDebt : 0} Bs.`, 'success');
  };

  // Set room maintenance block
  const handleSetMaintenance = (roomId: string, isMaintenance: boolean) => {
    setRooms(prev => prev.map(r => r.id === roomId ? { ...r, status: isMaintenance ? 'maintenance' : 'available' } : r));
    
    if (selectedRoom) {
      setSelectedRoom(prev => prev ? { ...prev, status: isMaintenance ? 'maintenance' : 'available' } : null);
    }

    triggerToast(
      isMaintenance 
        ? 'Habitación en Limpieza' 
        : 'Habitación habilitada. ¡Disponible!', 
      'info'
    );
  };

  // Reserve Room
  const handleReserveRoom = (roomId: string, name: string, phone: string) => {
    setRooms(prev => prev.map(r => r.id === roomId ? { 
      ...r, 
      status: 'reserved',
      reservationName: name,
      reservationPhone: phone 
    } : r));

    if (selectedRoom) {
      setSelectedRoom(prev => prev ? { 
        ...prev, 
        status: 'reserved',
        reservationName: name,
        reservationPhone: phone 
      } : null);
    }

    triggerToast(`Ficha reservada a nombre de ${name}`, 'success');
  };

  // Cancel Reservation
  const handleCancelReservation = (roomId: string) => {
    setRooms(prev => prev.map(r => r.id === roomId ? { 
      ...r, 
      status: 'available',
      reservationName: undefined,
      reservationPhone: undefined 
    } : r));

    if (selectedRoom) {
      setSelectedRoom(prev => prev ? { 
        ...prev, 
        status: 'available',
        reservationName: undefined,
        reservationPhone: undefined 
      } : null);
    }

    triggerToast(`Reserva cancelada`, 'info');
  };

  // Helper: Clicking 'Administrar' on guest list redirects to relevant room detail modal
  const handleSelectRoomById = (roomId: string) => {
    const targetRoom = rooms.find(r => r.id === roomId);
    if (targetRoom) {
      setSelectedRoom(targetRoom);
    }
  };

  return (
    <AndroidFrame
      currentTabLabel={
        activeTab === 'habitaciones'
          ? 'Disponibilidad & Habitaciones'
          : activeTab === 'huespedes'
          ? 'Directorio de Huéspedes'
          : activeTab === 'calendario'
          ? 'Calendario de Reservas'
          : activeTab === 'caja'
          ? 'Caja & Historial de Pagos'
          : 'Reportes e Ingresos Cat.'
      }
      showBackButton={selectedRoom !== null}
      onBackClick={() => setSelectedRoom(null)}
      onCloudClick={() => setShowGoogleSyncModal(true)}
    >
      {/* Dynamic Content Switching Tab view inside Android screen */}
      <div className="flex-1 flex flex-col relative overflow-hidden">
        
        {/* TAB 1: Real-time room grid & availability statistics */}
        {activeTab === 'habitaciones' && (
          <AvailabilityPanel
            rooms={rooms}
            guests={getActiveGuestNamesMap()}
            onSelectRoom={(room) => setSelectedRoom(room)}
          />
        )}

        {/* TAB 2: Searchable Guest Registers directory */}
        {activeTab === 'huespedes' && (
          <GuestList
            guests={guests}
            rooms={rooms}
            onSelectRoomById={handleSelectRoomById}
          />
        )}

        {/* TAB 3: Booking Calendar status */}
        {activeTab === 'calendario' && (
          <VisualCalendar
            rooms={rooms}
            guests={guests}
            onSelectRoomById={handleSelectRoomById}
          />
        )}

        {/* TAB 4: Total hostel revenue & payments sheet */}
        {activeTab === 'caja' && (
          <CajaChica
            payments={payments}
            guests={guests}
            rooms={rooms}
          />
        )}

        {/* TAB 5: Interactive revenue statistics & reports */}
        {activeTab === 'reportes' && (
          <IncomeReports
            payments={payments}
            rooms={rooms}
            guests={guests}
          />
        )}

        {/* Material Navigation Bottom Bar */}
        <div 
          id="android-bottom-tabs" 
          className="h-16 bg-white border-t border-slate-200/80 flex items-center justify-around px-1 shrink-0 shadow-lg z-20"
        >
          {/* Tab 1 button - Panel */}
          <button
            onClick={() => {
              setActiveTab('habitaciones');
              setSelectedRoom(null);
            }}
            className={`flex flex-col items-center justify-center flex-1 h-full transition-all text-center select-none ${
              activeTab === 'habitaciones'
                ? 'text-indigo-800 font-extrabold scale-102'
                : 'text-slate-400 hover:text-slate-600'
            }`}
          >
            <div className={`p-1.5 px-3 rounded-full transition-all ${
              activeTab === 'habitaciones' ? 'bg-indigo-100/95' : 'bg-transparent'
            }`}>
              <Bed className="w-4 h-4 mx-auto" />
            </div>
            <span className="text-[9px] font-sans font-bold tracking-tight mt-1">Panel</span>
          </button>

          {/* Tab 3 button - Calendario */}
          <button
            onClick={() => {
              setActiveTab('calendario');
              setSelectedRoom(null);
            }}
            className={`flex flex-col items-center justify-center flex-1 h-full transition-all text-center select-none ${
              activeTab === 'calendario'
                ? 'text-indigo-800 font-extrabold scale-102'
                : 'text-slate-400 hover:text-slate-600'
            }`}
          >
            <div className={`p-1.5 px-3 rounded-full transition-all ${
              activeTab === 'calendario' ? 'bg-indigo-100/95' : 'bg-transparent'
            }`}>
              <Calendar className="w-4 h-4 mx-auto" />
            </div>
            <span className="text-[9px] font-sans font-bold tracking-tight mt-1">Calendario</span>
          </button>

          {/* Tab 2 button - Huespedes */}
          <button
            onClick={() => {
              setActiveTab('huespedes');
              setSelectedRoom(null);
            }}
            className={`flex flex-col items-center justify-center flex-1 h-full transition-all text-center select-none ${
              activeTab === 'huespedes'
                ? 'text-indigo-800 font-extrabold scale-102'
                : 'text-slate-400 hover:text-slate-600'
            }`}
          >
            <div className={`p-1.5 px-3 rounded-full transition-all ${
              activeTab === 'huespedes' ? 'bg-indigo-100/95' : 'bg-transparent'
            }`}>
              <Users className="w-4 h-4 mx-auto" />
            </div>
            <span className="text-[9px] font-sans font-bold tracking-tight mt-1">Huéspedes</span>
          </button>

          {/* Tab 4 button - Caja */}
          <button
            onClick={() => {
              setActiveTab('caja');
              setSelectedRoom(null);
            }}
            className={`flex flex-col items-center justify-center flex-1 h-full transition-all text-center select-none ${
              activeTab === 'caja'
                ? 'text-indigo-800 font-extrabold scale-102'
                : 'text-slate-400 hover:text-slate-600'
            }`}
          >
            <div className={`p-1.5 px-3 rounded-full transition-all ${
              activeTab === 'caja' ? 'bg-indigo-100/95' : 'bg-transparent'
            }`}>
              <Wallet className="w-4 h-4 mx-auto" />
            </div>
            <span className="text-[9px] font-sans font-bold tracking-tight mt-1">Caja</span>
          </button>

          {/* Tab 5 button - Reportes */}
          <button
            onClick={() => {
              setActiveTab('reportes');
              setSelectedRoom(null);
            }}
            className={`flex flex-col items-center justify-center flex-1 h-full transition-all text-center select-none ${
              activeTab === 'reportes'
                ? 'text-indigo-800 font-extrabold scale-102'
                : 'text-slate-400 hover:text-slate-600'
            }`}
          >
            <div className={`p-1.5 px-3 rounded-full transition-all ${
              activeTab === 'reportes' ? 'bg-indigo-100/95' : 'bg-transparent'
            }`}>
              <BarChart3 className="w-4 h-4 mx-auto" />
            </div>
            <span className="text-[9px] font-sans font-bold tracking-tight mt-1">Reportes</span>
          </button>
        </div>

        {/* Dynamic Detail Sheet overlay if selected room */}
        {selectedRoom && (
          <RoomDetailModal
            room={selectedRoom}
            guest={getActiveGuestForRoom(selectedRoom.id)}
            purchases={selectedRoom ? getPurchasesForGuest(getActiveGuestForRoom(selectedRoom.id)?.id || '') : []}
            payments={selectedRoom ? getPaymentsForGuest(getActiveGuestForRoom(selectedRoom.id)?.id || '') : []}
            onClose={() => setSelectedRoom(null)}
            onCheckIn={handleCheckIn}
            onAddPurchase={handleAddPurchase}
            onAddPayment={handleAddPayment}
            onCheckout={handleCheckout}
            onSetMaintenance={handleSetMaintenance}
            onReserveRoom={handleReserveRoom}
            onCancelReservation={handleCancelReservation}
          />
        )}

        {/* Google Sync Panel */}
        {showGoogleSyncModal && (
          <GoogleSyncPanel
            rooms={rooms}
            guests={guests}
            purchases={purchases}
            payments={payments}
            onRestoreData={handleRestoreData}
            onClose={() => setShowGoogleSyncModal(false)}
            triggerToast={triggerToast}
          />
        )}

        {/* Immersive Client-Side HUD Toast Box (Android style alert pill) */}
        {toastMessage && (
          <div className="absolute top-4 left-1/2 -translate-x-1/2 w-[85%] bg-slate-900/95 text-white py-2.5 px-4 rounded-2xl shadow-xl z-50 text-xs text-center flex items-center justify-center gap-2 border border-slate-700/50 backdrop-blur-md animate-toast-fade-in">
            <div className="w-1.5 h-1.5 rounded-full bg-indigo-400 animate-pulse"></div>
            <span className="font-semibold tracking-wide">{toastMessage}</span>
          </div>
        )}
      </div>
    </AndroidFrame>
  );
}
