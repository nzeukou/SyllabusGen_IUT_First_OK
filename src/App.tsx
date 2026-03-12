/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useCallback, useRef } from 'react';
import { useDropzone } from 'react-dropzone';
import { 
  FileText, 
  Upload, 
  Loader2, 
  BookOpen, 
  Clock, 
  GraduationCap, 
  Layers, 
  Send,
  CheckCircle2,
  AlertCircle,
  FileDown,
  FileCode,
  Printer
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import remarkBreaks from 'remark-breaks';
import mammoth from 'mammoth';
import { jsPDF } from 'jspdf';
import html2canvas from 'html2canvas';
import { generateSyllabus, SyllabusParams } from './services/geminiService';

export default function App() {
  const [params, setParams] = useState<SyllabusParams>({
    title: '',
    cmHours: 0,
    tdHours: 0,
    tpHours: 0,
    cursus: 'DUT',
    level: '1ere année',
    parcours: '',
  });

  const [file, setFile] = useState<File | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [result, setResult] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const resultRef = useRef<HTMLDivElement>(null);

  const onDrop = useCallback((acceptedFiles: File[]) => {
    if (acceptedFiles.length > 0) {
      setFile(acceptedFiles[0]);
      setError(null);
    }
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'application/pdf': ['.pdf'],
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document': ['.docx'],
      'text/html': ['.html', '.htm'],
      'text/plain': ['.txt']
    },
    multiple: false
  });

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setParams(prev => ({
      ...prev,
      [name]: name.includes('Hours') ? parseInt(value) || 0 : value
    }));
  };

  const readFileContent = async (file: File): Promise<string> => {
    if (file.type === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document') {
      const arrayBuffer = await file.arrayBuffer();
      const result = await mammoth.extractRawText({ arrayBuffer });
      return result.value;
    } else if (file.type === 'application/pdf') {
      return "Contenu PDF (Le texte sera extrait par le modèle si envoyé en tant que fichier)";
    } else {
      return await file.text();
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) {
      setError("Veuillez joindre un fichier.");
      return;
    }
    if (!params.title || !params.parcours) {
      setError("Veuillez remplir tous les champs obligatoires.");
      return;
    }

    setIsGenerating(true);
    setError(null);
    setResult(null);

    try {
      let content = "";
      if (file.type === 'application/pdf') {
        try {
           content = await file.text();
        } catch (e) {
           content = "Fichier PDF binaire.";
        }
      } else {
        content = await readFileContent(file);
      }
      
      const syllabus = await generateSyllabus(content, file.type, params);
      setResult(syllabus || "Erreur lors de la génération.");
    } catch (err) {
      console.error(err);
      setError("Une erreur est survenue lors de la génération du syllabus. Vérifiez votre clé API.");
    } finally {
      setIsGenerating(false);
    }
  };

  const downloadMarkdown = () => {
    if (!result) return;
    const blob = new Blob([result], { type: 'text/markdown' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Syllabus_${params.title.replace(/\s+/g, '_')}.md`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const downloadPDF = async () => {
    if (!resultRef.current) return;
    
    setIsGenerating(true);
    try {
      const canvas = await html2canvas(resultRef.current, {
        scale: 2,
        useCORS: true,
        logging: false
      });
      
      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF('p', 'mm', 'a4');
      const imgProps = pdf.getImageProperties(imgData);
      const pdfWidth = pdf.internal.pageSize.getWidth();
      const pdfHeight = (imgProps.height * pdfWidth) / imgProps.width;
      
      let heightLeft = pdfHeight;
      let position = 0;
      
      pdf.addImage(imgData, 'PNG', 0, position, pdfWidth, pdfHeight);
      heightLeft -= pdf.internal.pageSize.getHeight();
      
      while (heightLeft >= 0) {
        position = heightLeft - pdfHeight;
        pdf.addPage();
        pdf.addImage(imgData, 'PNG', 0, position, pdfWidth, pdfHeight);
        heightLeft -= pdf.internal.pageSize.getHeight();
      }
      
      pdf.save(`Syllabus_${params.title.replace(/\s+/g, '_')}.pdf`);
    } catch (err) {
      console.error("PDF generation error:", err);
      alert("Erreur lors de la génération du PDF.");
    } finally {
      setIsGenerating(false);
    }
  };

  const downloadWord = () => {
    if (!resultRef.current) return;
    
    const content = resultRef.current.innerHTML;
    const header = "<html xmlns:o='urn:schemas-microsoft-com:office:office' "+
            "xmlns:w='urn:schemas-microsoft-com:office:word' "+
            "xmlns='http://www.w3.org/TR/REC-html40'>"+
            "<head><meta charset='utf-8'><title>Syllabus</title><style>"+
            "body { font-family: 'Arial', sans-serif; line-height: 1.6; }"+
            "h1 { color: #1e40af; } h2 { color: #1e40af; border-bottom: 1px solid #e5e7eb; padding-bottom: 8px; }"+
            "ul { margin-left: 20px; } li { margin-bottom: 5px; }"+
            "</style></head><body>";
    const footer = "</body></html>";
    const sourceHTML = header + content + footer;
    
    const blob = new Blob(['\ufeff', sourceHTML], {
        type: 'application/msword'
    });
    
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Syllabus_${params.title.replace(/\s+/g, '_')}.doc`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="min-h-screen bg-[#F8F9FA] text-[#1A1A1A] font-sans">
      {/* Header */}
      <header className="bg-white border-b border-gray-200 py-6 px-8 sticky top-0 z-10">
        <div className="max-w-7xl mx-auto flex justify-between items-center">
          <div className="flex items-center gap-3">
            <div className="bg-indigo-600 p-2 rounded-lg">
              <BookOpen className="text-white w-6 h-6" />
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-gray-900">
              Syllabus<span className="text-indigo-600">Gen</span> IUT
            </h1>
          </div>
          <div className="text-sm text-gray-500 font-medium bg-gray-100 px-3 py-1 rounded-full">
            Outil d'Ingénierie Pédagogique
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto p-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left Column: Form */}
        <div className="lg:col-span-5 space-y-6">
          <motion.div 
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            className="bg-white rounded-2xl shadow-sm border border-gray-200 p-6"
          >
            <h2 className="text-lg font-semibold mb-6 flex items-center gap-2">
              <Layers className="w-5 h-5 text-indigo-600" />
              Paramètres du Cours
            </h2>

            <form onSubmit={handleSubmit} className="space-y-5">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-gray-500 mb-1.5">
                  Intitulé de la matière *
                </label>
                <input
                  type="text"
                  name="title"
                  required
                  value={params.title}
                  onChange={handleInputChange}
                  placeholder="ex: Algorithmique et Programmation"
                  className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all outline-none"
                />
              </div>

              <div className="grid grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-gray-500 mb-1.5">
                    Heures CM
                  </label>
                  <input
                    type="number"
                    name="cmHours"
                    value={params.cmHours}
                    onChange={handleInputChange}
                    className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-gray-500 mb-1.5">
                    Heures TD
                  </label>
                  <input
                    type="number"
                    name="tdHours"
                    value={params.tdHours}
                    onChange={handleInputChange}
                    className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-gray-500 mb-1.5">
                    Heures TP
                  </label>
                  <input
                    type="number"
                    name="tpHours"
                    value={params.tpHours}
                    onChange={handleInputChange}
                    className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-gray-500 mb-1.5">
                    Cursus
                  </label>
                  <select
                    name="cursus"
                    value={params.cursus}
                    onChange={handleInputChange}
                    className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl outline-none focus:ring-2 focus:ring-indigo-500"
                  >
                    <option>DUT</option>
                    <option>BTS</option>
                    <option>Licence</option>
                    <option>Master</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-gray-500 mb-1.5">
                    Niveau
                  </label>
                  <select
                    name="level"
                    value={params.level}
                    onChange={handleInputChange}
                    className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl outline-none focus:ring-2 focus:ring-indigo-500"
                  >
                    <option>1ere année</option>
                    <option>2eme année</option>
                    <option>3eme année</option>
                    <option>4eme année</option>
                    <option>5eme année</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-gray-500 mb-1.5">
                  Parcours *
                </label>
                <input
                  type="text"
                  name="parcours"
                  required
                  value={params.parcours}
                  onChange={handleInputChange}
                  placeholder="ex: Informatique, Génie Civil..."
                  className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-gray-500 mb-1.5">
                  Document Source (PDF, DOCX, HTML) *
                </label>
                <div 
                  {...getRootProps()} 
                  className={`border-2 border-dashed rounded-2xl p-8 text-center cursor-pointer transition-all ${
                    isDragActive ? 'border-indigo-500 bg-indigo-50' : 'border-gray-200 hover:border-indigo-400 hover:bg-gray-50'
                  }`}
                >
                  <input {...getInputProps()} />
                  <div className="flex flex-col items-center gap-2">
                    {file ? (
                      <>
                        <CheckCircle2 className="w-10 h-10 text-emerald-500" />
                        <span className="text-sm font-medium text-gray-700">{file.name}</span>
                        <span className="text-xs text-gray-400">Cliquez pour changer</span>
                      </>
                    ) : (
                      <>
                        <Upload className="w-10 h-10 text-gray-300" />
                        <p className="text-sm text-gray-600">
                          Glissez-déposez ou <span className="text-indigo-600 font-semibold">parcourez</span>
                        </p>
                        <p className="text-xs text-gray-400">PDF, DOCX, HTML ou TXT</p>
                      </>
                    )}
                  </div>
                </div>
              </div>

              {error && (
                <div className="p-4 bg-red-50 border border-red-100 rounded-xl flex items-start gap-3 text-red-600">
                  <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
                  <p className="text-sm">{error}</p>
                </div>
              )}

              <button
                type="submit"
                disabled={isGenerating}
                className="w-full bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-400 text-white font-semibold py-3.5 rounded-xl shadow-lg shadow-indigo-200 transition-all flex items-center justify-center gap-2"
              >
                {isGenerating ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin" />
                    Génération en cours...
                  </>
                ) : (
                  <>
                    <Send className="w-5 h-5" />
                    Générer le Syllabus
                  </>
                )}
              </button>
            </form>
          </motion.div>
        </div>

        {/* Right Column: Result */}
        <div className="lg:col-span-7">
          <AnimatePresence mode="wait">
            {!result && !isGenerating ? (
              <motion.div 
                key="empty"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="h-full min-h-[600px] bg-white rounded-2xl border border-gray-200 border-dashed flex flex-col items-center justify-center p-12 text-center"
              >
                <div className="bg-gray-50 p-6 rounded-full mb-6">
                  <FileText className="w-12 h-12 text-gray-300" />
                </div>
                <h3 className="text-xl font-bold text-gray-900 mb-2">Prêt à générer</h3>
                <p className="text-gray-500 max-w-sm">
                  Remplissez le formulaire et joignez votre document pour obtenir un syllabus structuré et professionnel.
                </p>
              </motion.div>
            ) : isGenerating ? (
              <motion.div 
                key="loading"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="h-full min-h-[600px] bg-white rounded-2xl border border-gray-200 flex flex-col items-center justify-center p-12 text-center"
              >
                <div className="relative mb-8">
                  <div className="w-24 h-24 border-4 border-indigo-100 border-t-indigo-600 rounded-full animate-spin"></div>
                  <BookOpen className="w-10 h-10 text-indigo-600 absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2" />
                </div>
                <h3 className="text-xl font-bold text-gray-900 mb-2">Analyse du document...</h3>
                <p className="text-gray-500 max-w-sm">
                  L'intelligence artificielle structure votre syllabus selon les contraintes IUT. Cela peut prendre quelques secondes.
                </p>
              </motion.div>
            ) : (
              <motion.div 
                key="result"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden flex flex-col h-full"
              >
                <div className="bg-gray-50 border-b border-gray-200 px-6 py-4 flex flex-wrap justify-between items-center gap-4">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-5 h-5 text-emerald-500" />
                    <span className="font-semibold text-gray-700">Syllabus Généré</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <button 
                      onClick={downloadPDF}
                      className="flex items-center gap-2 text-xs font-semibold text-red-600 hover:text-red-700 bg-white px-3 py-1.5 rounded-lg border border-gray-200 shadow-sm transition-all"
                    >
                      <Printer className="w-3.5 h-3.5" />
                      PDF
                    </button>
                    <button 
                      onClick={downloadWord}
                      className="flex items-center gap-2 text-xs font-semibold text-blue-600 hover:text-blue-700 bg-white px-3 py-1.5 rounded-lg border border-gray-200 shadow-sm transition-all"
                    >
                      <FileCode className="w-3.5 h-3.5" />
                      Word
                    </button>
                    <button 
                      onClick={downloadMarkdown}
                      className="flex items-center gap-2 text-xs font-semibold text-indigo-600 hover:text-indigo-700 bg-white px-3 py-1.5 rounded-lg border border-gray-200 shadow-sm transition-all"
                    >
                      <FileDown className="w-3.5 h-3.5" />
                      Markdown
                    </button>
                  </div>
                </div>
                <div 
                  ref={resultRef}
                  className="p-8 overflow-y-auto max-h-[800px] prose prose-indigo max-w-none prose-headings:font-bold prose-h1:text-3xl prose-h2:text-2xl prose-h2:border-b prose-h2:pb-2 prose-h2:mt-8"
                >
                  <ReactMarkdown remarkPlugins={[remarkGfm, remarkBreaks]}>{result!}</ReactMarkdown>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </main>

      {/* Footer */}
      <footer className="max-w-7xl mx-auto p-8 border-t border-gray-200 mt-12">
        <div className="flex flex-col md:row justify-between items-center gap-4 text-sm text-gray-400">
          <p>© 2026 SyllabusGen IUT - Assistant Pédagogique Intelligent</p>
          <div className="flex items-center gap-6">
            <div className="flex items-center gap-1.5">
              <Clock className="w-4 h-4" />
              <span>Génération Rapide</span>
            </div>
            <div className="flex items-center gap-1.5">
              <GraduationCap className="w-4 h-4" />
              <span>Conforme IUT</span>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
