/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Room, Guest, CreditPurchase, Payment } from './types';

export const INITIAL_ROOMS: Room[] = [
  // --- PIEZAS SENCILLAS (1 y 2 camas) ---
  { 
    id: '1', 
    number: '1', 
    type: 'sencilla_1_2', 
    price: 60, 
    status: 'available',
    beds: '1 Cama de 1 ½ Plz.',
    amenities: ['Televisión', 'Ventilador']
  },
  { 
    id: '2', 
    number: '2', 
    type: 'sencilla_1_2', 
    price: 60, 
    status: 'occupied',
    beds: '1 Cama de 1 ½ Plz.',
    amenities: ['Televisión', 'Ventilador']
  },
  { 
    id: '3', 
    number: '3', 
    type: 'sencilla_1_2', 
    price: 60, 
    status: 'available',
    beds: '1 Cama de 1 ½ Plz.',
    amenities: ['Televisión', 'Ventilador']
  },
  { 
    id: '4', 
    number: '4', 
    type: 'sencilla_1_2', 
    price: 80, 
    status: 'available',
    beds: '1 Cama de 2 Plz.',
    amenities: ['Televisión', 'Ventilador']
  },
  { 
    id: '5', 
    number: '5', 
    type: 'sencilla_1_2', 
    price: 80, 
    status: 'maintenance',
    beds: '1 Cama de 2 Plz.',
    amenities: ['Televisión', 'Ventilador']
  },
  { 
    id: '6', 
    number: '6', 
    type: 'sencilla_1_2', 
    price: 80, 
    status: 'available',
    beds: '1 Cama de 2 Plz.',
    amenities: ['Televisión', 'Ventilador']
  },

  // --- PIEZAS PRIVADAS (1 cama) ---
  { 
    id: '7', 
    number: '7', 
    type: 'privada_1', 
    price: 150, 
    status: 'available',
    beds: '1 Cama de 2 Plz.',
    amenities: ['Aire Acondicionado', 'Televisión', 'Baño Privado']
  },
  { 
    id: '8', 
    number: '8', 
    type: 'privada_1', 
    price: 150, 
    status: 'available',
    beds: '1 Cama de 2 Plz.',
    amenities: ['Aire Acondicionado', 'Televisión', 'Baño Privado']
  },
  { 
    id: '9', 
    number: '9', 
    type: 'privada_1', 
    price: 150, 
    status: 'occupied',
    beds: '1 Cama de 2 Plz.',
    amenities: ['Aire Acondicionado', 'Televisión', 'Baño Privado']
  },
  { 
    id: '10', 
    number: '10', 
    type: 'privada_1', 
    price: 150, 
    status: 'available',
    beds: '1 Cama de 2 Plz.',
    amenities: ['Aire Acondicionado', 'Televisión', 'Baño Privado']
  },

  // --- PIEZAS PRIVADAS (2 camas) ---
  { 
    id: '11', 
    number: '11', 
    type: 'privada_2', 
    price: 180, 
    status: 'occupied',
    beds: '1 Cama de 1 ½ Plz. y 1 Cama de 2 Plz.',
    amenities: ['Aire Acondicionado', 'Televisión', 'Baño Privado']
  },
  { 
    id: '12', 
    number: '12', 
    type: 'privada_2', 
    price: 180, 
    status: 'available',
    beds: '1 Cama de 1 ½ Plz. y 1 Cama de 2 Plz.',
    amenities: ['Aire Acondicionado', 'Televisión', 'Baño Privado']
  },

  // --- PIEZAS SENCILLAS (3 camas) ---
  { 
    id: '13', 
    number: '13', 
    type: 'sencilla_3', 
    price: 120, 
    status: 'available',
    beds: '3 Camas de 1 ½ Plz.',
    amenities: ['Televisión', 'Ventilador']
  },
  { 
    id: '14', 
    number: '14', 
    type: 'sencilla_3', 
    price: 120, 
    status: 'available',
    beds: '3 Camas de 1 ½ Plz.',
    amenities: ['Televisión', 'Ventilador']
  },
  { 
    id: '15', 
    number: '15', 
    type: 'sencilla_3', 
    price: 120, 
    status: 'available',
    beds: '3 Camas de 1 ½ Plz.',
    amenities: ['Televisión', 'Ventilador']
  },

  // --- OTRA PRIVADA DOBLE ---
  { 
    id: '16', 
    number: '16', 
    type: 'privada_2', 
    price: 180, 
    status: 'available',
    beds: '1 Cama de 1 ½ Plz. y 1 Cama de 2 Plz.',
    amenities: ['Aire Acondicionado', 'Televisión', 'Baño Privado']
  },

  // --- PIEZA ESPECIAL (3 y 4 camas) ---
  { 
    id: '17', 
    number: '17', 
    type: 'especial', 
    price: 220, 
    status: 'available',
    beds: '1 Cama de 2 Plz. y 2 Camas de 1 ½ Plz.',
    amenities: ['Aire Acondicionado', 'Televisión', 'Baño Privado']
  },

  // --- OTRAS PRIVADAS ---
  { 
    id: '18', 
    number: '18', 
    type: 'privada_1', 
    price: 150, 
    status: 'available',
    beds: '1 Cama de 2 Plz.',
    amenities: ['Aire Acondicionado', 'Televisión', 'Baño Privado']
  },
  { 
    id: '19', 
    number: '19', 
    type: 'privada_1', 
    price: 150, 
    status: 'available',
    beds: '1 Cama de 2 Plz.',
    amenities: ['Aire Acondicionado', 'Televisión', 'Baño Privado']
  },

  // --- OTRA SENCILLA IMPAR (3 camas) ---
  { 
    id: '20', 
    number: '20', 
    type: 'sencilla_3', 
    price: 120, 
    status: 'available',
    beds: '1 Cama de 1 ½ Plz. y 1 Cama de 2 Plz.',
    amenities: ['Televisión', 'Ventilador']
  },

  // --- ULTIMA PRIVADA ---
  { 
    id: '21', 
    number: '21', 
    type: 'privada_1', 
    price: 150, 
    status: 'available',
    beds: '1 Cama de 2 Plz.',
    amenities: ['Aire Acondicionado', 'Televisión', 'Baño Privado']
  },

  // --- ESPECIAL DE OFERTA CON STICKER ---
  { 
    id: '22', 
    number: '22', 
    type: 'especial', 
    price: 180, // Promo sticker verde 180.- Bs (Standard: 220 Bs)
    status: 'available',
    beds: '1 Cama de 2 Plz. y 2 Camas de 1 ½ Plz. (¡Oferta!)',
    amenities: ['Aire Acondicionado', 'Televisión', 'Baño Privado']
  },

  // --- ESPECIAL MAXIMA GIGANTE ---
  { 
    id: '23', 
    number: '23', 
    type: 'especial', 
    price: 250, 
    status: 'available',
    beds: '1 Cama de 3 Plz. y 3 Camas de 1 ½ Plz.',
    amenities: ['Aire Acondicionado', 'Televisión', 'Baño Privado']
  }
];

