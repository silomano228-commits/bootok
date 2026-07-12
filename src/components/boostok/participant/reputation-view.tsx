'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Progress } from '@/components/ui/progress';
import { useAuthStore } from '@/lib/store';
import { getReputationColor, getReputationBgColor, formatDate, getInitials } from '@/lib/format';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import {
  Star, Award, TrendingUp, AlertTriangle, CheckCircle2, Info,
} from 'lucide-react';
import type { Comment } from '@/lib/types';

export default function ReputationView() {
  const { user } = useAuthStore();
  const [comments, setComments] = useState<Comment[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    fetch(`/api/comments?userId=${user.id}`)
      .then((r) => r.json())
      .then((data) => setComments(Array.isArray(data) ? data : []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [user]);

  const reputation = user?.reputation || 0;
  const reputationLabel = reputation >= 80 ? 'Excellent' : reputation >= 50 ? 'Bon' : 'Faible';
  const reputationColor = getReputationColor(reputation);
  const reputationBg = getReputationBgColor(reputation);

  const badges = [
    { label: 'Nouveau', earned: true, icon: '🌟' },
    { label: '5 missions', earned: comments.length >= 5, icon: '🎯' },
    { label: 'Commentateur', earned: comments.length >= 3, icon: '💬' },
    { label: 'Fiable', earned: reputation >= 80, icon: '✅' },
    { label: 'Expert', earned: reputation >= 95, icon: '🏆' },
  ];

  const tips = reputation < 50
    ? [
        'Rédigez des commentaires détaillés et pertinents',
        'Complétez toutes les tâches demandées',
        'Évitez les commentaires génériques ou copiés',
        'Participez régulièrement aux missions',
      ]
    : reputation < 80
    ? [
        'Continuez sur cette lancée !',
        'Ajoutez plus de détails à vos commentaires',
        'Maintenez votre régularité',
      ]
    : [
        'Excellent travail ! Votre réputation est excellente.',
        'Continuez à fournir des commentaires de qualité.',
      ];

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      {/* Big reputation display */}
      <Card className="overflow-hidden">
        <div className={`h-2 ${reputationBg}`} />
        <CardContent className="p-8 text-center space-y-4">
          {/* Circular gauge */}
          <div className="relative w-36 h-36 mx-auto">
            <svg className="w-full h-full -rotate-90" viewBox="0 0 120 120">
              <circle cx="60" cy="60" r="52" fill="none" className="stroke-muted" strokeWidth="10" />
              <circle
                cx="60" cy="60" r="52" fill="none"
                className={reputationBg}
                strokeWidth="10"
                strokeDasharray={`${(reputation / 100) * 327} 327`}
                strokeLinecap="round"
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className={`text-3xl font-bold ${reputationColor}`}>{reputation}</span>
              <span className="text-xs text-muted-foreground">/ 100</span>
            </div>
          </div>

          <div>
            <h2 className={`text-2xl font-bold ${reputationColor}`}>{reputationLabel}</h2>
            <p className="text-sm text-muted-foreground mt-1">Niveau de qualité de vos contributions</p>
          </div>
        </CardContent>
      </Card>

      {/* Badges */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center gap-2">
            <Award className="w-4 h-4 text-amber-500" /> Badges
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-5 gap-3">
            {badges.map((b) => (
              <div
                key={b.label}
                className={`flex flex-col items-center gap-1.5 p-3 rounded-xl border transition-all ${
                  b.earned ? 'bg-amber-50 border-amber-200' : 'bg-muted/50 border-border opacity-40'
                }`}
              >
                <span className="text-2xl">{b.icon}</span>
                <span className="text-[10px] font-medium text-center">{b.label}</span>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Tips */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center gap-2">
            {reputation < 50 ? (
              <AlertTriangle className="w-4 h-4 text-rose-500" />
            ) : (
              <TrendingUp className="w-4 h-4 text-emerald-500" />
            )}
            Conseils d&apos;amélioration
          </CardTitle>
        </CardHeader>
        <CardContent>
          <ul className="space-y-2">
            {tips.map((tip, i) => (
              <li key={i} className="flex items-start gap-2 text-sm">
                <CheckCircle2 className={`w-4 h-4 mt-0.5 shrink-0 ${reputation >= 80 ? 'text-emerald-500' : 'text-primary'}`} />
                {tip}
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>

      {/* Recent comment scores */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center gap-2">
            <Star className="w-4 h-4 text-amber-500" /> Évaluations récentes
          </CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="space-y-3">{[...Array(3)].map((_, i) => <Skeleton key={i} className="h-16 w-full" />)}</div>
          ) : comments.length === 0 ? (
            <div className="text-center py-6 text-muted-foreground text-sm">
              <Info className="w-8 h-8 mx-auto mb-2 opacity-50" />
              Aucune évaluation pour le moment
            </div>
          ) : (
            <div className="space-y-3 max-h-80 overflow-y-auto custom-scrollbar">
              {comments.slice(0, 10).map((c) => (
                <div key={c.id} className="flex items-start gap-3 p-3 bg-muted/50 rounded-lg">
                  <div className={`w-10 h-10 rounded-lg flex items-center justify-center font-bold text-sm text-white shrink-0 ${getReputationBgColor(c.score || 0)}`}>
                    {c.score || '?'}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm line-clamp-2">&ldquo;{c.content}&rdquo;</p>
                    <div className="flex items-center gap-2 mt-1">
                      <span className="text-xs text-muted-foreground">{formatDate(c.createdAt)}</span>
                      {c.justification && (
                        <span className="text-xs text-muted-foreground">— {c.justification.slice(0, 50)}...</span>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}