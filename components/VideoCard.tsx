
import React, { useState } from 'react';
import { VideoRecording } from '../types';

interface VideoCardProps {
  recording: VideoRecording;
  onDelete: () => void;
}

const VideoCard: React.FC<VideoCardProps> = ({ recording, onDelete }) => {
  const [isExpanded, setIsExpanded] = useState(false);

  const formatDate = (ts: number) => {
    return new Intl.DateTimeFormat('en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    }).format(ts);
  };

  const formatDuration = (s: number) => {
    const mins = Math.floor(s / 60);
    const secs = s % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <div className="group bg-slate-900/40 border border-white/5 rounded-2xl overflow-hidden hover:border-indigo-500/30 transition-all flex flex-col h-full">
      {/* Thumbnail/Player Container */}
      <div className="relative aspect-video bg-black overflow-hidden group-hover:shadow-2xl transition-all">
        {isExpanded ? (
          <video 
            src={recording.url} 
            controls 
            autoPlay 
            className="w-full h-full object-contain"
          />
        ) : (
          <div className="relative w-full h-full">
            <img 
              src={recording.thumbnail} 
              alt={recording.title} 
              className="w-full h-full object-cover opacity-60 transition-transform duration-500 group-hover:scale-105" 
            />
            <div className="absolute inset-0 flex items-center justify-center">
              <button 
                onClick={() => setIsExpanded(true)}
                className="w-14 h-14 bg-indigo-600 rounded-full flex items-center justify-center text-white shadow-xl transform group-hover:scale-110 transition-transform"
              >
                <svg xmlns="http://www.w3.org/2000/svg" width="28" height="28" viewBox="0 0 24 24" fill="currentColor"><path d="m7 3 14 9-14 9V3z"/></svg>
              </button>
            </div>
            <div className="absolute bottom-3 right-3 bg-black/60 backdrop-blur-md px-2 py-1 rounded text-xs font-bold font-mono">
              {formatDuration(recording.duration)}
            </div>
          </div>
        )}
      </div>

      {/* Content */}
      <div className="p-5 flex flex-col flex-1">
        <div className="flex items-start justify-between gap-2 mb-2">
          <h3 className="font-bold text-lg leading-tight line-clamp-2 group-hover:text-indigo-400 transition-colors">
            {recording.title}
          </h3>
          <div className="flex items-center gap-1 shrink-0">
            <button 
              onClick={() => onDelete()}
              className="p-2 hover:bg-red-500/10 hover:text-red-500 rounded-lg text-slate-500 transition-all"
              title="Delete recording"
            >
              <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/><line x1="10" x2="10" y1="11" y2="17"/><line x1="14" x2="14" y1="11" y2="17"/></svg>
            </button>
          </div>
        </div>

        <p className="text-slate-400 text-sm mb-4 line-clamp-3">
          {recording.summary}
        </p>

        {recording.actionItems.length > 0 && (
          <div className="mt-auto pt-4 border-t border-white/5">
            <h4 className="text-xs font-bold text-indigo-400 uppercase tracking-wider mb-2">Action Items</h4>
            <ul className="space-y-1">
              {recording.actionItems.slice(0, 3).map((item, idx) => (
                <li key={idx} className="text-xs text-slate-300 flex items-start gap-2">
                  <span className="w-1.5 h-1.5 bg-indigo-500 rounded-full mt-1 shrink-0" />
                  <span className="line-clamp-1">{item}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        <div className="mt-4 pt-4 flex items-center justify-between text-[11px] text-slate-500 border-t border-white/5">
          <span>{formatDate(recording.timestamp)}</span>
          <button 
            className="flex items-center gap-1 hover:text-white transition-colors uppercase font-bold tracking-widest"
            onClick={() => {
              navigator.clipboard.writeText(recording.url);
              alert("Link copied!");
            }}
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>
            Copy Link
          </button>
        </div>
      </div>
    </div>
  );
};

export default VideoCard;
