'use client';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import {
  Accordion, AccordionItem, AccordionTrigger, AccordionContent,
} from '@/components/ui/accordion';
import {
  Smartphone, CheckCircle2, Wallet, ArrowRight,
  Megaphone, BarChart3, Search, Eye, ThumbsUp,
  MessageSquare, Share2, Shield, Zap, Users,
} from 'lucide-react';

const MAIN_STEPS = [
  {
    icon: '📱',
    title: 'Publiez ou trouvez une vidéo',
    description:
      'Les promoteurs publient des liens vidéo sur la plateforme. Les participants découvrent et choisissent les missions qui les intéressent.',
    details: [
      'Promoteurs : créez une campagne avec votre lien vidéo TikTok',
      'Participants : parcourez les missions disponibles',
      'Chaque mission indique clairement les tâches et la récompense',
    ],
  },
  {
    icon: '✅',
    title: 'Effectuez les tâches',
    description:
      'Regardez la vidéo, likez, commentez, partagez ou abonnez-vous selon les tâches demandées par le promoteur.',
    details: [
      'Regarder la vidéo pendant au moins 15 secondes',
      'Liker et commenter de manière pertinente',
      'Partager la vidéo ou vous abonner si demandé',
    ],
  },
  {
    icon: '💰',
    title: 'Recevez votre récompense',
    description:
      'Après validation par notre système de vérification, la récompense est directement crédité sur votre portefeuille.',
    details: [
      'Validation automatique par intelligence artificielle',
      'Récompense créditée instantanément sur votre portefeuille',
      'Retrait disponible via Mobile Money (Togocel, Orange, Wave)',
    ],
  },
];

const PROMOTEUR_STEPS = [
  {
    icon: <Megaphone className="w-5 h-5 text-amber-600" />,
    title: 'Créer une campagne',
    description: 'Déposez le lien de votre vidéo TikTok, choisissez les tâches et le budget.',
  },
  {
    icon: <Users className="w-5 h-5 text-emerald-600" />,
    title: 'Obtenir de l\'engagement',
    description: 'Des participants réels regardent, likent et commentent votre vidéo.',
  },
  {
    icon: <BarChart3 className="w-5 h-5 text-primary" />,
    title: 'Suivre les résultats',
    description: 'Consultez les statistiques de votre campagne en temps réel.',
  },
];

const PARTICIPANT_STEPS = [
  {
    icon: <Search className="w-5 h-5 text-primary" />,
    title: 'Trouver des missions',
    description: 'Parcourez les missions disponibles et acceptez celles qui vous intéressent.',
  },
  {
    icon: <CheckCircle2 className="w-5 h-5 text-emerald-600" />,
    title: 'Compléter les tâches',
    description: 'Effectuez les actions demandées sur la vidéo (regarder, liker, commenter...).',
  },
  {
    icon: <Wallet className="w-5 h-5 text-amber-600" />,
    title: 'Être payé',
    description: 'Recevez votre récompense sur votre portefeuille après validation.',
  },
];

const FAQ_ITEMS = [
  {
    q: 'Comment fonctionne le système de récompense ?',
    a: 'Chaque mission offre une récompense fixe définie par le promoteur. Une fois vos tâches validées, le montant est immédiatement crédité sur votre portefeuille Boostok. Vous pouvez ensuite effectuer un retrait via Mobile Money.',
  },
  {
    q: 'Combien puis-je gagner par jour ?',
    a: 'Vous pouvez compléter jusqu\'à 10 missions par jour. Plus vous complétez de missions avec succès, plus votre niveau et votre réputation augmentent, ce qui peut vous donner accès à des missions mieux rémunérées.',
  },
  {
    q: 'Comment les tâches sont-elles vérifiées ?',
    a: 'Notre système d\'intelligence artificielle vérifie automatiquement la qualité et la pertinence de vos commentaires. Les likes et partages sont vérifiés via les preuves que vous fournissez (captures d\'écran).',
  },
  {
    q: 'Quels sont les moyens de retrait disponibles ?',
    a: 'Vous pouvez retirer vos gains via Togocel (Moov Money), Orange Money ou Wave. Les retraits sont traités sous 24h ouvrées.',
  },
  {
    q: 'Que se passe-t-il si ma mission est refusée ?',
    a: 'Si votre mission est refusée, vous recevrez une notification avec la raison du refus. Vous pouvez consulter la section "Réputation" pour comprendre comment améliorer vos performances futures. Un refus n\'affecte pas immédiatement votre compte.',
  },
];

