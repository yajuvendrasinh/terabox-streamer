'use client';

import { useEffect, useRef, useState } from 'react';
import { X, Activity } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import Hls from 'hls.js';
import Plyr from "plyr";
import "plyr/dist/plyr.css";

export default function VideoPlayer({ source, title, thumbnail, onClose }) {
  const videoRef = useRef(null);
  const playerRef = useRef(null);
  const [debugLog, setDebugLog] = useState('Initializing HLS Engine...');
  const [showDebug, setShowDebug] = useState(true);

  useEffect(() => {
    if (!videoRef.current || !source) return;

    const video = videoRef.current;
    const defaultOptions = {
      autoplay: true,
      controls: [
        'play-large', 'play', 'progress', 'current-time', 'mute', 
        'volume', 'captions', 'settings', 'pip', 'airplay', 'fullscreen'
      ],
    };

    if (source.includes('/proxy') || source.includes('.m3u8')) {
      if (Hls.isSupported()) {
        const hls = new Hls({
          enableWorker: true,
          lowLatencyMode: true,
        });

        hls.loadSource(source);
        hls.attachMedia(video);
        
        hls.on(Hls.Events.ERROR, (event, data) => {
          if (data.fatal) {
            setDebugLog(`❌ Fatal: ${data.details}. Attempting recovery...`);
            switch (data.type) {
              case Hls.ErrorTypes.NETWORK_ERROR:
                hls.startLoad();
                break;
              case Hls.ErrorTypes.MEDIA_ERROR:
                hls.recoverMediaError();
                break;
              default:
                setDebugLog(`🛑 Critical Failure: ${data.details}`);
                break;
            }
          } else {
            setDebugLog(`📡 Status: ${data.details}`);
          }
        });

        hls.on(Hls.Events.MANIFEST_PARSED, () => {
          setDebugLog('✅ Manifest Parsed. Buffering...');
          playerRef.current = new Plyr(video, defaultOptions);
        });

        hls.on(Hls.Events.FRAG_LOADED, () => {
          setDebugLog('▶️ Video Chunks Flowing. Ready!');
          setTimeout(() => setShowDebug(false), 3000);
        });
      }
    } else {
      video.src = source;
      playerRef.current = new Plyr(video, defaultOptions);
    }

    return () => {
      if (playerRef.current) playerRef.current.destroy();
    };
  }, [source]);

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/95 backdrop-blur-3xl">
      <motion.div 
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="relative w-full max-w-6xl aspect-video bg-black rounded-[2.5rem] overflow-hidden shadow-2xl border border-white/5"
      >
        <button 
          onClick={onClose}
          className="absolute top-6 right-6 z-[110] p-2 bg-black/50 hover:bg-black/80 text-white rounded-full transition-all border border-white/10 group backdrop-blur-md"
        >
          <X className="w-6 h-6 group-hover:rotate-90 transition-transform" />
        </button>
        
        <video ref={videoRef} className="w-full h-full" poster={thumbnail} />
        
        {/* Diagnostic Overlay */}
        <AnimatePresence>
          {showDebug && (
            <motion.div 
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="absolute bottom-20 left-1/2 -translate-x-1/2 z-[110] px-6 py-3 bg-black/80 backdrop-blur-xl border border-white/10 rounded-2xl flex flex-col items-center gap-2 shadow-2xl pointer-events-none"
            >
              <div className="flex items-center gap-3">
                <Activity className="w-4 h-4 text-indigo-400 animate-pulse" />
                <span className="text-xs font-mono font-bold text-slate-300 tracking-tight">{debugLog}</span>
              </div>
              <div className="text-[10px] font-mono text-slate-500 max-w-sm truncate opacity-60">
                Source: {source.substring(0, 80)}...
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <div className="absolute top-8 left-8 z-[110] pointer-events-none hidden md:block">
          <span className="px-3 py-1 bg-indigo-500/90 text-white text-[10px] font-bold uppercase tracking-wider rounded-full border border-white/20 shadow-lg">
            Dubai Mirror • Premium HLS Stream
          </span>
          <h2 className="text-white font-bold mt-2 text-lg drop-shadow-md line-clamp-1 max-w-md">{title}</h2>
        </div>
      </motion.div>
    </div>
  );
}
