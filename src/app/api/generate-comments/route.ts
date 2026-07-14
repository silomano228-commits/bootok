import { NextRequest, NextResponse } from 'next/server';
import ZAI from 'z-ai-web-dev-sdk';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { videoTitle, videoDescription, videoTheme, userName } = body;

    if (!videoTheme) {
      return NextResponse.json(
        { error: 'Le thème de la vidéo est requis.' },
        { status: 400 }
      );
    }

    const zai = await ZAI.create();

    // Random seed for uniqueness per participant per mission
    const seed = Math.random().toString(36).slice(2, 8);

    // Theme-based context hints
    const themeHints: Record<string, string> = {
      CUISINE: 'cuisine africaine, recettes togolaises, plats traditionnels, nourriture',
      MUSIQUE: 'musique africaine, sons, beats, chanson, art musical',
      DANSE: 'danse africaine, chorégraphie, moves, afrodance, challenge',
      HUMOUR: 'humour, blague, sketch, comédie, situation drôle',
      MODE: 'mode, tenue, style, beauté, look, fashion, tendance',
      TECH: 'technologie, téléphone, application, informatique, gadget',
      SPORT: 'sport, football, fitness, exercice, compétition',
      EDUCATION: 'éducation, conseil, apprentissage, tutoriel, astuce',
      VOYAGE: 'voyage, découverte, lieu touristique, paysage, aventure',
      GAMING: 'jeux vidéo, gaming, stream, gameplay, e-sport',
      BUSINESS: 'business, entrepreneuriat, argent, investissement, commerce',
      SANTE: 'santé, bien-être, médecine, remède naturel, fitness',
      CULTURE: 'culture africaine, tradition, coutume, patrimoine, cérémonie',
      ACTUALITE: 'actualité, information, news, événement, société',
      AUTRE: 'contenu général, divertissement',
    };

    const contextHint = themeHints[videoTheme] || themeHints.AUTRE;

    const completion = await zai.chat.completions.create({
      messages: [
        {
          role: 'assistant',
          content: `Tu es un créateur de commentaires TikTok. Tu dois générer UN SEUL commentaire en français.
Le commentaire doit :
- Être naturel, comme écrit par un vrai utilisateur TikTok (pas formel du tout)
- Faire entre 8 et 35 mots
- Être pertinent par rapport au thème : ${contextHint}
- Parfois inclure de l'humour (50% de chance), sinon être sincèrement positif ou poser une question
- Utiliser parfois des emojis (mais pas trop, 1-2 max)
- Ne JAMAIS être générique du type "super vidéo" ou "j'aime bien"
- Être UNIQUE et ORIGINAL — chaque fois tu dois inventer quelque chose de différent
- Ressembler à ce qu'un jeune Africain francophone écrirait sur TikTok
- Faire référence au thème de la vidéo de façon naturelle (pas forcé)

Réponds UNIQUEMENT avec le texte du commentaire. Pas de guillemets, pas de numéro, pas d'explication. Juste le commentaire.`
        },
        {
          role: 'user',
          content: `Identifiant unique pour varier le style : ${seed}
Nom du participant : ${userName || 'un utilisateur'}
Thème de la vidéo : ${videoTheme}
${videoTitle ? `Titre de la vidéo : "${videoTitle}"` : ''}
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