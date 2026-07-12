'use client';

import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select';
import { BUDGET_TIERS, TASK_LABELS, ALL_TASKS, COMMISSION_RATE } from '@/lib/constants';
import { formatCurrency } from '@/lib/format';
import { useAuthStore } from '@/lib/store';
import { motion } from 'framer-motion';
import { Loader2, Check, Users, Sparkles } from 'lucide-react';
import type { TaskType } from '@/lib/types';
import { toast } from 'sonner';

interface CreateCampaignProps {
  onSuccess: () => void;
}

export default function CreateCampaign({ onSuccess }: CreateCampaignProps) {
  const { user, updateWallet } = useAuthStore();
  const [videoUrl, setVideoUrl] = useState('');
  const [videoTitle, setVideoTitle] = useState('');
  const [videoPlatform, setVideoPlatform] = useState('YOUTUBE');
  const [selectedTier, setSelectedTier] = useState<number | null>(null);
  const [tasks, setTasks] = useState<TaskType[]>(['WATCH', 'LIKE']);
  const [description, setDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const toggleTask = (task: TaskType) => {
    setTasks((prev) => prev.includes(task) ? prev.filter((t) => t !== task) : [...prev, task]);
  };

  const tier = selectedTier !== null ? BUDGET_TIERS[selectedTier] : null;
  const rewardPerParticipant = tier ? Math.round(tier.amount / tier.maxParticipants) : 0;
  const commission = tier ? Math.round(tier.amount * COMMISSION_RATE / 100) : 0;
  const balance = user?.wallet?.balanceAvailable || 0;

  const canSubmit = videoUrl.trim() && selectedTier !== null && tasks.length > 0;

  const handleSubmit = async () => {
    if (!user || !tier || !canSubmit) return;
    setSubmitting(true);
    try {
      const res = await fetch('/api/campaigns', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          promoteurId: user.id,
          videoUrl: videoUrl.trim(),
          videoTitle: videoTitle.trim() || undefined,
          videoPlatform,
          budgetTierId: String(selectedTier),
          tasks,
          description: description.trim() || undefined,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        if (data.wallet) updateWallet(data.wallet);
        toast.success('Campagne créée avec succès ! En attente de validation.');
        onSuccess();
      } else {
        const err = await res.json().catch(() => ({}));
        toast.error(err.error || 'Erreur lors de la création');
      }
    } catch { toast.error('Erreur réseau'); }
    finally { setSubmitting(false); }
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div>
        <h2 className="text-xl font-bold">Créer une campagne</h2>
        <p className="text-sm text-muted-foreground mt-1">Définissez votre vidéo et choisissez votre budget</p>
      </div>

      {/* Video info */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Vidéo à promouvoir</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label>URL de la vidéo *</Label>
            <Input value={videoUrl} onChange={(e) => setVideoUrl(e.target.value)} placeholder="https://youtube.com/watch?v=..." />
          </div>
          <div className="grid sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Titre de la vidéo</Label>
              <Input value={videoTitle} onChange={(e) => setVideoTitle(e.target.value)} placeholder="Ma vidéo promotionnelle" />
            </div>
            <div className="space-y-2">
              <Label>Plateforme</Label>
              <Select value={videoPlatform} onValueChange={setVideoPlatform}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="YOUTUBE">YouTube</SelectItem>
                  <SelectItem value="TIKTOK">TikTok</SelectItem>
                  <SelectItem value="INSTAGRAM">Instagram</SelectItem>
                  <SelectItem value="FACEBOOK">Facebook</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="space-y-2">
            <Label>Description</Label>
            <Textarea value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Décrivez votre campagne..." rows={3} />
          </div>
        </CardContent>
      </Card>

      {/* Budget tier */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-amber-500" />
            Choisir un budget
          </CardTitle>
          <CardDescription>Sélectionnez le pack adapté à votre campagne</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid sm:grid-cols-2 gap-3">
            {BUDGET_TIERS.map((t, idx) => {
              const isSelected = selectedTier === idx;
              const canAfford = balance >= t.amount;
              return (
                <motion.button
                  key={idx}
                  whileHover={{ scale: 1.01 }}
                  whileTap={{ scale: 0.99 }}
                  onClick={() => canAfford && setSelectedTier(idx)}
                  disabled={!canAfford}
                  className={`relative text-left p-4 rounded-xl border-2 transition-all cursor-pointer ${
                    isSelected
                      ? 'border-primary bg-primary/5 shadow-sm'
                      : canAfford
                      ? 'border-border hover:border-primary/30'
                      : 'border-border opacity-50 cursor-not-allowed'
                  }`}
                >
                  {isSelected && (
                    <div className="absolute top-2 right-2 w-6 h-6 rounded-full bg-primary flex items-center justify-center">
                      <Check className="w-4 h-4 text-primary-foreground" />
                    </div>
                  )}
                  <p className="font-bold text-lg">{t.label}</p>
                  <p className="text-2xl font-bold text-primary mt-1">{formatCurrency(t.amount)}</p>
                  <div className="flex items-center gap-1 text-sm text-muted-foreground mt-2">
                    <Users className="w-3.5 h-3.5" />
                    <span>{t.maxParticipants} participants max</span>
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">
                    {formatCurrency(Math.round(t.amount / t.maxParticipants))} / participant
                  </p>
                  {!canAfford && (
                    <p className="text-xs text-rose-600 font-medium mt-1">Solde insuffisant</p>
                  )}
                </motion.button>
              );
            })}
          </div>

          {/* Cost breakdown */}
          {tier && (
            <div className="mt-4 bg-muted rounded-lg p-4 space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Budget</span>
                <span className="font-medium">{formatCurrency(tier.amount)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Récompense / participant</span>
                <span className="font-medium">{formatCurrency(rewardPerParticipant)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Commission plateforme ({COMMISSION_RATE}%)</span>
                <span className="font-medium">{formatCurrency(commission)}</span>
              </div>
              <div className="border-t pt-2 flex justify-between font-semibold">
                <span>Total débité</span>
                <span className="text-primary">{formatCurrency(tier.amount + commission)}</span>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Tasks */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Tâches requises</CardTitle>
          <CardDescription>Cochez les actions que les participants doivent effectuer</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {ALL_TASKS.map((task) => {
              const taskInfo = TASK_LABELS[task];
              const checked = tasks.includes(task);
              return (
                <label
                  key={task}
                  className="flex items-center gap-3 p-3 rounded-lg border hover:bg-muted/50 cursor-pointer transition-colors"
                >
                  <Checkbox checked={checked} onCheckedChange={() => toggleTask(task)} />
                  <div>
                    <p className={`text-sm font-medium ${checked ? '' : 'text-muted-foreground'}`}>
                      {taskInfo.label}
                    </p>
                  </div>
                </label>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Submit */}
      <Button
        size="lg"
        className="w-full"
        disabled={!canSubmit || submitting}
        onClick={handleSubmit}
      >
        {submitting ? <Loader2 className="w-5 h-5 mr-2 animate-spin" /> : <Sparkles className="w-5 h-5 mr-2" />}
        Créer la campagne
      </Button>
    </div>
  );
}