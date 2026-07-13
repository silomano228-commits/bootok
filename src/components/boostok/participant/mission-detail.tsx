'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import { Textarea } from '@/components/ui/textarea';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { Separator } from '@/components/ui/separator';
import { TASK_LABELS } from '@/lib/constants';
import { formatCurrency } from '@/lib/format';
import { useAuthStore } from '@/lib/store';
import {
  ArrowLeft, ExternalLink, Loader2, CheckCircle2, Eye, ThumbsUp,
  MessageSquare, UserPlus, Share2, Send, Upload, X, Star, Play,
  ImageIcon, Clock,
} from 'lucide-react';
import type { ParticipantMission, TaskType } from '@/lib/types';
import { toast } from 'sonner';

const TASK_ICONS: Record<TaskType, React.ReactNode> = {
  WATCH: <Eye className="w-4 h-4" />,
  LIKE: <ThumbsUp className="w-4 h-4" />,
  COMMENT: <MessageSquare className="w-4 h-4" />,
  SUBSCRIBE: <UserPlus className="w-4 h-4" />,
  SHARE: <Share2 className="w-4 h-4" />,
};

const TASK_PROOF_LABELS: Record<string, string> = {
  LIKE: "Uploadez une capture d'écran montrant le like",
  SUBSCRIBE: "Uploadez une capture d'écran montrant que vous êtes abonné",
  SHARE: "Uploadez une capture d'écran du partage",
};

interface MissionDetailProps {
  missionId: string;
  onBack: () => void;
  onTrackVideo?: (missionId: string, videoUrl: string) => void;
}

