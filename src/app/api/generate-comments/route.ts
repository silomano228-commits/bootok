import { NextRequest, NextResponse } from 'next/server';
import ZAI from 'z-ai-web-dev-sdk';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { videoTitle, videoDescription } = body;

    if (!videoTitle && !videoDescription) {
      return NextResponse.json(
        { error: 'Le titre ou la description de la vidéo est requis.' },
        { status: 400 }
      );
    }

    const zai = await ZAI.create();

    const completion = await zai.chat.completions.create({
      messages: [
        {
          role: 'assistant',
          content: `Tu es un expert en création de commentaires pour les réseaux sociaux, spécialement TikTok. 
Tu dois générer 5 commentaires courts, naturels et pertinents en français pour une vidéo TikTok.
Les commentaires doivent :
- Être variés (positifs, avec une question, avec un emoji, qui encouragent le créateur)
- Ressembler à de vrais commentaires de vraies personnes (pas de langage trop formel)
- Faire entre 10 et 40 mots chacun
- Être en français
- Être adaptés au thème/contenu de la vidéo
- Ne pas être génériques mais pertinents par rapport au sujet

Réponds UNIQUEMENT avec un tableau JSON de 5 chaînes de caractères. Pas de texte avant ou après.`
        },
        {
          role: 'user',
          content: `Titre de la vidéo : "${videoTitle || 'Non spécifié'}"
${videoDescription ? `Description : "${videoDescription}"` : ''}
${videoTitle ? `Thème détecté : ${videoTitle}` : ''}

Génère 5 commentaires pertinents et naturels pour cette vidéo TikTok.`
        }
      ],
      thinking: { type: 'disabled' }
    });

    const response = completion.choices[0]?.message?.content;

    if (!response) {
      return NextResponse.json(
        { error: 'Impossible de générer les suggestions.' },
        { status: 500 }
      );
    }

    // Parse the JSON response - try to extract array from the response
    let comments: string[] = [];
    try {
      // Try direct parse first
      comments = JSON.parse(response);
    } catch {
      // Try to extract JSON array from the response text
      const match = response.match(/\[[\s\S]*\]/);
      if (match) {
        try {
          comments = JSON.parse(match[0]);
        } catch {
          // Fallback: split by newlines and clean up
          comments = response
            .split('\n')
            .map((line: string) => line.replace(/^[\d.\s\-)]+/, '').trim())
            .filter((line: string) => line.length > 5)
            .slice(0, 5);
        }
      } else {
        // Last fallback: split by newlines
        comments = response
          .split('\n')
          .map((line: string) => line.replace(/^[\d.\s\-)]+/, '').trim())
          .filter((line: string) => line.length > 5)
          .slice(0, 5);
      }
    }

    // Ensure we have strings and limit to 5
    comments = comments
      .filter((c: unknown): c is string => typeof c === 'string' && c.trim().length > 0)
      .map((c: string) => c.trim())
      .slice(0, 5);

    return NextResponse.json({ comments });
  } catch (error) {
    console.error('Generate comments error:', error);
    return NextResponse.json(
      { error: 'Erreur lors de la génération des suggestions.' },
      { status: 500 }
    );
  }
}