'use client';

import { useState, useEffect } from 'react';
import { Play, Settings as SettingsIcon, AlertCircle, Loader2, X } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import dynamic from 'next/dynamic';
import FileExplorer from '@/components/FileExplorer';
import SettingsModal from '@/components/SettingsModal';

const VideoPlayer = dynamic(() => import('@/components/VideoPlayer'), {
  ssr: false,
  loading: () => (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/90 backdrop-blur-xl">
      <div className="flex flex-col items-center gap-4">
        <Loader2 className="w-10 h-10 text-indigo-500 animate-spin" />
        <p className="text-white font-bold">Loading Premium Player...</p>
      </div>
    </div>
  )
});

export default function Home() {
  const [selectedVideo, setSelectedVideo] = useState(null);
  const [streamingUrl, setStreamingUrl] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [sessionStatus, setSessionStatus] = useState('none');

  useEffect(() => {
    const curl = localStorage.getItem('tera_curl');
    setSessionStatus(curl ? 'active' : 'none');
  }, [isSettingsOpen]);

  const handleFileSelect = async (file) => {
    setLoading(true);
    setError(null);
    setSelectedVideo(file);

    try {
      const curlString = localStorage.getItem('tera_curl');
      const manualSign = localStorage.getItem('tera_sign');
      const manualTimestamp = localStorage.getItem('tera_timestamp');
      const manualJsToken = localStorage.getItem('tera_jstoken');
      const manualBdsToken = localStorage.getItem('tera_bdstoken');
      const manualDpLogid = localStorage.getItem('tera_dplogid');

      const response = await fetch('/api/get-direct-link', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          fs_id: file.fs_id, 
          path: file.path,
          curlString,
          manualSign,
          manualTimestamp,
          manualJsToken,
          manualBdsToken,
          manualDpLogid
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(`${data.error}${data.details ? ' details: ' + JSON.stringify(data.details) : ''}`);
      }

      setStreamingUrl(data.file.dlink);
    } catch (err) {
      setError(err.message);
      setSelectedVideo(null);
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="flex-1 flex flex-col max-w-7xl mx-auto w-full px-6 py-8 space-y-8">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-indigo-600 rounded-xl flex items-center justify-center shadow-lg shadow-indigo-500/20">
            <Play className="w-6 h-6 text-white fill-white" />
          </div>
          <div className="hidden sm:block">
            <h1 className="text-xl font-bold text-white tracking-tight">Tera Explorer</h1>
            <p className="text-[10px] uppercase tracking-widest text-slate-500 font-bold">Magic Session Mirror</p>
          </div>
        </div>

        <button
          onClick={() => setIsSettingsOpen(true)}
          className="flex items-center gap-2 px-5 py-2.5 bg-slate-900 hover:bg-slate-800 border border-slate-800 rounded-2xl transition-all shadow-lg"
        >
          <div className={`w-2 h-2 rounded-full ${sessionStatus === 'active' ? 'bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.5)]' : 'bg-amber-500'}`} />
          <span className="text-sm font-bold text-slate-300">Session: {sessionStatus === 'active' ? 'Locked In' : 'Missing'}</span>
          <SettingsIcon className="w-4 h-4 text-slate-500 ml-2" />
        </button>
      </div>

      {/* Main Content Area */}
      <div className="flex-1 min-h-[600px] p-6 lg:p-10 bg-slate-900/30 border border-slate-800 rounded-[3rem] backdrop-blur-xl relative overflow-hidden">
        <div className="absolute top-0 right-0 w-96 h-96 bg-indigo-500/5 blur-[120px] rounded-full -translate-y-1/2 translate-x-1/2" />
        <div className="absolute bottom-0 left-0 w-96 h-96 bg-purple-500/5 blur-[120px] rounded-full translate-y-1/2 -translate-x-1/2" />

        {sessionStatus === 'active' ? (
          <FileExplorer onFileSelect={handleFileSelect} />
        ) : (
          <div className="h-full flex flex-col items-center justify-center text-center space-y-8 py-20 relative z-10">
            <div className="relative">
              <div className="absolute inset-0 bg-indigo-500/20 blur-3xl rounded-full" />
              <div className="w-32 h-32 bg-slate-900 rounded-[2.5rem] border border-slate-800 flex items-center justify-center relative shadow-2xl">
                <AlertCircle className="w-16 h-16 text-indigo-500" />
              </div>
            </div>
            <div className="max-w-md space-y-3">
              <h2 className="text-3xl font-bold text-white tracking-tight">Magic Session Required</h2>
              <p className="text-slate-400 font-medium leading-relaxed">
                TeraBox requires all browser cookies and security tokens to work. Please use our **Magic Import** to synchronize your session in one step.
              </p>
            </div>
            <button
              onClick={() => setIsSettingsOpen(true)}
              className="px-10 py-4 bg-indigo-600 hover:bg-indigo-500 text-white font-bold rounded-2xl transition-all shadow-2xl shadow-indigo-600/30 transform hover:translate-y-[-2px] active:translate-y-0"
            >
              Open Magic Importer
            </button>
          </div>
        )}
      </div>

      {/* Global Overlays */}
      <AnimatePresence>
        {loading && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[120] flex items-center justify-center bg-black/60 backdrop-blur-md"
          >
            <div className="bg-slate-900/80 p-10 rounded-[2.5rem] border border-white/10 flex flex-col items-center space-y-6 shadow-2xl backdrop-blur-xl">
              <Loader2 className="w-10 h-10 text-indigo-500 animate-spin" />
              <p className="text-white font-bold tracking-tight">Synchronizing High-Res Stream...</p>
            </div>
          </motion.div>
        )}

        {error && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 20 }}
            className="fixed bottom-8 left-1/2 -translate-x-1/2 z-[130] w-full max-w-lg px-4"
          >
            <div className="bg-slate-900/90 text-white p-6 rounded-[2rem] shadow-2xl flex flex-col gap-4 border border-red-500/30 backdrop-blur-xl">
              <div className="flex items-center gap-4">
                <AlertCircle className="w-6 h-6 text-red-500 flex-shrink-0" />
                <p className="text-sm font-bold flex-1">{error}</p>
                <button onClick={() => setError(null)} className="p-1 hover:bg-white/10 rounded-lg transition-colors">
                  <X className="w-5 h-5" />
                </button>
              </div>
              
              {/* Detailed Failure Log */}
              <div className="space-y-2 pt-4 border-t border-white/5">
                <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Protocol Rejection Log:</p>
                <div className="max-h-32 overflow-y-auto space-y-2 pr-2 custom-scrollbar">
                  {error.includes('details') && JSON.parse(error.split(' details: ')[1] || '[]').map((f, i) => (
                    <div key={i} className="flex justify-between items-center p-2 bg-black/40 rounded-lg border border-white/5">
                      <span className="text-[10px] text-slate-400 font-mono italic">{f.method}</span>
                      <span className="text-[10px] font-bold text-red-400">Error {f.errno || '??'}</span>
                    </div>
                  ))}
                  {!error.includes('details') && (
                    <p className="text-[10px] text-slate-600 italic">No detailed telemetry available. Check browser console.</p>
                  )}
                </div>
              </div>
            </div>
          </motion.div>
        )}

        {selectedVideo && streamingUrl && (
          <VideoPlayer
            source={streamingUrl}
            title={selectedVideo.name}
            thumbnail={selectedVideo.thumbnail}
            onClose={() => {
              setSelectedVideo(null);
              setStreamingUrl(null);
            }}
          />
        )}
      </AnimatePresence>

      <SettingsModal 
        isOpen={isSettingsOpen} 
        onClose={() => setIsSettingsOpen(false)} 
      />
    </main>
  );
}
