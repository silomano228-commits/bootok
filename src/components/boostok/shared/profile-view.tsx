'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Progress } from '@/components/ui/progress';
import { Separator } from '@/components/ui/separator';
import { LEVELS, getLevelInfo, ROLE_LABELS, getThemeLabel } from '@/lib/constants';
import { formatCurrency, formatDate, getInitials, getReputationColor } from '@/lib/format';
import { useAuthStore } from '@/lib/store';
import {
  ArrowLeft, Star, ShieldCheck, Phone, User, Mail,
  CheckCircle2, XCircle, Target, TrendingUp, Award,
} from 'lucide-react';
import type { User as UserType, Rating, Campaign } from '@/lib/types';

interface ProfileViewProps {
  userId?: string;
  onBack?: () => void;
}

interface ProfileData extends UserType {
  ratings?: Rating[];
  campaigns?: Campaign[];
}

export default function ProfileView({ userId, onBack }: ProfileViewProps) {
  const { user: currentUser } = useAuthStore();
  const [profile, setProfile] = useState<ProfileData | null>(null);
  const profileId = userId || currentUser?.id;
  const [loading, setLoading] = useState(!!profileId);
  const isOwnProfile = !userId;

  useEffect(() => {
    if (!profileId) return;
    fetch(`/api/profile/${profileId}`)
      .then((r) => r.json())
      .then((data) => setProfile(data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [profileId]);

  if (loading) {
    return (
      <div className="max-w-2xl mx-auto space-y-4">
        {onBack && <Skeleton className="h-9 w-24" />}
        <Skeleton className="h-40 w-full rounded-2xl" />
        <Skeleton className="h-24 w-full rounded-xl" />
        <Skeleton className="h-60 w-full rounded-xl" />
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="max-w-2xl mx-auto">
        {onBack && (
          <Button variant="ghost" size="sm" onClick={onBack} className="mb-4">
            <ArrowLeft className="w-4 h-4 mr-1" /> Retour
          </Button>
        )}
        <Card>
          <CardContent className="p-8 text-center text-muted-foreground">
            Profil introuvable
          </CardContent>
        </Card>
      </div>
    );
  }

  const levelInfo = getLevelInfo(profile.level);
  const nextLevel = LEVELS.find((l) => l.level === profile.level + 1);
  const currentMinMissions = levelInfo.minMissions;
  const nextMinMissions = nextLevel ? nextLevel.minMissions : currentMinMissions;
  const progressMissions = profile.totalMissionsCompleted - currentMinMissions;
  const totalNeeded = nextMinMissions - currentMinMissions;
  const levelProgress = nextLevel ? Math.min(100, Math.round((progressMissions / totalNeeded) * 100)) : 100;
  const roleInfo = ROLE_LABELS[profile.role];
  const repColor = getReputationColor(profile.reputation);

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      {/* Back */}
      {onBack && (
        <Button variant="ghost" size="sm" onClick={onBack}>
          <ArrowLeft className="w-4 h-4 mr-1" /> Retour
        </Button>
      )}

      {/* Profile header */}
      <Card className="overflow-hidden">
        <div className="h-24 bg-gradient-to-r from-primary/80 to-emerald-500/80" />
        <CardContent className="p-6 -mt-12 relative">
          <div className="flex items-end gap-4">
            <Avatar className="h-20 w-20 border-4 border-background shadow-md shrink-0">
              <AvatarFallback className="text-xl font-bold bg-primary text-primary-foreground">
                {getInitials(profile.name)}
              </AvatarFallback>
            </Avatar>
            <div className="pb-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-xl font-bold truncate">{profile.name}</h1>
                <Badge variant="secondary" className={`text-xs ${roleInfo.color}`}>
                  {roleInfo.label}
                </Badge>
              </div>
              <div className="flex items-center gap-3 mt-1 text-sm text-muted-foreground flex-wrap">
                <span className="flex items-center gap-1"><Mail className="w-3.5 h-3.5" />{profile.email}</span>
                {profile.phone && (
                  <span className="flex items-center gap-1">
                    <Phone className="w-3.5 h-3.5" />{profile.phone}
                    {profile.phoneVerified && <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />}
                  </span>
                )}
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Level card */}
      <Card>
        <CardContent className="p-4">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2">
              <span className="text-2xl">{levelInfo.icon}</span>
              <div>
                <p className="text-sm font-semibold">Niveau {profile.level} — {levelInfo.name}</p>
                <p className="text-xs text-muted-foreground">
                  {nextLevel
                    ? `${totalNeeded - progressMissions} missions avant le niveau ${nextLevel.level}`
                    : 'Niveau maximum atteint !'}
                </p>
              </div>
            </div>
            <div className="text-right">
              <p className="text-2xl font-bold text-primary">{profile.level}</p>
              <p className="text-[10px] text-muted-foreground uppercase tracking-wide">Niveau</p>
            </div>
          </div>
          <Progress value={levelProgress} className="h-2.5" />
          {nextLevel && (
            <div className="flex justify-between mt-1 text-[10px] text-muted-foreground">
              <span>{levelInfo.icon} {levelInfo.name}</span>
              <span>{nextLevel.icon} {nextLevel.name}</span>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Stats row */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <Card>
          <CardContent className="p-4 text-center">
            <Target className="w-5 h-5 mx-auto mb-1 text-emerald-600" />
            <p className="text-lg font-bold">{profile.totalMissionsCompleted}</p>
            <p className="text-xs text-muted-foreground">Missions</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 text-center">
            <TrendingUp className="w-5 h-5 mx-auto mb-1 text-primary" />
            <p className="text-lg font-bold">{formatCurrency(profile.totalEarnings)}</p>
            <p className="text-xs text-muted-foreground">Gains totaux</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 text-center">
            <Award className={`w-5 h-5 mx-auto mb-1 ${repColor}`} />
            <p className="text-lg font-bold">{profile.reputation}<span className="text-xs text-muted-foreground">/100</span></p>
            <p className="text-xs text-muted-foreground">Réputation</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 text-center">
            <Star className="w-5 h-5 mx-auto mb-1 text-amber-500" />
            <div className="flex items-center justify-center gap-1">
              <p className="text-lg font-bold">{profile.rating.toFixed(1)}</p>
              <span className="text-amber-500 text-sm">★</span>
            </div>
            <p className="text-xs text-muted-foreground">{profile.ratingCount} avis</p>
          </CardContent>
        </Card>
      </div>

      {/* KYC status */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Vérification</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-sm">
              <Phone className="w-4 h-4 text-muted-foreground" />
              <span>Téléphone vérifié</span>
            </div>
            {profile.phoneVerified
              ? <Badge variant="default" className="gap-1"><CheckCircle2 className="w-3 h-3" /> Vérifié</Badge>
              : <Badge variant="destructive" className="gap-1"><XCircle className="w-3 h-3" /> Non vérifié</Badge>
            }
          </div>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-sm">
              <ShieldCheck className="w-4 h-4 text-muted-foreground" />
              <span>Identité vérifiée</span>
            </div>
            {profile.kycVerified
              ? <Badge variant="default" className="gap-1"><CheckCircle2 className="w-3 h-3" /> Vérifié</Badge>
              : <Badge variant="destructive" className="gap-1"><XCircle className="w-3 h-3" /> Non vérifié</Badge>
            }
          </div>
        </CardContent>
      </Card>

      {/* Ratings */}
      {profile.ratings && profile.ratings.length > 0 && (
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Avis récents</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 max-h-80 overflow-y-auto">
            {profile.ratings.slice(0, 10).map((rating) => (
              <div key={rating.id}>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Avatar className="h-7 w-7">
                      <AvatarFallback className="text-[10px] bg-muted">
                        {rating.rater ? getInitials(rating.rater.name) : '??'}
                      </AvatarFallback>
                    </Avatar>
                    <span className="text-sm font-medium">
                      {rating.rater?.name || 'Anonyme'}
                    </span>
                  </div>
                  <div className="flex items-center gap-0.5 text-amber-500">
                    {[1, 2, 3, 4, 5].map((s) => (
                      <Star
                        key={s}
                        className={`w-3.5 h-3.5 ${s <= rating.score ? 'fill-current' : 'text-muted'}`}
                      />
                    ))}
                  </div>
                </div>
                {rating.comment && (
                  <p className="text-sm text-muted-foreground mt-1 ml-9">{rating.comment}</p>
                )}
                <p className="text-[10px] text-muted-foreground mt-1 ml-9">
                  {formatDate(rating.createdAt)}
                </p>
                <Separator className="mt-2" />
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {/* Recent campaigns (promoteur only) */}
      {profile.role === 'PROMOTEUR' && profile.campaigns && profile.campaigns.length > 0 && (
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Campagnes récentes</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 max-h-80 overflow-y-auto">
            {profile.campaigns.slice(0, 10).map((campaign) => (
              <Card key={campaign.id} className="bg-muted/30">
                <CardContent className="p-3 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-medium truncate">
                      {campaign.videoTitle || 'Campagne sans titre'}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {formatDate(campaign.createdAt)} • {getThemeLabel(campaign.videoPlatform)}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-sm font-semibold">{formatCurrency(campaign.budget)}</p>
                    <p className="text-[10px] text-muted-foreground">
                      {campaign.currentParticipants}/{campaign.maxParticipants}
                    </p>
                  </div>
                </CardContent>
              </Card>
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  );
}