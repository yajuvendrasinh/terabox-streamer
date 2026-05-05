'use client';

import { ChevronRight, Home } from 'lucide-react';

export default function Breadcrumbs({ path, onNavigate }) {
  const parts = path.split('/').filter(Boolean);
  
  return (
    <nav className="flex items-center space-x-2 text-sm text-slate-400 overflow-x-auto whitespace-nowrap pb-2 scrollbar-hide">
      <button
        onClick={() => onNavigate('/')}
        className="flex items-center gap-1 hover:text-white transition-colors"
      >
        <Home className="w-4 h-4" />
        <span className="font-medium">Home</span>
      </button>

      {parts.map((part, index) => {
        const currentPath = '/' + parts.slice(0, index + 1).join('/');
        return (
          <div key={currentPath} className="flex items-center space-x-2">
            <ChevronRight className="w-4 h-4 text-slate-600 flex-shrink-0" />
            <button
              onClick={() => onNavigate(currentPath)}
              className={`hover:text-white transition-colors ${index === parts.length - 1 ? 'text-white font-semibold' : ''}`}
            >
              {part}
            </button>
          </div>
        );
      })}
    </nav>
  );
}
