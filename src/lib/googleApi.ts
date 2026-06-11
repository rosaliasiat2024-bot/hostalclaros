/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { initializeApp } from 'firebase/app';
import { 
  getAuth, 
  signInWithPopup, 
  GoogleAuthProvider, 
  onAuthStateChanged, 
  User,
  signOut
} from 'firebase/auth';
import firebaseConfig from '../../firebase-applet-config.json';
import { Room, Guest, CreditPurchase, Payment, ROOM_TYPE_LABELS } from '../types';

// Initialize Firebase App
const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);

// Configure Google OAuth provider with scopes
const provider = new GoogleAuthProvider();
provider.addScope('https://www.googleapis.com/auth/calendar');
provider.addScope('https://www.googleapis.com/auth/drive');

// In-memory token cache
let cachedAccessToken: string | null = null;
let isSigningIn = false;

// Initialize auth state listener
export const initAuth = (
  onAuthSuccess?: (user: User, token: string) => void,
  onAuthFailure?: () => void
) => {
  return onAuthStateChanged(auth, async (user: User | null) => {
    if (user) {
      if (cachedAccessToken) {
        if (onAuthSuccess) onAuthSuccess(user, cachedAccessToken);
      } else if (!isSigningIn) {
        // If we have a user but no cached token, they might have signed in previously in a different session.
        // In client-only setups, a popup sign-in or silent token refresh is needed to fetch the accessToken.
        // We set token as null, instructing UI that they need to click sync/login if they want Google API calls.
        if (onAuthFailure) onAuthFailure();
      }
    } else {
      cachedAccessToken = null;
      if (onAuthFailure) onAuthFailure();
    }
  });
};

// Sign in via Google popup to get high-level workspace access token
export const googleSignIn = async (): Promise<{ user: User; accessToken: string } | null> => {
  try {
    isSigningIn = true;
    const result = await signInWithPopup(auth, provider);
    const credential = GoogleAuthProvider.credentialFromResult(result);
    if (!credential?.accessToken) {
      throw new Error('No se pudo obtener el token de acceso de Google Auth.');
    }
    cachedAccessToken = credential.accessToken;
    return { user: result.user, accessToken: cachedAccessToken };
  } catch (error) {
    console.error('Error in googleSignIn:', error);
    throw error;
  } finally {
    isSigningIn = false;
  }
};

// Sign out from Firebase
export const logoutGoogle = async () => {
  await signOut(auth);
  cachedAccessToken = null;
};

// Get current token in memory
export const getAccessToken = (): string | null => {
  return cachedAccessToken;
};

// --- Google Calendar API Integrations ---

export interface CalendarEvent {
  id?: string;
  summary: string;
  description: string;
  start: {
    dateTime?: string;
    date?: string; // YYYY-MM-DD
    timeZone?: string;
  };
  end: {
    dateTime?: string;
    date?: string; // YYYY-MM-DD
    timeZone?: string;
  };
  location?: string;
}

/**
 * Creates/Saves an event in Google Calendar
 */
export const createCalendarEvent = async (
  token: string,
  event: CalendarEvent,
  calendarId: string = 'primary'
): Promise<any> => {
  const url = `https://www.googleapis.com/calendar/v3/calendars/${calendarId}/events`;
  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(event)
  });

  if (!response.ok) {
    const errText = await response.text();
    throw new Error(`Error en Google Calendar: ${errText}`);
  }

  return response.json();
};

/**
 * Lists events from the primary calendar
 */
export const listCalendarEvents = async (
  token: string,
  calendarId: string = 'primary'
): Promise<any> => {
  const url = `https://www.googleapis.com/calendar/v3/calendars/${calendarId}/events?maxResults=50&orderBy=startTime&singleEvents=true`;
  const response = await fetch(url, {
    headers: {
      'Authorization': `Bearer ${token}`,
    }
  });

  if (!response.ok) {
    const errText = await response.text();
    throw new Error(`No se pudo obtener la lista de eventos: ${errText}`);
  }

  return response.json();
};


// --- Google Drive API Intergations (Backup / Restore) ---

