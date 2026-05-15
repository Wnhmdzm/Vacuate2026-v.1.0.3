import React, { useEffect, useRef, useState } from 'react';
import { Html5Qrcode, Html5QrcodeSupportedFormats } from 'html5-qrcode';
import { AlertCircle, CheckCircle, RefreshCw, CameraOff } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from '../lib/utils';

interface ScannerProps {
  onScanSuccess: (decodedText: string) => void;
  onScanError?: (error: string) => void;
}

export default function QRScanner({ onScanSuccess, onScanError }: ScannerProps) {
  const [scanResult, setScanResult] = useState<{ success: boolean; message: string } | null>(null);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [isInitializing, setIsInitializing] = useState(true);
  const [manualCode, setManualCode] = useState("");
  const html5QrCodeRef = useRef<Html5Qrcode | null>(null);

  const handleManualVerify = (e: React.FormEvent) => {
    e.preventDefault();
    if (manualCode.trim().length >= 8) {
      onScanSuccess(manualCode.trim().toLowerCase()); // IDs are treated case-insensitive or specifically as saved
      setScanResult({ success: true, message: "Code Validated" });
      setManualCode("");
      setTimeout(() => setScanResult(null), 2000);
    }
  };

  useEffect(() => {
    let isMounted = true;
    const scannerId = "qr-reader";

    const startScanner = async () => {
      try {
        setIsInitializing(true);
        setCameraError(null);
        
        const html5QrCode = new Html5Qrcode(scannerId);
        html5QrCodeRef.current = html5QrCode;

        const config = { 
          fps: 10, 
          qrbox: { width: 250, height: 250 },
          aspectRatio: 1.0
        };

        // Try environment mode first, fallback to default if it fails
        try {
          await html5QrCode.start(
            { facingMode: "environment" }, 
            config, 
            (decodedText) => {
              if (isMounted) {
                onScanSuccess(decodedText);
                setScanResult({ success: true, message: "Identification Validated" });
                setTimeout(() => setScanResult(null), 2000);
              }
            },
            (errorMessage) => {
              if (onScanError) onScanError(errorMessage);
            }
          );
        } catch (initialErr) {
          console.warn("Environment camera failed, trying default camera...", initialErr);
          // Fallback: start with any available camera
          await html5QrCode.start(
            undefined as any, // This usually picks the default/first camera
            config,
            (decodedText) => {
              if (isMounted) {
                onScanSuccess(decodedText);
                setScanResult({ success: true, message: "Identification Validated" });
                setTimeout(() => setScanResult(null), 2000);
              }
            },
            (errorMessage) => {
              if (onScanError) onScanError(errorMessage);
            }
          );
        }
        
        if (isMounted) setIsInitializing(false);
      } catch (err: any) {
        console.error("Camera start error:", err);
        if (isMounted) {
          setCameraError(err.message || "Failed to access camera. Please ensure permissions are granted.");
          setIsInitializing(false);
        }
      }
    };

    // Small delay to ensure DOM is ready
    const timer = setTimeout(startScanner, 500);

    return () => {
      isMounted = false;
      clearTimeout(timer);
      if (html5QrCodeRef.current && html5QrCodeRef.current.isScanning) {
        html5QrCodeRef.current.stop().catch(e => console.error("Error stopping scanner", e));
      }
    };
  }, []);

  return (
    <div className="space-y-6">
      <div className="relative mx-auto aspect-square w-full max-w-md overflow-hidden rounded-3xl border-4 border-slate-200 bg-black shadow-2xl">
        <div id="qr-reader" className="w-full h-full" />
        
        {/* Loading / Error States */}
        {(isInitializing || cameraError) && (
          <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-slate-900 border-red-500/20 px-6 text-center">
            {isInitializing ? (
              <>
                <RefreshCw className="h-10 w-10 text-red-500 animate-spin mb-4" />
                <p className="text-white font-bold uppercase tracking-widest text-sm">Initializing Camera...</p>
              </>
            ) : (
              <>
                <CameraOff className="h-10 w-10 text-red-500 mb-4" />
                <p className="text-white font-bold uppercase tracking-widest text-sm mb-2">Camera Access Failed</p>
                <p className="text-slate-400 text-xs">{cameraError}</p>
                <button 
                  onClick={() => window.location.reload()}
                  className="mt-6 rounded-full bg-red-600 px-6 py-2 text-xs font-black text-white hover:bg-red-700 transition-all"
                >
                  RETRY
                </button>
              </>
            )}
          </div>
        )}

        {/* Result Overlay */}
        <AnimatePresence>
          {scanResult && (
            <motion.div 
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              className={cn(
                "absolute inset-0 z-30 flex items-center justify-center bg-green-600/20 backdrop-blur-sm"
              )}
            >
              <div className="bg-green-600 text-white rounded-full px-8 py-4 flex items-center gap-3 shadow-2xl">
                <CheckCircle className="h-6 w-6" />
                <span className="text-lg font-black uppercase tracking-widest">{scanResult.message}</span>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Scan UI Overlay */}
        {!cameraError && !isInitializing && (
          <div className="absolute inset-0 pointer-events-none z-10 flex flex-col items-center justify-between p-8">
            <div className="w-full flex justify-between">
              <div className="h-10 w-10 border-t-4 border-l-4 border-red-500 rounded-tl-xl" />
              <div className="h-10 w-10 border-t-4 border-r-4 border-red-500 rounded-tr-xl" />
            </div>
            <div className="w-full h-0.5 bg-red-500/30 animate-scan shadow-[0_0_15px_rgba(239,68,68,0.5)]" />
            <div className="w-full flex justify-between">
              <div className="h-10 w-10 border-b-4 border-l-4 border-red-500 rounded-bl-xl" />
              <div className="h-10 w-10 border-b-4 border-r-4 border-red-500 rounded-br-xl" />
            </div>
          </div>
        )}
      </div>

      <div className="flex flex-col items-center gap-2">
        <div className="flex items-center gap-2 text-slate-400">
           <RefreshCw className="h-4 w-4 animate-slow-spin" />
           <p className="text-xs font-bold uppercase tracking-widest text-slate-500">Live Verification Active</p>
        </div>
        <p className="text-sm text-slate-500 text-center max-w-xs">Center the staff QR badge within the scanning frame for automatic detection.</p>
      </div>

      <div className="pt-4 border-t border-slate-100">
        <p className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 text-center mb-4">Manual Authentication Override</p>
        <form onSubmit={handleManualVerify} className="flex gap-2">
          <input 
            type="text" 
            value={manualCode}
            onChange={(e) => setManualCode(e.target.value.toUpperCase())}
            placeholder="ENTER 8-DIGIT CODE"
            className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-mono font-bold tracking-widest outline-none focus:border-red-500 focus:ring-2 focus:ring-red-100 transition-all uppercase"
          />
          <button 
            type="submit"
            disabled={manualCode.trim().length < 8}
            className={cn(
              "rounded-xl px-6 py-3 text-xs font-black text-white shadow-lg transition-all active:scale-95",
              manualCode.trim().length >= 8 ? "bg-slate-900 shadow-slate-200 hover:bg-black" : "bg-slate-300 cursor-not-allowed"
            )}
          >
            VERIFY
          </button>
        </form>
      </div>
    </div>
  );
}
