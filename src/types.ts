/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type RoomType = 'sencilla_1_2' | 'sencilla_3' | 'privada_1' | 'privada_2' | 'especial';

export interface Room {
  id: string;
  number: string;
  type: RoomType;
  price: number; // in Bolivianos (Bs)
  status: 'available' | 'occupied' | 'maintenance' | 'reserved';
  beds?: string; // e.g. "Cama 1 ½ Plz."
  amenities?: string[]; // e.g. ["Televisión", "Ventilador"]
  reservationName?: string;
  reservationPhone?: string;
}

export interface CreditPurchase {
  id: string;
  guestId: string;
  roomId: string; // The room where they ordered this
  item: string;
  amount: number; // in Bs
  date: string;
}

export interface Payment {
  id: string;
  guestId: string;
  roomId: string;
  amount: number; // in Bolivianos (Bs)
  date: string;
  method: 'efectivo' | 'qr';
  concept: string; // e.g. "Abono Hospedaje", "Pago Compras", etc.
  receiptImage?: string; // Base64 representation of attached receipt photo
}

export interface Guest {
  id: string;
  name: string;
  documentId: string; // CI / Pasaporte
  phone: string;
  roomId: string;
  checkIn: string; // YYYY-MM-DD
  checkOut: string; // YYYY-MM-DD
  nights: number;
  pricePerNight: number; // Price of room locked at check-in
  status: 'active' | 'completed' | 'cancelled';
  notes?: string;
  createdAt: string;
}

export const ROOM_TYPE_LABELS: Record<RoomType, string> = {
  sencilla_1_2: 'Sencilla (1 y 2 Camas)',
  sencilla_3: 'Sencilla (3 Camas)',
  privada_1: 'Privada (1 Cama)',
  privada_2: 'Privada (2 Camas)',
  especial: 'Especial (3 y 4 Camas)',
};

export const ROOM_TYPE_PRICES: Record<RoomType, number> = {
  sencilla_1_2: 60,
  sencilla_3: 120,
  privada_1: 150,
  privada_2: 180,
  especial: 220,
};