export const INITIAL_GUESTS: Guest[] = [
  {
    id: 'guest_1',
    name: 'Carlos Mendoza',
    documentId: '8439212 LP',
    phone: '78912345',
    roomId: '2',
    checkIn: '2026-05-25',
    checkOut: '2026-05-29',
    nights: 4,
    pricePerNight: 60,
    status: 'active',
    notes: 'Solicitó frazada extra.',
    createdAt: '2026-05-25T14:22:00Z',
  },
  {
    id: 'guest_2',
    name: 'Sofia Rodriguez',
    documentId: '9943210 SC',
    phone: '65432190',
    roomId: '9',
    checkIn: '2026-05-26',
    checkOut: '2026-05-30',
    nights: 4,
    pricePerNight: 150,
    status: 'active',
    notes: 'Vegetariana, quiere info de tours.',
    createdAt: '2026-05-26T09:15:00Z',
  },
  {
    id: 'guest_3',
    name: 'Jean-Pierre Laurent',
    documentId: 'FR-99381A',
    phone: '+33 6 1234 5678',
    roomId: '11',
    checkIn: '2026-05-24',
    checkOut: '2026-05-28',
    nights: 4,
    pricePerNight: 180,
    status: 'active',
    notes: 'Pago adelantado de garantía.',
    createdAt: '2026-05-24T18:00:00Z',
  }
];

export const INITIAL_PURCHASES: CreditPurchase[] = [
  {
    id: 'p1',
    guestId: 'guest_1',
    roomId: '2',
    item: 'Coca-Cola 2L',
    amount: 15,
    date: '2026-05-25T16:30:00Z',
  },
  {
    id: 'p2',
    guestId: 'guest_1',
    roomId: '2',
    item: 'Desayuno Continental',
    amount: 20,
    date: '2026-05-26T08:30:00Z',
  },
  {
    id: 'p3',
    guestId: 'guest_2',
    roomId: '9',
    item: 'Servicio de Lavandería (Bolsa)',
    amount: 30,
    date: '2026-05-26T11:00:00Z',
  },
  {
    id: 'p4',
    guestId: 'guest_3',
    roomId: '11',
    item: 'Cerveza Huari 330ml x2',
    amount: 24,
    date: '2026-05-25T21:00:00Z',
  }
];

export const INITIAL_PAYMENTS: Payment[] = [
  {
    id: 'pay1',
    guestId: 'guest_1',
    roomId: '2',
    amount: 100,
    date: '2026-05-25T14:30:00Z',
    method: 'efectivo',
    concept: 'Adelanto Hospedaje',
  },
  {
    id: 'pay2',
    guestId: 'guest_2',
    roomId: '9',
    amount: 300,
    date: '2026-05-26T09:20:00Z',
    method: 'qr',
    concept: 'Pago parcial Hospedaje QR',
  },
  {
    id: 'pay3',
    guestId: 'guest_3',
    roomId: '11',
    amount: 720,
    date: '2026-05-24T18:10:00Z',
    method: 'qr',
    concept: 'Hospedaje total pre-pago QR',
  }
];
