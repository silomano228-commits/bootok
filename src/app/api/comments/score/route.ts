import { NextRequest, NextResponse } from "next/server";
import { createLLM } from "z-ai-web-dev-sdk";

export async function POST(request: NextRequest) {
  try {
    const { commentText, videoTheme } = await request.json();

    if (!commentText) {
      return NextResponse.json({ error: "commentText requis" }, { status: 400 });
    }

    const prompt = `Tu es un système d'évaluation de réputation pour une plateforme de promotion vidéo en Afrique de l'Ouest (Boostok). 
Ton rôle est d'évaluer la qualité et l'authenticité des commentaires laissés par les participants.

Contexte:
- Thème de la vidéo: ${videoTheme || "Non spécifié"}
- Commentaire à évaluer: "${commentText}"

Évalue ce commentaire sur les critères suivants:
1. Pertinence par rapport au thème de la vidéo
2. Authenticité (pas de spam, pas de copier-coller générique)
3. Qualité de la rédaction (longueur suffisante, vocabulaire varié)
4. Engagement (montre un réel intérêt pour le contenu)

Réponds UNIQUEMENT en JSON valide, sans aucun texte avant ou après, avec cette structure exacte:
{
  "score": <nombre entre 0 et 100>,
  "reasons": ["raison 1", "raison 2", "raison 3"],
  "decision": "valider" | "refuser" | "a_verifier"
}

Règles de scoring:
- Score 80-100: Commentaire excellent, pertinent et authentique → "valider"
- Score 50-79: Commentaire acceptable mais avec des réserves → "a_verifier" 
- Score 0-49: Commentaire de mauvaise qualité, spam ou hors sujet → "refuser"`;

    const llm = createLLM();
    const response = await llm.chat({
      messages: [
        {
          role: "user",
          content: prompt,
        },
      ],
      temperature: 0.3,
    });

    const content = typeof response === "string" ? response : (response as any).content || JSON.stringify(response);

    // Parse the JSON response
    let result;
    try {
      // Try to extract JSON from the response
      const jsonMatch = content.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        result = JSON.parse(jsonMatch[0]);
      } else {
        throw new Error("No JSON found in response");
      }
    } catch {
      // Fallback default scoring
      result = {
        score: 50,
        reasons: ["Erreur d'analyse AI - vérification manuelle requise"],
        decision: "a_verifier" as const,
      };
    }

    // Ensure valid score range
    result.score = Math.max(0, Math.min(100, Math.round(result.score)));

    return NextResponse.json(result);
  } catch (error: any) {
    console.error("AI scoring error:", error);
    return NextResponse.json(
      { error: "Erreur lors de l'évaluation AI", details: error.message },
      { status: 500 }
    );
  }
}