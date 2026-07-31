import React, { useState } from "react";
import { saveForm, publishForm, deleteForm } from "../lib/db.js";
import { 
  Plus, 
  Trash2, 
  MoveUp, 
  MoveDown, 
  Sparkles, 
  Share2, 
  Loader2, 
  Eye, 
  SlidersHorizontal 
} from "lucide-react";

export const FormEditorView = ({ 
  form, 
  onFormUpdated, 
  onPublish, 
  onBack 
}) => {
  const [questions, setQuestions] = useState(form.questions || []);
  const [activeTab, setActiveTab] = useState("editor");
  const [isAiAdding, setIsAiAdding] = useState(false);
  const [saveStatus, setSaveStatus] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const handleDeleteForm = async () => {
    const confirmDelete = window.confirm(
      `Are you sure you want to permanently delete "${form.eventName}"?\n\nThis will remove the form and all associated questions/responses.`
    );
    if (!confirmDelete) return;

    setIsDeleting(true);
    try {
      await deleteForm(form.id);
      onBack();
    } catch (e) {
      console.error("Delete form error:", e);
      alert("Failed to delete form.");
      setIsDeleting(false);
    }
  };

  const updateQuestionsAndStore = async (newQuestions) => {
    setQuestions(newQuestions);
    const updatedForm = { ...form, questions: newQuestions };
    await saveForm(updatedForm);
    onFormUpdated(updatedForm);
    setSaveStatus("Saved");
    setTimeout(() => setSaveStatus(null), 2000);
  };

  const handleUpdateQuestion = (id, fields) => {
    const updated = questions.map((q) => (q.id === id ? { ...q, ...fields } : q));
    updateQuestionsAndStore(updated);
  };

  const handleRemoveQuestion = (id) => {
    if (questions.length <= 1) {
      alert("Form must contain at least 1 question.");
      return;
    }
    const updated = questions.filter((q) => q.id !== id);
    updateQuestionsAndStore(updated);
  };

  const handleMoveQuestion = (index, direction) => {
    if (direction === "up" && index === 0) return;
    if (direction === "down" && index === questions.length - 1) return;

    const newIndex = direction === "up" ? index - 1 : index + 1;
    const list = [...questions];
    const [moved] = list.splice(index, 1);
    list.splice(newIndex, 0, moved);
    updateQuestionsAndStore(list);
  };

  const handleAddQuestion = (type = "rating") => {
    const newQ = {
      id: `q_${Date.now()}_${Math.random().toString(36).substring(2, 5)}`,
      type,
      label: type === "multiple_choice" ? "Which feature was most useful?" : "How would you rate this experience?",
      options: type === "multiple_choice" ? ["Option 1", "Option 2", "Option 3"] : undefined,
      required: true,
      description: ""
    };
    updateQuestionsAndStore([...questions, newQ]);
  };

  const handleOptionChange = (questionId, optionIndex, newValue) => {
    const q = questions.find((item) => item.id === questionId);
    if (!q || !q.options) return;
    const newOpts = [...q.options];
    newOpts[optionIndex] = newValue;
    handleUpdateQuestion(questionId, { options: newOpts });
  };

  const handleAddOption = (questionId) => {
    const q = questions.find((item) => item.id === questionId);
    if (!q) return;
    const newOpts = [...(q.options || []), `Option ${(q.options?.length || 0) + 1}`];
    handleUpdateQuestion(questionId, { options: newOpts });
  };

  const handleRemoveOption = (questionId, optionIndex) => {
    const q = questions.find((item) => item.id === questionId);
    if (!q || !q.options || q.options.length <= 2) return;
    const newOpts = q.options.filter((_, i) => i !== optionIndex);
    handleUpdateQuestion(questionId, { options: newOpts });
  };

  const [aiCountToAdd, setAiCountToAdd] = useState(2);
  const [aiCustomPrompt, setAiCustomPrompt] = useState("");

  const handleAskAiToAdd = async (countOverride, promptOverride) => {
    setIsAiAdding(true);
    const count = countOverride || aiCountToAdd || 2;
    const promptText = promptOverride !== undefined ? promptOverride : aiCustomPrompt;

    try {
      const response = await fetch("/api/generate-form", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: form.eventName,
          purpose: form.eventPurpose,
          audienceType: form.audienceType,
          feedbackType: form.feedbackType || "structured",
          targetCount: count,
          existingQuestions: questions.map((q) => q.label),
          additionalInstructions: `Generate EXACTLY ${count} NEW, non-duplicative, highly relevant question(s). ${promptText ? `Focus requirement: ${promptText}` : ''}`
        })
      });

      if (response.ok) {
        const data = await response.json();
        if (data.questions && data.questions.length > 0) {
          const fresh = data.questions.slice(0, count).map((q, idx) => ({
            ...q,
            id: `q_ai_${Date.now()}_${idx}_${Math.random().toString(36).substring(2, 5)}`
          }));
          updateQuestionsAndStore([...questions, ...fresh]);
          setAiCustomPrompt("");
        }
      }
    } catch (e) {
      console.error("AI addition error:", e);
    } finally {
      setIsAiAdding(false);
    }
  };

  const handlePublishClick = async () => {
    const published = await publishForm(form.id);
    if (published) {
      onPublish(published);
    }
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-[#F4F1EE] p-4 sm:p-8 flex flex-col items-center">
      <div className="max-w-5xl w-full space-y-8">
        
        <div className="bg-white border border-[#1A1A1A] p-6 shadow-[4px_4px_0px_0px_#1A1A1A] flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div>
            <div className="flex items-center gap-3 mb-1">
              <span className="text-[10px] bg-[#E03E1A] text-white font-black px-2 py-0.5 uppercase tracking-widest">
                Form Editor
              </span>
              <span className="text-[10px] font-mono text-[#1A1A1A]/60">
                STATUS: {form.status.toUpperCase()}
              </span>
              {saveStatus && (
                <span className="text-[10px] font-mono text-emerald-700 bg-emerald-100 px-2 py-0.5 font-bold">
                  ● {saveStatus}
                </span>
              )}
            </div>
            <h1 className="text-3xl font-serif italic text-[#1A1A1A]">
              {form.eventName}
            </h1>
            <p className="text-xs text-[#1A1A1A]/70 uppercase font-bold tracking-wider">
              {questions.length} Questions • {form.feedbackType.replace("_", " ")} Preset
            </p>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex border border-[#1A1A1A] text-xs font-bold uppercase tracking-widest">
              <button
                onClick={() => setActiveTab("editor")}
                className={`px-4 py-2 flex items-center gap-1.5 transition-colors ${
                  activeTab === "editor" ? "bg-[#1A1A1A] text-white" : "bg-white text-[#1A1A1A] hover:bg-[#F4F1EE]"
                }`}
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
                <span>Editor</span>
              </button>
              <button
                onClick={() => setActiveTab("preview")}
                className={`px-4 py-2 flex items-center gap-1.5 transition-colors ${
                  activeTab === "preview" ? "bg-[#1A1A1A] text-white" : "bg-white text-[#1A1A1A] hover:bg-[#F4F1EE]"
                }`}
              >
                <Eye className="w-3.5 h-3.5" />
                <span>Preview</span>
              </button>
            </div>

            <button
              onClick={handlePublishClick}
              className="bg-[#E03E1A] text-white px-6 py-2.5 text-xs font-black uppercase tracking-widest hover:bg-[#1A1A1A] transition-all flex items-center gap-2 shadow-[2px_2px_0px_0px_#1A1A1A]"
            >
              <Share2 className="w-3.5 h-3.5" />
              <span>Publish Form</span>
            </button>
          </div>
        </div>

        {activeTab === "editor" ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            
            <div className="lg:col-span-8 space-y-6">
              {questions.map((q, index) => (
                <div
                  key={q.id}
                  className="bg-white border border-[#1A1A1A] p-6 shadow-[4px_4px_0px_0px_#1A1A1A] relative group transition-all"
                >
                  <span className="absolute -left-3 top-6 bg-[#1A1A1A] text-white text-[10px] font-black uppercase tracking-widest px-2 py-0.5 border border-[#1A1A1A]">
                    Q{index + 1}
                  </span>

                  <div className="space-y-4">
                    <div className="flex items-center justify-between gap-4">
                      <select
                        value={q.type}
                        onChange={(e) => handleUpdateQuestion(q.id, { type: e.target.value })}
                        className="bg-[#F4F1EE] border border-[#1A1A1A] text-xs font-bold uppercase tracking-widest px-3 py-1.5 text-[#1A1A1A] focus:outline-none"
                      >
                        <option value="rating">Rating (1–5 Stars)</option>
                        <option value="nps">NPS Score (0–10)</option>
                        <option value="multiple_choice">Multiple Choice</option>
                        <option value="short_text">Short Text</option>
                        <option value="long_text">Long Text Comment</option>
                      </select>

                      <div className="flex items-center gap-2">
                        <label className="flex items-center gap-1.5 text-[10px] font-black uppercase tracking-widest cursor-pointer">
                          <input
                            type="checkbox"
                            checked={q.required}
                            onChange={(e) => handleUpdateQuestion(q.id, { required: e.target.checked })}
                            className="accent-[#E03E1A]"
                          />
                          <span>Required</span>
                        </label>

                        <div className="h-4 w-px bg-[#E5E5E5] mx-1" />

                        <button
                          onClick={() => handleMoveQuestion(index, "up")}
                          disabled={index === 0}
                          title="Move Up"
                          className="p-1 border border-[#E5E5E5] hover:border-[#1A1A1A] disabled:opacity-30"
                        >
                          <MoveUp className="w-3.5 h-3.5" />
                        </button>

                        <button
                          onClick={() => handleMoveQuestion(index, "down")}
                          disabled={index === questions.length - 1}
                          title="Move Down"
                          className="p-1 border border-[#E5E5E5] hover:border-[#1A1A1A] disabled:opacity-30"
                        >
                          <MoveDown className="w-3.5 h-3.5" />
                        </button>

                        <button
                          onClick={() => handleRemoveQuestion(q.id)}
                          title="Delete Question"
                          className="p-1 border border-[#E03E1A] text-[#E03E1A] hover:bg-[#E03E1A] hover:text-white transition-colors ml-1"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    <div>
                      <label className="block text-[10px] font-black uppercase tracking-widest opacity-60 mb-1">
                        Question Label
                      </label>
                      <input
                        type="text"
                        value={q.label}
                        onChange={(e) => handleUpdateQuestion(q.id, { label: e.target.value })}
                        className="w-full font-serif text-lg border-b border-[#1A1A1A] pb-1 focus:outline-none focus:border-[#E03E1A]"
                      />
                    </div>

                    <div>
                      <input
                        type="text"
                        placeholder="Optional helper or description text..."
                        value={q.description || ""}
                        onChange={(e) => handleUpdateQuestion(q.id, { description: e.target.value })}
                        className="w-full text-xs italic bg-[#F4F1EE] border border-[#E5E5E5] px-3 py-1.5 focus:outline-none focus:border-[#1A1A1A]"
                      />
                    </div>

                    {q.type === "multiple_choice" && (
                      <div className="space-y-2 pt-2 border-t border-dashed border-[#1A1A1A]/30">
                        <span className="text-[10px] font-black uppercase tracking-widest text-[#1A1A1A]/70 block">
                          Multiple Choice Options:
                        </span>
                        {(q.options || []).map((opt, optIndex) => (
                          <div key={optIndex} className="flex items-center gap-2">
                            <span className="text-[10px] font-mono w-4">{optIndex + 1}.</span>
                            <input
                              type="text"
                              value={opt}
                              onChange={(e) => handleOptionChange(q.id, optIndex, e.target.value)}
                              className="flex-1 bg-[#F4F1EE] border border-[#1A1A1A] px-3 py-1 text-xs focus:outline-none focus:bg-white"
                            />
                            <button
                              onClick={() => handleRemoveOption(q.id, optIndex)}
                              disabled={(q.options || []).length <= 2}
                              className="text-xs text-[#E03E1A] font-bold px-2 disabled:opacity-20"
                            >
                              ✕
                            </button>
                          </div>
                        ))}
                        <button
                          onClick={() => handleAddOption(q.id)}
                          className="text-[10px] font-black uppercase tracking-widest text-[#E03E1A] hover:underline pt-1 inline-block"
                        >
                          + Add Option
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              ))}

              {/* AI & Manual Question Addition Block */}
              <div className="bg-white border-2 border-[#1A1A1A] p-5 shadow-[4px_4px_0px_0px_#1A1A1A] space-y-4">
                <div className="flex items-center justify-between border-b border-[#1A1A1A] pb-2">
                  <span className="text-xs font-black uppercase tracking-widest text-[#1A1A1A] flex items-center gap-1.5">
                    <Sparkles className="w-4 h-4 text-[#E03E1A]" />
                    <span>Add AI-Generated Questions (Zero Duplication)</span>
                  </span>
                  <span className="text-[10px] font-mono font-bold bg-[#E03E1A] text-white px-2 py-0.5">
                    Context: {form.eventName}
                  </span>
                </div>

                <div className="space-y-3">
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-black uppercase tracking-wider text-[#1A1A1A]/70 shrink-0">
                      How many questions:
                    </span>
                    <div className="flex gap-1.5">
                      {[1, 2, 3, 5].map((cnt) => (
                        <button
                          key={cnt}
                          type="button"
                          onClick={() => setAiCountToAdd(cnt)}
                          className={`px-3 py-1 text-xs font-black border transition-all cursor-pointer ${
                            aiCountToAdd === cnt
                              ? "bg-[#1A1A1A] text-white border-[#1A1A1A]"
                              : "bg-[#F4F1EE] text-[#1A1A1A] border-[#1A1A1A] hover:bg-[#E03E1A] hover:text-white"
                          }`}
                        >
                          +{cnt}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <input
                      type="text"
                      placeholder="Optional focus topic (e.g., speaker performance, venue acoustics, networking value)..."
                      value={aiCustomPrompt}
                      onChange={(e) => setAiCustomPrompt(e.target.value)}
                      className="w-full bg-[#F4F1EE] border border-[#1A1A1A] px-3 py-2 text-xs font-medium focus:outline-none focus:bg-white"
                    />
                  </div>

                  <button
                    onClick={() => handleAskAiToAdd()}
                    disabled={isAiAdding}
                    className="w-full bg-[#1A1A1A] text-white py-3 text-xs font-black uppercase tracking-widest hover:bg-[#E03E1A] transition-all flex items-center justify-center gap-2 shadow-[2px_2px_0px_0px_#E03E1A] disabled:opacity-50 cursor-pointer"
                  >
                    {isAiAdding ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin text-white" />
                        <span>Gemini Generating Non-Duplicative Questions...</span>
                      </>
                    ) : (
                      <>
                        <Sparkles className="w-4 h-4 text-[#E03E1A]" />
                        <span>+ Ask AI to Add {aiCountToAdd} Relevant Question{aiCountToAdd > 1 ? 's' : ''}</span>
                      </>
                    )}
                  </button>
                </div>

                <div className="pt-3 border-t border-dashed border-[#1A1A1A]/40">
                  <span className="text-[10px] font-black uppercase tracking-widest text-[#1A1A1A]/70 block mb-2">
                    Or Add Blank Question Manually:
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    <button
                      onClick={() => handleAddQuestion("rating")}
                      className="bg-[#F4F1EE] border border-[#1A1A1A] hover:bg-white px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-[#1A1A1A]"
                    >
                      + Rating (1-5)
                    </button>
                    <button
                      onClick={() => handleAddQuestion("nps")}
                      className="bg-[#F4F1EE] border border-[#1A1A1A] hover:bg-white px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-[#1A1A1A]"
                    >
                      + NPS (0-10)
                    </button>
                    <button
                      onClick={() => handleAddQuestion("multiple_choice")}
                      className="bg-[#F4F1EE] border border-[#1A1A1A] hover:bg-white px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-[#1A1A1A]"
                    >
                      + Multiple Choice
                    </button>
                    <button
                      onClick={() => handleAddQuestion("short_text")}
                      className="bg-[#F4F1EE] border border-[#1A1A1A] hover:bg-white px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-[#1A1A1A]"
                    >
                      + Short Text
                    </button>
                    <button
                      onClick={() => handleAddQuestion("long_text")}
                      className="bg-[#F4F1EE] border border-[#1A1A1A] hover:bg-white px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-[#1A1A1A]"
                    >
                      + Long Text
                    </button>
                  </div>
                </div>
              </div>
            </div>

            <div className="lg:col-span-4 space-y-6">
              <div className="bg-white border border-[#1A1A1A] p-6 shadow-[4px_4px_0px_0px_#1A1A1A] space-y-4 sticky top-24">
                <h3 className="text-xs font-black uppercase tracking-widest border-b border-[#1A1A1A] pb-2 text-[#E03E1A]">
                  02. Context Summary
                </h3>

                <div>
                  <label className="block text-[10px] font-black uppercase tracking-widest opacity-50 mb-1">
                    Event Title
                  </label>
                  <p className="font-serif italic text-lg text-[#1A1A1A]">
                    {form.eventName}
                  </p>
                </div>

                <div>
                  <label className="block text-[10px] font-black uppercase tracking-widest opacity-50 mb-1">
                    Purpose
                  </label>
                  <p className="text-xs leading-relaxed text-[#1A1A1A]/80">
                    {form.eventPurpose}
                  </p>
                </div>

                <div className="pt-2 border-t border-[#E5E5E5] space-y-2 text-xs font-bold uppercase tracking-wider">
                  <div className="flex justify-between">
                    <span className="opacity-60">Audience:</span>
                    <span>{form.audienceType}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="opacity-60">Questions:</span>
                    <span>{questions.length} items</span>
                  </div>
                </div>

                <div className="pt-4 border-t border-[#1A1A1A]">
                  <button
                    onClick={handlePublishClick}
                    className="w-full bg-[#E03E1A] text-white py-3 font-black uppercase tracking-widest text-xs hover:bg-[#1A1A1A] transition-colors shadow-[3px_3px_0px_0px_#1A1A1A]"
                  >
                    Publish & Share Form
                  </button>
                </div>
              </div>
            </div>

          </div>
        ) : (
          <div className="max-w-2xl mx-auto w-full bg-white border border-[#1A1A1A] p-8 sm:p-12 shadow-[6px_6px_0px_0px_#1A1A1A] space-y-8">
            <div className="border-b border-[#1A1A1A] pb-6">
              <span className="text-[10px] font-black uppercase tracking-widest bg-[#1A1A1A] text-white px-2 py-0.5 mb-3 inline-block">
                Respondent View Preview
              </span>
              <h2 className="text-4xl font-serif italic text-[#1A1A1A] mb-2">{form.eventName}</h2>
              <p className="text-xs text-[#1A1A1A]/80 leading-relaxed">{form.eventPurpose}</p>
            </div>

            <div className="space-y-8">
              {questions.map((q, idx) => (
                <div key={q.id} className="space-y-3 border-b border-[#E5E5E5] pb-6">
                  <div className="flex items-start gap-2">
                    <span className="font-bold text-xs font-mono text-[#E03E1A]">{idx + 1}.</span>
                    <label className="font-serif text-lg font-bold text-[#1A1A1A]">
                      {q.label} {q.required && <span className="text-[#E03E1A]">*</span>}
                    </label>
                  </div>

                  {q.description && (
                    <p className="text-xs italic text-[#1A1A1A]/60 pl-5">{q.description}</p>
                  )}

                  <div className="pl-5 pt-1">
                    {q.type === "nps" && (
                      <div className="grid grid-cols-11 gap-1">
                        {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((num) => (
                          <div key={num} className="h-9 border border-[#1A1A1A] bg-[#F4F1EE] flex items-center justify-center text-xs font-black">
                            {num}
                          </div>
                        ))}
                      </div>
                    )}

                    {q.type === "rating" && (
                      <div className="flex gap-2">
                        {[1, 2, 3, 4, 5].map((num) => (
                          <div key={num} className="w-10 h-10 border border-[#1A1A1A] bg-[#F4F1EE] flex items-center justify-center text-xs font-black hover:bg-[#E03E1A] hover:text-white transition-colors">
                            ★ {num}
                          </div>
                        ))}
                      </div>
                    )}

                    {q.type === "multiple_choice" && (
                      <div className="space-y-2">
                        {(q.options || []).map((opt, i) => (
                          <div key={i} className="flex items-center gap-3 p-2 border border-[#E5E5E5] bg-[#F4F1EE]">
                            <div className="w-4 h-4 rounded-full border border-[#1A1A1A]" />
                            <span className="text-xs font-bold uppercase">{opt}</span>
                          </div>
                        ))}
                      </div>
                    )}

                    {q.type === "short_text" && (
                      <div className="h-10 border-b border-[#1A1A1A] bg-[#F4F1EE] opacity-50 flex items-center px-3 text-xs italic text-[#1A1A1A]/50">
                        Short text answer area...
                      </div>
                    )}

                    {q.type === "long_text" && (
                      <div className="h-20 border border-[#1A1A1A] bg-[#F4F1EE] opacity-50 p-3 text-xs italic text-[#1A1A1A]/50">
                        Detailed open text comments area...
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>

            <button
              disabled
              className="w-full bg-[#1A1A1A] text-white py-4 text-xs font-black uppercase tracking-widest opacity-50 cursor-not-allowed"
            >
              Submit Feedback (Preview Mode)
            </button>
          </div>
        )}

      </div>
    </div>
  );
};
