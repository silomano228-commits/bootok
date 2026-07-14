'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useAuthStore } from '@/lib/store';
import { ArrowLeft, ExternalLink, CheckCircle2, Loader2, Clock, Eye } from 'lucide-react';
import { toast } from 'sonner';

interface VideoTrackerProps {
  missionId: string;
  videoUrl: string;
  onBack: () => void;
}

const REQUIRED_SECONDS = 15;

export default function VideoTracker({ missionId, videoUrl, onBack }: VideoTrackerProps) {
  const { user } = useAuthStore();
  const [seconds, setSeconds] = useState(0);
  const [completed, setCompleted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const startTimeRef = useRef<number | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const getElapsed = useCallback(() => {
    if (startTimeRef.current === null) return 0;
    return Math.floor((Date.now() - startTimeRef.current) / 1000);
  }, []);

  const updateTimer = useCallback(() => {
    const elapsed = getElapsed();
    setSeconds(elapsed);
    if (elapsed >= REQUIRED_SECONDS) {
      setCompleted(true);
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
    }
  }, [getElapsed]);

  const startTimer = useCallback(() => {
    if (startTimeRef.current !== null) return;
    startTimeRef.current = Date.now();
    timerRef.current = setInterval(updateTimer, 200);
  }, [updateTimer]);

  // Auto-start timer on mount
  useEffect(() => {
    startTimer();
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [startTimer]);

  // Recalculate when user comes back to the tab (mobile fix)
  useEffect(() => {
    const handleVisibility = () => {
      if (!document.hidden && startTimeRef.current !== null) {
        // Immediately recalculate elapsed time when tab becomes visible
        const elapsed = getElapsed();
        setSeconds(elapsed);
        if (elapsed >= REQUIRED_SECONDS && !completed) {
          setCompleted(true);
          if (timerRef.current) {
            clearInterval(timerRef.current);
            timerRef.current = null;
          }
        }
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);
    return () => document.removeEventListener('visibilitychange', handleVisibility);
  }, [getElapsed, completed]);

  // Also handle window focus (some mobile browsers use this instead)
  useEffect(() => {
    const handleFocus = () => {
      if (startTimeRef.current !== null) {
        const elapsed = getElapsed();
        setSeconds(elapsed);
        if (elapsed >= REQUIRED_SECONDS && !completed) {
          setCompleted(true);
          if (timerRef.current) {
            clearInterval(timerRef.current);
            timerRef.current = null;
          }
        }
      }
    };
    window.addEventListener('focus', handleFocus);
    return () => window.removeEventListener('focus', handleFocus);
  }, [getElapsed, completed]);

  const progress = Math.min(100, (seconds / REQUIRED_SECONDS) * 100);
  const circumference = 2 * Math.PI * 54;
  const strokeDashoffset = circumference - (progress / 100) * circumference;
  const displaySeconds = Math.min(seconds, REQUIRED_SECONDS);
  const remainingSeconds = Math.max(0, REQUIRED_SECONDS - seconds);

  // Detect video platform
  const platform = videoUrl.includes('tiktok.com')
    ? 'TikTok'
    : videoUrl.includes('youtube.com')
    ? 'YouTube'
    : videoUrl.includes('instagram.com')
    ? 'Instagram'
    : 'Vidéo';

  const handleOpenVideo = () => {
    // Use window.open — works well on both mobile and desktop
    window.open(videoUrl, '_blank', 'noopener,noreferrer');
  };

  const handleConfirm = async () => {
    if (!completed || !user || submitting) return;
    setSubmitting(true);
    try {
      const res = await fetch('/api/video-click', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          missionId,
          userId: user.id,
          duration: getElapsed(),
        }),
      });
      if (res.ok) {
        toast.success('Temps de visionnage enregistré !');
        onBack();
      } else {
        const data = await res.json().catch(() => ({}));
        toast.error(data.error || "Erreur lors de l'enregistrement");
      }
    } catch {
      toast.error('Erreur réseau');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-md mx-auto space-y-6">
      {/* Back */}
      <Button variant="ghost" size="sm" onClick={onBack}>
        <ArrowLeft className="w-4 h-4 mr-1" /> Retour
      </Button>

      {/* Circular timer */}
      <Card className="overflow-hidden">
        <CardContent className="p-6 sm:p-8 flex flex-col items-center">
          {/* SVG circular progress */}
          <div className="relative w-32 h-32 sm:w-36 sm:h-36 mb-4 sm:mb-6">
            <svg className="w-full h-full -rotate-90" viewBox="0 0 120 120">
              {/* Background circle */}
              <circle
                cx="60"
                cy="60"
                r="54"
                fill="none"
                stroke="currentColor"
                strokeWidth="8"
                className="text-muted/50"
              />
              {/* Progress circle */}
              <circle
                cx="60"
                cy="60"
                r="54"
                fill="none"
                stroke="currentColor"
                strokeWidth="8"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={strokeDashoffset}
                className={`transition-all duration-300 ${
                  completed ? 'text-emerald-500' : 'text-primary'
                }`}
              />
            </svg>
            {/* Center content */}
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              {completed ? (
                <CheckCircle2 className="w-8 h-8 sm:w-10 sm:h-10 text-emerald-500" />
              ) : (
                <>
                  <Clock className="w-4 h-4 sm:w-5 sm:h-5 text-muted-foreground mb-1" />
                  <span className="text-2xl sm:text-3xl font-bold tabular-nums">
                    {displaySeconds}s
                  </span>
                  <span className="text-[10px] sm:text-xs text-muted-foreground">
                    / {REQUIRED_SECONDS}s
                  </span>
                </>
              )}
            </div>
          </div>

          {/* Status message */}
          {completed ? (
            <div className="text-center space-y-2">
              <div className="inline-flex items-center gap-2 bg-emerald-50 text-emerald-700 rounded-full px-4 py-2 text-sm font-medium">
                <CheckCircle2 className="w-4 h-4" />
                Temps de visionnage atteint
              </div>
              <p className="text-xs text-muted-foreground">
                Vous pouvez maintenant confirmer et retourner aux tâches.
              </p>
            </div>
          ) : (
            <div className="text-center space-y-2">
              <p className="text-sm font-medium">
                Visionnage en cours...
              </p>
              <p className="text-xs text-muted-foreground">
                Reste <span className="font-semibold text-primary">{remainingSeconds}s</span> minimum
              </p>
              {/* Linear progress bar below */}
              <div className="w-full max-w-xs mx-auto h-2 rounded-full bg-muted overflow-hidden mt-2">
                <div
                  className="h-full rounded-full bg-primary transition-all duration-300"
                  style={{ width: `${progress}%` }}
                />
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Video info + open button */}
      <Card>
        <CardContent className="p-4 sm:p-5 space-y-4">
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Eye className="w-4 h-4" />
            <span>Plateforme : <span className="font-medium text-foreground">{platform}</span></span>
          </div>

          <Button
            size="lg"
            className="w-full min-h-[48px]"
            variant="outline"
            onClick={handleOpenVideo}
          >
            <ExternalLink className="w-5 h-5 mr-2" />
            Ouvrir la vidéo {platform}
          </Button>

          <p className="text-[11px] text-muted-foreground text-center leading-relaxed">
            La vidéo s&apos;ouvrira dans un nouvel onglet. Regardez-la puis revenez ici — le minuteur continue en arrière-plan.
          </p>
        </CardContent>
      </Card>

      {/* Confirm button */}
      <Button
        size="lg"
        className="w-full min-h-[48px]"
        disabled={!completed || submitting}
        onClick={handleConfirm}
      >
        {submitting ? (
          <Loader2 className="w-5 h-5 mr-2 animate-spin" />
        ) : completed ? (
          <CheckCircle2 className="w-5 h-5 mr-2" />
        ) : (
          <Clock className="w-5 h-5 mr-2" />
        )}
        {submitting
          ? 'Enregistrement...'
          : completed
          ? 'Confirmer et retourner'
          : `Attendez ${remainingSeconds}s...`}
      </Button>
    </div>
  );
}