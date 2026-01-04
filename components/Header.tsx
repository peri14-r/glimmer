
import React from 'react';

interface HeaderProps {
  onStartRecording: () => void;
}

const Header: React.FC<HeaderProps> = ({ onStartRecording }) => {
  return (
    <header className="sticky top-0 z-50 glass border-b border-white/5 px-6 py-4 flex items-center justify-between">
      <div className="flex items-center gap-2">
        <div className="w-8 h-8 bg-indigo-500 rounded-lg flex items-center justify-center">
          <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M22 8V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-2"/><rect width="16" height="12" x="2" y="6" rx="2"/><path d="M22 12h-4"/><path d="M22 8l-4 4 4 4"/></svg>
        </div>
        <span className="text-xl font-bold tracking-tight">Glimmer</span>
      </div>
      
      <div className="flex items-center gap-4">
        <button className="text-slate-400 hover:text-white transition-colors text-sm font-medium px-3">How it works</button>
        <button 
          onClick={onStartRecording}
          className="bg-white/10 hover:bg-white/20 text-white px-4 py-2 rounded-lg text-sm font-medium transition-all"
        >
          Quick Record
        </button>
      </div>
    </header>
  );
};

export default Header;
