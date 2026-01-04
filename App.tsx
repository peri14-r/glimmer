
import React, { useState, useEffect } from 'react';
import Header from './components/Header';
import Recorder from './components/Recorder';
import VideoGallery from './components/VideoGallery';
import { VideoRecording } from './types';

const App: React.FC = () => {
  const [recordings, setRecordings] = useState<VideoRecording[]>([]);
  const [showRecorder, setShowRecorder] = useState(false);

  // Load recordings from local storage on mount
  useEffect(() => {
    const saved = localStorage.getItem('glimmer_recordings');
    if (saved) {
      try {
        setRecordings(JSON.parse(saved));
      } catch (e) {
        console.error("Failed to load recordings", e);
      }
    }
  }, []);

  // Save recordings whenever they change
  useEffect(() => {
    localStorage.setItem('glimmer_recordings', JSON.stringify(recordings));
  }, [recordings]);

  const handleSaveRecording = (recording: VideoRecording) => {
    setRecordings(prev => [recording, ...prev]);
    setShowRecorder(false);
  };

  const handleDeleteRecording = (id: string) => {
    setRecordings(prev => prev.filter(r => r.id !== id));
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-50 flex flex-col">
      <Header onStartRecording={() => setShowRecorder(true)} />
      
      <main className="flex-1 max-w-7xl mx-auto w-full px-4 py-8">
        {showRecorder ? (
          <Recorder 
            onClose={() => setShowRecorder(false)} 
            onSave={handleSaveRecording} 
          />
        ) : (
          <div className="space-y-8">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <h2 className="text-3xl font-bold">My Library</h2>
                <p className="text-slate-400">Manage and share your video messages.</p>
              </div>
              <button 
                onClick={() => setShowRecorder(true)}
                className="bg-indigo-600 hover:bg-indigo-700 text-white px-6 py-3 rounded-xl font-semibold shadow-lg shadow-indigo-500/20 transition-all flex items-center justify-center gap-2"
              >
                <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z"/><path d="M12 4v1"/><path d="M12 19v1"/><path d="M4 12H3"/><path d="M21 12h-1"/><path d="m18.364 5.636-.707.707"/><path d="m6.343 17.657-.707.707"/><path d="m5.636 5.636.707.707"/><path d="m17.657 17.657.707.707"/></svg>
                Record New Video
              </button>
            </div>
            
            <VideoGallery 
              recordings={recordings} 
              onDelete={handleDeleteRecording} 
            />
          </div>
        )}
      </main>

      <footer className="py-8 text-center text-slate-500 text-sm border-t border-slate-900">
        &copy; {new Date().getFullYear()} Glimmer AI - Reimagining Communication
      </footer>
    </div>
  );
};

export default App;