export default function MissionDetail({ missionId, onBack, onTrackVideo }: MissionDetailProps) {
  const { user, updateWallet } = useAuthStore();
  const [pm, setPm] = useState<ParticipantMission | null>(null);
  const [loading, setLoading] = useState(true);
  const [tasksCompleted, setTasksCompleted] = useState<Record<TaskType, boolean>>({});
  const [commentText, setCommentText] = useState('');
  const [commentProofUrl, setCommentProofUrl] = useState('');
  const [screenshotUrls, setScreenshotUrls] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [uploading, setUploading] = useState<string | null>(null);

  // Rating state
  const [ratingScore, setRatingScore] = useState(0);
  const [ratingHover, setRatingHover] = useState(0);
  const [ratingComment, setRatingComment] = useState('');
  const [submittingRating, setSubmittingRating] = useState(false);

  const fileInputRefs = useRef<Record<string, HTMLInputElement | null>>({});

  const fetchMission = useCallback(async () => {
    try {
      const res = await fetch(`/api/participant-missions/${missionId}`);
      if (res.ok) {
        const data = await res.json();
        setPm(data);
        if (data.tasksCompleted) {
          const parsed = typeof data.tasksCompleted === 'string' ? JSON.parse(data.tasksCompleted) : data.tasksCompleted;
          setTasksCompleted(parsed);
        }
        if (data.commentText) setCommentText(data.commentText);
        if (data.commentProofUrl) setCommentProofUrl(data.commentProofUrl);
        if (data.screenshotUrls) {
          const parsed = typeof data.screenshotUrls === 'string' ? JSON.parse(data.screenshotUrls) : data.screenshotUrls;
          setScreenshotUrls(parsed || {});
        }
        // Check if already rated
        if (data.ratings && data.ratings.length > 0) {
          setRatingScore(data.ratings[0].score);
          if (data.ratings[0].comment) setRatingComment(data.ratings[0].comment);
        }
      }
    } catch { /* silent */ }
    finally { setLoading(false); }
  }, [missionId]);

  useEffect(() => { fetchMission(); }, [fetchMission]);

  const missionTasks: TaskType[] = pm?.mission?.tasks
    ? (typeof pm.mission.tasks === 'string' ? JSON.parse(pm.mission.tasks) : pm.mission.tasks)
    : [];
  const allTasksDone = pm && missionTasks.length > 0
    ? missionTasks.every((t) => tasksCompleted[t])
    : false;
  const needsComment = missionTasks.includes('COMMENT');
  const tasksNeedingProof = missionTasks.filter((t) => TASK_LABELS[t]?.needsProof);
  const allProofsProvided = tasksNeedingProof.every((t) => screenshotUrls[t]);
  const canSubmit = allTasksDone
    && (!needsComment || commentText.trim().length > 0)
    && allProofsProvided;
  const isReadOnly = pm && (pm.status === 'COMPLETED' || pm.status === 'VALIDATED' || pm.status === 'REFUSED');
  const hasWatchTask = missionTasks.includes('WATCH');
  const videoUrl = pm?.mission?.campaign?.videoUrl || '';
  const isVideoTracked = tasksCompleted['WATCH'] === true;

  const toggleTask = async (task: TaskType) => {
    if (isReadOnly || !user) return;

    // WATCH can only be toggled via video tracker
    if (task === 'WATCH') return;

    const newVal = !tasksCompleted[task];
    setTasksCompleted((prev) => ({ ...prev, [task]: newVal }));
    try {
      await fetch(`/api/participant-missions/${missionId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tasksCompleted: { ...tasksCompleted, [task]: newVal },
          status: 'IN_PROGRESS',
        }),
      });
    } catch { /* silent */ }
  };

  const handleUploadProof = async (task: TaskType, file: File) => {
    if (!file || !file.type.startsWith('image/')) {
      toast.error('Veuillez sélectionner une image');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error('Fichier trop volumineux (max 5 Mo)');
      return;
    }

    setUploading(task);
    try {
      const formData = new FormData();
      formData.append('file', file);
      const res = await fetch('/api/upload-proof', {
        method: 'POST',
        body: formData,
      });
      if (res.ok) {
        const data = await res.json();
        setScreenshotUrls((prev) => ({ ...prev, [task]: data.url }));
        toast.success('Preuve téléchargée');
      } else {
        const err = await res.json().catch(() => ({}));
        toast.error(err.error || 'Erreur lors du téléchargement');
      }
    } catch {
      toast.error('Erreur réseau');
    }
    finally { setUploading(null); }
  };

  const removeScreenshot = (task: TaskType) => {
    setScreenshotUrls((prev) => {
      const copy = { ...prev };
      delete copy[task];
      return copy;
    });
  };

  const handleSubmit = async () => {
    if (!canSubmit || !user) return;
    setSubmitting(true);
    try {
      const body: Record<string, unknown> = {
        tasksCompleted,
        status: 'COMPLETED',
      };
      if (commentText.trim()) body.commentText = commentText.trim();
      if (commentProofUrl.trim()) body.commentProofUrl = commentProofUrl.trim();
      body.screenshotUrls = JSON.stringify(screenshotUrls);

      const res = await fetch(`/api/participant-missions/${missionId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      if (res.ok) {
        const data = await res.json();
        toast.success('Mission soumise ! En attente de validation.');
        if (data.wallet) updateWallet(data.wallet);
        setPm(data);
      } else toast.error('Erreur');
    } catch { toast.error('Erreur réseau'); }
    finally { setSubmitting(false); }
  };

  const handleRate = async () => {
    if (!user || !pm || ratingScore === 0) return;
    setSubmittingRating(true);
    try {
      const promoteurId = pm.mission?.campaign?.promoteurId;
      if (!promoteurId) {
        toast.error('Promoteur non trouvé');
        return;
      }
      const res = await fetch('/api/ratings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fromUserId: user.id,
          toUserId: promoteurId,
          score: ratingScore,
          comment: ratingComment.trim() || undefined,
          participantMissionId: pm.id,
        }),
      });
      if (res.ok) {
        toast.success('Merci pour votre note !');
      } else {
        const err = await res.json().catch(() => ({}));
        toast.error(err.error || 'Erreur');
      }
    } catch { toast.error('Erreur réseau'); }
    finally { setSubmittingRating(false); }
  };

  if (loading) {
    return <div className="space-y-4"><Skeleton className="h-40 w-full" /><Skeleton className="h-60 w-full" /></div>;
  }

  if (!pm) {
    return <Card><CardContent className="p-8 text-center text-muted-foreground">Mission introuvable</CardContent></Card>;
  }

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      {/* Back */}
      <Button variant="ghost" size="sm" onClick={onBack}>
        <ArrowLeft className="w-4 h-4 mr-1" /> Retour
      </Button>

      {/* Campaign info */}
      <Card>
        <CardContent className="p-6">
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              <h2 className="text-xl font-bold">
                {pm.mission?.campaign?.videoTitle || 'Mission'}
              </h2>
              <p className="text-sm text-muted-foreground mt-1">
                {pm.mission?.campaign?.videoPlatform} • Récompense: <span className="text-primary font-semibold">{formatCurrency(pm.mission?.reward || 0)}</span>
              </p>
            </div>
            {videoUrl && (
              <a href={videoUrl} target="_blank" rel="noopener noreferrer">
                <Button variant="outline" size="sm">
                  <ExternalLink className="w-4 h-4 mr-1" /> Ouvrir la vidéo
                </Button>
              </a>
            )}
          </div>

          {/* Status banner */}
          {(pm.status === 'COMPLETED' || pm.status === 'VALIDATED' || pm.status === 'REFUSED') && (
            <div className={`mt-4 p-3 rounded-lg text-sm font-medium ${
              pm.status === 'VALIDATED' ? 'bg-emerald-50 text-emerald-700' :
              pm.status === 'REFUSED' ? 'bg-rose-50 text-rose-700' :
              'bg-amber-50 text-amber-700'
            }`}>
              {pm.status === 'VALIDATED' && '✓ Mission validée ! La récompense a été créditée.'}
              {pm.status === 'COMPLETED' && '⏳ Mission soumise, en attente de validation par l\'administrateur.'}
              {pm.status === 'REFUSED' && `✗ Mission refusée. ${pm.refusedReason ? `Raison: ${pm.refusedReason}` : ''}`}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Video Tracker Section */}
      {hasWatchTask && (
        <Card className={`border-2 ${isVideoTracked ? 'border-emerald-300 bg-emerald-50/30' : 'border-primary/30 bg-primary/5'}`}>
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <Eye className="w-5 h-5 text-primary" />
              Regarder la vidéo
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Video URL */}
            {videoUrl && (
              <div className="flex items-center gap-2 p-3 bg-muted rounded-lg">
                <ExternalLink className="w-4 h-4 text-muted-foreground shrink-0" />
                <a
                  href={videoUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-sm text-primary hover:underline truncate"
                >
                  {videoUrl}
                </a>
              </div>
            )}

            {/* Status / Action */}
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm">
                {isVideoTracked ? (
                  <>
                    <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                    <span className="text-emerald-700 font-medium">Vidéo regardée (15s minimum)</span>
                  </>
                ) : (
                  <>
                    <Clock className="w-5 h-5 text-amber-500" />
                    <span className="text-muted-foreground">Non encore regardée</span>
                  </>
                )}
              </div>
              {!isVideoTracked && !isReadOnly && onTrackVideo && videoUrl && (
                <Button size="sm" onClick={() => onTrackVideo(missionId, videoUrl)}>
                  <Play className="w-4 h-4 mr-1" />
                  Ouvrir et suivre le visionnage
                </Button>
              )}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Task checklist */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Tâches à effectuer</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {missionTasks.map((task: TaskType) => {
            const done = tasksCompleted[task];
            const taskInfo = TASK_LABELS[task];
            const needsProof = taskInfo?.needsProof;
            const isWatch = task === 'WATCH';

            return (
              <div key={task} className="space-y-2">
                <div
                  className={`flex items-center gap-3 p-3 rounded-lg border transition-colors ${
                    done ? 'bg-emerald-50 border-emerald-200' : 'hover:bg-muted/50'
                  } ${isReadOnly || isWatch ? '' : 'cursor-pointer'}`}
                  onClick={() => !isReadOnly && !isWatch && toggleTask(task)}
                >
                  <Checkbox
                    checked={done}
                    onCheckedChange={() => !isReadOnly && !isWatch && toggleTask(task)}
                    disabled={isReadOnly || isWatch}
                  />
                  <div className="flex items-center gap-2 flex-1">
                    <span className={done ? 'text-emerald-600' : 'text-muted-foreground'}>
                      {TASK_ICONS[task]}
                    </span>
                    <span className={`text-sm font-medium ${done ? 'line-through text-muted-foreground' : ''}`}>
                      {taskInfo.label}
                    </span>
                  </div>
                  {done && <CheckCircle2 className="w-4 h-4 text-emerald-600" />}
                </div>

                {/* File upload for tasks needing proof */}
                {needsProof && !isReadOnly && (
                  <div className="ml-9 space-y-2">
                    <p className="text-xs text-muted-foreground">{TASK_PROOF_LABELS[task]}</p>

                    {screenshotUrls[task] ? (
                      <div className="relative inline-block">
                        <div className="w-24 h-24 rounded-lg border overflow-hidden bg-muted">
                          <img
                            src={screenshotUrls[task]}
                            alt={`Preuve ${taskInfo.label}`}
                            className="w-full h-full object-cover"
                          />
                        </div>
                        {!isReadOnly && (
                          <button
                            onClick={(e) => { e.stopPropagation(); removeScreenshot(task); }}
                            className="absolute -top-2 -right-2 w-5 h-5 bg-rose-500 text-white rounded-full flex items-center justify-center hover:bg-rose-600 cursor-pointer"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        )}
                        <p className="text-[10px] text-emerald-600 mt-1">✓ Preuve ajoutée</p>
                      </div>
                    ) : (
                      <div>
                        <input
                          ref={(el) => { fileInputRefs.current[task] = el; }}
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (file) handleUploadProof(task, file);
                            e.target.value = '';
                          }}
                        />
                        <Button
                          variant="outline"
                          size="sm"
                          disabled={uploading === task}
                          onClick={(e) => { e.stopPropagation(); fileInputRefs.current[task]?.click(); }}
                        >
                          {uploading === task ? (
                            <Loader2 className="w-4 h-4 mr-1 animate-spin" />
                          ) : (
                            <Upload className="w-4 h-4 mr-1" />
                          )}
                          {uploading === task ? 'Téléchargement...' : 'Joindre une capture'}
                        </Button>
                      </div>
                    )}
                  </div>
                )}

                {/* Show proof thumbnail in read-only mode */}
                {needsProof && isReadOnly && screenshotUrls[task] && (
                  <div className="ml-9">
                    <div className="w-24 h-24 rounded-lg border overflow-hidden bg-muted">
                      <img
                        src={screenshotUrls[task]}
                        alt={`Preuve ${taskInfo.label}`}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <p className="text-[10px] text-emerald-600 mt-1">✓ Preuve fournie</p>
                  </div>
                )}
              </div>
            );
          })}
        </CardContent>
      </Card>

      {/* Comment section */}
      {needsComment && !isReadOnly && (
        <Card>
          <CardContent className="p-4 space-y-3">
            <Label>Votre commentaire sur la vidéo *</Label>
            <Textarea
              value={commentText}
              onChange={(e) => setCommentText(e.target.value)}
              placeholder="Écrivez un commentaire pertinent sur la vidéo..."
              rows={4}
              disabled={isReadOnly}
            />
            <div className="space-y-2">
              <Label htmlFor="comment-proof-url">Lien du commentaire TikTok</Label>
              <Input
                id="comment-proof-url"
                value={commentProofUrl}
                onChange={(e) => setCommentProofUrl(e.target.value)}
                placeholder="https://www.tiktok.com/@user/video/12345#comment-67890"
                type="url"
              />
              <p className="text-xs text-muted-foreground">
                Collez ici le lien direct vers votre commentaire sur TikTok
              </p>
            </div>
            <p className="text-xs text-muted-foreground">
              Le commentaire sera évalué par notre IA pour vérifier sa pertinence.
            </p>
          </CardContent>
        </Card>
      )}

      {/* Show comment if read-only */}
      {needsComment && isReadOnly && (
        <Card>
          <CardContent className="p-4 space-y-3">
            <Label>Votre commentaire</Label>
            <div className="bg-muted rounded-lg p-3 text-sm italic">
              &ldquo;{commentText}&rdquo;
            </div>
            {pm.commentProofUrl && (
              <div className="space-y-1">
                <p className="text-xs text-muted-foreground">Lien du commentaire :</p>
                <a
                  href={pm.commentProofUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-sm text-primary hover:underline break-all"
                >
                  {pm.commentProofUrl}
                </a>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Submit */}
      {!isReadOnly && (
        <>
          <Button
            size="lg"
            className="w-full"
            disabled={!canSubmit || submitting}
            onClick={handleSubmit}
          >
            {submitting ? <Loader2 className="w-5 h-5 mr-2 animate-spin" /> : <Send className="w-5 h-5 mr-2" />}
            Soumettre la mission
          </Button>

          {!allTasksDone && (
            <p className="text-xs text-muted-foreground text-center">
              Complétez toutes les tâches pour soumettre la mission
            </p>
          )}
          {!allProofsProvided && allTasksDone && (
            <p className="text-xs text-amber-600 text-center">
              Certaines tâches nécessitent une capture d'écran comme preuve
            </p>
          )}
          {needsComment && !commentText.trim() && allTasksDone && allProofsProvided && (
            <p className="text-xs text-amber-600 text-center">
              Un commentaire est requis
            </p>
          )}
        </>
      )}

      {/* Rating Section — only after VALIDATED */}
      {pm.status === 'VALIDATED' && pm.mission?.campaign?.promoteurId && (
        <>
          <Separator />
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Noter le promoteur</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-sm text-muted-foreground">
                Votre mission a été validée. Notez l'expérience avec le promoteur :
              </p>

              {/* Stars */}
              <div className="flex items-center gap-1">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    onClick={() => setRatingScore(star)}
                    onMouseEnter={() => setRatingHover(star)}
                    onMouseLeave={() => setRatingHover(0)}
                    className="p-0.5 cursor-pointer transition-transform hover:scale-110"
                    disabled={ratingScore > 0}
                  >
                    <Star
                      className={`w-8 h-8 transition-colors ${
                        star <= (ratingHover || ratingScore)
                          ? 'fill-amber-400 text-amber-400'
                          : 'text-muted-foreground/30'
                      }`}
                    />
                  </button>
                ))}
                {ratingScore > 0 && (
                  <span className="text-sm font-medium text-muted-foreground ml-2">
                    {ratingScore}/5
                  </span>
                )}
              </div>

              {/* Optional comment */}
              {ratingScore > 0 && (
                <div className="space-y-2">
                  <Label>Commentaire (optionnel)</Label>
                  <Textarea
                    value={ratingComment}
                    onChange={(e) => setRatingComment(e.target.value)}
                    placeholder="Partagez votre expérience..."
                    rows={3}
                    disabled={submittingRating}
                  />
                </div>
              )}

              <Button
                disabled={ratingScore === 0 || submittingRating}
                onClick={handleRate}
                className="w-full"
              >
                {submittingRating ? (
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                ) : (
                  <Star className="w-4 h-4 mr-2" />
                )}
                {ratingScore > 0 && !submittingRating ? 'Noter envoyée ✓' : 'Envoyer la note'}
              </Button>
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}