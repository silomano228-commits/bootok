import { NextRequest, NextResponse } from 'next/server';
import ZAI from 'z-ai-web-dev-sdk';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { videoTitle, videoDescription, userName } = body;

    if (!videoTitle && !videoDescription) {
      return NextResponse.json(
        { error: 'Le titre ou la description de la vidéo est requis.' },
        { status: 400 }
      );
    }

    const zai = await ZAI.create();

    // Random seed for uniqueness per participant per mission
    const seed = Math.random().toString(36).slice(2, 8);

    const completion = await zai.chat.completions.create({
      messages: [
        {
          role: 'assistant',
          content: `Tu es un créateur de commentaires TikTok. Tu dois générer UN SEUL commentaire en français.
Le commentaire doit :
- Être naturel, comme écrit par un vrai utilisateur TikTok (pas formel du tout)
- Faire entre 8 et 35 mots
- Être pertinent par rapport au thème de la vidéo
- Parfois inclure de l'humour (50% de chance), sinon être sincèrement positif ou poser une question
- Utiliser parfois des emojis (mais pas trop, 1-2 max)
- Ne JAMAIS être générique du type "super vidéo" ou "j'aime bien"
- Être UNIQUE et ORIGINAL — chaque fois tu dois inventer quelque chose de différent
- Ressembler à ce qu'un jeune Africain francophone écrirait sur TikTok

Réponds UNIQUEMENT avec le texte du commentaire. Pas de guillemets, pas de numéro, pas d'explication. Juste le commentaire.`
        },
        {
          role: 'user',
          content: `Identifiant unique pour varier le style : ${seed}
Nom du participant : ${userName || 'un utilisateur'}
Titre de la vidéo : "${videoTitle || 'Non spécifié'}"
${videoDescription ? `Description : "${videoDescription}"` : ''}

Génère un seul commentaire unique et naturel pour cette vidéo.`
        }
      ],
      thinking: { type: 'disabled' }
    });

    let comment = completion.choices[0]?.message?.content?.trim();

    if (!comment) {
      return NextResponse.json(
        { error: 'Impossible de générer le commentaire.' },
        { status: 500 }
      );
    }

    // Clean up: remove quotes if the model wrapped it
    comment = comment.replace(/^["'`]+|["'`]+$/g, '').trim();

    return NextResponse.json({ comment });
  } catch (error) {
    console.error('Generate comment error:', error);
    return NextResponse.json(
      { error: 'Erreur lors de la génération du commentaire.' },
      { status: 500 }
    );
  }
}