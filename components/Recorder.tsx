
import React, { useState, useRef, useEffect, useCallback } from 'react';
import { RecordingStatus, VideoRecording } from '../types';
import { generateVideoInsights } from '../services/geminiService';

interface RecorderProps {
  onClose: () => void;
  onSave: (recording: VideoRecording) => void;
}

const Recorder: React.FC<RecorderProps> = ({ onClose, onSave }) => {
  const [status, setStatus] = useState<RecordingStatus>('idle');
  const [seconds, setSeconds] = useState(0);
  const [useCamera, setUseCamera] = useState(true);
  const [useMic, setUseMic] = useState(true);
  
  const bubblePosRef = useRef({ x: 0.05, y: 0.7 });
  const [displayPos, setDisplayPos] = useState({ x: 0.05, y: 0.7 });
  const [isDragging, setIsDragging] = useState(false);
  const dragOffset = useRef({ x: 0, y: 0 });
  
  const screenVideoRef = useRef<HTMLVideoElement>(null);
  const cameraVideoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const animationRef = useRef<number>(0);
  const streamsRef = useRef<{ screen?: MediaStream, camera?: MediaStream }>({});

  const [insightContext, setInsightContext] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);

  // Helper to ensure video is actually playing and providing frames
  const waitVideoReady = (video: HTMLVideoElement): Promise<void> => {
    return new Promise((resolve) => {
      if (video.readyState >= 3) {
        video.play().then(resolve).catch(() => resolve());
      } else {
        video.onloadedmetadata = () => {
          video.play().then(resolve).catch(() => resolve());
        };
      }
    });
  };

  // Setup initial camera preview for the "Idle" state
  useEffect(() => {
    let activeStream: MediaStream | null = null;
    async function initPreview() {
      if (useCamera && status === 'idle') {
        try {
          const stream = await navigator.mediaDevices.getUserMedia({ 
            video: { width: { ideal: 1280 }, height: { ideal: 720 }, facingMode: 'user' },
            audio: useMic
          });
          activeStream = stream;
          if (cameraVideoRef.current) {
            cameraVideoRef.current.srcObject = stream;
            await waitVideoReady(cameraVideoRef.current);
          }
        } catch (err) {
          console.error("Camera preview failed", err);
          setUseCamera(false);
        }
      }
    }
    initPreview();
    return () => {
      if (activeStream && status === 'idle') {
        activeStream.getTracks().forEach(t => t.stop());
      }
    };
  }, [useCamera, status, useMic]);

  useEffect(() => {
    let interval: any;
    if (status === 'recording') {
      interval = setInterval(() => setSeconds(s => s + 1), 1000);
    }
    return () => clearInterval(interval);
  }, [status]);

  const formatTime = (s: number) => {
    const mins = Math.floor(s / 60);
    const secs = s % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const handleMouseDown = (e: React.MouseEvent) => {
    if (!useCamera || !containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const mouseX = (e.clientX - rect.left) / rect.width;
    const mouseY = (e.clientY - rect.top) / rect.height;
    
    const cur = bubblePosRef.current;
    if (mouseX >= cur.x && mouseX <= cur.x + 0.22 &&
        mouseY >= cur.y && mouseY <= cur.y + 0.22) {
      setIsDragging(true);
      dragOffset.current = { x: mouseX - cur.x, y: mouseY - cur.y };
    }
  };

  const handleMouseMove = useCallback((e: MouseEvent) => {
    if (!isDragging || !containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    let newX = (e.clientX - rect.left) / rect.width - dragOffset.current.x;
    let newY = (e.clientY - rect.top) / rect.height - dragOffset.current.y;
    
    newX = Math.max(0, Math.min(newX, 0.78)); 
    newY = Math.max(0, Math.min(newY, 0.78));
    
    bubblePosRef.current = { x: newX, y: newY };
    setDisplayPos({ x: newX, y: newY });
  }, [isDragging]);

  const handleMouseUp = useCallback(() => setIsDragging(false), []);

  useEffect(() => {
    if (isDragging) {
      window.addEventListener('mousemove', handleMouseMove);
      window.addEventListener('mouseup', handleMouseUp);
    }
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, [isDragging, handleMouseMove, handleMouseUp]);

  // Main Composition Loop
  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d', { alpha: false });
    const screen = screenVideoRef.current;
    const camera = cameraVideoRef.current;

    if (!canvas || !ctx) return;

    // Background Clear
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Draw Screen
    if (screen && screen.readyState >= 2) {
      // Use high quality interpolation
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(screen, 0, 0, canvas.width, canvas.height);
    }

    // Draw Camera
    if (useCamera && camera && camera.readyState >= 2) {
      const bubbleSize = Math.min(canvas.height, canvas.width) * 0.22;
      const x = bubblePosRef.current.x * canvas.width;
      const y = bubblePosRef.current.y * canvas.height;

      ctx.save();
      ctx.beginPath();
      ctx.arc(x + bubbleSize/2, y + bubbleSize/2, bubbleSize/2, 0, Math.PI * 2);
      ctx.clip();
      
      const camW = camera.videoWidth;
      const camH = camera.videoHeight;
      const min = Math.min(camW, camH);
      const sx = (camW - min) / 2;
      const sy = (camH - min) / 2;
      
      // Mirror Camera
      ctx.translate(x + bubbleSize, y);
      ctx.scale(-1, 1);
      ctx.drawImage(camera, sx, sy, min, min, 0, 0, bubbleSize, bubbleSize);
      ctx.restore();
    }

    animationRef.current = requestAnimationFrame(draw);
  }, [useCamera]);

  const startRecording = async () => {
    try {
      setStatus('preparing');
      
      // 1. Get Streams with High Quality Constraints
      const screenStream = await navigator.mediaDevices.getDisplayMedia({ 
        video: { 
          width: { ideal: 1920 }, 
          height: { ideal: 1080 },
          frameRate: { ideal: 30, max: 60 },
          displaySurface: 'monitor' // Hint to capture the whole monitor to follow tab switches
        } as any, 
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true
        }
      });

      let cameraStream: MediaStream | null = null;
      if (useCamera || useMic) {
        cameraStream = await navigator.mediaDevices.getUserMedia({
          video: useCamera ? { width: { ideal: 1280 }, height: { ideal: 720 }, facingMode: 'user' } : false,
          audio: useMic ? {
            echoCancellation: true,
            noiseSuppression: true,
            sampleRate: 44100
          } : false
        });
      }
      
      streamsRef.current = { screen: screenStream, camera: cameraStream || undefined };

      // 2. Prep Screen Source
      const screenVideo = screenVideoRef.current!;
      screenVideo.srcObject = screenStream;
      await waitVideoReady(screenVideo);

      // 3. Prep Camera Source
      if (useCamera && cameraVideoRef.current && cameraStream) {
        cameraVideoRef.current.srcObject = cameraStream;
        await waitVideoReady(cameraVideoRef.current);
      }

      // 4. Setup Canvas to match High Quality Screen Output
      const canvas = canvasRef.current!;
      canvas.width = screenVideo.videoWidth || 1920;
      canvas.height = screenVideo.videoHeight || 1080;

      // 5. Setup Audio Mixing
      const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
      if (audioContext.state === 'suspended') await audioContext.resume();
      
      const destination = audioContext.createMediaStreamDestination();
      
      if (screenStream.getAudioTracks().length > 0) {
        audioContext.createMediaStreamSource(screenStream).connect(destination);
      }
      if (cameraStream && cameraStream.getAudioTracks().length > 0) {
        audioContext.createMediaStreamSource(cameraStream).connect(destination);
      }

      // 6. Start Rendering Loop
      draw();

      // 7. Combine Canvas Video + Mixed Audio
      const finalStream = canvas.captureStream(30);
      destination.stream.getAudioTracks().forEach(track => finalStream.addTrack(track));

      // 8. Initialize MediaRecorder with High Bitrate
      const mimeType = MediaRecorder.isTypeSupported('video/webm;codecs=vp9,opus') 
        ? 'video/webm;codecs=vp9,opus' 
        : 'video/webm';
        
      const recorder = new MediaRecorder(finalStream, { 
        mimeType,
        videoBitsPerSecond: 8000000 // 8Mbps for crystal clear HD recording
      });
      
      mediaRecorderRef.current = recorder;
      chunksRef.current = [];

      recorder.ondataavailable = (e) => e.data.size > 0 && chunksRef.current.push(e.data);
      recorder.onstop = async () => {
        const blob = new Blob(chunksRef.current, { type: 'video/webm' });
        setIsProcessing(true);
        try {
          const insights = await generateVideoInsights(insightContext || "Screencast recording.");
          onSave({
            id: crypto.randomUUID(),
            url: URL.createObjectURL(blob),
            title: insights.title,
            summary: insights.summary,
            actionItems: insights.actionItems,
            duration: seconds,
            timestamp: Date.now(),
            thumbnail: `https://picsum.photos/seed/${Math.random()}/400/225`
          });
        } catch (error) {
          onSave({
            id: crypto.randomUUID(),
            url: URL.createObjectURL(blob),
            title: insightContext || "New Recording",
            summary: "Recording saved successfully.",
            actionItems: [],
            duration: seconds,
            timestamp: Date.now(),
            thumbnail: `https://picsum.photos/seed/${Math.random()}/400/225`
          });
        } finally {
          setIsProcessing(false);
          setStatus('idle');
          setSeconds(0);
        }
      };

      recorder.start(1000);
      setStatus('recording');
    } catch (err) {
      console.error("Recording start failed", err);
      setStatus('idle');
      const currentStreams = streamsRef.current;
      if (currentStreams.screen) currentStreams.screen.getTracks().forEach(t => t.stop());
      if (currentStreams.camera) currentStreams.camera.getTracks().forEach(t => t.stop());
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current?.state !== 'inactive') {
      mediaRecorderRef.current?.stop();
      if (animationRef.current) cancelAnimationFrame(animationRef.current);
      
      const { screen, camera } = streamsRef.current;
      if (screen) screen.getTracks().forEach(track => track.stop());
      if (camera) camera.getTracks().forEach(track => track.stop());
      
      setStatus('processing');
    }
  };

  return (
    <div className="flex flex-col gap-6 max-w-5xl mx-auto">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold flex items-center gap-2">
            <span className="w-3 h-3 bg-indigo-500 rounded-full animate-pulse shadow-[0_0_10px_#6366f1]"></span>
            HD Recording Studio
          </h2>
          <p className="text-slate-400 text-sm">Professional 1080p screen + camera composition.</p>
        </div>
        <button onClick={onClose} className="p-2 hover:bg-white/10 rounded-full transition-all">
          <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>
        </button>
      </div>

      <div 
        ref={containerRef}
        onMouseDown={handleMouseDown}
        className="relative aspect-video bg-slate-900 rounded-3xl overflow-hidden border border-white/10 shadow-2xl select-none"
      >
        <video ref={screenVideoRef} autoPlay muted playsInline className="hidden" />
        <video ref={cameraVideoRef} autoPlay muted playsInline className="hidden" />
        
        <canvas 
          ref={canvasRef} 
          className={`w-full h-full object-contain bg-black ${status === 'idle' ? 'hidden' : 'block'} ${isDragging ? 'cursor-grabbing' : 'cursor-default'}`} 
        />

        {status === 'idle' && (
          <div className="absolute inset-0 flex flex-col items-center justify-center p-8 text-center bg-slate-900/60 backdrop-blur-md">
            <div 
              style={{ 
                position: 'absolute', 
                left: `${displayPos.x * 100}%`, 
                top: `${displayPos.y * 100}%`,
                width: '22%',
                aspectRatio: '1/1'
              }}
              className={`transition-all duration-75 ${isDragging ? 'scale-110 opacity-70' : 'hover:scale-105'}`}
            >
              {useCamera ? (
                <div className="w-full h-full rounded-full overflow-hidden cursor-grab active:cursor-grabbing bg-slate-800 shadow-2xl">
                  <video 
                    autoPlay 
                    muted 
                    playsInline 
                    ref={(el) => { if(el && cameraVideoRef.current) el.srcObject = cameraVideoRef.current.srcObject; }}
                    className="w-full h-full object-cover scale-x-[-1]" 
                  />
                </div>
              ) : (
                <div className="w-full h-full bg-slate-800 rounded-full flex items-center justify-center border-4 border-slate-700">
                  <svg xmlns="http://www.w3.org/2000/svg" width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="#475569" strokeWidth="2"><path d="M16 16v1a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2h1"/><path d="m2 2 20 20"/><path d="M22 8l-4 4 4 4"/></svg>
                </div>
              )}
              <div className="absolute -bottom-2 right-4 bg-indigo-500 text-white p-1 rounded-full shadow-lg pointer-events-none">
                <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3"><path d="M7 10l5-5 5 5M7 14l5 5 5-5"/></svg>
              </div>
            </div>

            <div className="mt-12 bg-slate-800/80 p-8 rounded-2xl border border-white/5 shadow-2xl max-w-md w-full">
              <h3 className="text-xl font-bold mb-3">Recording Preview</h3>
              <p className="text-slate-400 text-sm mb-4">Position your camera bubble. The final video will record your screen and camera overlay exactly as positioned.</p>
              
              <div className="bg-indigo-500/10 border border-indigo-500/20 rounded-xl p-3 mb-6 flex items-start gap-3">
                <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#6366f1" strokeWidth="2" className="shrink-0 mt-0.5"><circle cx="12" cy="12" r="10"/><path d="M12 16v-4"/><path d="M12 8h.01"/></svg>
                <p className="text-[11px] text-indigo-300 text-left leading-relaxed">
                  <strong>PRO TIP:</strong> To record multiple tabs as you switch, choose <strong>"Entire Screen"</strong> in the next step.
                </p>
              </div>
              
              <div className="grid grid-cols-2 gap-3 mb-6">
                <button 
                  onClick={() => setUseCamera(!useCamera)}
                  className={`flex items-center justify-center gap-2 py-3 rounded-xl border transition-all ${useCamera ? 'bg-indigo-600 text-white border-indigo-400' : 'bg-slate-700/50 border-slate-600 text-slate-500'}`}
                >
                  <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/></svg>
                  Camera
                </button>
                <button 
                  onClick={() => setUseMic(!useMic)}
                  className={`flex items-center justify-center gap-2 py-3 rounded-xl border transition-all ${useMic ? 'bg-indigo-600 text-white border-indigo-400' : 'bg-slate-700/50 border-slate-600 text-slate-500'}`}
                >
                  <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" x2="12" y1="19" y2="22"/></svg>
                  Mic
                </button>
              </div>

              <input 
                type="text" 
                placeholder="Topic (optional - helps Gemini AI)" 
                className="w-full bg-slate-900 border border-slate-700 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 mb-6 transition-all"
                value={insightContext}
                onChange={e => setInsightContext(e.target.value)}
              />

              <button 
                onClick={startRecording}
                className="w-full bg-indigo-600 hover:bg-indigo-500 text-white py-4 rounded-xl font-bold transition-all shadow-xl active:scale-95"
              >
                Start High-Quality Recording
              </button>
            </div>
          </div>
        )}

        {status === 'recording' && (
          <div className="absolute top-6 left-6 flex items-center gap-3 bg-black/80 backdrop-blur-xl px-5 py-2.5 rounded-full border border-white/10 z-10">
            <div className="w-3.5 h-3.5 bg-red-500 rounded-full animate-pulse shadow-[0_0_10px_rgba(239,68,68,0.8)]" />
            <span className="font-mono text-sm font-bold text-white tracking-widest">{formatTime(seconds)}</span>
          </div>
        )}

        {status === 'processing' && (
          <div className="absolute inset-0 bg-slate-950/90 flex flex-col items-center justify-center p-8 z-20">
            <div className="relative w-20 h-20 mb-6">
               <div className="absolute inset-0 border-4 border-indigo-500/20 rounded-full"></div>
               <div className="absolute inset-0 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin"></div>
            </div>
            <h3 className="text-xl font-bold text-white mb-2">Engaging Gemini AI</h3>
            <p className="text-slate-400 text-center max-w-xs">Enhancing video quality and generating insights...</p>
          </div>
        )}
      </div>

      {status === 'recording' && (
        <div className="flex flex-col items-center gap-4">
          <p className="text-slate-400 text-sm">Drag your camera bubble to reposition it mid-recording!</p>
          <button 
            onClick={stopRecording}
            className="group flex items-center gap-4 bg-red-600 hover:bg-red-500 px-12 py-5 rounded-2xl font-bold text-white transition-all shadow-2xl"
          >
            <div className="w-5 h-5 bg-white rounded-md group-hover:scale-90 transition-transform" />
            Finish Recording
          </button>
        </div>
      )}
    </div>
  );
};

export default Recorder;
