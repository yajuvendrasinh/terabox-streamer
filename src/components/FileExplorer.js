'use client';

import { useState, useEffect } from 'react';
import { Folder, FileVideo, File, Loader2, Search, ArrowLeft, Grid, List as ListIcon, Play } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import Breadcrumbs from './Breadcrumbs';

export default function FileExplorer({ onFileSelect }) {
  const [currentPath, setCurrentPath] = useState('/');
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [viewMode, setViewMode] = useState('grid'); // grid, list
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    fetchFiles(currentPath);
  }, [currentPath]);

  const fetchFiles = async (path) => {
    setLoading(true);
    setError(null);
    try {
      const curlString = localStorage.getItem('tera_curl');
      const manualSign = localStorage.getItem('tera_sign');
      const manualTimestamp = localStorage.getItem('tera_timestamp');
      const manualJsToken = localStorage.getItem('tera_jstoken');
      const manualBdsToken = localStorage.getItem('tera_bdstoken');
      const manualDpLogid = localStorage.getItem('tera_dplogid');

      const response = await fetch('/api/list-files', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          path, 
          curlString,
          manualSign,
          manualTimestamp,
          manualJsToken,
          manualBdsToken,
          manualDpLogid
        }),
      });

      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Failed to list files');

      setItems(data.items || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const filteredItems = items.filter(item => 
    item.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="w-full space-y-6">
      {/* Explorer Toolbar */}
      <div className="flex flex-col md:flex-row gap-4 justify-between items-start md:items-center">
        <Breadcrumbs path={currentPath} onNavigate={setCurrentPath} />
        
        <div className="flex items-center gap-3 w-full md:w-auto">
          <div className="relative flex-1 md:w-64">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
            <input
              type="text"
              placeholder="Search files..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-4 py-2 bg-slate-900/50 border border-slate-800 rounded-xl text-sm text-white placeholder:text-slate-600 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 transition-all"
            />
          </div>
          <div className="flex p-1 bg-slate-900 border border-slate-800 rounded-xl">
            <button
              onClick={() => setViewMode('grid')}
              className={`p-1.5 rounded-lg transition-colors ${viewMode === 'grid' ? 'bg-indigo-600 text-white' : 'text-slate-500 hover:text-white'}`}
            >
              <Grid className="w-4 h-4" />
            </button>
            <button
              onClick={() => setViewMode('list')}
              className={`p-1.5 rounded-lg transition-colors ${viewMode === 'list' ? 'bg-indigo-600 text-white' : 'text-slate-500 hover:text-white'}`}
            >
              <ListIcon className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Main View Area */}
      <div className="min-h-[400px] relative">
        <AnimatePresence mode="wait">
          {loading ? (
            <motion.div
              key="loading"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 flex flex-col items-center justify-center space-y-4"
            >
              <Loader2 className="w-10 h-10 text-indigo-500 animate-spin" />
              <p className="text-slate-500 font-medium">Fetching Explorer Data...</p>
            </motion.div>
          ) : error ? (
            <motion.div
              key="error"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 flex flex-col items-center justify-center space-y-4 text-center max-w-sm mx-auto"
            >
              <div className="w-16 h-16 bg-red-500/10 rounded-full flex items-center justify-center">
                <ArrowLeft className="w-8 h-8 text-red-500" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-white">Access Denied</h3>
                <p className="text-slate-500 text-sm mt-1">{error}</p>
              </div>
              <button 
                onClick={() => fetchFiles(currentPath)}
                className="px-6 py-2 bg-slate-800 hover:bg-slate-700 text-white rounded-xl transition-all"
              >
                Retry Request
              </button>
            </motion.div>
          ) : filteredItems.length === 0 ? (
            <motion.div
              key="empty"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 flex flex-col items-center justify-center text-slate-500"
            >
              <Folder className="w-12 h-12 mb-4 opacity-20" />
              <p>This folder is empty or no search results</p>
            </motion.div>
          ) : viewMode === 'grid' ? (
            <motion.div
              key="grid"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4"
            >
              {filteredItems.map((item) => (
                <FileCard key={item.fs_id} item={item} onNavigate={setCurrentPath} onSelect={onFileSelect} />
              ))}
            </motion.div>
          ) : (
            <motion.div
              key="list"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="space-y-2"
            >
              {filteredItems.map((item) => (
                <FileRow key={item.fs_id} item={item} onNavigate={setCurrentPath} onSelect={onFileSelect} />
              ))}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

function FileCard({ item, onNavigate, onSelect }) {
  const isVideo = item.category === 1 || item.name.match(/\.(mp4|mkv|avi|mov)$/i);
  
  return (
    <motion.div
      whileHover={{ scale: 1.02 }}
      whileTap={{ scale: 0.98 }}
      onClick={() => item.isDir ? onNavigate(item.path) : (isVideo ? onSelect(item) : null)}
      className="p-3 bg-slate-900/40 border border-slate-800 hover:border-indigo-500/50 hover:bg-slate-800/60 rounded-2xl cursor-pointer transition-all flex flex-col items-center text-center group"
    >
      <div className="w-full aspect-square relative mb-3 rounded-xl bg-slate-950 flex items-center justify-center overflow-hidden border border-slate-800/50">
        {item.thumbnail ? (
          <>
            <img src={item.thumbnail} alt="" className="w-full h-full object-cover opacity-60 group-hover:opacity-100 transition-opacity" />
            {!item.isDir && isVideo && (
              <div className="absolute inset-0 flex items-center justify-center">
                <div className="w-10 h-10 bg-indigo-600 rounded-full flex items-center justify-center shadow-lg transform scale-0 group-hover:scale-100 transition-transform duration-300">
                  <Play className="w-5 h-5 text-white fill-white" />
                </div>
              </div>
            )}
          </>
        ) : (
          item.isDir ? <Folder className="w-10 h-10 text-indigo-400 fill-indigo-400/10" /> : <FileVideo className="w-10 h-10 text-slate-600" />
        )}
      </div>
      <p className="text-xs font-medium text-slate-300 line-clamp-2 w-full px-1">{item.name}</p>
      {item.size > 0 && (
        <p className="text-[10px] text-slate-600 mt-1">{(item.size / (1024 * 1024)).toFixed(1)} MB</p>
      )}
    </motion.div>
  );
}

function FileRow({ item, onNavigate, onSelect }) {
  const isVideo = item.category === 1 || item.name.match(/\.(mp4|mkv|avi|mov)$/i);
  
  return (
    <div
      onClick={() => item.isDir ? onNavigate(item.path) : (isVideo ? onSelect(item) : null)}
      className="flex items-center gap-4 p-3 bg-slate-900/30 border border-slate-800 hover:border-indigo-500/30 hover:bg-slate-800/40 rounded-xl cursor-pointer transition-all group"
    >
      <div className="w-10 h-10 flex-shrink-0 bg-slate-950 rounded-lg flex items-center justify-center overflow-hidden border border-slate-800/50">
        {item.thumbnail ? (
          <img src={item.thumbnail} alt="" className="w-full h-full object-cover" />
        ) : (
          item.isDir ? <Folder className="w-5 h-5 text-indigo-400 fill-indigo-400/10" /> : <FileVideo className="w-5 h-5 text-slate-500" />
        )}
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium text-slate-300 truncate">{item.name}</p>
        <p className="text-[10px] text-slate-600">
          {item.isDir ? 'Folder' : `${(item.size / (1024 * 1024)).toFixed(2)} MB`}
        </p>
      </div>
      {!item.isDir && isVideo && (
        <button className="p-2 opacity-0 group-hover:opacity-100 bg-indigo-600 text-white rounded-lg transition-all">
          <Play className="w-4 h-4 fill-white" />
        </button>
      )}
    </div>
  );
}
