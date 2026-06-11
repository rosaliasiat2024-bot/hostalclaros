/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { Wifi, Battery, Signal, ArrowLeft, Home, Sliders, Cloud } from 'lucide-react';
import { motion } from 'motion/react';

interface AndroidFrameProps {
  children: React.ReactNode;
  onBackClick?: () => void;
  showBackButton?: boolean;
  currentTabLabel?: string;
  onCloudClick?: () => void;
}

export default function AndroidFrame({
  children,
  onBackClick,
  showBackButton = false,
  currentTabLabel = 'Hostal Agenda',
  onCloudClick,
}: AndroidFrameProps) {
  const [currentTime, setCurrentTime] = useState('');

  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      let hours = now.getHours();
      const minutes = String(now.getMinutes()).padStart(2, '0');
      const ampm = hours >= 12 ? 'PM' : 'AM';
      hours = hours % 12;
      hours = hours ? hours : 12; // the hour '0' should be '12'
      setCurrentTime(`${hours}:${minutes} ${ampm}`);
    };
    
    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="min-h-screen bg-slate-100 flex items-center justify-center p-0 md:p-6 font-sans">
      {/* Phone Silhouette Container */}
      <div 
        id="android-phone-container"
        className="relative w-full max-w-md h-screen md:h-[840px] md:rounded-[40px] md:shadow-2xl md:ring-12 md:ring-slate-900 bg-white overflow-hidden flex flex-col justify-between"
      >
        {/* Dynamic Island / Notch Speaker on Computer Screen */}
        <div className="absolute top-2 left-1/2 -translate-x-1/2 w-32 h-6 bg-slate-900 rounded-full z-50 items-center justify-center hidden md:flex">
          <div className="w-12 h-1 bg-neutral-800 rounded-full"></div>
          <div className="w-2.5 h-2.5 bg-neutral-900 ring-1 ring-neutral-700/50 rounded-full ml-4"></div>
        </div>

        {/* Real Status Bar */}
        <div 
          id="android-status-bar"
          className="h-7 bg-slate-950 text-white select-none px-6 flex items-center justify-between text-xs font-semibold z-40 shrink-0 select-none pt-1"
        >
          {/* Operator or Left widgets */}
          <div className="flex items-center gap-1">
            <span className="text-[10px] tracking-wide text-slate-300 font-mono">Entel 4G</span>
          </div>
          
          {/* Simulated Local Time */}
          <div className="font-mono text-[11px] font-bold text-center absolute left-1/2 -translate-x-1/2">
            {currentTime || '18:44'}
          </div>

          {/* Right Status Icons */}
          <div className="flex items-center gap-1.5 text-[11px]">
            <Signal className="w-3.5 h-3.5 text-slate-300" />
            <Wifi className="w-3.5 h-3.5 text-slate-300" />
            <div className="flex items-center gap-0.5">
              <span className="text-[10px] text-slate-300 font-mono">88%</span>
              <Battery className="w-4 h-4 text-slate-300 rotate-90 scale-90 -translate-x-0.5" />
            </div>
          </div>
        </div>

        {/* Floating Android Action Header inside the app */}
        <div
          id="android-app-header"
          className="h-14 bg-indigo-950 text-white px-4 flex items-center justify-between shadow-md z-30 shrink-0"
        >
          <div className="flex items-center gap-3">
            {showBackButton ? (
              <button 
                id="header-back-button"
                onClick={onBackClick}
                className="p-1 px-1.5 hover:bg-white/10 active:bg-white/20 rounded-full transition-colors"
                title="Volver"
              >
                <ArrowLeft className="w-5 h-5" />
              </button>
            ) : (
              <div className="w-1 h-1"></div>
            )}
            <div>
              <h1 id="app-header-title" className="font-bold text-base tracking-wide text-indigo-50">
                {currentTabLabel}
              </h1>
              <p className="text-[9px] text-indigo-200/80 uppercase font-mono tracking-wider animate-pulse">Hostal Check-In</p>
            </div>
          </div>

          <button 
            id="cloud-sync-badge"
            type="button"
            onClick={onCloudClick}
            className="flex items-center gap-1.5 bg-indigo-500/20 hover:bg-indigo-500/35 hover:shadow-inner active:scale-95 px-2.5 py-1 rounded-full border border-indigo-500/30 cursor-pointer transition-all"
            title="Sincronizar con Google (Calendario y Drive)"
          >
            <Cloud className="w-3.5 h-3.5 text-indigo-300 animate-pulse shrink-0" />
            <span className="text-[10px] font-mono font-bold text-indigo-200">Google Sync</span>
          </button>
        </div>

        {/* Content Box (Grows) */}
        <div className="flex-1 overflow-y-auto bg-slate-50 relative flex flex-col">
          {children}
        </div>

        {/* Device Bottom Virtual Navigation Keybar on PC Mode */}
        <div 
          id="android-navigation-bar"
          className="h-10 bg-slate-900 border-t border-slate-800 flex items-center justify-around text-slate-400 select-none z-30 shrink-0"
        >
          <button 
            id="android-nav-back"
            onClick={onBackClick}
            className="w-12 h-full flex items-center justify-center hover:bg-slate-800 active:text-white transition-colors"
            title="Volver"
          >
            <ArrowLeft className="w-4.5 h-4.5 opacity-60" />
          </button>
          <button 
            id="android-nav-home"
            className="w-12 h-full flex items-center justify-center hover:bg-slate-800 active:text-white transition-colors"
            title="Inicio"
          >
            <Home className="w-4 h-4 opacity-60" />
          </button>
          <button 
            id="android-nav-recent"
            className="w-12 h-full flex items-center justify-center hover:bg-slate-800 active:text-white transition-colors"
            title="Configuración"
          >
            <Sliders className="w-4 h-4 opacity-60" />
          </button>
        </div>
      </div>
    </div>
  );
}
