'use client';

import { useState, useEffect } from 'react';
import { X, Sparkles, CheckCircle2, AlertCircle, ExternalLink, Terminal, Copy, MousePointer2, ChevronDown, ChevronUp, Key } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

export default function SettingsModal({ isOpen, onClose }) {
  const [curlString, setCurlString] = useState('');
  const [manualSign, setManualSign] = useState('');
  const [manualTimestamp, setManualTimestamp] = useState('');
  const [manualJsToken, setManualJsToken] = useState('');
  const [manualBdsToken, setManualBdsToken] = useState('');
  const [manualDpLogid, setManualDpLogid] = useState('');
  const [status, setStatus] = useState('none');
  const [showAdvanced, setShowAdvanced] = useState(false);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('tera_curl');
      const s = localStorage.getItem('tera_sign');
      const t = localStorage.getItem('tera_timestamp');
      const j = localStorage.getItem('tera_jstoken');
      const b = localStorage.getItem('tera_bdstoken');
      
      if (saved) {
        setCurlString(saved);
        setStatus('active');
      }
      if (s) setManualSign(s);
      if (t) setManualTimestamp(t);
      if (j) setManualJsToken(j);
      if (b) setManualBdsToken(b);
    }
    const savedDpLogid = localStorage.getItem('tera_dplogid') || '';
    setManualDpLogid(savedDpLogid);
  }, [isOpen]);

  const handleSave = () => {
    localStorage.setItem('tera_curl', curlString.trim());
    localStorage.setItem('tera_sign', manualSign.trim());
    localStorage.setItem('tera_timestamp', manualTimestamp.trim());
    localStorage.setItem('tera_jstoken', manualJsToken.trim());
    localStorage.setItem('tera_bdstoken', manualBdsToken.trim());
    localStorage.setItem('tera_dplogid', manualDpLogid.trim());
    setStatus('active');
    setTimeout(onClose, 800);
  };

  const handleClear = () => {
    localStorage.removeItem('tera_curl');
    localStorage.removeItem('tera_sign');
    localStorage.removeItem('tera_timestamp');
    localStorage.removeItem('tera_jstoken');
    setCurlString('');
    setManualSign('');
    setManualTimestamp('');
    setManualJsToken('');
    setStatus('none');
  };

  const hasSignatures = (curlString.includes('sign=') && curlString.includes('timestamp=')) || (manualSign && manualTimestamp);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[150] flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
      <motion.div
        initial={{ opacity: 0, scale: 0.9, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        className="w-full max-w-2xl bg-slate-900 border border-slate-800 rounded-[2.5rem] overflow-hidden shadow-2xl"
      >
        <div className="flex items-center justify-between p-8 border-b border-white/5 bg-gradient-to-r from-indigo-500/10 to-purple-500/10">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-indigo-600 rounded-2xl flex items-center justify-center shadow-lg shadow-indigo-500/20">
              <Sparkles className="w-6 h-6 text-white" />
            </div>
            <div>
              <h2 className="text-2xl font-bold text-white tracking-tight">Setup Session</h2>
              <p className="text-xs text-slate-500 font-medium">Mirror your browser authentication</p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-white/10 rounded-full transition-all">
            <X className="w-6 h-6 text-slate-400" />
          </button>
        </div>

        <div className="p-8 space-y-6 max-h-[70vh] overflow-y-auto custom-scrollbar">
          <div className="grid md:grid-cols-2 gap-6">
            <div className="space-y-4">
              <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest flex items-center gap-2">
                <Terminal className="w-3 h-3" /> Quick Guide
              </h3>
              <div className="space-y-3">
                <div className="group flex gap-4 p-3 bg-slate-950/40 border border-slate-800 rounded-2xl hover:border-indigo-500/30 transition-all">
                  <div className="w-6 h-6 bg-slate-800 rounded-lg flex items-center justify-center text-[10px] font-bold text-slate-400 group-hover:bg-indigo-600 group-hover:text-white transition-all">1</div>
                  <p className="text-[11px] text-slate-400 leading-relaxed">Refresh TeraBox and Copy the **main** cURL command into the box.</p>
                </div>
                <div className="group flex gap-4 p-3 bg-slate-950/40 border border-slate-800 rounded-2xl hover:border-indigo-500/30 transition-all">
                  <div className="w-6 h-6 bg-slate-800 rounded-lg flex items-center justify-center text-[10px] font-bold text-slate-400 group-hover:bg-indigo-600 group-hover:text-white transition-all">2</div>
                  <p className="text-[11px] text-slate-400 leading-relaxed">Run my **Diagnostic Script** in your browser console to get the secret tokens.</p>
                </div>
                <div className="group flex gap-4 p-3 bg-slate-950/40 border border-slate-800 rounded-2xl hover:border-indigo-500/30 transition-all border-dashed border-indigo-500/20">
                  <div className="w-6 h-6 bg-indigo-500/20 rounded-lg flex items-center justify-center text-[10px] font-bold text-indigo-400 hover:bg-indigo-600 hover:text-white transition-all">3</div>
                  <p className="text-[11px] text-slate-400 leading-relaxed italic">Paste the tokens into **Advanced Settings** below.</p>
                </div>
              </div>
            </div>

            <div className="flex flex-col space-y-4">
              <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest flex items-center gap-2">
                <MousePointer2 className="w-3 h-3" /> Paste cURL
              </h3>
              <textarea
                value={curlString}
                onChange={(e) => setCurlString(e.target.value)}
                placeholder="Paste the browser cURL here..."
                className="flex-1 w-full min-h-[140px] p-4 bg-slate-950 border border-slate-800 rounded-2xl text-[10px] text-indigo-300 font-mono placeholder:text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 transition-all resize-none shadow-inner"
              />
            </div>
          </div>

          {/* Advanced Section */}
          <div className="p-4 bg-indigo-500/5 border border-indigo-500/10 rounded-3xl space-y-4">
            <button 
              onClick={() => setShowAdvanced(!showAdvanced)}
              className="w-full flex items-center justify-between text-xs font-bold text-indigo-400 hover:text-indigo-300 transition-colors"
            >
              <div className="flex items-center gap-2">
                <Key className="w-3 h-3" />
                Advanced Security Overrides (Bypass Error 12)
              </div>
              {showAdvanced ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
            </button>
            
            <AnimatePresence>
              {showAdvanced && (
                <motion.div 
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  className="space-y-4 overflow-hidden pt-2"
                >
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-1.5 font-mono">
                      <label className="text-[10px] text-slate-500 uppercase ml-1">sign</label>
                      <input 
                        value={manualSign}
                        onChange={(e) => setManualSign(e.target.value)}
                        placeholder="e.g. 5d53a..."
                        className="w-full p-3 bg-black/40 border border-white/5 rounded-xl text-xs text-indigo-300 focus:border-indigo-500/50 outline-none"
                      />
                    </div>
                    <div className="space-y-1.5 font-mono">
                      <label className="text-[10px] text-slate-500 uppercase ml-1">timestamp</label>
                      <input 
                        value={manualTimestamp}
                        onChange={(e) => setManualTimestamp(e.target.value)}
                        placeholder="e.g. 1713..."
                        className="w-full p-3 bg-black/40 border border-white/5 rounded-xl text-xs text-indigo-300 focus:border-indigo-500/50 outline-none"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-1.5 font-mono">
                      <label className="text-[10px] text-slate-500 uppercase ml-1">jsToken</label>
                      <input 
                        value={manualJsToken}
                        onChange={(e) => setManualJsToken(e.target.value)}
                        placeholder="Optional..."
                        className="w-full p-3 bg-black/40 border border-white/5 rounded-xl text-xs text-indigo-300 focus:border-indigo-500/50 outline-none"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-1.5 font-mono">
                      <label className="text-[10px] text-slate-500 uppercase ml-1">dp-logid</label>
                      <input 
                        value={manualDpLogid}
                        onChange={(e) => setManualDpLogid(e.target.value)}
                        placeholder="Optional..."
                        className="w-full p-3 bg-black/40 border border-white/5 rounded-xl text-xs text-indigo-300 focus:border-indigo-500/50 outline-none"
                      />
                    </div>
                    <div className="space-y-1.5 font-mono">
                      <label className="text-[10px] text-slate-500 uppercase ml-1">bdsToken</label>
                      <input 
                        value={manualBdsToken}
                        onChange={(e) => setManualBdsToken(e.target.value)}
                        placeholder="Optional..."
                        className="w-full p-3 bg-black/40 border border-white/5 rounded-xl text-xs text-indigo-300 focus:border-indigo-500/50 outline-none"
                      />
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <div className="flex items-center gap-4 p-4 bg-slate-950/50 rounded-2xl border border-slate-800 relative overflow-hidden">
            <div className={`absolute top-0 right-0 py-1 px-3 text-[8px] font-bold uppercase tracking-widest ${hasSignatures ? 'bg-emerald-500/20 text-emerald-400' : 'bg-red-500/20 text-red-400'}`}>
              {hasSignatures ? 'Protection Bypassed' : 'Incomplete Security'}
            </div>
            <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${hasSignatures ? 'bg-emerald-500/10' : 'bg-amber-500/10'}`}>
              {hasSignatures ? <CheckCircle2 className="w-6 h-6 text-emerald-500" /> : <AlertCircle className="w-6 h-6 text-amber-500" />}
            </div>
            <div className="flex-1">
              <p className="text-sm font-bold text-white">{hasSignatures ? 'Ready for Playback' : 'Signatures Required'}</p>
              <p className="text-[10px] text-slate-500">Error 12 is resolved by providing manual sign/timestamp tokens.</p>
            </div>
          </div>

          <div className="flex gap-4">
            <button onClick={handleSave} disabled={!curlString} className="flex-[2] py-4 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed text-white font-bold rounded-2xl transition-all shadow-xl shadow-indigo-600/30 flex items-center justify-center gap-2">
              <Copy className="w-4 h-4" /> Save Configuration
            </button>
            <button onClick={handleClear} className="flex-1 py-4 bg-slate-800 hover:bg-red-500/20 hover:text-red-400 text-slate-400 font-bold rounded-2xl transition-all">
              Clear
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
