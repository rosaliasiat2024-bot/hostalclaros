/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { 
  googleSignIn, 
  logoutGoogle, 
  uploadBackupFileToDrive, 
  findBackupFile, 
  downloadBackupContent,
  createCalendarEvent,
  CalendarEvent,
  createGoogleSheetReport
} from '../lib/googleApi';
import { Guest, Room, CreditPurchase, Payment, ROOM_TYPE_LABELS } from '../types';
import { 
  Cloud, 
  CloudRain, 
  Calendar as CalendarIcon, 
  RefreshCw, 
  Upload, 
  Download, 
  CheckCircle, 
  AlertTriangle,
  LogOut,
  User,
  Info,
  Loader2,
  Lock,
  X,
  FileSpreadsheet
} from 'lucide-react';
import { User as FirebaseUser } from 'firebase/auth';

interface GoogleSyncPanelProps {
  rooms: Room[];
  guests: Guest[];
  purchases: CreditPurchase[];
  payments: Payment[];
  onRestoreData: (restored: {
    rooms: Room[];
    guests: Guest[];
    purchases: CreditPurchase[];
    payments: Payment[];
  }) => void;
  onClose: () => void;
  triggerToast: (message: string, type: 'success' | 'info' | 'warning') => void;
}

export default function GoogleSyncPanel({
  rooms,
  guests,
  purchases,
  payments,
  onRestoreData,
  onClose,
  triggerToast
}: GoogleSyncPanelProps) {
  const [googleUser, setGoogleUser] = useState<FirebaseUser | null>(null);
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [isSyncingCalendar, setIsSyncingCalendar] = useState(false);
  const [isBackingUp, setIsBackingUp] = useState(false);
  const [isRestoring, setIsRestoring] = useState(false);
  const [showRestoreConfirm, setShowRestoreConfirm] = useState(false);
  const [showBackupConfirm, setShowBackupConfirm] = useState(false);
  const [showCalendarConfirm, setShowCalendarConfirm] = useState(false);
  
  const [isExportingSheets, setIsExportingSheets] = useState(false);
  const [exportSheetsUrl, setExportSheetsUrl] = useState<string | null>(null);
  
  // Track synchronization statistics
  const [calendarSyncCount, setCalendarSyncCount] = useState<number | null>(null);
  const [lastBackupDate, setLastBackupDate] = useState<string | null>(() => {
    return localStorage.getItem('hostal_last_backup_date');
  });

  const handleExportToSheets = async () => {
    if (!accessToken) return;
    setIsExportingSheets(true);
    setExportSheetsUrl(null);
    try {
      const url = await createGoogleSheetReport(accessToken, {
        rooms,
        guests,
        purchases,
        payments
      });
      setExportSheetsUrl(url);
      triggerToast('¡Planilla de Google Sheets creada con éxito!', 'success');
    } catch (err: any) {
      console.error(err);
      triggerToast(`No se pudo crear la planilla de Sheets: ${err.message || err}`, 'warning');
    } finally {
      setIsExportingSheets(false);
    }
  };

  const handleLogin = async () => {
    setIsLoggingIn(true);
    try {
      const result = await googleSignIn();
      if (result) {
        setGoogleUser(result.user);
        setAccessToken(result.accessToken);
        triggerToast(`Conectado a Google como ${result.user.email}`, 'success');
      }
    } catch (err: any) {
      console.error('Error in login:', err);
      triggerToast('Error al conectar con tu cuenta de Google.', 'warning');
    } finally {
      setIsLoggingIn(false);
    }
  };

  const handleLogout = async () => {
    try {
      await logoutGoogle();
      setGoogleUser(null);
      setAccessToken(null);
      setCalendarSyncCount(null);
      setExportSheetsUrl(null);
      triggerToast('Sesión de Google cerrada con éxito.', 'info');
    } catch (err) {
      console.error('Error in logout:', err);
    }
  };

  // Perform Backup to Google Drive
  const handleBackupToDrive = async () => {
    if (!accessToken) return;
    setIsBackingUp(true);
    setShowBackupConfirm(false);
    
    // Assemble the complete database to back up
    const backupPayload = {
      version: '1.0',
      exportedAt: new Date().toISOString(),
      rooms,
      guests,
      purchases,
      payments
    };

    try {
      const success = await uploadBackupFileToDrive(accessToken, backupPayload);
      if (success) {
        const dateStr = new Date().toLocaleString('es-ES');
        setLastBackupDate(dateStr);
        localStorage.setItem('hostal_last_backup_date', dateStr);
        triggerToast('¡Copia de seguridad guardada con éxito en Google Drive!', 'success');
      }
    } catch (err) {
      console.error(err);
      triggerToast('No se pudo subir el respaldo a Google Drive.', 'warning');
    } finally {
      setIsBackingUp(false);
    }
  };

  // Restore State from Google Drive
  const handleRestoreFromDrive = async () => {
    if (!accessToken) return;
    setIsRestoring(true);
    setShowRestoreConfirm(false);

    try {
      const fileId = await findBackupFile(accessToken);
      if (!fileId) {
        triggerToast('No se encontró ninguna copia de seguridad en tu cuenta de Google Drive.', 'warning');
        return;
      }

      const backupContent = await downloadBackupContent(accessToken, fileId);
      
      if (backupContent && backupContent.rooms && backupContent.guests) {
        onRestoreData({
          rooms: backupContent.rooms,
          guests: backupContent.guests,
          purchases: backupContent.purchases || [],
          payments: backupContent.payments || []
        });
        triggerToast('¡Datos del hostal restaurados correctamente desde Google Drive!', 'success');
      } else {
        triggerToast('El archivo de respaldo encontrado en Drive tiene un formato inválido.', 'warning');
      }
    } catch (err) {
      console.error(err);
      triggerToast('Error al descargar o aplicar el respaldo de la nube.', 'warning');
    } finally {
      setIsRestoring(false);
    }
  };

  // Sync Reservations to Google Calendar
  const handleSyncToCalendar = async () => {
    if (!accessToken) return;
    setIsSyncingCalendar(true);
    setShowCalendarConfirm(false);

    // Only sync active and completed guests
    const targetGuests = guests.filter(g => g.status === 'active' || g.status === 'completed');
    let synced = 0;

    try {
      for (const guest of targetGuests) {
        const room = rooms.find(r => r.id === guest.roomId);
        const roomNum = room ? room.number : '?';
        const typeLabel = room ? ROOM_TYPE_LABELS[room.type] : '';

        // Formulate calendar event block
        const event: CalendarEvent = {
          summary: `🏨 Hospedaje Hab. ${roomNum} - ${guest.name}`,
          location: 'Hostal Claros',
          description: `Huésped: ${guest.name}\n` +
                       `Documento: ${guest.documentId}\n` +
                       `Celular: ${guest.phone || 'No especificado'}\n` +
                       `Habitación: ${roomNum} (${typeLabel})\n` +
                       `Noches reservadas: ${guest.nights} noches\n` +
                       `Monto por noche: ${guest.pricePerNight} Bs\n` +
                       `Estado de reserva: ${guest.status === 'active' ? 'En Hospedaje' : 'Hospedaje Completado'}\n` +
                       `Notas: ${guest.notes || 'Ninguna'}`,
          start: {
            date: guest.checkIn, // All-day event covering the stays
          },
          end: {
            date: guest.checkOut, // All-day checkout boundary
          }
        };

        await createCalendarEvent(accessToken, event);
        synced++;
      }

      setCalendarSyncCount(synced);
      triggerToast(`¡Agendadas con éxito ${synced} reservas en tu Google Calendar!`, 'success');
    } catch (err) {
      console.error(err);
      triggerToast(`Error parcial en la sincronización. Se agendaron ${synced} reservas.`, 'warning');
    } finally {
      setIsSyncingCalendar(false);
    }
  };

  return (
    <div className="absolute inset-0 bg-slate-900/60 flex items-center justify-center p-4 z-50 animate-fade-in font-sans">
      <div className="bg-white w-full max-w-sm rounded-[32px] border border-slate-200/80 shadow-2xl flex flex-col overflow-hidden max-h-[92vh]">
        {/* Header bar */}
        <div className="bg-indigo-950 text-white p-4.5 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Cloud className="w-5 h-5 text-indigo-400" />
            <div>
              <h3 className="font-bold text-[14px] uppercase tracking-wider font-mono">Panel de Nube Google</h3>
              <p className="text-[9px] text-indigo-200 uppercase font-mono">Workspace Sync & Backup</p>
            </div>
          </div>
          <button 
            onClick={onClose}
            className="p-1 hover:bg-white/10 active:bg-white/20 rounded-full transition-colors"
          >
            <X className="w-5 h-5 text-white" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          
          {/* Section 1: User Account State */}
          {!googleUser ? (
            <div className="bg-slate-50 border border-slate-200/80 p-4 rounded-3xl text-center space-y-3.5 select-none">
              <div className="bg-indigo-50 w-11 h-11 rounded-full flex items-center justify-center mx-auto text-indigo-600">
                <Lock className="w-5 h-5" />
              </div>
              <div className="space-y-1">
                <h4 className="text-xs font-black text-slate-800">Conexión con Google Desactivada</h4>
                <p className="text-[10px] text-slate-400 leading-relaxed">
                  Conecta tu cuenta de Google para respaldar tus registros de hospedaje en Drive y sincronizar reservas de habitaciones en Calendar.
                </p>
              </div>

              {/* Styled Sign In Button */}
              <button
                type="button"
                onClick={handleLogin}
                disabled={isLoggingIn}
                className="w-full flex items-center justify-center gap-2.5 bg-slate-800 hover:bg-slate-900 active:scale-98 text-white p-3 rounded-2xl text-[11px] font-bold shadow-md transition-all cursor-pointer disabled:opacity-50"
              >
                {isLoggingIn ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <svg className="w-4 h-4 text-white fill-current" viewBox="0 0 24 24">
                    <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
                    <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
                    <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l3.66-2.85z" fill="#FBBC05"/>
                    <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.85c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
                  </svg>
                )}
                <span>{isLoggingIn ? 'Conectando...' : 'Iniciar Sesión con Google'}</span>
              </button>
            </div>
          ) : (
            <div className="bg-emerald-50/55 border border-emerald-100 p-3.5 rounded-3xl space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="bg-emerald-100 w-8 h-8 rounded-full flex items-center justify-center text-emerald-800">
                    {googleUser.photoURL ? (
                      <img src={googleUser.photoURL} alt="Google" className="w-8 h-8 rounded-full" referrerPolicy="no-referrer" />
                    ) : (
                      <User className="w-4 h-4" />
                    )}
                  </div>
                  <div>
                    <p className="text-[10px] font-bold text-slate-700 truncate max-w-[170px]">{googleUser.displayName}</p>
                    <p className="text-[9px] text-slate-400 truncate max-w-[170px] font-mono">{googleUser.email}</p>
                  </div>
                </div>

                <button
                  onClick={handleLogout}
                  className="p-1 px-2.5 bg-slate-100 hover:bg-slate-200 active:scale-95 text-[9px] text-slate-600 font-bold rounded-lg transition-all flex items-center gap-1"
                  title="Cerrar sesion"
                >
                  <LogOut className="w-3 h-3" />
                  <span>Salir</span>
                </button>
              </div>

              <div className="bg-white/60 p-2 rounded-xl text-center border border-emerald-100/50">
                <span className="text-[9px] text-emerald-800 font-extrabold uppercase font-mono block">Estado de Conectividad</span>
                <span className="text-[10px] font-bold text-emerald-900 mt-0.5 flex items-center justify-center gap-1">
                  <CheckCircle className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                  Servicios Autorizados y Listos ☁️
                </span>
              </div>
            </div>
          )}

          {/* Section 2: Features available when logged in */}
          {googleUser && (
            <div className="space-y-4">
              
              {/* Feature A: Google Calendar Sync */}
              <div className="bg-white border border-slate-200/90 rounded-3xl p-3.5 space-y-3 shadow-xs">
                <div className="flex items-center gap-2">
                  <div className="bg-indigo-50 p-2 rounded-xl text-indigo-700">
                    <CalendarIcon className="w-4 h-4" />
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-slate-800">Sincronización de Agenda</h4>
                    <p className="text-[9px] text-slate-400">Google Calendar API</p>
                  </div>
                </div>
                
                <p className="text-[10px] text-slate-500 leading-relaxed">
                  Exporta automáticamente tus {guests.filter(g => g.status === 'active' || g.status === 'completed').length} huéspedes con estadía activa/completada a tu Google Calendar para consultarla en cualquier celular o tableta.
                </p>

                {calendarSyncCount !== null && (
                  <div className="bg-slate-50 p-2 rounded-xl text-center border border-slate-100">
                    <p className="text-[10px] text-indigo-700 font-bold font-mono">
                      🗓️ {calendarSyncCount} reservas exportadas con éxito.
                    </p>
                  </div>
                )}

                <button
                  onClick={() => setShowCalendarConfirm(true)}
                  disabled={isSyncingCalendar}
                  className="w-full bg-indigo-50 hover:bg-indigo-100 active:scale-98 text-indigo-700 p-2.5 rounded-2xl text-[10px] font-extrabold transition-all border border-indigo-100 flex items-center justify-center gap-2"
                >
                  {isSyncingCalendar ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <RefreshCw className="w-3.5 h-3.5" />
                  )}
                  <span>{isSyncingCalendar ? 'Sincronizando...' : 'Sincronizar reservas con Calendar'}</span>
                </button>
              </div>

              {/* Feature B: Google Drive Cloud Backup */}
              <div className="bg-white border border-slate-200/90 rounded-3xl p-3.5 space-y-3.5 shadow-xs">
                <div className="flex items-center gap-2">
                  <div className="bg-indigo-50 p-2 rounded-xl text-indigo-700">
                    <Cloud className="w-4 h-4" />
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-slate-800">Respaldo Automático</h4>
                    <p className="text-[9px] text-slate-400">Google Drive API</p>
                  </div>
                </div>

                <p className="text-[10px] text-slate-500 leading-relaxed">
                  Guarda toda tu base de datos de habitaciones, cargos adicionales, cobros, y libro diario en la nube de Google para prevenir cualquier pérdida de celular.
                </p>

                {lastBackupDate && (
                  <p className="text-[9px] text-slate-400 text-center font-mono">
                    Último respaldo: {lastBackupDate}
                  </p>
                )}

                <div className="grid grid-cols-2 gap-2">
                  <button
                    onClick={() => setShowBackupConfirm(true)}
                    disabled={isBackingUp || isRestoring}
                    className="bg-indigo-600 hover:bg-indigo-700 active:scale-97 text-white p-2.5 rounded-2xl text-[10px] font-bold shadow-xs transition-all flex items-center justify-center gap-1.5 disabled:opacity-50"
                  >
                    {isBackingUp ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Upload className="w-3.5 h-3.5" />
                    )}
                    <span>{isBackingUp ? 'Guardando...' : 'Respaldar'}</span>
                  </button>

                  <button
                    onClick={() => setShowRestoreConfirm(true)}
                    disabled={isRestoring || isBackingUp}
                    className="bg-slate-100 hover:bg-slate-200 active:scale-97 text-slate-700 p-2.5 rounded-2xl text-[10px] font-bold border border-slate-200 transition-all flex items-center justify-center gap-1.5 disabled:opacity-50"
                  >
                    {isRestoring ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Download className="w-3.5 h-3.5" />
                    )}
                    <span>{isRestoring ? 'Cargando...' : 'Restaurar'}</span>
                  </button>
                </div>
              </div>

              {/* Feature C: Google Sheets Export */}
              <div className="bg-white border border-slate-200/90 rounded-3xl p-3.5 space-y-3 shadow-xs">
                <div className="flex items-center gap-2">
                  <div className="bg-emerald-50 p-2 rounded-xl text-emerald-700">
                    <FileSpreadsheet className="w-4 h-4" />
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-slate-800">Planilla de Control</h4>
                    <p className="text-[9px] text-slate-400">Google Sheets API</p>
                  </div>
                </div>

                <p className="text-[10px] text-slate-500 leading-relaxed">
                  Exporta automáticamente un libro de cálculo con múltiples pestañas que incluye el resumen de caja, huéspedes activos, consumos, habitaciones y pagos recibidos.
                </p>

                {exportSheetsUrl && (
                  <div className="bg-emerald-50/60 p-2.5 rounded-xl border border-emerald-100 text-center space-y-1.5 font-sans">
                    <p className="text-[10px] text-emerald-800 font-bold leading-tight">
                      ✅ ¡Listo! Planilla creada con éxito.
                    </p>
                    <a 
                      href={exportSheetsUrl} 
                      target="_blank" 
                      rel="noopener noreferrer"
                      className="inline-block text-[10px] font-bold text-white bg-emerald-600 hover:bg-emerald-700 active:scale-98 px-3.5 py-1.5 rounded-xl transition-all shadow-sm"
                    >
                      Abrir Planilla en Sheets ↗
                    </a>
                  </div>
                )}

                <button
                  type="button"
                  onClick={handleExportToSheets}
                  disabled={isExportingSheets}
                  className="w-full bg-emerald-50 hover:bg-emerald-100 active:scale-98 text-emerald-700 p-2.5 rounded-2xl text-[10px] font-extrabold transition-all border border-emerald-100 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  {isExportingSheets ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <FileSpreadsheet className="w-3.5 h-3.5" />
                  )}
                  <span>{isExportingSheets ? 'Exportando...' : 'Generar Planilla en Google Sheets'}</span>
                </button>
              </div>

            </div>
          )}

          <div className="bg-slate-50 border border-slate-200/40 p-3 rounded-2xl flex items-start gap-2 select-none">
            <Info className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
            <p className="text-[9px] text-slate-400 leading-normal">
              Recuerda que tus datos se auto-guardan de forma local. La sincronización te permite compartir la agenda con otros dispositivos autorizados con el mismo correo Gmail.
            </p>
          </div>

        </div>
      </div>

      {/* MODAL CONFIRMATION: Backup */}
      {showBackupConfirm && (
        <div className="absolute inset-0 bg-slate-900/45 p-4 flex items-center justify-center z-50 animate-fade-in text-center font-sans">
          <div className="bg-white p-4.5 rounded-3xl border border-slate-100 max-w-[280px]">
            <Upload className="w-8 h-8 text-indigo-600 mx-auto mb-2" />
            <h4 className="text-xs font-black text-slate-800 uppercase font-mono">¿Sobrescribir Copia?</h4>
            <p className="text-[10px] text-slate-500 mt-1.5 leading-relaxed bg-slate-50 p-2 rounded-xl">
              Esto creará o reemplazará el archivo <span className="font-bold">hostal_claros_backup.json</span> actual en tu cuenta de Google Drive con los datos locales del hospedaje.
            </p>
            <div className="grid grid-cols-2 gap-2 mt-4">
              <button 
                onClick={() => setShowBackupConfirm(false)}
                className="bg-slate-50 text-slate-500 hover:bg-slate-100 p-2 rounded-xl text-[10px] font-bold"
              >
                Cancelar
              </button>
              <button 
                onClick={handleBackupToDrive}
                className="bg-indigo-600 hover:bg-indigo-700 text-white p-2 rounded-xl text-[10px] font-bold"
              >
                Confirmar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL CONFIRMATION: Restore */}
      {showRestoreConfirm && (
        <div className="absolute inset-0 bg-slate-900/45 p-4 flex items-center justify-center z-50 animate-fade-in text-center font-sans">
          <div className="bg-white p-4.5 rounded-3xl border border-slate-100 max-w-[280px]">
            <AlertTriangle className="w-8 h-8 text-amber-500 mx-auto mb-2" />
            <h4 className="text-xs font-black text-slate-800 uppercase font-mono">¿Restaurar Respaldo?</h4>
            <p className="text-[10px] text-slate-500 mt-1.5 leading-relaxed bg-amber-50/50 p-2 rounded-xl border border-amber-100/40">
              <span className="font-extrabold text-amber-800">CUIDADO</span>: Esta acción vaciará por completo tus datos actuales y cargará la información almacenada en Google Drive. No se puede deshacer.
            </p>
            <div className="grid grid-cols-2 gap-2 mt-4">
              <button 
                onClick={() => setShowRestoreConfirm(false)}
                className="bg-slate-50 text-slate-500 hover:bg-slate-100 p-2 rounded-xl text-[10px] font-bold"
              >
                Cancelar
              </button>
              <button 
                onClick={handleRestoreFromDrive}
                className="bg-amber-600 hover:bg-amber-700 text-white p-2 rounded-xl text-[10px] font-bold"
              >
                Sí, Restaurar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL CONFIRMATION: Calendar Sync */}
      {showCalendarConfirm && (
        <div className="absolute inset-0 bg-slate-900/45 p-4 flex items-center justify-center z-50 animate-fade-in text-center font-sans">
          <div className="bg-white p-4.5 rounded-3xl border border-slate-100 max-w-[280px]">
            <CalendarIcon className="w-8 h-8 text-indigo-600 mx-auto mb-2" />
            <h4 className="text-xs font-black text-slate-800 uppercase font-mono">¿Sincronizar Calendario?</h4>
            <p className="text-[10px] text-slate-500 mt-1.5 leading-relaxed bg-slate-50 p-2 rounded-xl">
              Esto creará eventos de agenda para cada huésped activo y completado en tu Google Calendar personal. ¿Deseas proceder?
            </p>
            <div className="grid grid-cols-2 gap-2 mt-4">
              <button 
                onClick={() => setShowCalendarConfirm(false)}
                className="bg-slate-50 text-slate-500 hover:bg-slate-100 p-2 rounded-xl text-[10px] font-bold"
              >
                Cancelar
              </button>
              <button 
                onClick={handleSyncToCalendar}
                className="bg-indigo-600 hover:bg-indigo-700 text-white p-2 rounded-xl text-[10px] font-bold"
              >
                Proceder
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
