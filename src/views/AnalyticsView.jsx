import React, { useEffect, useState } from "react";
import { getResponsesForForm, getInsightForForm, saveInsightForForm, seedDemoResponsesForForm, publishForm, closeForm, deleteForm } from "../lib/db.js";
import { ImportModal } from "../components/ImportModal.jsx";
import { 
  Sparkles, 
  ArrowLeft, 
  Users, 
  Loader2, 
  FileSpreadsheet,
  Lock,
  Globe,
  Trash2,
  Upload
} from "lucide-react";

export const AnalyticsView = ({ form, onNavigate }) => {
  const [responses, setResponses] = useState([]);
  const [insight, setInsight] = useState(null);
  const [formStatus, setFormStatus] = useState(form?.status || "published");
  const [updatingStatus, setUpdatingStatus] = useState(false);
  const [loadingResponses, setLoadingResponses] = useState(true);
  const [generatingAi, setGeneratingAi] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [aiError, setAiError] = useState(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [isImportOpen, setIsImportOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const loadData = async () => {
    if (!form) return;
    setLoadingResponses(true);
    try {
      const resps = await getResponsesForForm(form.id);
      setResponses(resps);

      const cachedInsight = await getInsightForForm(form.id);
      if (cachedInsight) setInsight(cachedInsight);
    } catch (err) {
      console.error("Analytics load error:", err);
    } finally {
      setLoadingResponses(false);
    }
  };

  const handleDeleteForm = async () => {
    const confirmDelete = window.confirm(
      `Are you sure you want to permanently delete "${form.eventName}"?\n\nThis will remove the form and all ${responses.length} responses.`
    );
    if (!confirmDelete) return;

    setIsDeleting(true);
    try {
      await deleteForm(form.id);
      onNavigate("dashboard");
    } catch (e) {
      console.error("Delete form error:", e);
      alert("Failed to delete form.");
      setIsDeleting(false);
    }
  };

  const handleToggleFormStatus = async () => {
    setUpdatingStatus(true);
    try {
      if (formStatus === "closed") {
        await publishForm(form.id);
        setFormStatus("published");
      } else {
        await closeForm(form.id);
        setFormStatus("closed");
      }
    } catch (e) {
      console.error("Error toggling status in analytics:", e);
    } finally {
      setUpdatingStatus(false);
    }
  };

  const handleSeedDemo = async () => {
    setSeeding(true);
    try {
      await seedDemoResponsesForForm(form);
      const resps = await getResponsesForForm(form.id);
      setResponses(resps);
    } catch (e) {
      console.error("Seed error in analytics:", e);
    } finally {
      setSeeding(false);
    }
  };

  useEffect(() => {
    async function loadData() {
      setLoadingResponses(true);
      try {
        const resps = await getResponsesForForm(form.id);
        setResponses(resps);

        const cachedInsight = await getInsightForForm(form.id);
        if (cachedInsight) setInsight(cachedInsight);
      } catch (err) {
        console.error("Analytics load error:", err);
      } finally {
        setLoadingResponses(false);
      }
    }

    if (form) loadData();
  }, [form]);

  const handleGenerateInsight = async () => {
    if (responses.length === 0) {
      alert("At least 1 response is required before generating AI Insights.");
      return;
    }

    setGeneratingAi(true);
    setAiError(null);

    try {
      const res = await fetch("/api/summarize-responses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          form,
          responses
        })
      });

      if (!res.ok) {
        throw new Error(`Server returned status ${res.status}`);
      }

      const data = await res.json();
      if (data.insights) {
        const saved = await saveInsightForForm(data.insights);
        setInsight(saved);
      }
    } catch (err) {
      console.error("AI Summarize error:", err);
      setAiError("Failed to summarize responses using Gemini. Please try again.");
    } finally {
      setGeneratingAi(false);
    }
  };

  const handleExportCsv = () => {
    if (responses.length === 0) return;

    const headers = ["Respondent Name", "Respondent Email", "Submitted At", "Response ID", ...form.questions.map(q => `"${q.label.replace(/"/g, '""')}"`)];

    const rows = responses.map(r => {
      const answersMap = {};
      r.answers.forEach(a => {
        answersMap[a.questionId] = Array.isArray(a.value) ? a.value.join("; ") : String(a.value);
      });

      const questionColumns = form.questions.map(q => {
        const val = answersMap[q.id] || "";
        return `"${val.replace(/"/g, '""')}"`;
      });

      const nameCol = `"${(r.respondentName || "Anonymous").replace(/"/g, '""')}"`;
      const emailCol = `"${(r.respondentEmail || "N/A").replace(/"/g, '""')}"`;

      return [nameCol, emailCol, r.submittedAt, r.id, ...questionColumns].join(",");
    });

    const csvContent = [headers.join(","), ...rows].join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `FeedbackForge_${form.eventName.replace(/[^a-zA-Z0-9]/g, "_")}_Responses_Database.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const computeRatingStats = (questionId) => {
    const scores = responses
      .map(r => r.answers.find(a => a.questionId === questionId)?.value)
      .filter(v => typeof v === "number" || (typeof v === "string" && !isNaN(Number(v))))
      .map(v => Number(v));

    if (scores.length === 0) return { avg: "0.0", counts: [0, 0, 0, 0, 0] };

    const sum = scores.reduce((a, b) => a + b, 0);
    const avg = (sum / scores.length).toFixed(1);

    const counts = [1, 2, 3, 4, 5].map(star => scores.filter(s => s === star).length);
    return { avg, counts };
  };

  const computeNpsStats = (questionId) => {
    const scores = responses
      .map(r => r.answers.find(a => a.questionId === questionId)?.value)
      .filter(v => typeof v === "number" || (typeof v === "string" && !isNaN(Number(v))))
      .map(v => Number(v));

    if (scores.length === 0) return { score: 0, promoters: 0, passives: 0, detractors: 0 };

    const promoters = scores.filter(s => s >= 9).length;
    const passives = scores.filter(s => s === 7 || s === 8).length;
    const detractors = scores.filter(s => s <= 6).length;

    const npsScore = Math.round(((promoters - detractors) / scores.length) * 100);
    return { score: npsScore, promoters, passives, detractors, total: scores.length };
  };

  const computeMcqStats = (questionId, options = []) => {
    const allAnswers = responses
      .map(r => r.answers.find(a => a.questionId === questionId)?.value)
      .filter(Boolean);

    const counts = {};
    options.forEach(opt => { counts[opt] = 0; });

    allAnswers.forEach(ans => {
      if (counts[ans] !== undefined) counts[ans]++;
      else counts[ans] = (counts[ans] || 0) + 1;
    });

    return counts;
  };

  const getSentimentBadge = (sentiment) => {
    switch (sentiment) {
      case "overwhelmingly_positive":
        return <span className="bg-emerald-200 text-emerald-950 font-black px-3 py-1 text-xs border border-[#1A1A1A] uppercase">Overwhelmingly Positive</span>;
      case "mostly_positive":
        return <span className="bg-emerald-100 text-emerald-900 font-black px-3 py-1 text-xs border border-[#1A1A1A] uppercase">Mostly Positive</span>;
      case "neutral":
        return <span className="bg-amber-100 text-amber-950 font-black px-3 py-1 text-xs border border-[#1A1A1A] uppercase">Neutral / Balanced</span>;
      case "mixed":
        return <span className="bg-orange-100 text-orange-950 font-black px-3 py-1 text-xs border border-[#1A1A1A] uppercase">Mixed Feedback</span>;
      default:
        return <span className="bg-stone-200 text-stone-900 font-black px-3 py-1 text-xs border border-[#1A1A1A] uppercase">Constructive Feedback</span>;
    }
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-[#F4F1EE] p-4 sm:p-8 md:p-12">
      <div className="max-w-6xl mx-auto space-y-10">
        
        {/* Import Modal */}
        <ImportModal
          isOpen={isImportOpen}
          onClose={() => setIsImportOpen(false)}
          targetForm={form}
          onImportSuccess={() => loadData()}
        />

        <div className="bg-white border border-[#1A1A1A] p-6 sm:p-8 shadow-[6px_6px_0px_0px_#1A1A1A] flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <span className="text-[10px] font-black uppercase tracking-widest bg-[#E03E1A] text-white px-2 py-0.5">
                Analytics & AI Insights
              </span>
              <span className="text-[10px] font-mono text-[#1A1A1A]/60">
                FORM ID: {form.id.substring(0, 10)}
              </span>
            </div>
            <h1 className="text-3xl sm:text-4xl font-serif italic text-[#1A1A1A]">
              {form.eventName}
            </h1>
            <p className="text-xs font-bold uppercase tracking-wider text-[#1A1A1A]/70 mt-1">
              {responses.length} Total Submissions Recorded • {form.questions.length} Questions Analyzed
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              onClick={() => setIsImportOpen(true)}
              className="border border-[#1A1A1A] bg-emerald-50 text-emerald-900 hover:bg-emerald-600 hover:text-white px-4 py-2.5 text-xs font-black uppercase tracking-widest transition-colors flex items-center gap-1.5 cursor-pointer"
            >
              <Upload className="w-4 h-4 text-emerald-700 hover:text-white" />
              <span>Import Data / Link</span>
            </button>

            <button
              onClick={handleToggleFormStatus}
              disabled={updatingStatus}
              className={`border border-[#1A1A1A] px-4 py-2.5 text-xs font-black uppercase tracking-widest transition-colors flex items-center gap-1.5 cursor-pointer ${
                formStatus === "closed"
                  ? "bg-emerald-600 text-white hover:bg-emerald-700"
                  : "bg-[#E03E1A] text-white hover:bg-red-700"
              }`}
            >
              {updatingStatus ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : formStatus === "closed" ? (
                <>
                  <Globe className="w-4 h-4" />
                  <span>Reopen Form</span>
                </>
              ) : (
                <>
                  <Lock className="w-4 h-4" />
                  <span>Stop Responses</span>
                </>
              )}
            </button>

            <button
              onClick={() => onNavigate("dashboard")}
              className="border border-[#1A1A1A] bg-white px-4 py-2.5 text-xs font-black uppercase tracking-widest hover:bg-[#F4F1EE] transition-colors flex items-center gap-1.5 cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Dashboard</span>
            </button>

            <button
              onClick={handleDeleteForm}
              disabled={isDeleting}
              className="border border-red-800 bg-red-50 text-red-900 hover:bg-red-800 hover:text-white px-4 py-2.5 text-xs font-black uppercase tracking-widest transition-colors flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <Trash2 className="w-4 h-4 text-red-700" />
              <span>{isDeleting ? "Deleting..." : "Delete Form"}</span>
            </button>

            <button
              onClick={handleExportCsv}
              disabled={responses.length === 0}
              className="border border-[#1A1A1A] bg-white px-4 py-2.5 text-xs font-black uppercase tracking-widest hover:bg-[#1A1A1A] hover:text-white transition-colors flex items-center gap-1.5 disabled:opacity-30 cursor-pointer"
            >
              <FileSpreadsheet className="w-4 h-4 text-[#E03E1A]" />
              <span>Export CSV</span>
            </button>

            <button
              onClick={handleGenerateInsight}
              disabled={generatingAi || responses.length === 0}
              className="bg-[#E03E1A] text-white px-5 py-2.5 text-xs font-black uppercase tracking-widest hover:bg-[#1A1A1A] transition-all flex items-center gap-2 shadow-[2px_2px_0px_0px_#1A1A1A] disabled:opacity-50 cursor-pointer"
            >
              {generatingAi ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin text-white" />
                  <span>Gemini Synthesizing...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  <span>Generate AI Insights</span>
                </>
              )}
            </button>
          </div>
        </div>

        {insight && (
          <div className="bg-white border-2 border-[#1A1A1A] p-6 sm:p-10 shadow-[8px_8px_0px_0px_#1A1A1A] relative space-y-6">
            <div className="absolute -top-3.5 left-6 bg-[#1A1A1A] text-white text-[10px] font-black uppercase tracking-widest px-3 py-1 border border-[#1A1A1A] flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-[#E03E1A]" />
              <span>Gemini AI Insights & Executive Summary</span>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#1A1A1A] pb-4 pt-2">
              <div>
                <span className="text-[10px] font-black uppercase tracking-widest text-[#1A1A1A]/50 block">Overall Sentiment</span>
                <div className="mt-1">{getSentimentBadge(insight.sentiment)}</div>
              </div>

              <div className="text-left sm:text-right text-[10px] font-mono text-[#1A1A1A]/60">
                Generated: {new Date(insight.generatedAt).toLocaleString()}
              </div>
            </div>

            <div>
              <h3 className="text-xs font-black uppercase tracking-widest text-[#1A1A1A]/60 mb-2">
                Executive Synthesis
              </h3>
              <p className="font-serif italic text-lg leading-relaxed text-[#1A1A1A] bg-[#F4F1EE] p-5 border border-[#1A1A1A]">
                "{insight.summary}"
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              
              <div className="space-y-3">
                <h4 className="text-xs font-black uppercase tracking-widest text-[#E03E1A] border-b border-[#E5E5E5] pb-1">
                  Key Participant Themes
                </h4>
                <div className="space-y-3">
                  {insight.keyThemes.map((kt, idx) => (
                    <div key={idx} className="bg-[#F4F1EE] border border-[#1A1A1A] p-3.5 space-y-1.5">
                      <div className="flex justify-between items-center text-xs font-bold uppercase">
                        <span>{kt.theme}</span>
                        <span className="font-mono text-[#E03E1A]">{kt.percentage}%</span>
                      </div>
                      <div className="w-full h-1.5 bg-white border border-[#1A1A1A]">
                        <div 
                          className="h-full bg-[#E03E1A]" 
                          style={{ width: `${Math.min(100, Math.max(5, kt.percentage))}%` }} 
                        />
                      </div>
                      <p className="text-[11px] text-[#1A1A1A]/70 italic">{kt.detail}</p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="space-y-3">
                <h4 className="text-xs font-black uppercase tracking-widest text-[#1A1A1A] border-b border-[#E5E5E5] pb-1">
                  Actionable Recommendations
                </h4>
                <div className="space-y-2">
                  {insight.actionableTakeaways.map((rec, idx) => (
                    <div key={idx} className="bg-[#F4F1EE] border border-[#1A1A1A] p-3 text-xs font-medium flex items-start gap-2.5">
                      <span className="font-mono font-bold text-[#E03E1A] shrink-0">0{idx + 1}.</span>
                      <span className="leading-relaxed text-[#1A1A1A]">{rec}</span>
                    </div>
                  ))}
                </div>
              </div>

            </div>
          </div>
        )}

        <div className="space-y-6">
          <h2 className="text-xs font-black uppercase tracking-widest text-[#1A1A1A] border-b border-[#1A1A1A] pb-2">
            Detailed Question Analytics ({form.questions.length})
          </h2>

          {responses.length === 0 ? (
            <div className="bg-white border border-[#1A1A1A] p-12 text-center shadow-[4px_4px_0px_0px_#1A1A1A] space-y-4">
              <Users className="w-8 h-8 text-[#1A1A1A]/40 mx-auto" />
              <h3 className="text-2xl font-serif italic text-[#1A1A1A]">No Submissions Recorded Yet</h3>
              <p className="text-xs text-[#1A1A1A]/70 uppercase tracking-wider max-w-sm mx-auto">
                Share your form's public link or QR code to begin collecting attendee responses, or seed sample responses for your demo.
              </p>
              <div>
                <button
                  onClick={handleSeedDemo}
                  disabled={seeding}
                  className="bg-[#1A1A1A] hover:bg-[#E03E1A] text-white px-6 py-3 text-xs font-black uppercase tracking-widest transition-colors inline-flex items-center gap-2 shadow-[3px_3px_0px_0px_#E03E1A] cursor-pointer"
                >
                  {seeding ? <Loader2 className="w-4 h-4 animate-spin text-white" /> : <Sparkles className="w-4 h-4 text-[#E03E1A]" />}
                  <span>{seeding ? "Seeding Demo Responses..." : "Seed Demo Responses Now"}</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-6">
              {form.questions.map((q, idx) => {
                return (
                  <div key={q.id} className="bg-white border border-[#1A1A1A] p-6 sm:p-8 shadow-[4px_4px_0px_0px_#1A1A1A]">
                    
                    <div className="flex items-start justify-between gap-4 border-b border-[#E5E5E5] pb-4 mb-6">
                      <div>
                        <span className="text-[10px] font-black uppercase tracking-widest bg-[#1A1A1A] text-white px-2 py-0.5 mb-2 inline-block">
                          Q0{idx + 1} • {q.type.toUpperCase().replace("_", " ")}
                        </span>
                        <h3 className="font-serif text-2xl font-bold text-[#1A1A1A]">{q.label}</h3>
                      </div>
                    </div>

                    {q.type === "rating" && (() => {
                      const { avg, counts } = computeRatingStats(q.id);
                      const totalCount = responses.length;
                      return (
                        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
                          <div className="md:col-span-4 bg-[#F4F1EE] border border-[#1A1A1A] p-6 text-center shadow-[2px_2px_0px_0px_#1A1A1A]">
                            <span className="text-[10px] font-black uppercase tracking-widest text-[#1A1A1A]/50 block">Average Rating</span>
                            <div className="text-4xl font-serif font-bold text-[#E03E1A] my-1">★ {avg}</div>
                            <span className="text-[10px] font-mono text-[#1A1A1A]/60">out of 5.0 stars</span>
                          </div>

                          <div className="md:col-span-8 space-y-2">
                            {[5, 4, 3, 2, 1].map(star => {
                              const count = counts[star - 1];
                              const pct = totalCount > 0 ? Math.round((count / totalCount) * 100) : 0;
                              return (
                                <div key={star} className="flex items-center gap-3 text-xs font-bold">
                                  <span className="w-12 text-right font-mono text-[11px]">{star} Star</span>
                                  <div className="flex-1 h-4 bg-[#F4F1EE] border border-[#1A1A1A] overflow-hidden">
                                    <div className="h-full bg-[#1A1A1A]" style={{ width: `${pct}%` }} />
                                  </div>
                                  <span className="w-12 text-right font-mono text-[11px] text-[#E03E1A]">{pct}% ({count})</span>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      );
                    })()}

                    {q.type === "nps" && (() => {
                      const { score, promoters, passives, detractors, total } = computeNpsStats(q.id);
                      return (
                        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
                          <div className="md:col-span-4 bg-[#1A1A1A] text-white border border-[#1A1A1A] p-6 text-center shadow-[2px_2px_0px_0px_#E03E1A]">
                            <span className="text-[10px] font-black uppercase tracking-widest opacity-60 block">Net Promoter Score</span>
                            <div className="text-5xl font-serif font-bold text-[#E03E1A] my-1">{score}</div>
                            <span className="text-[10px] font-mono opacity-60">Scale: -100 to +100</span>
                          </div>

                          <div className="md:col-span-8 grid grid-cols-3 gap-3">
                            <div className="bg-emerald-50 border border-emerald-800 p-4 text-center">
                              <span className="text-[10px] font-black uppercase text-emerald-900 block">Promoters (9-10)</span>
                              <div className="text-2xl font-serif font-bold text-emerald-950 mt-1">{promoters}</div>
                              <span className="text-[10px] font-mono opacity-70">{total > 0 ? Math.round((promoters / total) * 100) : 0}%</span>
                            </div>

                            <div className="bg-amber-50 border border-amber-800 p-4 text-center">
                              <span className="text-[10px] font-black uppercase text-amber-900 block">Passives (7-8)</span>
                              <div className="text-2xl font-serif font-bold text-amber-950 mt-1">{passives}</div>
                              <span className="text-[10px] font-mono opacity-70">{total > 0 ? Math.round((passives / total) * 100) : 0}%</span>
                            </div>

                            <div className="bg-red-50 border border-red-800 p-4 text-center">
                              <span className="text-[10px] font-black uppercase text-red-900 block">Detractors (0-6)</span>
                              <div className="text-2xl font-serif font-bold text-red-950 mt-1">{detractors}</div>
                              <span className="text-[10px] font-mono opacity-70">{total > 0 ? Math.round((detractors / total) * 100) : 0}%</span>
                            </div>
                          </div>
                        </div>
                      );
                    })()}

                    {q.type === "multiple_choice" && (() => {
                      const mcqCounts = computeMcqStats(q.id, q.options);
                      const totalMcq = responses.length;
                      return (
                        <div className="space-y-3">
                          {Object.entries(mcqCounts).map(([opt, count]) => {
                            const pct = totalMcq > 0 ? Math.round((count / totalMcq) * 100) : 0;
                            return (
                              <div key={opt} className="bg-[#F4F1EE] border border-[#1A1A1A] p-3.5 space-y-1">
                                <div className="flex justify-between items-center text-xs font-bold uppercase">
                                  <span>{opt}</span>
                                  <span className="font-mono text-[#E03E1A]">{count} votes ({pct}%)</span>
                                </div>
                                <div className="w-full h-2 bg-white border border-[#1A1A1A]">
                                  <div className="h-full bg-[#1A1A1A]" style={{ width: `${pct}%` }} />
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      );
                    })()}

                    {(q.type === "short_text" || q.type === "long_text") && (() => {
                      const textAnswers = responses
                        .map(r => r.answers.find(a => a.questionId === q.id)?.value)
                        .filter(Boolean);

                      return (
                        <div className="space-y-3">
                          <span className="text-[10px] font-black uppercase tracking-widest text-[#1A1A1A]/60 block">
                            Recorded Text Comments ({textAnswers.length})
                          </span>

                          {textAnswers.length === 0 ? (
                            <p className="text-xs italic text-[#1A1A1A]/50">No open text comments entered yet.</p>
                          ) : (
                            <div className="space-y-2 max-h-60 overflow-y-auto pr-2">
                              {textAnswers.map((txt, txtIdx) => (
                                <div key={txtIdx} className="bg-[#F4F1EE] border border-[#1A1A1A] p-3 text-xs leading-relaxed font-serif italic text-[#1A1A1A]">
                                  "{txt}"
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      );
                    })()}

                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* RESPONDENT SUBMISSIONS DATABASE TABLE */}
        <div className="bg-white border border-[#1A1A1A] p-6 sm:p-8 shadow-[6px_6px_0px_0px_#1A1A1A] space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#1A1A1A]">
            <div>
              <div className="flex items-center gap-2">
                <span className="bg-[#1A1A1A] text-white text-[10px] font-black uppercase tracking-widest px-2 py-0.5">
                  Database Table
                </span>
                <span className="bg-emerald-100 text-emerald-900 border border-emerald-800 text-[10px] font-bold px-2 py-0.5">
                  ● Unique Email Enforcement Active
                </span>
              </div>
              <h3 className="font-serif text-2xl font-bold text-[#1A1A1A] mt-2">
                Individual Response Records ({responses.length})
              </h3>
              <p className="text-xs text-[#1A1A1A]/70 italic mt-0.5">
                Every response is indexed by respondent name and email to avoid duplicate entries.
              </p>
            </div>

            <div className="flex items-center gap-2 w-full sm:w-auto">
              <input
                type="text"
                placeholder="Search by name or email..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full sm:w-64 bg-[#F4F1EE] border border-[#1A1A1A] px-3 py-2 text-xs font-medium focus:outline-none focus:bg-white transition-colors"
              />
            </div>
          </div>

          {(() => {
            const filtered = responses.filter(r => {
              if (!searchTerm) return true;
              const term = searchTerm.toLowerCase();
              const nameMatch = r.respondentName && r.respondentName.toLowerCase().includes(term);
              const emailMatch = r.respondentEmail && r.respondentEmail.toLowerCase().includes(term);
              return nameMatch || emailMatch;
            });

            if (filtered.length === 0) {
              return (
                <div className="p-8 text-center bg-[#F4F1EE] border border-dashed border-[#1A1A1A]/40 space-y-2">
                  <p className="text-xs font-bold text-[#1A1A1A] uppercase tracking-wider">No matching respondent records found</p>
                  <p className="text-xs text-[#1A1A1A]/60 italic">Try clearing or adjusting your search term.</p>
                </div>
              );
            }

            return (
              <div className="space-y-4">
                {filtered.map((resp, respIdx) => (
                  <div
                    key={resp.id || respIdx}
                    className="border border-[#1A1A1A] bg-[#F4F1EE]/50 hover:bg-white p-5 transition-colors shadow-[3px_3px_0px_0px_#1A1A1A] space-y-4"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-[#1A1A1A]/20">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 bg-[#1A1A1A] text-white flex items-center justify-center font-serif font-bold text-base shrink-0">
                          {(resp.respondentName || "R").charAt(0).toUpperCase()}
                        </div>
                        <div>
                          <h4 className="font-serif text-lg font-bold text-[#1A1A1A] leading-tight">
                            {resp.respondentName || "Anonymous Respondent"}
                          </h4>
                          <div className="flex items-center gap-2 mt-0.5">
                            <span className="text-xs font-mono text-[#E03E1A] font-semibold">
                              {resp.respondentEmail || "No Email Provided"}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="text-left sm:text-right text-[10px] font-mono text-[#1A1A1A]/60">
                        <div>Submitted: {new Date(resp.submittedAt).toLocaleString()}</div>
                        <div className="text-emerald-700 font-bold mt-0.5">Verified Unique Entry</div>
                      </div>
                    </div>

                    <div className="space-y-3 pt-1">
                      <span className="text-[10px] font-black uppercase tracking-widest text-[#1A1A1A]/60 block">
                        Recorded Answers ({resp.answers ? resp.answers.length : 0})
                      </span>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        {resp.answers && resp.answers.map((ans, ansIdx) => {
                          const questionObj = form.questions.find(q => q.id === ans.questionId);
                          const qLabel = questionObj ? questionObj.label : `Question ${ansIdx + 1}`;
                          const displayVal = Array.isArray(ans.value) ? ans.value.join(", ") : String(ans.value);

                          return (
                            <div key={ansIdx} className="bg-white border border-[#1A1A1A] p-3 text-xs space-y-1">
                              <p className="font-bold text-[#1A1A1A]/80 text-[11px] leading-tight">
                                {qLabel}
                              </p>
                              <p className="font-serif italic text-[#E03E1A] font-bold text-sm">
                                {displayVal || "No answer provided"}
                              </p>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            );
          })()}
        </div>

      </div>
    </div>
  );
};