interface DriveSearchResponse {
  files: Array<{
    id: string;
    name: string;
  }>;
}

/**
 * Searches for hostal_claros_backup.json in Google Drive
 */
export const findBackupFile = async (token: string): Promise<string | null> => {
  const q = encodeURIComponent("name = 'hostal_claros_backup.json' and mimeType = 'application/json' and trashed = false");
  const url = `https://www.googleapis.com/drive/v3/files?q=${q}&spaces=drive&fields=files(id,name)`;
  
  const response = await fetch(url, {
    headers: {
      'Authorization': `Bearer ${token}`
    }
  });

  if (!response.ok) {
    const errText = await response.text();
    throw new Error(`Error buscando respaldo en Drive: ${errText}`);
  }

  const result: DriveSearchResponse = await response.json();
  if (result.files && result.files.length > 0) {
    return result.files[0].id; // Return file ID
  }
  return null;
};

/**
 * Downloads backup contents from Google Drive
 */
export const downloadBackupContent = async (token: string, fileId: string): Promise<any> => {
  const url = `https://www.googleapis.com/drive/v3/files/${fileId}?alt=media`;
  const response = await fetch(url, {
    headers: {
      'Authorization': `Bearer ${token}`
    }
  });

  if (!response.ok) {
    const errText = await response.text();
    throw new Error(`Error descargando respaldo: ${errText}`);
  }

  return response.json();
};

/**
 * Creates or updates backup in Google Drive
 */
export const uploadBackupFileToDrive = async (token: string, data: any): Promise<boolean> => {
  try {
    const existingFileId = await findBackupFile(token);
    const boundary = 'foo_bar_boundary';
    
    const fileMetadata = {
      name: 'hostal_claros_backup.json',
      mimeType: 'application/json',
    };
    
    const mediaContent = JSON.stringify(data, null, 2);

    if (existingFileId) {
      // Update existing backup file
      // We perform a multipart upload sequence to make sure metadata and content are synced correctly
      const url = `https://www.googleapis.com/upload/drive/v3/files/${existingFileId}?uploadType=media`;
      const response = await fetch(url, {
        method: 'PATCH',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: mediaContent
      });

      if (!response.ok) {
        const errText = await response.text();
        throw new Error(`Error actualizando respaldo: ${errText}`);
      }
      return true;
    } else {
      // Create new backup file
      const url = 'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart';
      
      const body = [
        `\r\n--${boundary}\r\n`,
        'Content-Type: application/json; charset=UTF-8\r\n\r\n',
        JSON.stringify(fileMetadata),
        `\r\n--${boundary}\r\n`,
        'Content-Type: application/json\r\n\r\n',
        mediaContent,
        `\r\n--${boundary}--`
      ].join('');

      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': `multipart/related; boundary=${boundary}`
        },
        body: body
      });

      if (!response.ok) {
        const errText = await response.text();
        throw new Error(`Error creando respaldo en Drive: ${errText}`);
      }
      return true;
    }
  } catch (error) {
    console.error('Error in uploadBackupFileToDrive:', error);
    throw error;
  }
};

/**
 * Convert base64 string to a binary Uint8Array
 */
export const base64ToUint8Array = (base64Data: string): Uint8Array => {
  const base64String = base64Data.split(',')[1] || base64Data;
  const binaryString = window.atob(base64String);
  const len = binaryString.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes;
};

/**
 * Searches for a folder called "imagenes app" in Google Drive or creates it.
 */
export const findOrCreateFolder = async (token: string, folderName: string = 'imagenes app'): Promise<string> => {
  const q = encodeURIComponent(`name = '${folderName}' and mimeType = 'application/vnd.google-apps.folder' and trashed = false`);
  const searchUrl = `https://www.googleapis.com/drive/v3/files?q=${q}&spaces=drive&fields=files(id,name)`;
  
  const searchResponse = await fetch(searchUrl, {
    headers: {
      'Authorization': `Bearer ${token}`
    }
  });

  if (!searchResponse.ok) {
    const errText = await searchResponse.text();
    throw new Error(`Error buscando carpeta '${folderName}' en Drive: ${errText}`);
  }

  const searchResult = await searchResponse.json();
  if (searchResult.files && searchResult.files.length > 0) {
    return searchResult.files[0].id;
  }

  // Create folder
  const createUrl = 'https://www.googleapis.com/drive/v3/files';
  const createResponse = await fetch(createUrl, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      name: folderName,
      mimeType: 'application/vnd.google-apps.folder'
    })
  });

  if (!createResponse.ok) {
    const errText = await createResponse.text();
    throw new Error(`Error creando carpeta '${folderName}' en Drive: ${errText}`);
  }

  const createResult = await createResponse.json();
  return createResult.id;
};

