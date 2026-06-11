/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { Room, Guest, CreditPurchase, Payment, ROOM_TYPE_LABELS } from '../types';
import { 
  X, User, ShieldAlert, BookOpen, CreditCard, Plus, Check, Trash2, 
  AlertCircle, DollarSign, Calendar, Phone, FileText, ShoppingBag, ArrowUpRight,
  Camera, Upload, Eye
} from 'lucide-react';
import { getAccessToken, findOrCreateFolder, uploadImageToDrive } from '../lib/googleApi';

interface RoomDetailModalProps {
  room: Room;
  guest: Guest | null;
  purchases: CreditPurchase[];
  payments: Payment[];
  onClose: () => void;
  onCheckIn: (guestData: Omit<Guest, 'id' | 'createdAt'>) => void;
  onAddPurchase: (roomId: string, guestId: string, item: string, amount: number) => void;
  onAddPayment: (roomId: string, guestId: string, amount: number, method: Payment['method'], concept: string, receiptImage?: string) => void;
  onCheckout: (guestId: string, roomId: string) => void;
  onSetMaintenance: (roomId: string, isMaintenance: boolean) => void;
  onReserveRoom?: (roomId: string, name: string, phone: string) => void;
  onCancelReservation?: (roomId: string) => void;
}

export default function RoomDetailModal({
  room,
  guest,
  purchases,
  payments,
  onClose,
  onCheckIn,
  onAddPurchase,
  onAddPayment,
  onCheckout,
  onSetMaintenance,
  onReserveRoom,
  onCancelReservation,
}: RoomDetailModalProps) {
  // Check-In Form State
  const [guestName, setGuestName] = useState('');
  const [documentId, setDocumentId] = useState('');
  const [phone, setPhone] = useState('');
  const [checkIn, setCheckIn] = useState(() => new Date().toISOString().split('T')[0]);
  const [checkOut, setCheckOut] = useState(() => {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    return tomorrow.toISOString().split('T')[0];
  });
  const [notes, setNotes] = useState('');
  const [nights, setNights] = useState(1);
  const [registrationMode, setRegistrationMode] = useState<'checkin' | 'reserve'>('checkin');
  const [isFulfillingReservation, setIsFulfillingReservation] = useState(false);

  // Quick Purchase Form State
  const [purchaseItem, setPurchaseItem] = useState('');
  const [purchaseAmount, setPurchaseAmount] = useState('');
  const [showCustomPurchase, setShowCustomPurchase] = useState(false);

  // Quick Payment Form State
  const [paymentAmount, setPaymentAmount] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<Payment['method']>('efectivo');
  const [paymentConcept, setPaymentConcept] = useState('Abono Hospedaje');
  const [showPaymentForm, setShowPaymentForm] = useState(false);
  const [paymentReceiptImage, setPaymentReceiptImage] = useState<string>('');
  const [isCompressing, setIsCompressing] = useState<boolean>(false);
  const [isUploadingToDrive, setIsUploadingToDrive] = useState<boolean>(false);
  const [expandedReceipt, setExpandedReceipt] = useState<string | null>(null);

  // Compress image helper to protect local storage space limits (~5MB)
  const compressImage = (file: File) => {
    setIsCompressing(true);
    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new window.Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const MAX_WIDTH = 700; // Efficient resolution for receipts
        let width = img.width;
        let height = img.height;

        if (width > MAX_WIDTH) {
          height = Math.round((height * MAX_WIDTH) / width);
          width = MAX_WIDTH;
        }

        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(img, 0, 0, width, height);
          const compressedBase64 = canvas.toDataURL('image/jpeg', 0.65); // 65% quality JPEG
          setPaymentReceiptImage(compressedBase64);
        } else {
          setPaymentReceiptImage(event.target?.result as string);
        }
        setIsCompressing(false);
      };
      img.onerror = () => {
        setPaymentReceiptImage(event.target?.result as string);
        setIsCompressing(false);
      };
      img.src = event.target?.result as string;
    };
    reader.onerror = () => {
      setIsCompressing(false);
    };
    reader.readAsDataURL(file);
  };

  // Calculate nights automatically when dates change
  useEffect(() => {
    if (checkIn && checkOut) {
      const d1 = new Date(checkIn);
      const d2 = new Date(checkOut);
      const diffTime = d2.getTime() - d1.getTime();
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
      setNights(diffDays > 0 ? diffDays : 1);
    }
  }, [checkIn, checkOut]);

  // Reset values and modes when another room is loaded
  useEffect(() => {
    setGuestName('');
    setDocumentId('');
    setPhone('');
    setNotes('');
    setIsFulfillingReservation(false);
    setRegistrationMode('checkin');
  }, [room.id]);

  // Pre-fill fields when converting a reservation to check-in
  useEffect(() => {
    if (isFulfillingReservation && room.status === 'reserved') {
      setGuestName(room.reservationName || '');
      setPhone(room.reservationPhone || '');
    }
  }, [isFulfillingReservation, room.status, room.reservationName, room.reservationPhone]);

  // Form submit handler for Check-In
  const handleCheckInSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!guestName.trim()) {
      alert('Por favor ingrese el nombre del huésped.');
      return;
    }
    
    onCheckIn({
      name: guestName,
      documentId: documentId || 'S/D',
      phone: phone || 'S/N',
      roomId: room.id,
      checkIn,
      checkOut,
      nights,
      pricePerNight: room.price,
      status: 'active',
      notes: notes,
    });
  };

  // Form submit handler for Reservation
  const handleReserveSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!guestName.trim()) {
      alert('Por favor ingrese el nombre para la reserva.');
      return;
    }
    if (onReserveRoom) {
      onReserveRoom(room.id, guestName.trim(), phone.trim());
      onClose();
    }
  };

  // Preset purchase items for easy tap-and-add
  const PRESET_ITEMS = [
    { name: 'Coca-Cola 500ml', price: 8 },
    { name: 'Agua Mineral s/gas', price: 6 },
    { name: 'Cerveza Paceña 330ml', price: 12 },
    { name: 'Desayuno Completo', price: 20 },
    { name: 'Servicio Lavandería', price: 25 },
    { name: 'Frazada de Alquiler', price: 15 },
  ];

  const handleAddPresetPurchase = (item: string, price: number) => {
    if (!guest) return;
    onAddPurchase(room.id, guest.id, item, price);
  };

  const handleCustomPurchaseSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!guest) return;
    const amountVal = parseFloat(purchaseAmount);
    if (!purchaseItem.trim() || isNaN(amountVal) || amountVal <= 0) {
      alert('Ingrese un artículo y un costo válidos.');
      return;
    }
    onAddPurchase(room.id, guest.id, purchaseItem.trim(), amountVal);
    setPurchaseItem('');
    setPurchaseAmount('');
    setShowCustomPurchase(false);
  };

  const handlePaymentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!guest) return;
    const amountVal = parseFloat(paymentAmount);
    if (isNaN(amountVal) || amountVal <= 0) {
      alert('Ingrese un monto válido.');
      return;
    }
    if (paymentMethod === 'qr' && !paymentReceiptImage) {
      alert('¡Atención! Para registrar un pago por QR Bancario, es obligatorio adjuntar un comprobante (desde galería o foto de cámara).');
      return;
    }

    let finalReceiptImage = paymentReceiptImage;

    // Check if Google Drive Integration token is available and this is a QR payment with receipt
    const token = getAccessToken();
    if (token && paymentMethod === 'qr' && paymentReceiptImage) {
      setIsUploadingToDrive(true);
      try {
        const folderId = await findOrCreateFolder(token, 'imagenes app');
        const fileName = `comprobante_habitacion_${room.id}_huesped_${guest.id}_${Date.now()}.jpg`;
        await uploadImageToDrive(token, paymentReceiptImage, fileName, folderId);
      } catch (err: any) {
        console.error('Error uploading receipt to Google Drive:', err);
        alert(`La transacción se guardará de forma local. No se pudo subir el comprobante a tu Google Drive: ${err.message || err}`);
      } finally {
        setIsUploadingToDrive(false);
      }
    }

    onAddPayment(
      room.id,
      guest.id,
      amountVal,
      paymentMethod,
      paymentConcept.trim() || 'Abono General',
      paymentMethod === 'qr' ? finalReceiptImage : undefined
    );
    setPaymentAmount('');
    setPaymentConcept('Abono Hospedaje');
    setPaymentReceiptImage('');
    setShowPaymentForm(false);
  };

  // Ledger Calculations if guest is active
  const accommodationTotal = guest ? guest.pricePerNight * guest.nights : 0;
  const purchasesTotal = purchases.reduce((sum, p) => sum + p.amount, 0);
  const paymentsTotal = payments.reduce((sum, p) => sum + p.amount, 0);
  const grandTotal = accommodationTotal + purchasesTotal;
  const pendingBalance = grandTotal - paymentsTotal;

  // Render Section state helpers
  const [activeTab, setActiveTab] = useState<'info' | 'compras' | 'pagos'>('info');

  return (
    <div 
      id="room-modal-backdrop"
      className="absolute inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-3.5 md:p-4"
    >
      <div 
        id="room-modal-sheet"
        className="bg-white w-full max-w-md max-h-[85%] rounded-[24px] shadow-2xl flex flex-col overflow-hidden animate-zoom-in"
      >
        {/* Modal Header */}
        <div className="bg-slate-900 text-white px-5 py-4 flex justify-between items-center shrink-0">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xl font-black bg-indigo-600 px-2 py-0.5 rounded-lg text-white">
                {room.number}
              </span>
              <h2 className="text-sm font-bold truncate max-w-[200px]">
                {ROOM_TYPE_LABELS[room.type]}
              </h2>
            </div>
            <p className="text-[11px] text-slate-400 mt-0.5">
              Tarifa estándar: <span className="text-indigo-400 font-mono font-bold">{room.price} Bs</span> / noche
            </p>
          </div>
          <button 
            id="close-room-modal"
            onClick={onClose}
            className="p-1 px-1.5 hover:bg-slate-800 rounded-full transition-colors"
            title="Cerrar"
          >
            <X className="w-5 h-5 text-slate-300" />
          </button>
        </div>

        {/* Dynamic Modal Content Body */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">

          {/* Room Specs Block */}
          {(room.beds || room.amenities) && (
            <div className="bg-slate-50 border border-slate-200/60 p-3 rounded-2xl space-y-1.5">
              <p className="text-[9px] font-mono font-bold text-slate-400 uppercase tracking-wider">Distribución & Especificaciones</p>
              <div className="space-y-1.5 text-[11px] text-slate-700">
                {room.beds && (
                  <div className="flex items-center gap-2 font-bold text-slate-800">
                    <span className="text-[14px]">🛏️</span>
                    <span>Camas: {room.beds}</span>
                  </div>
                )}
                {room.amenities && room.amenities.length > 0 && (
                  <div className="flex flex-wrap gap-1 pt-0.5">
                    {room.amenities.map((amenity, idx) => {
                      let emoji = '📺';
                      if (amenity.toLowerCase().includes('ventilador')) emoji = '💨';
                      if (amenity.toLowerCase().includes('aire')) emoji = '❄️';
                      if (amenity.toLowerCase().includes('baño')) emoji = '🚿';
                      return (
                        <span key={idx} className="bg-white border border-slate-200 text-slate-600 text-[10px] font-semibold px-2 py-0.5 rounded-md flex items-center gap-1.5 shadow-2xs">
                          <span>{emoji}</span>
                          <span>{amenity}</span>
                        </span>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}
          
          {/* ================= CASE 1 & CASE 2: REGISTRATION AREA (AVAILABLE OR CLEANING) ================= */}
          {((room.status === 'available' || room.status === 'maintenance') || isFulfillingReservation) && (
            <div className="space-y-4 animate-fade-in">
              {/* Status Header Badge/Alert */}
              {isFulfillingReservation ? (
                <div className="bg-orange-50 border border-orange-200 p-3 rounded-2xl flex items-start gap-2.5">
                  <span className="text-base shrink-0">📋</span>
                  <div>
                    <p className="text-xs font-bold text-orange-950">Completando Reserva</p>
                    <p className="text-[11px] text-orange-700">Registrando el hospedaje formal usando los datos de la reserva guardada.</p>
                  </div>
                </div>
              ) : room.status === 'available' ? (
                <div className="bg-emerald-50 border border-emerald-100 p-3 rounded-2xl flex items-start gap-2.5">
                  <span className="text-base shrink-0">✨</span>
                  <div>
                    <p className="text-xs font-bold text-emerald-950">Habitación Disponible</p>
                    <p className="text-[11px] text-emerald-700">La habitación está lista para habitar. Puedes registrar un nuevo hospedaje o una reserva.</p>
                  </div>
                </div>
              ) : (
                <div className="bg-sky-50 border border-sky-100 p-3 rounded-2xl flex items-start gap-2.5">
                  <span className="text-base shrink-0">🧹</span>
                  <div>
                    <p className="text-xs font-bold text-sky-950">Habitación en Limpieza</p>
                    <p className="text-[11px] text-sky-700">Esta habitación está en estado de limpieza, pero <strong>se puede ocupar de inmediato</strong> si registras el hospedaje.</p>
                  </div>
                </div>
              )}

              {/* Toggle to toggle Limpieza/Disponible state (Only if not fulfilling a reservation) */}
              {!isFulfillingReservation && (
                <div className="flex justify-between items-center bg-slate-50 border border-slate-200/80 p-3 rounded-2xl shadow-2xs">
                  {room.status === 'available' ? (
                    <>
                      <div className="mr-2 min-w-0 flex-1">
                        <p className="text-xs font-bold text-slate-700">Pasar a limpieza</p>
                        <p className="text-[10px] text-slate-500 leading-tight">Marcar que la habitación está en aseo o preparación.</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => onSetMaintenance(room.id, true)}
                        className="bg-sky-100 hover:bg-sky-200 text-sky-800 text-[11px] font-bold px-3 py-1.5 rounded-lg active:scale-95 transition-all shrink-0 cursor-pointer border border-sky-200"
                      >
                        Iniciar Limpieza 🧹
                      </button>
                    </>
                  ) : (
                    <>
                      <div className="mr-2 min-w-0 flex-1">
                        <p className="text-xs font-bold text-slate-700">Terminar limpieza</p>
                        <p className="text-[10px] text-slate-500 leading-tight">Marcar que la limpieza ha concluido.</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => onSetMaintenance(room.id, false)}
                        className="bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold px-3 py-1.5 rounded-lg active:scale-95 transition-all shrink-0 cursor-pointer border border-emerald-500"
                      >
                        Terminar Limpieza ✨
                      </button>
                    </>
                  )}
                </div>
              )}

              {/* Mode Tabs for Registration & Reservation (Only when not fulfilling reservation) */}
              {!isFulfillingReservation && (
                <div className="flex gap-1.5 bg-slate-100 p-1 rounded-xl">
                  <button
                    type="button"
                    onClick={() => setRegistrationMode('checkin')}
                    className={`flex-1 py-1.5 px-3 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                      registrationMode === 'checkin'
                        ? 'bg-slate-900 text-white shadow-xs'
                        : 'text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    <BookOpen className="w-3.5 h-3.5" />
                    Hospedar (Check-In)
                  </button>
                  <button
                    type="button"
                    onClick={() => setRegistrationMode('reserve')}
                    className={`flex-1 py-1.5 px-3 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                      registrationMode === 'reserve'
                        ? 'bg-amber-500 text-slate-950 shadow-xs'
                        : 'text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    <Calendar className="w-3.5 h-3.5" />
                    Reservar Habitación
                  </button>
                </div>
              )}

              {/* Forms wrapper depending on selected mode */}
              {registrationMode === 'checkin' || isFulfillingReservation ? (
                <div className="space-y-4">
                  <form onSubmit={handleCheckInSubmit} className="space-y-3.5">
                    {/* Guest Name */}
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 mb-1 uppercase tracking-wider">Nombre del Huésped *</label>
                      <div className="relative">
                        <User className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                        <input
                          type="text"
                          className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 pl-9 pr-4 text-xs font-semibold focus:outline-none focus:ring-1 focus:ring-indigo-600"
                          placeholder="Ej. Rodrigo Quispe"
                          value={guestName}
                          onChange={(e) => setGuestName(e.target.value)}
                          required
                        />
                      </div>
                    </div>

                    {/* Doc and Phone side-by-side */}
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[11px] font-bold text-slate-600 mb-1 uppercase tracking-wider">Documento (CI / Pasaporte)</label>
                        <input
                          type="text"
                          className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-semibold focus:outline-none focus:ring-1 focus:ring-indigo-600"
                          placeholder="Ej. 1234567 LP"
                          value={documentId}
                          onChange={(e) => setDocumentId(e.target.value)}
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold text-slate-600 mb-1 uppercase tracking-wider">Celular / Teléfono</label>
                        <div className="relative">
                          <Phone className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-3 -scale-y-100" />
                          <input
                            type="tel"
                            className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 pl-7 pr-3 text-xs font-semibold focus:outline-none focus:ring-1 focus:ring-indigo-600"
                            placeholder="Ej. 76543210"
                            value={phone}
                            onChange={(e) => setPhone(e.target.value)}
                          />
                        </div>
                      </div>
                    </div>

                    {/* Dates Reservation */}
                    <div className="grid grid-cols-2 gap-3 bg-indigo-50/30 p-3 rounded-2xl border border-indigo-100/50">
                      <div>
                        <label className="block text-[10px] font-bold text-indigo-800 mb-1 uppercase tracking-wider flex items-center gap-1">
                          <Calendar className="w-3 h-3" /> Fecha Entrada
                        </label>
                        <input
                          type="date"
                          className="w-full bg-white border border-slate-200 rounded-lg p-1.5 text-xs font-mono font-bold text-slate-700"
                          value={checkIn}
                          onChange={(e) => setCheckIn(e.target.value)}
                          required
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold text-indigo-800 mb-1 uppercase tracking-wider flex items-center gap-1">
                          <Calendar className="w-3 h-3" /> Fecha Salida
                        </label>
                        <input
                          type="date"
                          className="w-full bg-white border border-slate-200 rounded-lg p-1.5 text-xs font-mono font-bold text-slate-700"
                          value={checkOut}
                          onChange={(e) => setCheckOut(e.target.value)}
                          required
                        />
                      </div>
                    </div>

                    {/* Price Preview Block */}
                    <div className="bg-slate-900 text-slate-200 p-3 rounded-2xl flex items-center justify-between">
                      <div>
                        <p className="text-[10px] font-mono text-slate-400 font-bold uppercase tracking-wider">Previsualización de Estadia</p>
                        <p className="text-xs text-white font-medium mt-0.5">
                          {nights} {nights === 1 ? 'Noche' : 'Noches'} @ {room.price} Bs.
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-[9px] text-slate-400 font-mono">Total Hospedaje</p>
                        <p className="text-base font-black text-indigo-400 font-mono">
                          {room.price * nights} Bs.
                        </p>
                      </div>
                    </div>

                    {/* Notes */}
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 mb-1 uppercase tracking-wider">Notas u Observaciones</label>
                      <textarea
                        rows={2}
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-semibold focus:outline-none focus:ring-1 focus:ring-indigo-600 placeholder-slate-400"
                        placeholder="Ej. Requiere desayuno vegetariano, pagará al salir..."
                        value={notes}
                        onChange={(e) => setNotes(e.target.value)}
                      ></textarea>
                    </div>

                    {/* Action buttons */}
                    <div className="flex gap-2">
                      {isFulfillingReservation && (
                        <button
                          type="button"
                          onClick={() => setIsFulfillingReservation(false)}
                          className="bg-slate-200 hover:bg-slate-300 active:scale-99 text-slate-700 font-bold text-xs px-4 py-3 rounded-xl transition-all cursor-pointer"
                        >
                          Cerrar Ficha
                        </button>
                      )}
                      <button
                        type="submit"
                        className="flex-1 bg-indigo-600 hover:bg-indigo-700 active:scale-99 text-white font-bold text-sm py-3 rounded-xl shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer"
                      >
                        <BookOpen className="w-4 h-4" />
                        <span>Confirmar Hospedaje (Check-In)</span>
                      </button>
                    </div>
                  </form>
                </div>
              ) : (
                <div className="space-y-4 animate-fade-in">
                  <form onSubmit={handleReserveSubmit} className="space-y-3.5">
                    {/* Guest Name */}
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 mb-1 uppercase tracking-wider">Nombre del Reservante *</label>
                      <div className="relative">
                        <User className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                        <input
                          type="text"
                          className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 pl-9 pr-4 text-xs font-semibold focus:outline-none focus:ring-1 focus:ring-indigo-600"
                          placeholder="Ej. Juan Pérez"
                          value={guestName}
                          onChange={(e) => setGuestName(e.target.value)}
                          required
                        />
                      </div>
                    </div>

                    {/* Contact Phone */}
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 mb-1 uppercase tracking-wider">Celular / Teléfono</label>
                      <div className="relative">
                        <Phone className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-3 -scale-y-100" />
                        <input
                          type="tel"
                          className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 pl-7 pr-3 text-xs font-semibold focus:outline-none focus:ring-1 focus:ring-indigo-600"
                          placeholder="Ej. 76543210 (opcional)"
                          value={phone}
                          onChange={(e) => setPhone(e.target.value)}
                        />
                      </div>
                    </div>

                    <div className="bg-orange-50 text-orange-900 border border-orange-100 p-3 rounded-2xl">
                      <p className="text-[10px] font-bold tracking-wider uppercase font-mono text-orange-950 flex items-center gap-0.5">
                        <span>ℹ️</span> Info de Reserva
                      </p>
                      <p className="text-[10px] mt-0.5 leading-relaxed font-semibold">
                        Esta opción permite guardar la habitación con el nombre y teléfono del huésped sin iniciar el Check-In formal. Ideal para pre-reservaciones rápidas.
                      </p>
                    </div>

                    {/* Action button */}
                    <button
                      type="submit"
                      className="w-full bg-orange-600 hover:bg-orange-700 active:scale-99 text-white font-bold text-sm py-3 rounded-xl shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <Calendar className="w-4 h-4" />
                      <span>Confirmar Reserva Directa</span>
                    </button>
                  </form>
                </div>
              )}
            </div>
          )}

          {/* ================= CASE 4: RESERVATION ACTIVE ================= */}
          {room.status === 'reserved' && !isFulfillingReservation && (
            <div className="space-y-4 animate-fade-in">
              <div className="bg-orange-50 border border-orange-200 p-4 rounded-2xl flex items-start gap-3">
                <div className="w-10 h-10 bg-orange-100 rounded-full flex items-center justify-center shrink-0 border border-orange-200">
                  <span className="text-lg">📅</span>
                </div>
                <div>
                  <p className="text-xs font-black text-orange-950">Habitación Reservada</p>
                  <p className="text-[11px] text-orange-850 mt-0.5">Esta habitación tiene una reserva pendiente por ingresar hospedaje formal.</p>
                </div>
              </div>

              {/* Reservation info card */}
              <div className="bg-slate-50 border border-slate-200 p-4 rounded-2xl space-y-2.5 shadow-2xs">
                <p className="text-[10px] font-mono font-bold text-slate-400 uppercase tracking-wider">Datos de Reserva</p>
                <div className="space-y-2">
                  <div>
                    <span className="text-[10px] text-slate-400 block uppercase font-mono">Nombre del Cliente</span>
                    <span className="text-xs font-bold text-slate-800">{room.reservationName || 'S/D'}</span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-400 block uppercase font-mono">Teléfono / Celular</span>
                    <span className="text-xs font-bold text-slate-800">{room.reservationPhone || 'S/N'}</span>
                  </div>
                </div>
              </div>

              {/* Action buttons */}
              <div className="space-y-2.5 pt-2">
                <button
                  onClick={() => {
                    setIsFulfillingReservation(true);
                  }}
                  className="w-full bg-emerald-600 hover:bg-emerald-700 active:scale-98 text-white font-bold text-xs py-3 rounded-xl shadow-md transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Check className="w-4 h-4" />
                  <span>Procesar Check-In Ahora</span>
                </button>

                <button
                  onClick={() => {
                    if (onCancelReservation) {
                      onCancelReservation(room.id);
                    }
                  }}
                  className="w-full bg-rose-50 hover:bg-rose-100 text-rose-750 border border-rose-200/60 active:scale-98 font-bold text-xs py-2.5 rounded-xl transition-all flex items-center justify-center gap-1 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5 text-rose-700" />
                  <span>Cancelar Reserva de Habitación</span>
                </button>
              </div>
            </div>
          )}

          {/* ================= CASE 3: OCCUPIED ================= */}
          {room.status === 'occupied' && guest && (
            <div className="space-y-4">
              {/* Tabs selector */}
              <div className="flex border-b border-slate-200">
                <button
                  onClick={() => setActiveTab('info')}
                  className={`flex-1 pb-2 text-center text-xs font-bold tracking-tight transition-all border-b-2 ${
                    activeTab === 'info'
                      ? 'border-slate-800 text-slate-800'
                      : 'border-transparent text-slate-400 hover:text-slate-600'
                  }`}
                >
                  Huésped & Saldo
                </button>
                <button
                  onClick={() => setActiveTab('compras')}
                  className={`flex-1 pb-2 text-center text-xs font-bold tracking-tight transition-all border-b-2 ${
                    activeTab === 'compras'
                      ? 'border-slate-800 text-slate-800'
                      : 'border-transparent text-slate-400 hover:text-slate-600'
                  }`}
                >
                  Compras Extras ({purchases.length})
                </button>
                <button
                  onClick={() => setActiveTab('pagos')}
                  className={`flex-1 pb-2 text-center text-xs font-bold tracking-tight transition-all border-b-2 ${
                    activeTab === 'pagos'
                      ? 'border-slate-800 text-slate-800'
                      : 'border-transparent text-slate-400 hover:text-slate-600'
                  }`}
                >
                  Ver Pagos ({payments.length})
                </button>
              </div>

              {/* Subview TAB 1: GUEST GENERAL AND CALC */}
              {activeTab === 'info' && (
                <div className="space-y-4">
                  {/* Guest Bio Segment */}
                  <div className="bg-slate-50 border border-slate-200 p-3.5 rounded-2xl relative">
                    <span className="absolute top-3.5 right-3.5 font-mono text-[9px] bg-amber-100 text-amber-800 px-2 py-0.5 rounded-full font-bold">ACTIVO</span>
                    
                    <div className="flex items-center gap-2 mb-2">
                      <div className="w-8 h-8 rounded-full bg-slate-200 flex items-center justify-center text-slate-600 font-black">
                        {guest.name.charAt(0)}
                      </div>
                      <div>
                        <h4 className="text-sm font-black text-slate-800 leading-tight">{guest.name}</h4>
                        <p className="text-[10px] text-slate-500 font-mono">Dcto: {guest.documentId}</p>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2 mt-3 pt-2.5 border-t border-slate-100 text-xs font-medium">
                      <div>
                        <span className="text-[9px] text-slate-400 font-mono block uppercase">Celular</span>
                        <span className="text-slate-700 font-semibold">{guest.phone}</span>
                      </div>
                      <div>
                        <span className="text-[9px] text-slate-400 font-mono block uppercase">Check-In</span>
                        <span className="text-slate-700 font-semibold font-mono">{guest.checkIn}</span>
                      </div>
                      <div>
                        <span className="text-[9px] text-slate-400 font-mono block uppercase">Estadía</span>
                        <span className="text-slate-700 font-semibold">{guest.nights} {guest.nights === 1 ? 'noche' : 'noches'}</span>
                      </div>
                      <div>
                        <span className="text-[9px] text-slate-400 font-mono block uppercase">Check-Out</span>
                        <span className="text-slate-700 font-semibold font-mono">{guest.checkOut}</span>
                      </div>
                    </div>

                    {guest.notes && (
                      <div className="bg-amber-50 text-[11px] text-amber-900 border border-amber-100/75 p-2 rounded-xl mt-3 flex gap-1.5 items-start">
                        <FileText className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                        <p><strong className="font-bold">Notas:</strong> {guest.notes}</p>
                      </div>
                    )}
                  </div>

                  {/* Financial ledger summary screen */}
                  <div className="bg-slate-900 text-white rounded-3xl p-4 shadow-sm space-y-4 select-none">
                    <p className="text-xs font-mono font-bold tracking-wider text-slate-400 border-b border-slate-800 pb-1.5 uppercase">Resumen de Cuenta de Habitación</p>
                    
                    <div className="space-y-1.5 text-xs">
                      <div className="flex justify-between text-slate-300">
                        <span>Hospedaje ({guest.nights} noches)</span>
                        <span className="font-bold font-mono">{accommodationTotal} Bs</span>
                      </div>
                      <div className="flex justify-between text-slate-300">
                        <span>Compras a crédito registradas</span>
                        <span className="font-bold font-mono text-amber-400">+{purchasesTotal} Bs</span>
                      </div>
                      <div className="flex justify-between text-slate-300 border-b border-dashed border-slate-800 pb-2">
                        <span>Monto Total Consolidado</span>
                        <span className="font-extrabold font-mono">{grandTotal} Bs</span>
                      </div>
                      <div className="flex justify-between text-emerald-400 pt-1.5">
                        <span className="font-medium">Total Pagos Registrados</span>
                        <span className="font-mono font-extrabold">-{paymentsTotal} Bs</span>
                      </div>
                    </div>

                    <div className="h-[1px] bg-slate-800 my-2"></div>

                    {/* Pending balance with nice status box */}
                    <div className="flex justify-between items-center bg-slate-950 p-3 rounded-2xl">
                      <div>
                        <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider font-mono">Saldo por Pagar</p>
                        <p className="text-[9px] text-slate-500">Saldo pendiente de liquidar</p>
                      </div>
                      <div className="text-right">
                        <span className={`inline-block font-mono text-lg font-black px-3 py-1 rounded-xl ${
                          pendingBalance <= 0 
                            ? 'bg-emerald-500/20 text-emerald-400' 
                            : 'bg-rose-500/20 text-rose-400'
                        }`}>
                          {pendingBalance} Bs
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Floating CTA actions */}
                  <div className="grid grid-cols-2 gap-3.5 pt-1.5">
                    <button
                      onClick={() => setActiveTab('compras')}
                      className="bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs py-2.5 px-3 rounded-xl border border-slate-200 flex items-center justify-center gap-1.5 active:scale-95 transition-all"
                    >
                      <Plus className="w-4 h-4 text-slate-600" />
                      <span>Cargar Crédito</span>
                    </button>
                    <button
                      onClick={() => {
                        setShowPaymentForm(true);
                        setActiveTab('pagos');
                      }}
                      className="bg-indigo-650 hover:bg-indigo-750 text-white font-bold text-xs py-2.5 px-3 rounded-xl flex items-center justify-center gap-1.5 active:scale-95 transition-all shadow-xs"
                    >
                      <DollarSign className="w-4 h-4 text-indigo-205" />
                      <span>Registrar Pago</span>
                    </button>
                  </div>

                  {/* Operational Check-Out trigger button */}
                  <div className="pt-2">
                    <button
                      onClick={() => onCheckout(guest.id, room.id)}
                      className={`w-full font-bold text-sm py-3.5 rounded-2xl shadow-xs transition-all active:scale-98 flex items-center justify-center gap-2 ${
                        pendingBalance <= 0
                          ? 'bg-amber-600 hover:bg-amber-705 text-white'
                          : 'bg-slate-200 hover:bg-slate-300 text-slate-700'
                      }`}
                    >
                      <Check className="w-4 h-4" />
                      <span>Realizar Check-Out</span>
                    </button>
                    {pendingBalance > 0 && (
                      <p className="text-[10px] text-rose-500 text-center font-medium mt-1.5 flex items-center justify-center gap-1">
                        <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                        <span>Para check-out inmediato, se registrará pago del saldo ({pendingBalance} Bs).</span>
                      </p>
                    )}
                  </div>
                </div>
              )}

              {/* Subview TAB 2: CREDIT PURCHASES (COMPRAS A CREDITO) */}
              {activeTab === 'compras' && (
                <div className="space-y-4">
                  <div className="flex justify-between items-center">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 font-mono">Consumos Extras a Crédito</h4>
                    <button
                      onClick={() => setShowCustomPurchase(!showCustomPurchase)}
                      className="text-xs text-indigo-700 font-bold hover:underline flex items-center gap-0.5"
                    >
                      {showCustomPurchase ? 'Ver Presets' : 'Nueva Compra Manual'}
                    </button>
                  </div>

                  {/* Add manual purchase sub-form */}
                  {showCustomPurchase ? (
                    <form onSubmit={handleCustomPurchaseSubmit} className="bg-slate-100 p-3 rounded-2xl border border-slate-200 space-y-2">
                      <p className="text-[10px] font-bold text-slate-600 block uppercase">Registrar Compra Nueva</p>
                      <div className="grid grid-cols-2 gap-2">
                        <input
                          type="text"
                          className="w-full bg-white border border-slate-200 rounded-lg p-2 text-xs font-semibold focus:outline-none"
                          placeholder="Artículo (Ej. Sandwich)"
                          value={purchaseItem}
                          onChange={(e) => setPurchaseItem(e.target.value)}
                          required
                        />
                        <input
                          type="number"
                          className="w-full bg-white border border-slate-200 rounded-lg p-2 text-xs font-mono font-bold text-slate-700 focus:outline-none"
                          placeholder="Costo Bs."
                          value={purchaseAmount}
                          onChange={(e) => setPurchaseAmount(e.target.value)}
                          min="1"
                          required
                        />
                      </div>
                      <button
                        type="submit"
                        className="w-full bg-slate-900 hover:bg-slate-850 text-white font-bold text-[11px] py-1.5 rounded-lg active:scale-98 transition-all"
                      >
                        Añadir Cargo a Crédito
                      </button>
                    </form>
                  ) : (
                    /* Presets grid */
                    <div className="space-y-2">
                       <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider font-mono">Presiona un producto para añadirlo al folio del huésped:</p>
                      <div className="grid grid-cols-2 gap-2">
                        {PRESET_ITEMS.map((item, idx) => (
                          <button
                            key={idx}
                            onClick={() => handleAddPresetPurchase(item.name, item.price)}
                            className="flex justify-between items-center bg-white border border-slate-200 hover:border-indigo-300 hover:bg-indigo-50/20 active:scale-97 transition-all p-2.5 rounded-xl text-xs"
                          >
                            <span className="font-medium text-slate-700 truncate mr-1">{item.name}</span>
                            <span className="font-mono font-bold text-indigo-800 bg-indigo-100/50 px-1.5 py-0.5 rounded-md shrink-0">
                               {item.price} Bs
                            </span>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* List of existing credit purchases */}
                  <div className="space-y-1.5">
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider font-mono">Historial de consumos de la estadía ({purchases.length})</p>
                    {purchases.length === 0 ? (
                      <div className="text-center py-6 text-slate-400 bg-slate-50 border border-dashed border-slate-200 rounded-2xl">
                        <ShoppingBag className="w-6 h-6 text-slate-300 mx-auto mb-1" />
                        <p className="text-xs">No se han adicionado compras a crédito todavía.</p>
                      </div>
                    ) : (
                      <div className="space-y-1.5 max-h-[180px] overflow-y-auto pr-1">
                        {purchases.map(p => (
                          <div 
                            key={p.id}
                            className="bg-white border border-slate-200 p-2 rounded-xl flex justify-between items-center shadow-xs"
                          >
                            <div>
                              <p className="text-xs font-bold text-slate-800">{p.item}</p>
                              <p className="text-[9px] text-slate-400 font-mono">
                                {new Date(p.date).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' })} • Crédito
                              </p>
                            </div>
                            <span className="text-xs font-mono font-black text-rose-700">
                              +{p.amount} Bs
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Subview TAB 3: PAYMENTS RECEIVED (VER PAGOS) */}
              {activeTab === 'pagos' && (
                <div className="space-y-4">
                  <div className="flex justify-between items-center">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 font-mono">Historial de Pagos Recibidos</h4>
                    <button
                      onClick={() => setShowPaymentForm(!showPaymentForm)}
                      className="text-xs bg-indigo-100 text-indigo-800 font-bold px-2 py-1 rounded-lg hover:bg-indigo-200 flex items-center gap-0.5"
                    >
                      {showPaymentForm ? 'Ver Lista de Pagos' : 'Registrar Nuevo Pago'}
                    </button>
                  </div>

                  {/* Register Payment Form Block */}
                  {showPaymentForm ? (
                    <form onSubmit={handlePaymentSubmit} className="bg-slate-900 text-slate-100 p-4 rounded-3xl space-y-3 shadow-md">
                      <p className="text-[10px] font-mono text-slate-400 font-bold uppercase tracking-wide">Nuevo Abono de Dinero</p>
                      
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="block text-[9px] font-mono text-slate-300 font-bold uppercase mb-1">Monto (Bs.)</label>
                          <input
                            type="number"
                            className="w-full bg-slate-800 border border-slate-700 rounded-lg p-2 text-xs font-mono font-bold text-indigo-400 focus:outline-none"
                            placeholder="Monto"
                            value={paymentAmount}
                            onChange={(e) => setPaymentAmount(e.target.value)}
                            min="1"
                            required
                          />
                        </div>
                        <div>
                          <label className="block text-[9px] font-mono text-slate-300 font-bold uppercase mb-1">Método</label>
                          <select
                            className="w-full bg-slate-800 border border-slate-700 rounded-lg p-2 text-xs font-bold text-slate-100 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                            value={paymentMethod}
                            onChange={(e) => setPaymentMethod(e.target.value as Payment['method'])}
                          >
                            <option value="efectivo">Efectivo 💵</option>
                            <option value="qr">QR Bancario 💻</option>
                          </select>
                        </div>
                      </div>

                      <div className="space-y-1">
                        <label className="block text-[9px] font-mono text-slate-300 font-bold uppercase">Concepto / Glosa</label>
                        <input
                          type="text"
                          className="w-full bg-slate-800 border border-slate-700 rounded-lg p-2 text-xs font-semibold focus:outline-none"
                          placeholder="Ej. Abono a hospedaje / Pago refresco"
                          value={paymentConcept}
                          onChange={(e) => setPaymentConcept(e.target.value)}
                        />
                      </div>

                      {/* Enforce QR Payment Receipt upload */}
                      {paymentMethod === 'qr' && (
                        <div className="bg-slate-800/85 border border-slate-700 p-3.5 rounded-2xl space-y-3">
                          <div className="flex items-center justify-between">
                            <span className="text-[10px] uppercase font-mono font-black text-rose-400 tracking-wider flex items-center gap-1">
                              <AlertCircle className="w-3.5 h-3.5 text-rose-400 fill-current" />
                              Comprobante Requerido 📲
                            </span>
                            {paymentReceiptImage ? (
                              <span className="text-[10px] font-bold text-emerald-400 font-mono flex items-center gap-1">
                                <Check className="w-3 h-3 text-emerald-400" />
                                Cargado
                              </span>
                            ) : (
                              <span className="text-[10px] font-bold text-slate-400 font-mono">
                                Falta Adjuntar
                              </span>
                            )}
                          </div>

                          {paymentReceiptImage ? (
                            <div className="relative group bg-slate-950 rounded-xl p-1 border border-slate-700/60 overflow-hidden flex items-center justify-center max-h-[140px]">
                              <img 
                                src={paymentReceiptImage} 
                                alt="Vista previa del Comprobante QR" 
                                className="max-h-[130px] rounded-lg object-contain w-full"
                              />
                              <div className="absolute inset-0 bg-slate-950/70 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-1.5 p-2">
                                <button
                                  type="button"
                                  onClick={() => setExpandedReceipt(paymentReceiptImage)}
                                  className="bg-indigo-650 hover:bg-indigo-600 text-white p-1.5 rounded-lg text-[9px] font-bold flex items-center gap-1 cursor-pointer"
                                >
                                  <Eye className="w-3.5 h-3.5" />
                                  Ver Comprobante
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setPaymentReceiptImage('')}
                                  className="bg-rose-900 hover:bg-rose-800 text-white p-1.5 rounded-lg text-[9px] font-bold cursor-pointer"
                                >
                                  Eliminar
                                </button>
                              </div>
                            </div>
                          ) : (
                            <div className="grid grid-cols-2 gap-2">
                              {/* Option A: Device Gallery selection */}
                              <label className="flex flex-col items-center justify-center p-3 border border-dashed border-slate-650 hover:border-indigo-400 hover:bg-slate-800/90 rounded-xl cursor-pointer text-center space-y-1.5 transition-all">
                                <Upload className="w-4 h-4 text-indigo-400" />
                                <span className="text-[9px] font-bold text-slate-300">Galería / Archivos</span>
                                <input
                                  type="file"
                                  accept="image/*"
                                  onChange={(e) => {
                                    const file = e.target.files?.[0];
                                    if (file) compressImage(file);
                                  }}
                                  className="hidden"
                                />
                              </label>

                              {/* Option B: Direct Mobile Camera capture */}
                              <label className="flex flex-col items-center justify-center p-3 border border-dashed border-slate-655 hover:border-emerald-400 hover:bg-slate-800/90 rounded-xl cursor-pointer text-center space-y-1.5 transition-all">
                                <Camera className="w-4 h-4 text-emerald-400" />
                                <span className="text-[9px] font-bold text-slate-300">Cámara del Celular</span>
                                <input
                                  type="file"
                                  accept="image/*"
                                  capture="environment"
                                  onChange={(e) => {
                                    const file = e.target.files?.[0];
                                    if (file) compressImage(file);
                                  }}
                                  className="hidden"
                                />
                              </label>
                            </div>
                          )}

                          {isCompressing && (
                            <p className="text-[10px] text-center text-slate-400 leading-normal font-mono animate-pulse">
                              ⏳ Optimizando tamaño de imagen...
                            </p>
                          )}

                          {isUploadingToDrive && (
                            <p className="text-[10px] text-center text-indigo-400 leading-normal font-mono animate-pulse mt-1">
                              ☁️ Guardando comprobante en tu carpeta 'imagenes app' de Google Drive...
                            </p>
                          )}
                        </div>
                      )}

                      <button
                        type="submit"
                        disabled={isCompressing || isUploadingToDrive || (paymentMethod === 'qr' && !paymentReceiptImage)}
                        className={`w-full font-bold text-xs py-2 rounded-xl active:scale-98 transition-all flex items-center justify-center gap-1.2 cursor-pointer ${
                          (paymentMethod === 'qr' && !paymentReceiptImage) || isUploadingToDrive
                            ? 'bg-slate-800 text-slate-500 border border-slate-700 opacity-60 cursor-not-allowed'
                            : 'bg-indigo-600 hover:bg-indigo-700 text-white shadow-md'
                        }`}
                      >
                        <Check className="w-3.5 h-3.5 text-white" />
                        <span>Confirmar Transacción</span>
                      </button>
                    </form>
                  ) : (
                    /* Payments history list */
                    <div className="space-y-1.5">
                      {payments.length === 0 ? (
                        <div className="text-center py-6 text-slate-400 bg-slate-50 border border-dashed border-slate-200 rounded-2xl">
                          <DollarSign className="w-6 h-6 text-slate-300 mx-auto mb-1 animate-bounce" />
                          <p className="text-xs">No se han registrado pagos para este huésped.</p>
                        </div>
                      ) : (
                        <div className="space-y-1.5 max-h-[220px] overflow-y-auto pr-1">
                          {payments.map(pay => (
                            <div 
                              key={pay.id}
                              className="bg-indigo-50/40 border border-indigo-100 p-2.5 rounded-2xl flex justify-between items-center shadow-xs gap-2"
                            >
                              <div className="flex-1 min-w-0">
                                <p className="text-xs font-bold text-slate-800 flex items-center gap-1.5 flex-wrap">
                                  <span>{pay.concept}</span>
                                  <span className="text-[9px] bg-slate-200 text-slate-600 px-1.5 py-0.2 rounded font-mono capitalize shrink-0">
                                    {pay.method}
                                  </span>
                                  {pay.receiptImage && (
                                    <span className="text-[8px] bg-emerald-100 text-emerald-800 px-1 py-0.2 rounded font-mono flex items-center gap-0.5 font-bold shrink-0">
                                      <Check className="w-2.5 h-2.5 text-emerald-700" />
                                      Comprobante
                                    </span>
                                  )}
                                </p>
                                <p className="text-[9px] text-slate-400 font-mono mt-0.5">
                                  {new Date(pay.date).toLocaleDateString('es-ES')} a las {new Date(pay.date).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' })}
                                </p>
                              </div>
                              <div className="flex items-center gap-1.5 shrink-0">
                                {pay.receiptImage && (
                                  <button
                                    type="button"
                                    onClick={() => setExpandedReceipt(pay.receiptImage || null)}
                                    className="w-8 h-8 rounded-lg overflow-hidden border border-indigo-200 hover:border-indigo-400 active:scale-95 transition-all bg-white cursor-pointer group flex items-center justify-center shrink-0"
                                    title="Ver comprobante"
                                  >
                                    <img 
                                      src={pay.receiptImage} 
                                      alt="Comprobante" 
                                      className="w-full h-full object-cover group-hover:scale-110 transition-transform"
                                    />
                                  </button>
                                )}
                                <span className="text-xs font-mono font-black text-indigo-800 bg-indigo-100 px-2 py-1 rounded-lg flex items-center gap-0.5 whitespace-nowrap">
                                  <Check className="w-3 h-3 text-indigo-700" />
                                  {pay.amount} Bs
                                </span>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Expanded Receipt Lightbox Modal overlay */}
      {expandedReceipt && (
        <div 
          id="receipt-lightbox-backdrop"
          className="absolute inset-0 bg-slate-950/95 backdrop-blur-md z-55 flex flex-col items-center justify-center p-6"
        >
          <div className="absolute top-4 right-4 flex gap-2">
            <button
              type="button"
              onClick={() => {
                const link = document.createElement('a');
                link.href = expandedReceipt;
                link.download = `comprobante_${Date.now()}.jpg`;
                link.click();
              }}
              className="bg-slate-800 hover:bg-slate-705 active:scale-95 text-white text-xs font-bold px-3 py-2 rounded-xl flex items-center gap-1 cursor-pointer transition-all shadow-lg"
            >
              <ArrowUpRight className="w-4 h-4 text-emerald-400 rotate-90" />
              Descargar
            </button>
            <button
              type="button"
              onClick={() => setExpandedReceipt(null)}
              className="bg-rose-900/90 hover:bg-rose-800 active:scale-95 text-white text-xs font-bold px-3 py-2 rounded-xl flex items-center gap-1 cursor-pointer transition-all shadow-lg"
            >
              <X className="w-4 h-4" />
              Cerrar
            </button>
          </div>
          
          <div className="w-full max-w-md h-[78%] flex flex-col items-center justify-center mt-8">
            <img 
              src={expandedReceipt} 
              alt="Comprobante ampliado" 
              className="max-h-full max-w-full rounded-2xl object-contain border border-slate-700/50 shadow-2xl"
            />
            <p className="text-slate-400 font-mono text-[10px] mt-3">
              Comprobante Digital QR cargado en almacenamiento local de forma segura.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
