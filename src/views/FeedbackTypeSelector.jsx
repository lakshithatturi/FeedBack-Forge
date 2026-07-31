import React, { useState } from "react";
import { saveForm } from "../lib/db.js";
import { Sparkles, Zap, LayoutList, Star, MessageSquareQuote, ArrowRight, Loader2 } from "lucide-react";

export const FeedbackTypeSelector = ({ event, onFormGenerated, onBack }) => {
  const [selectedType, setSelectedType] = useState("structured");
  const [targetCount, setTargetCount] = useState(5);
  const [customCountInput, setCustomCountInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const handleGenerate = async () => {
    setLoading(true);
    setError(null);

    const countToSend = customCountInput && !isNaN(parseInt(customCountInput))
      ? parseInt(customCountInput)
      : targetCount;

    try {
      const response = await fetch("/api/generate-form", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: event.name,
          purpose: event.purpose,
          audienceType: event.audienceType,
          feedbackType: selectedType,
          targetCount: countToSend
        })
      });

      if (!response.ok) {
        throw new Error(`Server returned ${response.status}`);
      }

      const data = await response.json();
      const questions = data.questions || [];

      const newForm = {
        id: `form_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
        eventId: event.id,
        ownerId: event.ownerId,
        eventName: event.name,
        eventPurpose: event.purpose,
        audienceType: event.audienceType,
        status: "draft",
        feedbackType: selectedType,
        questions,
        createdAt: new Date().toISOString()
      };

      const saved = await saveForm(newForm);
      onFormGenerated(saved);

    } catch (err) {
      console.error("Generate form error:", err);
      setError("Unable to generate AI draft. Creating a standard template instead.");

      const fallbackForm = {
        id: `form_${Date.now()}`,
        eventId: event.id,
        ownerId: event.ownerId,
        eventName: event.name,
        eventPurpose: event.purpose,
        audienceType: event.audienceType,
        status: "draft",
        feedbackType: selectedType,
        createdAt: new Date().toISOString(),
        questions: [
          {
            id: "q1",
            type: selectedType === "nps" ? "nps" : "rating",
            label: `Overall rating for ${event.name}`,
            required: true,
            description: "Please share your primary rating."
          },
          {
            id: "q2",
            type: "long_text",
            label: "What specific feedback or suggestions do you have?",
            required: false
          }
        ]
      };

      const saved = await saveForm(fallbackForm);
      onFormGenerated(saved);
    } finally {
      setLoading(false);
    }
  };

  const presets = [
    {
      type: "quick_pulse",
      title: "Quick Pulse",
      icon: Zap,
      questionsCount: "2 Questions",
      description: "1 star/numeric rating + 1 optional comment. High completion rate for rapid event check-ins.",
      sampleQuestions: ["• 1 Star rating on overall execution", "• 1 Open text optional field for quick takeaways"]
    },
    {
      type: "structured",
      title: "Structured Survey",
      icon: LayoutList,
      questionsCount: "4 – 6 Questions",
      description: "Balanced mix of ratings, multiple-choice options, and open text feedback for holistic reviews.",
      sampleQuestions: ["• Keynote relevance rating", "• Multiple choice for topic interest", "• Open text improvement suggestions"]
    },
    {
      type: "nps",
      title: "NPS-Style Score",
      icon: Star,
      questionsCount: "2 Questions",
      description: "Standard 0–10 Net Promoter Score recommendation scale paired with a targeted 'why' follow-up.",
      sampleQuestions: ["• 0–10 Likelihood to recommend score", "• Follow-up 'What primary reason explains your score?'"]
    },
    {
      type: "deep_dive",
      title: "Deep Dive Audit",
      icon: MessageSquareQuote,
      questionsCount: "8+ Questions",
      description: "In-depth audit with extensive open-ended text questions and fine-grained sub-category evaluations.",
      sampleQuestions: ["• Detailed section-by-section ratings", "• Open qualitative analysis fields", "• Future roadmap prioritization"]
    }
  ];

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-[#F4F1EE] p-4 sm:p-8 md:p-12 flex items-center justify-center">
      <div className="max-w-4xl w-full bg-white border border-[#1A1A1A] shadow-[8px_8px_0px_0px_#1A1A1A] p-6 sm:p-10 relative">
        
        <div className="absolute -top-3 left-6 bg-[#E03E1A] text-white text-[10px] font-black uppercase tracking-widest px-3 py-1 border border-[#1A1A1A]">
          Step 02 / 03 — Select Format & Style
        </div>

        <div className="mb-8 border-b border-[#1A1A1A] pb-6 mt-2">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h1 className="text-3xl sm:text-4xl font-serif italic text-[#1A1A1A] mb-1">
                Choose Feedback Archetype
              </h1>
              <p className="text-xs font-bold uppercase tracking-wider text-[#1A1A1A]/70">
                Event: <span className="text-[#E03E1A]">{event.name}</span> ({event.audienceType})
              </p>
            </div>
            <span className="hidden sm:inline-block text-[10px] font-mono bg-[#F4F1EE] border border-[#1A1A1A] px-2.5 py-1">
              GEMINI 2.5 FLASH
            </span>
          </div>
        </div>

        {error && (
          <div className="mb-6 p-4 border border-[#E03E1A] bg-[#E03E1A]/10 text-[#E03E1A] text-xs font-semibold">
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8">
          {presets.map((preset) => {
            const Icon = preset.icon;
            const isSelected = selectedType === preset.type;
            return (
              <button
                key={preset.type}
                type="button"
                onClick={() => setSelectedType(preset.type)}
                className={`p-6 text-left border transition-all relative flex flex-col justify-between ${
                  isSelected
                    ? "border-[#1A1A1A] bg-[#1A1A1A] text-white shadow-[4px_4px_0px_0px_#E03E1A]"
                    : "border-[#E5E5E5] bg-[#F4F1EE] text-[#1A1A1A] hover:border-[#1A1A1A]"
                }`}
              >
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-2">
                      <Icon className={`w-5 h-5 ${isSelected ? "text-[#E03E1A]" : "text-[#1A1A1A]"}`} />
                      <h3 className="font-serif italic text-xl font-bold">{preset.title}</h3>
                    </div>
                    <span className={`text-[9px] font-black uppercase tracking-widest px-2 py-0.5 border ${
                      isSelected ? "border-white bg-white text-[#1A1A1A]" : "border-[#1A1A1A] bg-white text-[#1A1A1A]"
                    }`}>
                      {preset.questionsCount}
                    </span>
                  </div>

                  <p className={`text-xs leading-relaxed mb-4 ${isSelected ? "text-white/80" : "text-[#1A1A1A]/70"}`}>
                    {preset.description}
                  </p>
                </div>

                <div className={`p-3 text-[10px] font-mono border ${
                  isSelected ? "border-white/20 bg-white/10 text-white/90" : "border-[#1A1A1A]/20 bg-white text-[#1A1A1A]/80"
                }`}>
                  <div className="font-bold uppercase mb-1">Structure Preview:</div>
                  {preset.sampleQuestions.map((sq, i) => (
                    <div key={i}>{sq}</div>
                  ))}
                </div>
              </button>
            );
          })}
        </div>

        {/* Number of Questions Selector */}
        <div className="mb-8 p-5 bg-[#F4F1EE] border border-[#1A1A1A] space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <label className="text-xs font-black uppercase tracking-widest text-[#1A1A1A] flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-[#E03E1A]" />
                <span>Number of Questions to Generate</span>
              </label>
              <p className="text-[11px] text-[#1A1A1A]/70 font-medium">
                Gemini 3.6 Flash will generate strictly non-duplicative, 100% event-relevant questions tailored to <strong className="text-[#1A1A1A]">"{event.name}"</strong>.
              </p>
            </div>

            <span className="text-[10px] font-mono font-bold bg-[#E03E1A] text-white px-2.5 py-0.5 self-start sm:self-center">
              Zero Duplication Guarantee
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2 pt-1">
            {[2, 3, 5, 7, 10].map((num) => (
              <button
                key={num}
                type="button"
                onClick={() => {
                  setTargetCount(num);
                  setCustomCountInput("");
                }}
                className={`px-4 py-2 text-xs font-black uppercase tracking-wider border transition-all cursor-pointer ${
                  targetCount === num && !customCountInput
                    ? "bg-[#1A1A1A] text-white border-[#1A1A1A] shadow-[2px_2px_0px_0px_#E03E1A]"
                    : "bg-white text-[#1A1A1A] border-[#1A1A1A] hover:bg-[#E03E1A] hover:text-white"
                }`}
              >
                {num} Questions
              </button>
            ))}

            <div className="flex items-center gap-1 bg-white border border-[#1A1A1A] px-2 py-1">
              <span className="text-[10px] font-bold uppercase text-[#1A1A1A]/70">Custom:</span>
              <input
                type="number"
                min="1"
                max="20"
                placeholder="e.g. 6"
                value={customCountInput}
                onChange={(e) => setCustomCountInput(e.target.value)}
                className="w-16 bg-[#F4F1EE] border border-[#1A1A1A] px-2 py-1 text-xs font-mono font-bold text-[#1A1A1A] focus:outline-none"
              />
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between border-t border-[#1A1A1A] pt-6">
          <button
            type="button"
            onClick={onBack}
            className="text-xs font-black uppercase tracking-widest text-[#1A1A1A]/60 hover:text-[#1A1A1A] transition-colors"
          >
            ← Back to Context
          </button>

          <button
            type="button"
            onClick={handleGenerate}
            disabled={loading}
            className="bg-[#E03E1A] text-white px-8 py-3.5 text-xs font-black uppercase tracking-widest hover:bg-[#1A1A1A] transition-all flex items-center gap-2 shadow-[4px_4px_0px_0px_#1A1A1A] disabled:opacity-50"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Generating AI Questions...</span>
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4" />
                <span>Generate AI Draft</span>
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </div>

      </div>
    </div>
  );
};
