"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Upload, FileText, ChevronRight, CheckCircle, RefreshCcw, Download, ArrowLeft, Loader2, FileCode, Info, X } from "lucide-react";
import clsx from "clsx";

export default function Home() {
  const [step, setStep] = useState(1);
  const [baseResume, setBaseResume] = useState("");
  const [jobDescription, setJobDescription] = useState("");
  const [targetJobTitle, setTargetJobTitle] = useState("");
  const [targetCompanyName, setTargetCompanyName] = useState("");
  const [userApiKey, setUserApiKey] = useState("");

  const [isLoading, setIsLoading] = useState(false);
  const [errorStatus, setErrorStatus] = useState<string | null>(null);
  const [latexCode, setLatexCode] = useState("");
  const [pdfBase64, setPdfBase64] = useState("");
  const [changelog, setChangelog] = useState("");
  const [showChangelog, setShowChangelog] = useState(false);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        setBaseResume(event.target?.result as string);
      };
      reader.readAsText(file);
    }
  };

  const submitOptimization = async () => {
    setStep(3);
    setIsLoading(true);
    setErrorStatus(null);
    setPdfBase64("");
    setLatexCode("");
    setChangelog("");

    try {
      const response = await fetch("/api/optimize", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          baseResume,
          jobDescription,
          targetJobTitle,
          targetCompanyName,
          userApiKey,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        if (data.latex) {
          setErrorStatus(data.error + " You can still download the raw updated .tex file below to compile locally.");
          setLatexCode(data.latex);
          setChangelog(data.changelog || "");
        } else {
          setErrorStatus(data.error || "An unknown error occurred.");
        }
      } else {
        setPdfBase64(data.pdfBase64);
        setLatexCode(data.latex);
        setChangelog(data.changelog);
      }
    } catch (err: any) {
      setErrorStatus("Network error occurred. The AI might be thinking too hard or there was a timeout.");
    } finally {
      setIsLoading(false);
    }
  };

  const downloadFile = (content: string, filename: string, isBase64 = false) => {
    const link = document.createElement("a");
    if (isBase64) {
      link.href = `data:application/pdf;base64,${content}`;
    } else {
      const blob = new Blob([content], { type: "text/plain" });
      link.href = URL.createObjectURL(blob);
    }
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <main className="h-screen w-screen overflow-hidden bg-[#fafafa] dark:bg-[#0a0a0a] text-gray-900 dark:text-gray-100 font-sans flex flex-col">
      {/* HEADER */}
      <header className="flex-none p-4 md:px-8 border-b border-gray-200 dark:border-gray-800 bg-white/50 dark:bg-black/50 backdrop-blur-md flex items-center justify-between z-10">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-black dark:bg-white text-white dark:text-black rounded-lg shadow-md">
            <RefreshCcw size={20} />
          </div>
          <span className="font-bold text-xl tracking-tight">Tailor.tex</span>
        </div>
        {step === 3 && !isLoading && (
          <div className="flex items-center gap-4">
            <button
              onClick={() => setShowChangelog(true)}
              className="flex items-center px-4 py-2 text-sm font-semibold bg-gray-100 hover:bg-gray-200 dark:bg-[#1a1a1a] dark:hover:bg-[#222] rounded-lg transition-colors border border-gray-200 dark:border-gray-800"
            >
              <Info className="w-4 h-4 mr-2" />
              View AI Changes
            </button>
            <button
              onClick={() => setStep(1)}
              className="text-sm font-medium text-gray-500 hover:text-black dark:hover:text-white transition-colors"
            >
              Start Over
            </button>
          </div>
        )}
      </header>

      {/* BODY */}
      <div className="flex-grow flex flex-col relative overflow-hidden">
        <AnimatePresence mode="wait">
          {(step === 1 || step === 2) && (
            <motion.div
              key="wizard"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.3 }}
              className="flex-grow overflow-hidden p-6 flex flex-col justify-center"
            >
              <div className="max-w-3xl mx-auto w-full py-4">
                <div className="text-center mb-6">
                  <h1 className="text-3xl font-extrabold tracking-tight mb-2">
                    {step === 1 ? "Upload Base Resume" : "Target Job Details"}
                  </h1>
                  <p className="text-gray-500 dark:text-gray-400">
                    {step === 1 
                      ? "Drop your existing LaTeX resume below."
                      : "Paste the JD so Gemini can perfectly tailor your content."}
                  </p>
                </div>

                <div className="bg-white dark:bg-[#111] rounded-3xl p-8 shadow-sm border border-gray-100 dark:border-[#222]">
                  {step === 1 ? (
                    <div className="animate-in fade-in zoom-in-95 duration-300">
                      <label className="flex flex-col items-center justify-center w-full h-40 border-2 border-dashed border-gray-200 dark:border-gray-800 rounded-2xl cursor-pointer bg-gray-50/50 dark:bg-[#161616]/50 hover:bg-gray-50 dark:hover:bg-[#161616] transition-colors relative group mb-4">
                        <div className="flex flex-col items-center justify-center pt-4 pb-4">
                          <Upload className="w-8 h-8 text-gray-400 mb-3 group-hover:text-black dark:group-hover:text-white transition-colors" />
                          <p className="mb-2 text-sm text-gray-600 dark:text-gray-400">
                            <span className="font-semibold text-black dark:text-white">Click to upload</span> or drag and drop
                          </p>
                          <p className="text-xs text-gray-400">.tex files only</p>
                        </div>
                        <input type="file" accept=".tex" className="hidden" onChange={handleFileUpload} />
                      </label>
                      
                      <div className="flex items-center mb-4">
                        <div className="flex-grow h-px bg-gray-100 dark:bg-gray-800/50"></div>
                        <span className="px-4 text-xs text-gray-400 font-medium uppercase tracking-wider">Or paste directly</span>
                        <div className="flex-grow h-px bg-gray-100 dark:bg-gray-800/50"></div>
                      </div>

                      <textarea
                        value={baseResume}
                        onChange={(e) => setBaseResume(e.target.value)}
                        className="w-full text-sm font-mono p-4 rounded-xl border border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-[#161616] focus:ring-2 focus:ring-black dark:focus:ring-white outline-none transition-all h-48 resize-none"
                        placeholder="\\documentclass{article}&#10;\\begin{document}&#10;...&#10;\\end{document}"
                      />

                      <div className="mt-8 flex flex-col md:flex-row items-center justify-between gap-4">
                        <div className="w-full md:w-1/2">
                          <input
                            type="password"
                            value={userApiKey}
                            onChange={(e) => setUserApiKey(e.target.value)}
                            placeholder="Gemini API Key (Required)"
                            className="w-full text-sm p-3 rounded-xl border border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-[#161616] focus:ring-2 focus:ring-black dark:focus:ring-white outline-none transition-all"
                          />
                        </div>
                        <button
                          onClick={() => setStep(2)}
                          disabled={!baseResume.trim() || !userApiKey.trim()}
                          className="flex items-center px-6 py-3 bg-black dark:bg-white text-white dark:text-black rounded-xl font-medium shadow-sm hover:scale-[1.02] active:scale-[0.98] disabled:opacity-50 disabled:pointer-events-none transition-all"
                        >
                          Next: Job Description
                          <ChevronRight className="ml-2 w-5 h-5" />
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="animate-in fade-in slide-in-from-right-4 duration-300">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
                        <div>
                          <label className="block text-sm font-medium mb-2 text-gray-700 dark:text-gray-300">Job Title (Optional)</label>
                          <input
                            type="text"
                            value={targetJobTitle}
                            onChange={(e) => setTargetJobTitle(e.target.value)}
                            placeholder="e.g. Frontend Engineer"
                            className="w-full p-3 rounded-xl border border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-[#161616] focus:ring-2 focus:ring-black dark:focus:ring-white outline-none transition-all"
                          />
                        </div>
                        <div>
                          <label className="block text-sm font-medium mb-2 text-gray-700 dark:text-gray-300">Company (Optional)</label>
                          <input
                            type="text"
                            value={targetCompanyName}
                            onChange={(e) => setTargetCompanyName(e.target.value)}
                            placeholder="e.g. Acme Corp"
                            className="w-full p-3 rounded-xl border border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-[#161616] focus:ring-2 focus:ring-black dark:focus:ring-white outline-none transition-all"
                          />
                        </div>
                      </div>
                      <div className="mb-8">
                        <label className="block text-sm font-medium mb-2 text-gray-700 dark:text-gray-300">Job Description</label>
                        <textarea
                          value={jobDescription}
                          onChange={(e) => setJobDescription(e.target.value)}
                          className="w-full p-4 rounded-xl border border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-[#161616] focus:ring-2 focus:ring-black dark:focus:ring-white outline-none transition-all h-48 resize-none"
                          placeholder="Paste the JD here..."
                          maxLength={15000}
                        />
                      </div>
                      <div className="flex justify-between items-center">
                        <button
                          onClick={() => setStep(1)}
                          className="flex items-center px-4 py-3 text-gray-500 hover:text-black dark:hover:text-white transition-colors font-medium"
                        >
                          <ArrowLeft className="mr-2 w-5 h-5" />
                          Back
                        </button>
                        <button
                          onClick={submitOptimization}
                          disabled={!jobDescription.trim()}
                          className="flex items-center px-8 py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold shadow-lg shadow-blue-500/25 disabled:opacity-50 disabled:pointer-events-none transition-all hover:-translate-y-0.5"
                        >
                          <CheckCircle className="mr-2 w-5 h-5" />
                          Optimize Resume
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </motion.div>
          )}

          {step === 3 && (
            <motion.div
              key="step3"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="flex-grow flex flex-col h-full overflow-hidden"
            >
              {isLoading ? (
                <div className="flex flex-col items-center justify-center flex-grow">
                  <div className="relative mb-8">
                    <div className="absolute inset-0 bg-blue-500 blur-2xl opacity-20 dark:opacity-40 animate-pulse rounded-full"></div>
                    <Loader2 className="w-16 h-16 text-blue-600 animate-spin relative z-10" />
                  </div>
                  <h2 className="text-3xl font-bold mb-3">Crafting your resume...</h2>
                  <p className="text-gray-500 max-w-sm text-center">
                    Gemini is rewriting your experience bullets. Hang tight, this usually takes 10-20 seconds.
                  </p>
                </div>
              ) : (
                <div className="flex flex-col lg:flex-row h-full w-full overflow-hidden">
                  
                  {/* Left Pane: LaTeX Editor */}
                  <div className="h-1/2 lg:h-full lg:w-1/2 flex flex-col border-b lg:border-b-0 lg:border-r border-gray-200 dark:border-gray-800 bg-[#f8f9fa] dark:bg-[#0d0d0d]">
                    <div className="flex-none p-3 border-b border-gray-200 dark:border-gray-800 bg-white dark:bg-[#111] flex items-center justify-between">
                      <div className="flex items-center text-sm font-semibold text-gray-700 dark:text-gray-300">
                        <FileCode className="w-4 h-4 mr-2" /> 
                        LaTeX Source
                      </div>
                      <button
                        onClick={() => downloadFile(latexCode, "Tailored_Resume.tex", false)}
                        className="px-3 py-1.5 text-xs font-semibold bg-gray-100 hover:bg-gray-200 dark:bg-[#222] dark:hover:bg-[#333] rounded-md transition-colors flex items-center"
                      >
                        <Download className="w-3.5 h-3.5 mr-1" /> .tex
                      </button>
                    </div>
                    <div className="flex-grow overflow-hidden relative">
                      <textarea
                        readOnly
                        value={latexCode}
                        className="absolute inset-0 w-full h-full p-4 font-mono text-sm leading-relaxed bg-transparent text-gray-800 dark:text-gray-300 outline-none resize-none"
                      />
                    </div>
                  </div>

                  {/* Right Pane: PDF Preview */}
                  <div className="h-1/2 lg:h-full lg:w-1/2 flex flex-col bg-gray-100 dark:bg-[#161616] relative">
                    <div className="flex-none p-3 border-b border-gray-200 dark:border-gray-800 bg-white dark:bg-[#111] flex items-center justify-between">
                      <div className="flex items-center text-sm font-semibold text-gray-700 dark:text-gray-300">
                        <FileText className="w-4 h-4 mr-2" /> 
                        PDF Output
                      </div>
                      {pdfBase64 && (
                        <button
                          onClick={() => downloadFile(pdfBase64, "Tailored_Resume.pdf", true)}
                          className="px-4 py-1.5 text-xs font-bold bg-blue-600 hover:bg-blue-700 text-white rounded-md transition-colors flex items-center shadow-sm"
                        >
                          <Download className="w-3.5 h-3.5 mr-1.5" /> Download PDF
                        </button>
                      )}
                    </div>
                    <div className="flex-grow relative overflow-hidden">
                      {errorStatus && !pdfBase64 && (
                        <div className="absolute inset-x-4 top-4 z-10 p-4 rounded-xl bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-900/50 text-red-700 dark:text-red-400 shadow-lg backdrop-blur-md">
                          <p className="font-bold flex items-center mb-1">
                            Compilation Failed
                          </p>
                          <p className="text-sm">{errorStatus}</p>
                        </div>
                      )}

                      {pdfBase64 ? (
                        <iframe
                          src={`data:application/pdf;base64,${pdfBase64}`}
                          className="w-full h-full border-0 bg-gray-300 dark:bg-[#222]"
                        />
                      ) : (
                        <div className="flex flex-col items-center justify-center h-full text-gray-400">
                          <FileText className="w-16 h-16 mb-4 opacity-20" />
                          <p className="text-sm font-medium">No PDF preview available</p>
                        </div>
                      )}
                    </div>
                  </div>

                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* CHANGELOG MODAL */}
      <AnimatePresence>
        {showChangelog && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm"
            onClick={() => setShowChangelog(false)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-2xl max-h-[85vh] flex flex-col bg-white dark:bg-[#111] rounded-2xl shadow-2xl border border-gray-200 dark:border-gray-800 overflow-hidden"
            >
              <div className="flex-none p-5 border-b border-gray-200 dark:border-gray-800 flex justify-between items-center bg-gray-50 dark:bg-[#161616]">
                <h3 className="font-bold text-lg flex items-center">
                  <Info className="w-5 h-5 mr-2 text-blue-500" />
                  AI Changelog
                </h3>
                <button
                  onClick={() => setShowChangelog(false)}
                  className="p-1 rounded-md text-gray-500 hover:text-black dark:hover:text-white hover:bg-gray-200 dark:hover:bg-gray-800 transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="flex-grow p-6 overflow-y-auto">
                <div className="prose dark:prose-invert max-w-none text-sm leading-relaxed">
                  <p className="whitespace-pre-wrap text-gray-700 dark:text-gray-300">
                    {changelog || "No changelog provided."}
                  </p>
                </div>
              </div>
              <div className="flex-none p-4 border-t border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-[#161616] text-right">
                <button
                  onClick={() => setShowChangelog(false)}
                  className="px-5 py-2 font-medium bg-black dark:bg-white text-white dark:text-black rounded-lg hover:opacity-80 transition-opacity"
                >
                  Close
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </main>
  );
}
