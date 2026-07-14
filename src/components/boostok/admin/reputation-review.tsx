'use client';

import { useState, useEffect, useCallback } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Textarea } from '@/components/ui/textarea';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select';
import { Brain, CheckCircle2, XCircle, Loader2, MessageSquare, RefreshCw } from 'lucide-react';
import { getInitials, formatDate, getReputationColor } from '@/lib/format';
import { MODERATION_STATUS_LABELS } from '@/lib/constants';
import type { Comment } from '@/lib/types';
import { useAuthStore } from '@/lib/store';
import { toast } from 'sonner';

export default function ReputationReview() {
  const { user: adminUser } = useAuthStore();
  const [comments, setComments] = useState<Comment[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState<string>('PENDING');
  const [moderateDialog, setModerateDialog] = useState<{ id: string; action: 'APPROVED' | 'REJECTED' } | null>(null);
  const [overrideReason, setOverrideReason] = useState('');
  const [scoring, setScoring] = useState<string | null>(null);

  const fetchComments = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (filterStatus && filterStatus !== 'ALL') params.set('moderationStatus', filterStatus);
      const res = await fetch(`/api/comments?${params}`);
      if (res.ok) {
        const data = await res.json();
        setComments(Array.isArray(data?.data) ? data.data : (Array.isArray(data) ? data : []));
      }
    } catch { /* silent */ }
    finally { setLoading(false); }
  }, [filterStatus]);

  useEffect(() => { fetchComments(); }, [fetchComments]);

  const handleModerate = async () => {
    if (!moderateDialog) return;
    try {
      // Send in the frontend format that the backend now supports
      const body: Record<string, unknown> = {
        status: moderateDialog.action,
        adminId: adminUser?.id || null,
      };
      if (overrideReason.trim()) body.overrideReason = overrideReason.trim();
      const res = await fetch(`/api/comments/${moderateDialog.id}/moderate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      if (res.ok) {
        toast.success(moderateDialog.action === 'APPROVED' ? 'Commentaire approuvé' : 'Commentaire rejeté');
        fetchComments();
      } else {
        const err = await res.json().catch(() => ({}));
        toast.error(err.error || 'Erreur');
      }
    } catch { toast.error('Erreur réseau'); }
    setModerateDialog(null);
    setOverrideReason('');
  };

  const handleAIScore = async (commentId: string, commentText: string, videoTheme?: string) => {
    if (!commentText.trim()) return;
    setScoring(commentId);
    try {
      const res = await fetch('/api/comments/score', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          commentText,
          videoTheme: videoTheme || 'promotion',
          commentId,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        toast.success(`Score: ${data.score}/100 — ${data.decision === 'valider' ? 'Valider' : data.decision === 'refuser' ? 'Refuser' : 'Vérifier'}`);
        fetchComments(); // Refresh to show updated score
      }
    } catch { toast.error('Erreur lors de l\'analyse'); }
    finally { setScoring(null); }
  };

  const getScoreBadge = (score: number) => {
    const color = getReputationColor(score);
    const bgClass = score >= 80 ? 'bg-emerald-100 border-emerald-200' : score >= 50 ? 'bg-amber-100 border-amber-200' : 'bg-rose-100 border-rose-200';
    return (
      <Badge variant="outline" className={`${color} ${bgClass} font-bold`}>
        {score}/100
      </Badge>
    );
  };

  const filterTabs = [
    { label: 'En attente', value: 'PENDING' },
    { label: 'Approuvés', value: 'APPROVED' },
    { label: 'Rejetés', value: 'REJECTED' },
    { label: 'Signalés', value: 'FLAGGED' },
    { label: 'Tous', value: 'ALL' },
  ];

  return (
    <div className="space-y-4">
      {/* Header */}
      <div>
        <h2 className="text-lg font-bold">Modération des commentaires</h2>
        <p className="text-sm text-muted-foreground">Vérifiez et modérez les commentaires évalués par l'IA</p>
      </div>

      {/* Filters */}
      <div className="flex gap-1 bg-muted rounded-lg p-1 overflow-x-auto">
        {filterTabs.map((tab) => (
          <button
            key={tab.value}
            onClick={() => setFilterStatus(tab.value)}
            className={`px-3 py-1.5 text-sm font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
              filterStatus === tab.value
                ? 'bg-card text-foreground shadow-sm'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="space-y-4">{[...Array(3)].map((_, i) => (
          <Card key={i}><CardContent className="p-4"><Skeleton className="h-20 w-full" /></CardContent></Card>
        ))}</div>
      ) : comments.length === 0 ? (
        <Card>
          <CardContent className="p-12 text-center text-muted-foreground">
            <Brain className="w-12 h-12 mx-auto mb-3 opacity-50" />
            Aucun commentaire trouvé
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {comments.map((c) => {
            const modStatus = MODERATION_STATUS_LABELS[c.moderationStatus as keyof typeof MODERATION_STATUS_LABELS] || { label: c.moderationStatus, variant: 'outline' as const };
            const videoTheme = c.participantMission?.mission?.campaign?.videoPlatform;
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
                        <Badge variant={modStatus.variant as "default" | "secondary" | "destructive" | "outline"} className="text-[10px]">
                          {modStatus.label}
                        </Badge>
                        {c.score !== undefined && c.score !== null && getScoreBadge(c.score)}
                        {videoTheme && (
                          <span className="text-[10px] text-muted-foreground">
                            {videoTheme}
                          </span>
                        )}
                      </div>
                  </div>
                  </div>

                  {/* Comment content */}
                  <div className="bg-muted rounded-lg p-3 ml-12">
                    <div className="flex items-start gap-2">
                      <MessageSquare className="w-4 h-4 mt-0.5 text-muted-foreground shrink-0" />
                      <p className="text-sm italic">&ldquo;{c.content}&rdquo;</p>
                    </div>
                  </div>

                  {/* AI Justification */}
                  {c.justification && (
                    <div className="ml-12 text-xs text-muted-foreground bg-amber-50 dark:bg-amber-950/30 p-2.5 rounded-lg">
                      <Brain className="w-3 h-3 inline mr-1 text-amber-600" />
                      <span className="font-medium">Justification IA :</span> {c.justification}
                    </div>
                  )}

                  <div className="flex items-center justify-between ml-12">
                    <p className="text-xs text-muted-foreground">{formatDate(c.createdAt)}</p>

                    {/* Actions */}
                    <div className="flex gap-2">
                      {c.moderationStatus === 'PENDING' || c.moderationStatus === 'FLAGGED' ? (
                        <>
                          <Button size="sm" className="h-8 text-xs" onClick={() => setModerateDialog({ id: c.id, action: 'APPROVED' })}>
                            <CheckCircle2 className="w-3.5 h-3.5 mr-1" /> Approuver
                          </Button>
                          <Button variant="destructive" size="sm" className="h-8 text-xs" onClick={() => setModerateDialog({ id: c.id, action: 'REJECTED' })}>
                            <XCircle className="w-3.5 h-3.5 mr-1" /> Rejeter
                          </Button>
                        </>
                      ) : (
                        <Button variant="outline" size="sm" className="h-8 text-xs" onClick={() => setModerateDialog({ id: c.id, action: c.moderationStatus === 'APPROVED' ? 'REJECTED' : 'APPROVED' })}>
                          <RefreshCw className="w-3.5 h-3.5 mr-1" /> Changer la décision
                        </Button>
                      )}
                      <Button
                        variant="outline"
                        size="sm"
                        className="h-8 text-xs"
                        disabled={scoring === c.id}
                        onClick={() => handleAIScore(c.id, c.content, videoTheme)}
                      >
                        {scoring === c.id ? <Loader2 className="w-3.5 h-3.5 mr-1 animate-spin" /> : <Brain className="w-3.5 h-3.5 mr-1" />}
                        Re-score IA
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* Moderate dialog */}
      <Dialog open={!!moderateDialog} onOpenChange={(open) => !open && setModerateDialog(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {moderateDialog?.action === 'APPROVED' ? 'Approuver le commentaire' : 'Rejeter le commentaire'}
            </DialogTitle>
            <DialogDescription>
              {moderateDialog?.action === 'APPROVED'
                ? 'Ce commentaire sera marqué comme approuvé.'
                : 'Ce commentaire sera marqué comme rejeté.'}
            </DialogDescription>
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
            <Button
              variant={moderateDialog?.action === 'REJECTED' ? 'destructive' : 'default'}
              onClick={handleModerate}
            >
              {moderateDialog?.action === 'APPROVED' ? 'Approuver' : 'Rejeter'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}