/**
 * Uploads an image (base64) to Google Drive in the specified folder
 */
export const uploadImageToDrive = async (
  token: string,
  base64Data: string,
  fileName: string,
  folderId: string
): Promise<string> => {
  const boundary = 'foo_bar_img_boundary';
  const mimeType = 'image/jpeg';
  
  const fileMetadata = {
    name: fileName,
    mimeType: mimeType,
    parents: [folderId]
  };

  const metadataPart = `--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify(fileMetadata)}\r\n`;
  const binaryHeader = `--${boundary}\r\nContent-Type: ${mimeType}\r\n\r\n`;
  const mediaFooter = `\r\n--${boundary}--`;

  const enc = new TextEncoder();
  const part1 = enc.encode(metadataPart);
  const part2 = enc.encode(binaryHeader);
  const part3Binary = base64ToUint8Array(base64Data);
  const part4 = enc.encode(mediaFooter);

  const multipartBlob = new Blob([part1, part2, part3Binary, part4], {
    type: `multipart/related; boundary=${boundary}`
  });

  const url = 'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart';
  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${token}`
    },
    body: multipartBlob
  });

  if (!response.ok) {
    const errText = await response.text();
    throw new Error(`Error subiendo imagen a Drive: ${errText}`);
  }

  const result = await response.json();
  return result.id;
};

/**
 * Creates a brand new Google Spreadsheet with structured hostel data of Hostal Claros
 */
export const createGoogleSheetReport = async (
  token: string,
  data: {
    rooms: Room[];
    guests: Guest[];
    purchases: CreditPurchase[];
    payments: Payment[];
  }
): Promise<string> => {
  const createUrl = 'https://sheets.googleapis.com/v4/spreadsheets';
  const timestamp = new Date().toLocaleString('es-ES');
  
  const createResponse = await fetch(createUrl, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      properties: {
        title: `Hostal Claros - Planilla General (${timestamp})`
      },
      sheets: [
        { properties: { title: 'Resumen' } },
        { properties: { title: 'Huéspedes' } },
        { properties: { title: 'Pagos' } },
        { properties: { title: 'Consumos' } },
        { properties: { title: 'Habitaciones' } }
      ]
    })
  });

  if (!createResponse.ok) {
    const errText = await createResponse.text();
    throw new Error(`Error creando planilla en Sheets: ${errText}`);
  }

  const spreadsheet = await createResponse.json();
  const spreadsheetId = spreadsheet.spreadsheetId;

  // General counts and totals
  const activeCount = data.guests.filter(g => g.status === 'active').length;
  const completedCount = data.guests.filter(g => g.status === 'completed').length;
  const totalPaymentsCash = data.payments.filter(p => p.method === 'efectivo').reduce((sum, p) => sum + p.amount, 0);
  const totalPaymentsQR = data.payments.filter(p => p.method === 'qr').reduce((sum, p) => sum + p.amount, 0);
  const totalConsumos = data.purchases.reduce((sum, p) => sum + p.amount, 0);

  const resumenValues = [
    ['MÉTRICA / REPORTE', 'VALOR', 'DESCRIPCIÓN / DETALLE'],
    ['Huéspedes Activos', activeCount, 'Huéspedes alojados actualmente en el hostal'],
    ['Huéspedes Completados', completedCount, 'Huéspedes que ya salieron y saldaron cuentas'],
    ['Total Ingresos (Efectivo 💵)', `${totalPaymentsCash} Bs`, 'Dinero recaudado físicamente en caja'],
    ['Total Ingresos (QR Bancario 📲)', `${totalPaymentsQR} Bs`, 'Dinero recaudado por transferencias o QR'],
    ['Total Consumos / Extras 🛒', `${totalConsumos} Bs`, 'Cargos adicionales de huéspedes por compras (bento, gaseosas, etc.)'],
    ['Exportado el', timestamp, 'Fecha y hora del último reporte generado']
  ];

  const huespedesValues = [
    ['ID', 'Nombre', 'CI/Pasaporte', 'Celular', 'Habitación №', 'Noches', 'Monto/Noche', 'Check-In', 'Check-Out', 'Estado', 'Notas'],
    ...data.guests.map(g => [
      g.id.substring(0, 8),
      g.name,
      g.documentId,
      g.phone || 'N/A',
      data.rooms.find(r => r.id === g.roomId)?.number || 'Desconocido',
      g.nights,
      `${g.pricePerNight} Bs`,
      g.checkIn,
      g.checkOut,
      g.status === 'active' ? 'Activo 🏨' : g.status === 'completed' ? 'Completado ✅' : 'Cancelado ❌',
      g.notes || ''
    ])
  ];

  const pagosValues = [
    ['ID Pago', 'Huésped', 'Habitación №', 'Monto cobrado', 'Fecha', 'Método', 'Concepto', '¿Comprobante en Drive?'],
    ...data.payments.map(p => {
      const guestObj = data.guests.find(g => g.id === p.guestId);
      const roomObj = data.rooms.find(r => r.id === p.roomId);
      return [
        p.id.substring(0, 8),
        guestObj ? guestObj.name : 'N/A',
        roomObj ? roomObj.number : 'N/A',
        `${p.amount} Bs`,
        p.date ? new Date(p.date).toLocaleString('es-ES') : 'N/A',
        p.method === 'qr' ? 'QR Bancario 📲' : 'Efectivo 💵',
        p.concept || 'Abono General',
        p.receiptImage ? 'Sí (Guardado local/Drive) ✅' : 'No ❌'
      ];
    })
  ];

  const consumosValues = [
    ['ID Consumo', 'Huésped', 'Habitación №', 'Detalle / Item', 'Monto', 'Fecha'],
    ...data.purchases.map(p => {
      const guestObj = data.guests.find(g => g.id === p.guestId);
      const roomObj = data.rooms.find(r => r.id === p.roomId);
      return [
        p.id.substring(0, 8),
        guestObj ? guestObj.name : 'N/A',
        roomObj ? roomObj.number : 'N/A',
        p.item,
        `${p.amount} Bs`,
        p.date ? new Date(p.date).toLocaleString('es-ES') : 'N/A'
      ];
    })
  ];

  const habitacionesValues = [
    ['ID Habitación', 'Número', 'Tipo de Habitación', 'Precio Regular', 'Estado Actual', 'Camas', 'Detalles/Servicios'],
    ...data.rooms.map(r => [
      r.id,
      r.number,
      ROOM_TYPE_LABELS[r.type] || r.type,
      `${r.price} Bs`,
      r.status === 'available' ? 'Disponible 🟢' : r.status === 'occupied' ? 'Ocupada 🔴' : r.status === 'maintenance' ? 'Limpieza 🧹' : 'Reservada 🟡',
      r.beds || 'N/A',
      r.amenities ? r.amenities.join(', ') : ''
    ])
  ];

  const updateUrl = `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values:batchUpdate`;
  
  const updateResponse = await fetch(updateUrl, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      valueInputOption: 'USER_ENTERED',
      data: [
        { range: 'Resumen!A1', values: resumenValues },
        { range: 'Huéspedes!A1', values: huespedesValues },
        { range: 'Pagos!A1', values: pagosValues },
        { range: 'Consumos!A1', values: consumosValues },
        { range: 'Habitaciones!A1', values: habitacionesValues }
      ]
    })
  });

  if (!updateResponse.ok) {
    const errText = await updateResponse.text();
    throw new Error(`Error insertando filas en la planilla: ${errText}`);
  }

  return spreadsheet.spreadsheetUrl || `https://docs.google.com/spreadsheets/d/${spreadsheetId}`;
};
