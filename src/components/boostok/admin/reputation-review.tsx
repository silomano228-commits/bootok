'use client';

import { useState, useEffect, useCallback } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Textarea } from '@/components/ui/textarea';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select';
import { Brain, CheckCircle2, XCircle, Loader2, MessageSquare } from 'lucide-react';
import { getInitials, formatDate, getReputationColor } from '@/lib/format';
import { MODERATION_STATUS_LABELS } from '@/lib/constants';
import type { Comment } from '@/lib/types';
import { toast } from 'sonner';

export default function ReputationReview() {
  const [comments, setComments] = useState<Comment[]>([]);
  const [loading, setLoading] = useState(true);
  const [moderateDialog, setModerateDialog] = useState<{ id: string; action: 'APPROVED' | 'REJECTED' } | null>(null);
  const [overrideReason, setOverrideReason] = useState('');

  const fetchComments = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/comments?moderationStatus=PENDING');
      if (res.ok) {
        const data = await res.json();
        setComments(Array.isArray(data) ? data : []);
      }
    } catch { /* silent */ }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { fetchComments(); }, [fetchComments]);

  const handleModerate = async () => {
    if (!moderateDialog) return;
    try {
      const body: Record<string, unknown> = { status: moderateDialog.action };
      if (overrideReason) body.overrideReason = overrideReason;
      const res = await fetch(`/api/comments/${moderateDialog.id}/moderate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      if (res.ok) {
        toast.success('Décision enregistrée');
        fetchComments();
      } else toast.error('Erreur');
    } catch { toast.error('Erreur réseau'); }
    setModerateDialog(null);
    setOverrideReason('');
  };

  const handleAIScore = async (commentText: string) => {
    if (!commentText.trim()) return;
    try {
      const res = await fetch('/api/comments/score', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ commentText, videoTheme: 'promotion' }),
      });
      if (res.ok) {
        const data = await res.json();
        toast.success(`Score: ${data.score}/100 — ${data.decision}`);
      }
    } catch { toast.error('Erreur'); }
  };

  const getScoreBadge = (score: number) => {
    const color = getReputationColor(score);
    const bgClass = score >= 80 ? 'bg-emerald-100' : score >= 50 ? 'bg-amber-100' : 'bg-rose-100';
    return (
      <Badge variant="outline" className={`${color} ${bgClass} font-bold`}>
        {score}/100
      </Badge>
    );
  };

  if (loading) {
    return <div className="space-y-4">{[...Array(3)].map((_, i) => <Card key={i}><CardContent className="p-4"><Skeleton className="h-20 w-full" /></CardContent></Card>)}</div>;
  }

  if (comments.length === 0) {
    return (
      <Card>
        <CardContent className="p-12 text-center text-muted-foreground">
          <Brain className="w-12 h-12 mx-auto mb-3 opacity-50" />
          Aucun commentaire en attente de modération
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      {comments.map((c) => {
        const modStatus = MODERATION_STATUS_LABELS[c.moderationStatus];
        return (
          <Card key={c.id}>
            <CardContent className="p-4 space-y-3">
              <div className="flex items-start gap-3">
                <Avatar className="h-9 w-9 shrink-0 mt-0.5">
                  <AvatarFallback className="text-xs">
                    {getInitials(c.participantMission?.user?.name || 'A')}
                  </AvatarFallback>
                </Avatar>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-semibold text-sm">{c.participantMission?.user?.name || 'Anonyme'}</span>
                    <Badge variant={modStatus.variant} className="text-[10px]">{modStatus.label}</Badge>
                    {c.score !== undefined && c.score !== null && getScoreBadge(c.score)}
                  </div>
                  <div className="bg-muted rounded-lg p-3 mt-2">
                    <div className="flex items-start gap-2">
                      <MessageSquare className="w-4 h-4 mt-0.5 text-muted-foreground shrink-0" />
                      <p className="text-sm italic">&ldquo;{c.content}&rdquo;</p>
                    </div>
                  </div>
                  {c.justification && (
                    <p className="text-xs text-muted-foreground mt-1.5 bg-amber-50 p-2 rounded-lg">
                      <Brain className="w-3 h-3 inline mr-1" />
                      Justification IA: {c.justification}
                    </p>
                  )}
                  <p className="text-xs text-muted-foreground mt-1">{formatDate(c.createdAt)}</p>
                </div>
              </div>

              <div className="flex gap-2 flex-wrap pl-12">
                <Button size="sm" className="h-8 text-xs" onClick={() => setModerateDialog({ id: c.id, action: 'APPROVED' })}>
                  <CheckCircle2 className="w-3.5 h-3.5 mr-1" /> Confirmer (Approuver)
                </Button>
                <Button variant="destructive" size="sm" className="h-8 text-xs" onClick={() => setModerateDialog({ id: c.id, action: 'REJECTED' })}>
                  <XCircle className="w-3.5 h-3.5 mr-1" /> Surcharger (Rejeter)
                </Button>
                <Button variant="outline" size="sm" className="h-8 text-xs" onClick={() => handleAIScore(c.content)}>
                  <Brain className="w-3.5 h-3.5 mr-1" /> Re-score IA
                </Button>
              </div>
            </CardContent>
          </Card>
        );
      })}

      {/* Moderate dialog */}
      <Dialog open={!!moderateDialog} onOpenChange={(open) => !open && setModerateDialog(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {moderateDialog?.action === 'APPROVED' ? 'Confirmer l\'approbation' : 'Surcharger la décision IA'}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-2">
            <Label>Raison (optionnel)</Label>
            <Textarea
              value={overrideReason}
              onChange={(e) => setOverrideReason(e.target.value)}
              placeholder="Pourquoi cette décision..."
              rows={3}
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setModerateDialog(null)}>Annuler</Button>
            <Button onClick={handleModerate}>Confirmer</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}