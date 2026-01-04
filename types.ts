
export interface VideoRecording {
  id: string;
  url: string;
  title: string;
  summary: string;
  actionItems: string[];
  duration: number;
  timestamp: number;
  thumbnail: string;
}

export type RecordingStatus = 'idle' | 'preparing' | 'recording' | 'paused' | 'processing';
