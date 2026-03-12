import { GoogleGenAI, Type } from "@google/genai";

const GEMINI_MODEL = "gemini-3.1-pro-preview";

export interface SyllabusParams {
  title: string;
  cmHours: number;
  tdHours: number;
  tpHours: number;
  cursus: string;
  level: string;
  parcours: string;
}

export async function generateSyllabus(fileContent: string, fileType: string, params: SyllabusParams) {
  const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || "" });
  
  const totalHours = params.cmHours + params.tdHours + params.tpHours;

  const systemInstruction = `Tu es un expert en ingénierie pédagogique spécialisé dans l'enseignement supérieur technologique (IUT). 
Ton rôle est de transformer un document brut en un syllabus structuré et professionnel pour des étudiants d'IUT.

MODÈLE DE PRÉSENTATION PAR CHAPITRE (À RESPECTER SCRUPULEUSEMENT) :
CHAPITRE [N°] : [TITRE DU CHAPITRE EN MAJUSCULES]
Volume horaire : [Total]h (CM : [X]h | TD : [Y]h | TP : [Z]h)

Objectifs pédagogiques :
• [Objectif 1]
• [Objectif 2]

Programme détaillé :

CM ([X]h) :
[N° Chapitre].1 [Sous-titre]
[N° Chapitre].2 [Sous-titre]

TD ([Y]h) :
[N° Chapitre].1 [Sujet TD]

TP ([Z]h) :
[N° Chapitre].1 [Sujet TP]

Quiz de fin de chapitre : [X] min, [Y] questions (Type de questions)

RÈGLES DE MISE EN FORME ET NUMÉROTATION :
1. Titre du syllabus incluant le niveau et le volume horaire total.
2. SAUTS DE LIGNE : Tu DOIS impérativement aller à la ligne après chaque intitulé de section (CM, TD, TP) et après chaque point numéroté (1.1, 1.2, etc.). Chaque élément du programme doit être sur sa propre ligne.
3. Utilise la NUMÉROTATION DÉCIMALE (ex: 1.1, 1.2) UNIQUEMENT dans le "Programme détaillé" sous CM, TD, et TP.
4. NE PAS mettre de numéro avant l'intitulé "CHAPITRE [N°]".
5. Dernier chapitre : Doit être consacré aux applications concrètes liées au parcours spécifié : "${params.parcours}".
6. Section Évaluation : Détaille les modalités (Quiz, TD, TP, Examen final).
7. Section Compétences visées.
8. Section Ressources pédagogiques (Bibliographie) : 
   - Liste des ouvrages de référence.
   - UTILISE l'outil de recherche Google pour trouver et vérifier des liens YouTube réels et fonctionnels (tutoriels, cours, démonstrations) pour chaque thématique majeure. Ne mentionne que des liens dont tu as vérifié l'existence via la recherche.
   - Logiciels nécessaires et prérequis.

SPÉCIFICATIONS TECHNIQUES :
- Niveau de complexité : Adapté aux étudiants d'IUT.
- Respecte STRICTEMENT le volume horaire total de ${totalHours}h (${params.cmHours}h CM, ${params.tdHours}h TD, ${params.tpHours}h TP).
- Le contenu doit être scrupuleusement basé sur le fichier fourni.
- Langue : Français.`;

  const prompt = `Génère le syllabus pour la matière suivante :
Intitulé : ${params.title}
Cursus : ${params.cursus}
Niveau : ${params.level}
Parcours : ${params.parcours}
Volume Horaire : CM=${params.cmHours}h, TD=${params.tdHours}h, TP=${params.tpHours}h (Total=${totalHours}h)

Voici le contenu du document source :
---
${fileContent}
---`;

  try {
    const response = await ai.models.generateContent({
      model: GEMINI_MODEL,
      contents: [{ parts: [{ text: prompt }] }],
      config: {
        systemInstruction,
        temperature: 0.7,
        tools: [{ googleSearch: {} }],
      },
    });

    return response.text;
  } catch (error) {
    console.error("Error generating syllabus:", error);
    throw error;
  }
}
