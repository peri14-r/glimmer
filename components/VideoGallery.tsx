
import React from 'react';
import { VideoRecording } from '../types';
import VideoCard from './VideoCard';

interface VideoGalleryProps {
  recordings: VideoRecording[];
  onDelete: (id: string) => void;
}

const VideoGallery: React.FC<VideoGalleryProps> = ({ recordings, onDelete }) => {
  if (recordings.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-20 bg-slate-900/50 rounded-3xl border-2 border-dashed border-slate-800">
        <div className="w-24 h-24 bg-slate-800/50 rounded-full flex items-center justify-center mb-6">
          <svg xmlns="http://www.w3.org/2000/svg" width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="#475569" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/><path d="M9 15h6"/><path d="M12 12v6"/></svg>
        </div>
        <h3 className="text-xl font-semibold text-slate-300">No recordings yet</h3>
        <p className="text-slate-500 mt-2">Your recorded messages will appear here.</p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
      {recordings.map((recording) => (
        <VideoCard 
          key={recording.id} 
          recording={recording} 
          onDelete={() => onDelete(recording.id)} 
        />
      ))}
    </div>
  );
};

export default VideoGallery;
