import React, { useRef, useEffect } from 'react';

interface VideoPlayerProps {
  videoUrl: string;
  subtitlesUrl?: string;
  onProgress?: (currentTime: number) => void;
  onEnded?: () => void;
  className?: string;
}

export const VideoPlayer: React.FC<VideoPlayerProps> = ({ 
  videoUrl, 
  subtitlesUrl, 
  onProgress, 
  onEnded,
  className = ""
}) => {
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    const handleTimeUpdate = () => {
      if (onProgress) {
        onProgress(Math.floor(video.currentTime));
      }
    };

    const handleEnded = () => {
      if (onEnded) {
        onEnded();
      }
    };

    video.addEventListener('timeupdate', handleTimeUpdate);
    video.addEventListener('ended', handleEnded);

    return () => {
      video.removeEventListener('timeupdate', handleTimeUpdate);
      video.removeEventListener('ended', handleEnded);
    };
  }, [onProgress, onEnded]);

  return (
    <div className={`relative w-full aspect-video bg-black overflow-hidden rounded-xl shadow-lg ${className}`}>
      <video
        ref={videoRef}
        controls
        controlsList="nodownload"
        className="w-full h-full object-contain"
        src={videoUrl}
        crossOrigin="anonymous"
      >
        {subtitlesUrl && (
          <track 
            kind="subtitles" 
            src={subtitlesUrl} 
            srcLang="pt" 
            label="Português" 
            default 
          />
        )}
        Seu navegador não suporta a tag de vídeo.
      </video>
    </div>
  );
};
