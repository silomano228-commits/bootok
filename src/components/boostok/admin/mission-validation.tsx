'use client';

import { useState, useEffect, useCallback } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import { Skeleton } from '@/components/ui/skeleton';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { CheckCircle2, XCircle, Brain, Loader2 } from 'lucide-react';
import { getInitials, formatDate, formatCurrency, getReputationColor } from '@/lib/format';
import type { ParticipantMission } from '@/lib/types';
import { toast } from 'sonner';

export default function MissionValidation() {
  const [missions, setMissions] = useState<ParticipantMission[]>([]);
  const [loading, setLoading] = useState(true);
  const [refuseDialog, setRefuseDialog] = useState<string | null>(null);
  const [refuseReason, setRefuseReason] = useState('');
  const [scoring, setScoring] = useState<string | null>(null);

  const fetchMissions = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/participant-missions?status=COMPLETED');
      if (res.ok) {
        const data = await res.json();
        setMissions(Array.isArray(data) ? data : []);
      }
    } catch { /* silent */ }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { fetchMissions(); }, [fetchMissions]);

  const handleValidate = async (id: string) => {
    try {
      const res = await fetch(`/api/participant-missions/${id}/validate`, { method: 'POST' });
      if (res.ok) { toast.success('Mission validée'); fetchMissions(); }
      else toast.error('Erreur');
    } catch { toast.error('Erreur réseau'); }
  };

  const handleRefuse = async () => {
    if (!refuseDialog || !refuseReason.trim()) { toast.error('Raison requise'); return; }
    try {
      const res = await fetch(`/api/participant-missions/${refuseDialog}/refuse`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reason: refuseReason }),
      });
      if (res.ok) { toast.success('Mission refusée'); fetchMissions(); }
      else toast.error('Erreur');
    } catch { toast.error('Erreur réseau'); }
    setRefuseDialog(null);
    setRefuseReason('');
  };

  const handleAIScore = async (id: string, commentText?: string) => {
    if (!commentText?.trim()) { toast.error('Pas de commentaire à analyser'); return; }
    setScoring(id);
    try {
      const res = await fetch('/api/comments/score', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ commentText, videoTheme: 'promotion' }),
      });
      if (res.ok) {
        const data = await res.json();
        toast.success(`Score IA: ${data.score}/100 — ${data.decision}`);
      }
    } catch { toast.error('Erreur'); }
    finally { setScoring(null); }
  };

  if (loading) {
    return <div className="space-y-4">{[...Array(3)].map((_, i) => <Card key={i}><CardContent className="p-4"><Skeleton className="h-24 w-full" /></CardContent></Card>)}</div>;
  }

  if (missions.length === 0) {
    return <Card><CardContent className="p-12 text-center text-muted-foreground">Aucune mission en attente de validation</CardContent></Card>;
  }

  return (
    <div className="space-y-4">
      {missions.map((pm) => {
        const comment = pm.comments?.[0];
        return (
          <Card key={pm.id}>
            <CardContent className="p-4">
              <div className="flex flex-col sm:flex-row sm:items-start gap-4">
                <Avatar className="h-10 w-10 shrink-0">
                  <AvatarFallback className="text-xs">{getInitials(pm.user?.name || 'Anonyme')}</AvatarFallback>
                </Avatar>
                <div className="flex-1 min-w-0 space-y-2">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-semibold text-sm">{pm.user?.name || 'Anonyme'}</span>
                    <span className="text-xs text-muted-foreground">•</span>
                    <span className="text-xs text-muted-foreground">{pm.mission?.campaign?.videoTitle || 'Mission'}</span>
                    {comment?.score !== undefined && (
                      <Badge variant="outline" className={`text-xs font-bold ${getReputationColor(comment.score)}`}>
                        Score IA: {comment.score}
                      </Badge>
                    )}
                  </div>

                  {/* Tasks completed */}
                  <div className="flex gap-1.5 flex-wrap">
                    {Object.entries(pm.tasksCompleted).map(([task, done]) => (
                      <Badge key={task} variant={done ? 'default' : 'outline'} className="text-[10px]">
                        {done ? '✓' : '✗'} {task}
                      </Badge>
                    ))}
                  </div>

                  {/* Comment */}
                  {pm.commentText && (
                    <div className="bg-muted rounded-lg p-3 text-sm">
                      <p className="font-medium text-xs text-muted-foreground mb-1">Commentaire du participant :</p>
                      <p className="italic">&ldquo;{pm.commentText}&rdquo;</p>
                      {comment?.justification && (
                        <p className="text-xs text-muted-foreground mt-1">IA: {comment.justification}</p>
                      )}
                    </div>
                  )}

                  <div className="flex items-center gap-2 text-xs text-muted-foreground">
                    <span>Récompense: {formatCurrency(pm.mission?.reward || 0)}</span>
                    <span>•</span>
                    <span>{formatDate(pm.updatedAt)}</span>
                  </div>

                  {/* Actions */}
                  <div className="flex gap-2 flex-wrap pt-1">
                    <Button size="sm" className="h-8" onClick={() => handleValidate(pm.id)}>
                      <CheckCircle2 className="w-4 h-4 mr-1" /> Valider
                    </Button>
                    <Button variant="destructive" size="sm" className="h-8" onClick={() => setRefuseDialog(pm.id)}>
                      <XCircle className="w-4 h-4 mr-1" /> Refuser
                    </Button>
                    {pm.commentText && (
                      <Button variant="outline" size="sm" className="h-8" disabled={scoring === pm.id} onClick={() => handleAIScore(pm.id, pm.commentText)}>
                        {scoring === pm.id ? <Loader2 className="w-4 h-4 mr-1 animate-spin" /> : <Brain className="w-4 h-4 mr-1" />}
                        Analyser avec l&apos;IA
                      </Button>
                    )}
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        );
      })}

      {/* Refuse dialog */}
      <Dialog open={!!refuseDialog} onOpenChange={(open) => !open && setRefuseDialog(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Refuser la mission</DialogTitle>
            <DialogDescription>Indiquez la raison du refus</DialogDescription>
          </DialogHeader>
          <div className="space-y-2">
            <Label>Raison du refus</Label>
            <Textarea value={refuseReason} onChange={(e) => setRefuseReason(e.target.value)} placeholder="La raison..." rows={3} />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setRefuseDialog(null)}>Annuler</Button>
            <Button variant="destructive" onClick={handleRefuse}>Refuser</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}