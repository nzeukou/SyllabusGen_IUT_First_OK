# SyllabusGen IUT

SyllabusGen IUT est un assistant d'ingénierie pédagogique intelligent conçu pour transformer des documents bruts (PDF, DOCX, HTML, TXT) en syllabus structurés et professionnels, spécifiquement adaptés aux contraintes des IUT (Instituts Universitaires de Technologie).

## 🚀 Fonctionnalités

- **Extraction Intelligente** : Analyse de documents sources pour en extraire le contenu pédagogique.
- **Conformité IUT** : Génération de syllabus respectant les volumes horaires (CM, TD, TP) et les structures types.
- **Vérification YouTube** : Recherche et intégration de liens YouTube réels et fonctionnels via Google Search Grounding.
- **Export Multi-format** : Téléchargement du syllabus au format PDF, Word (DOC) ou Markdown.
- **Interface Moderne** : Design épuré et réactif utilisant Tailwind CSS et Framer Motion.

## 🛠️ Technologies utilisées

- **Frontend** : React, TypeScript, Vite
- **IA** : Google Gemini 3.1 Pro (via `@google/genai`)
- **Styling** : Tailwind CSS, Lucide React
- **Animations** : Framer Motion
- **Traitement de documents** : Mammoth (DOCX), jsPDF, html2canvas

## ⚙️ Configuration

Pour faire fonctionner l'application, vous devez configurer la variable d'environnement suivante :

- `GEMINI_API_KEY` : Votre clé API Google Gemini.

## 📦 Installation

1. Clonez le dépôt.
2. Installez les dépendances :
   ```bash
   npm install
   ```
3. Lancez le serveur de développement :
   ```bash
   npm run dev
   ```

## 📄 Licence

Ce projet est sous licence Apache-2.0.
