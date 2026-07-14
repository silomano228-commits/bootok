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
import { CheckCircle2, XCircle, Brain, Loader2, AlertTriangle } from 'lucide-react';
import { getInitials, formatDate, formatCurrency, getReputationColor } from '@/lib/format';
import { getThemeLabel } from '@/lib/constants';
import type { ParticipantMission } from '@/lib/types';
import { toast } from 'sonner';

export default function MissionValidation() {
  const [missions, setMissions] = useState<ParticipantMission[]>([]);
  const [loading, setLoading] = useState(true);
  const [refuseDialog, setRefuseDialog] = useState<string | null>(null);
  const [refuseReason, setRefuseReason] = useState('');
  const [scoring, setScoring] = useState<Record<string, boolean>>({});
  const [scores, setScores] = useState<Record<string, { score: number; decision: string; reasons: string[]; moderationStatus: string }>>({});

  const fetchMissions = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/participant-missions?status=COMPLETED');
      if (res.ok) {
        const data = await res.json();
        const missionsList = Array.isArray(data) ? data : (data.data || []);
        setMissions(missionsList);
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

  const handleAIScore = async (pm: ParticipantMission) => {
    if (!pm.commentText?.trim()) { toast.error('Pas de commentaire à analyser'); return; }
    setScoring((prev) => ({ ...prev, [pm.id]: true }));

    try {
      // Get the video theme from the campaign
      const videoTheme = pm.mission?.campaign?.videoPlatform || '';
      const themeLabel = getThemeLabel(videoTheme);

      const res = await fetch('/api/comments/score', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          commentText: pm.commentText,
          videoTheme: themeLabel,
          commentId: pm.comments?.[0]?.id || null,
        }),
      });

      if (res.ok) {
        const data = await res.json();
        setScores((prev) => ({
          ...prev,
          [pm.id]: {
            score: data.score,
            decision: data.decision,
            reasons: data.reasons,
            moderationStatus: data.moderationStatus,
          },
        }));
        toast.success(`Score IA: ${data.score}/100 — ${data.decision === 'valider' ? 'À valider' : data.decision === 'refuser' ? 'À refuser' : 'Vérification manuelle'}`);
        // Refresh to get updated comment data
        fetchMissions();
      }
    } catch { toast.error('Erreur lors de l\'analyse IA'); }
    finally { setScoring((prev) => ({ ...prev, [pm.id]: false })); }
  };

  const handleAutoScoreAll = async () => {
    const withComments = missions.filter((m) => m.commentText?.trim());
    if (withComments.length === 0) { toast.error('Aucune mission avec commentaire'); return; }

    setScoring((prev) => {
      const next = { ...prev };
      withComments.forEach((m) => { next[m.id] = true; });
      return next;
    });

    for (const pm of withComments) {
      await handleAIScore(pm);
    }
  };

  const getScoreColor = (score: number) => {
    if (score >= 80) return 'text-emerald-700 bg-emerald-100 border-emerald-200';
    if (score >= 50) return 'text-amber-700 bg-amber-100 border-amber-200';
    return 'text-rose-700 bg-rose-100 border-rose-200';
  };

  const getDecisionLabel = (decision: string) => {
    if (decision === 'valider') return 'Approuvé par IA';
    if (decision === 'refuser') return 'Refusé par IA';
    return 'Vérification manuelle';
  };

  if (loading) {
    return <div className="space-y-4">{[...Array(3)].map((_, i) => <Card key={i}><CardContent className="p-4"><Skeleton className="h-24 w-full" /></CardContent></Card>)}</div>;
  }

  if (missions.length === 0) {
    return <Card><CardContent className="p-12 text-center text-muted-foreground">Aucune mission en attente de validation</CardContent></Card>;
  }

  return (
    <div className="space-y-4">
      {/* Header with batch action */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-bold">Missions en attente</h2>
          <p className="text-sm text-muted-foreground">{missions.length} mission(s) à valider</p>
        </div>
        {missions.some((m) => m.commentText?.trim()) && (
          <Button variant="outline" size="sm" onClick={handleAutoScoreAll} disabled={Object.values(scoring).some(Boolean)}>
            <Brain className="w-4 h-4 mr-1.5" />
            Analyser tous les commentaires
          </Button>
        )}
      </div>

      {missions.map((pm) => {
        const comment = pm.comments?.[0];
        const cachedScore = scores[pm.id];
        const displayScore = comment?.score || cachedScore?.score;
        const displayDecision = cachedScore?.decision;
        const displayReasons = cachedScore?.reasons;
        const displayModStatus = cachedScore?.moderationStatus || comment?.moderationStatus;
        const isScoring = scoring[pm.id];

        return (
          <Card key={pm.id} className={displayScore !== undefined && displayScore !== null ? '' : ''}>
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
                    {pm.mission?.campaign?.videoPlatform && (
                      <Badge variant="outline" className="text-[10px]">
                        {getThemeLabel(pm.mission.campaign.videoPlatform)}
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
                    </div>
                  )}

                  {/* AI Score Display */}
                  {displayScore !== undefined && displayScore !== null && (
                    <div className={`rounded-lg border p-3 ${getScoreColor(displayScore)}`}>
                      <div className="flex items-center gap-2 mb-1.5">
                        <Brain className="w-4 h-4" />
                        <span className="font-bold text-sm">Score IA : {displayScore}/100</span>
                        {displayModStatus && (
                          <Badge variant="outline" className="text-[10px] ml-auto">
                            {displayModStatus === 'APPROVED' ? 'Approuvé' : displayModStatus === 'FLAGGED' ? 'Signalé' : displayModStatus === 'REJECTED' ? 'Rejeté' : 'En attente'}
                          </Badge>
                        )}
                      </div>
                      {displayDecision && (
                        <p className="text-xs font-medium mb-1">{getDecisionLabel(displayDecision)}</p>
                      )}
                      {displayReasons && displayReasons.length > 0 && (
                        <ul className="text-xs space-y-0.5 opacity-80">
                          {displayReasons.map((r, i) => <li key={i}>• {r}</li>)}
                        </ul>
                      )}
                      {comment?.justification && !displayReasons && (
                        <p className="text-xs opacity-80">IA: {comment.justification}</p>
                      )}
                    </div>
                  )}

                  {/* AI Warning for low scores */}
                  {displayScore !== undefined && displayScore < 50 && (
                    <div className="flex items-center gap-2 text-rose-600 text-xs">
                      <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                      <span>Le commentaire a un score faible. Vérifiez manuellement avant de valider.</span>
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
                      <Button variant="outline" size="sm" className="h-8" disabled={isScoring} onClick={() => handleAIScore(pm)}>
                        {isScoring ? <Loader2 className="w-4 h-4 mr-1 animate-spin" /> : <Brain className="w-4 h-4 mr-1" />}
                        {displayScore !== undefined ? 'Re-analyser' : 'Analyser avec l\'IA'}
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