export default function HowItWorks() {
  return (
    <div className="max-w-2xl mx-auto space-y-8 pb-8">
      {/* Header */}
      <div className="text-center space-y-2">
        <div className="inline-flex items-center gap-2 bg-primary/10 rounded-full px-4 py-1.5">
          <Zap className="w-4 h-4 text-primary" />
          <span className="text-sm font-medium text-primary">Guide</span>
        </div>
        <h1 className="text-2xl font-bold">Comment ça marche ?</h1>
        <p className="text-muted-foreground text-sm max-w-md mx-auto">
          Boostok connecte les promoteurs TikTok avec des participants qui gagnent de l&apos;argent en accomplissant des tâches simples.
        </p>
      </div>

      {/* Main 3-step process */}
      <div className="space-y-4">
        {MAIN_STEPS.map((step, i) => (
          <Card key={i} className="relative overflow-hidden">
            <CardContent className="p-5 sm:p-6">
              <div className="flex gap-4">
                {/* Step number + icon */}
                <div className="shrink-0">
                  <div className="w-12 h-12 rounded-2xl bg-primary/10 flex items-center justify-center text-2xl">
                    {step.icon}
                  </div>
                  {i < MAIN_STEPS.length - 1 && (
                    <div className="w-0.5 h-6 bg-border mx-auto mt-2" />
                  )}
                </div>

                <div className="flex-1 min-w-0 space-y-2">
                  <div className="flex items-center gap-2">
                    <Badge variant="outline" className="text-[10px]">
                      Étape {i + 1}
                    </Badge>
                  </div>
                  <h3 className="text-base font-bold">{step.title}</h3>
                  <p className="text-sm text-muted-foreground">{step.description}</p>
                  <ul className="space-y-1 mt-2">
                    {step.details.map((d, j) => (
                      <li key={j} className="flex items-start gap-2 text-xs text-muted-foreground">
                        <ArrowRight className="w-3 h-3 mt-0.5 text-primary shrink-0" />
                        {d}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <Separator />

      {/* Role-specific sections */}
      <div className="grid sm:grid-cols-2 gap-4">
        {/* Promoteurs */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-amber-100 flex items-center justify-center">
                <Megaphone className="w-4 h-4 text-amber-600" />
              </div>
              Pour les Promoteurs
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {PROMOTEUR_STEPS.map((step, i) => (
              <div key={i} className="flex items-start gap-3">
                <div className="w-7 h-7 rounded-full bg-amber-50 flex items-center justify-center shrink-0 mt-0.5">
                  {step.icon}
                </div>
                <div>
                  <p className="text-sm font-medium">{step.title}</p>
                  <p className="text-xs text-muted-foreground">{step.description}</p>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>

        {/* Participants */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-emerald-100 flex items-center justify-center">
                <Smartphone className="w-4 h-4 text-emerald-600" />
              </div>
              Pour les Participants
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {PARTICIPANT_STEPS.map((step, i) => (
              <div key={i} className="flex items-start gap-3">
                <div className="w-7 h-7 rounded-full bg-emerald-50 flex items-center justify-center shrink-0 mt-0.5">
                  {step.icon}
                </div>
                <div>
                  <p className="text-sm font-medium">{step.title}</p>
                  <p className="text-xs text-muted-foreground">{step.description}</p>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      <Separator />

      {/* Task types overview */}
      <div>
        <h2 className="text-base font-bold mb-3">Types de tâches</h2>
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
          {[
            { icon: Eye, label: 'Regarder', color: 'text-blue-500' },
            { icon: ThumbsUp, label: 'Liker', color: 'text-rose-500' },
            { icon: MessageSquare, label: 'Commenter', color: 'text-emerald-500' },
            { icon: Share2, label: 'Partager', color: 'text-amber-500' },
            { icon: Users, label: 'S\'abonner', color: 'text-purple-500' },
          ].map((t) => {
            const Icon = t.icon;
            return (
              <Card key={t.label} className="text-center">
                <CardContent className="p-3">
                  <Icon className={`w-5 h-5 mx-auto mb-1 ${t.color}`} />
                  <p className="text-xs font-medium">{t.label}</p>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </div>

      {/* Trust badge */}
      <Card className="bg-primary/5 border-primary/10">
        <CardContent className="p-5 flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-primary/10 flex items-center justify-center shrink-0">
            <Shield className="w-6 h-6 text-primary" />
          </div>
          <div>
            <h3 className="text-sm font-bold">Plateforme sécurisée</h3>
            <p className="text-xs text-muted-foreground mt-0.5">
              Vos données et transactions sont protégées. Vérification IA pour garantir la qualité des engagements.
            </p>
          </div>
        </CardContent>
      </Card>

      {/* FAQ */}
      <div>
        <h2 className="text-base font-bold mb-3">Questions fréquentes</h2>
        <Card>
          <CardContent className="p-0">
            <Accordion type="single" collapsible className="px-4">
              {FAQ_ITEMS.map((item, i) => (
                <AccordionItem key={i} value={`faq-${i}`}>
                  <AccordionTrigger className="text-sm">{item.q}</AccordionTrigger>
                  <AccordionContent className="text-sm text-muted-foreground">
                    {item.a}
                  </AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}