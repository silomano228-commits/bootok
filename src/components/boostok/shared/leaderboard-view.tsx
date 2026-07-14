'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { LEVELS, getLevelInfo } from '@/lib/constants';
import { formatCurrency, getInitials } from '@/lib/format';
import { Trophy, Medal, Crown, Users } from 'lucide-react';
import type { LeaderboardEntry } from '@/lib/types';

export default function LeaderboardView() {
  const [participants, setParticipants] = useState<(LeaderboardEntry & { levelInfo: typeof LEVELS[0] })[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/leaderboard?type=participants')
      .then((r) => r.ok ? r.json() : null)
      .then((res) => {
        if (res?.data) setParticipants(res.data);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const renderRankIcon = (rank: number) => {
    if (rank === 1) return <Crown className="w-6 h-6 text-amber-500" />;
    if (rank === 2) return <Medal className="w-6 h-6 text-slate-400" />;
    if (rank === 3) return <Medal className="w-6 h-6 text-amber-700" />;
    return <span className="text-sm font-bold text-muted-foreground w-6 text-center">{rank}</span>;
  };

  const getRankBg = (rank: number) => {
    if (rank === 1) return 'border-amber-200 bg-gradient-to-r from-amber-50/80 to-yellow-50/80';
    if (rank === 2) return 'border-slate-200 bg-gradient-to-r from-slate-50/80 to-gray-50/80';
    if (rank === 3) return 'border-orange-200 bg-gradient-to-r from-orange-50/80 to-amber-50/80';
    return '';
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
          <Trophy className="w-5 h-5 text-primary" />
        </div>
        <div>
          <h1 className="text-xl font-bold">Classement</h1>
          <p className="text-sm text-muted-foreground">Les meilleurs participants de la plateforme</p>
        </div>
      </div>

      {/* List */}
      {loading ? (
        <div className="space-y-3">
          {[...Array(5)].map((_, i) => (
            <Skeleton key={i} className="h-16 w-full rounded-xl" />
          ))}
        </div>
      ) : participants.length === 0 ? (
        <Card>
          <CardContent className="p-8 text-center text-muted-foreground">
            <Trophy className="w-10 h-10 mx-auto mb-2 opacity-30" />
            <p className="text-sm">Aucun classement disponible</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-2">
          {participants.map((entry, index) => {
            const rank = index + 1;
            const levelInfo = entry.levelInfo || getLevelInfo(entry.level);
            return (
              <Card
                key={entry.userId}
                className={`transition-shadow hover:shadow-md ${getRankBg(rank)}`}
              >
                <CardContent className="p-3 sm:p-4">
                  <div className="flex items-center gap-3">
                    <div className="shrink-0 w-8 flex justify-center">
                      {renderRankIcon(rank)}
                    </div>
                    <Avatar className="h-10 w-10 shrink-0">
                      <AvatarFallback className="text-xs font-semibold bg-primary/10 text-primary">
                        {getInitials(entry.name)}
                      </AvatarFallback>
                    </Avatar>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="text-sm font-semibold truncate">{entry.name}</p>
                        <Badge variant="secondary" className="text-[10px] shrink-0">
                          {levelInfo.icon} {levelInfo.name}
                        </Badge>
                      </div>
                      <div className="flex items-center gap-3 mt-0.5 text-xs text-muted-foreground">
                        <span>{entry.totalMissionsCompleted} missions</span>
                        <span className="font-semibold text-primary">
                          {formatCurrency(entry.totalEarnings)}
                        </span>
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <div className="flex items-center gap-1 text-amber-500">
                        <span className="text-sm font-bold">{entry.rating.toFixed(1)}</span>
                        <span className="text-xs">★</span>
                      </div>
                      <p className="text-[10px] text-muted-foreground">
                        Rép. {entry.reputation}
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}