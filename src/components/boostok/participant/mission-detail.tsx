'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { Separator } from '@/components/ui/separator';
import { TASK_LABELS } from '@/lib/constants';
import { formatCurrency } from '@/lib/format';
import { useAuthStore } from '@/lib/store';
import { ArrowLeft, ExternalLink, Loader2, CheckCircle2, Eye, ThumbsUp, MessageSquare, UserPlus, Share2, Send } from 'lucide-react';
import type { ParticipantMission, TaskType } from '@/lib/types';
import { toast } from 'sonner';

const TASK_ICONS: Record<TaskType, React.ReactNode> = {
  WATCH: <Eye className="w-4 h-4" />,
  LIKE: <ThumbsUp className="w-4 h-4" />,
  COMMENT: <MessageSquare className="w-4 h-4" />,
  SUBSCRIBE: <UserPlus className="w-4 h-4" />,
  SHARE: <Share2 className="w-4 h-4" />,
};

interface MissionDetailProps {
  missionId: string;
  onBack: () => void;
}

export default function MissionDetail({ missionId, onBack }: MissionDetailProps) {
  const { user, updateWallet } = useAuthStore();
  const [pm, setPm] = useState<ParticipantMission | null>(null);
  const [loading, setLoading] = useState(true);
  const [tasksCompleted, setTasksCompleted] = useState<Record<TaskType, boolean>>({});
  const [commentText, setCommentText] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    fetch(`/api/participant-missions/${missionId}`)
      .then((r) => r.json())
      .then((data) => {
        setPm(data);
        if (data.tasksCompleted) setTasksCompleted(typeof data.tasksCompleted === 'string' ? JSON.parse(data.tasksCompleted) : data.tasksCompleted);
        if (data.commentText) setCommentText(data.commentText);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [missionId]);

  const missionTasks = pm?.mission?.tasks ? (typeof pm.mission.tasks === 'string' ? JSON.parse(pm.mission.tasks) : pm.mission.tasks) : [];
  const allTasksDone = pm && missionTasks.length > 0
    ? missionTasks.every((t: string) => tasksCompleted[t])
    : false;
  const needsComment = missionTasks.includes('COMMENT');
  const canSubmit = allTasksDone && (!needsComment || commentText.trim().length > 0);
  const isReadOnly = pm && (pm.status === 'COMPLETED' || pm.status === 'VALIDATED' || pm.status === 'REFUSED');

  const toggleTask = async (task: TaskType) => {
    if (isReadOnly || !user) return;
    const newVal = !tasksCompleted[task];
    setTasksCompleted((prev) => ({ ...prev, [task]: newVal }));
    try {
      await fetch(`/api/participant-missions/${missionId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tasksCompleted: { ...tasksCompleted, [task]: newVal }, status: 'IN_PROGRESS' }),
      });
    } catch { /* silent */ }
  };

  const handleSubmit = async () => {
    if (!canSubmit || !user) return;
    setSubmitting(true);
    try {
      const body: Record<string, unknown> = { tasksCompleted, status: 'COMPLETED' };
      if (commentText.trim()) body.commentText = commentText.trim();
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
            {pm.mission?.campaign?.videoUrl && (
              <a href={pm.mission.campaign.videoUrl} target="_blank" rel="noopener noreferrer">
                <Button variant="outline" size="sm">
                  <ExternalLink className="w-4 h-4 mr-1" /> Ouvrir la vidéo
                </Button>
              </a>
            )}
          </div>

          {/* Status banner for completed/validated/refused */}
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

      {/* Task checklist */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Tâches à effectuer</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {missionTasks.map((task: string) => {
            const done = tasksCompleted[task];
            const taskInfo = TASK_LABELS[task as keyof typeof TASK_LABELS];
            return (
              <label
                key={task}
                className={`flex items-center gap-3 p-3 rounded-lg border transition-colors cursor-pointer ${
                  done ? 'bg-emerald-50 border-emerald-200' : 'hover:bg-muted/50'
                } ${isReadOnly ? 'cursor-default' : ''}`}
              >
                <Checkbox
                  checked={done}
                  onCheckedChange={() => toggleTask(task)}
                  disabled={isReadOnly}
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
              </label>
            );
          })}
        </CardContent>
      </Card>

      {/* Comment */}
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
            <p className="text-xs text-muted-foreground">
              Le commentaire sera évalué par notre IA pour vérifier sa pertinence.
            </p>
          </CardContent>
        </Card>
      )}

      {/* Show comment if read-only */}
      {needsComment && isReadOnly && commentText && (
        <Card>
          <CardContent className="p-4 space-y-2">
            <Label>Votre commentaire</Label>
            <div className="bg-muted rounded-lg p-3 text-sm italic">
              &ldquo;{commentText}&rdquo;
            </div>
          </CardContent>
        </Card>
      )}

      {/* Submit */}
      {!isReadOnly && (
        <Button
          size="lg"
          className="w-full"
          disabled={!canSubmit || submitting}
          onClick={handleSubmit}
        >
          {submitting ? <Loader2 className="w-5 h-5 mr-2 animate-spin" /> : <Send className="w-5 h-5 mr-2" />}
          Soumettre la mission
        </Button>
      )}

      {!isReadOnly && !allTasksDone && (
        <p className="text-xs text-muted-foreground text-center">
          Complétez toutes les tâches pour soumettre la mission
        </p>
      )}
      {!isReadOnly && needsComment && !commentText.trim() && allTasksDone && (
        <p className="text-xs text-amber-600 text-center">
          Un commentaire est requis
        </p>
      )}
    </div>
  );
}