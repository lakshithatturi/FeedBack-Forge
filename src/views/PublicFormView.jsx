import React, { useEffect, useState } from "react";
import { getFormById, submitResponse } from "../lib/db.js";
import { CheckCircle2, AlertCircle, Loader2, Send, Lock } from "lucide-react";

export const PublicFormView = ({ formId }) => {
  const [form, setForm] = useState(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  const [respondentName, setRespondentName] = useState("");
  const [respondentEmail, setRespondentEmail] = useState("");

  const [answers, setAnswers] = useState({});
  const [validationErrors, setValidationErrors] = useState({});
  
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [serverError, setServerError] = useState(null);

  useEffect(() => {
    async function loadForm() {
      setLoading(true);
      try {
        const fetched = await getFormById(formId);
        if (fetched) {
          setForm(fetched);
        } else {
          setNotFound(true);
        }
      } catch (err) {
        console.error("Public form load error:", err);
        setNotFound(true);
      } finally {
        setLoading(false);
      }
    }

    if (formId) loadForm();
  }, [formId]);

  const handleAnswerChange = (questionId, value) => {
    setAnswers((prev) => ({ ...prev, [questionId]: value }));
    if (validationErrors[questionId]) {
      setValidationErrors((prev) => {
        const updated = { ...prev };
        delete updated[questionId];
        return updated;
      });
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form) return;

    setServerError(null);

    const errors = {};
    if (!respondentName || !respondentName.trim()) {
      errors.respondentName = "Please enter your full name.";
    }
    if (!respondentEmail || !respondentEmail.trim()) {
      errors.respondentEmail = "Please enter a valid email address.";
    } else if (!/\S+@\S+\.\S+/.test(respondentEmail.trim())) {
      errors.respondentEmail = "Please enter a properly formatted email address (e.g. name@example.com).";
    }

    form.questions.forEach((q) => {
      if (q.required) {
        const val = answers[q.id];
        if (val === undefined || val === null || val === "" || (Array.isArray(val) && val.length === 0)) {
          errors[q.id] = "This question requires a response before submitting.";
        }
      }
    });

    if (Object.keys(errors).length > 0) {
      setValidationErrors(errors);
      if (errors.respondentName || errors.respondentEmail) {
        const profileEl = document.getElementById("respondent_profile_card");
        if (profileEl) profileEl.scrollIntoView({ behavior: "smooth", block: "center" });
      } else {
        const firstErrorId = Object.keys(errors).find(k => k !== "respondentName" && k !== "respondentEmail");
        const el = document.getElementById(`q_box_${firstErrorId}`);
        if (el) el.scrollIntoView({ behavior: "smooth", block: "center" });
      }
      return;
    }

    setSubmitting(true);
    try {
      const formattedAnswers = Object.entries(answers).map(([questionId, value]) => ({
        questionId,
        value
      }));

      await submitResponse(form.id, formattedAnswers, respondentName, respondentEmail);
      setSubmitted(true);
    } catch (err) {
      console.error("Submit error:", err);
      setServerError(err.message || "Failed to submit response. Duplicate submission or network error.");
      const errBox = document.getElementById("server_error_banner");
      if (errBox) errBox.scrollIntoView({ behavior: "smooth", block: "center" });
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F4F1EE] flex flex-col items-center justify-center p-4">
        <Loader2 className="w-8 h-8 animate-spin text-[#E03E1A] mb-4" />
        <p className="text-xs font-black uppercase tracking-widest text-[#1A1A1A]">Loading Feedback Form...</p>
      </div>
    );
  }

  if (notFound || !form) {
    return (
      <div className="min-h-screen bg-[#F4F1EE] flex flex-col items-center justify-center p-4">
        <div className="max-w-md w-full bg-white border border-[#1A1A1A] p-8 shadow-[6px_6px_0px_0px_#1A1A1A] text-center space-y-4">
          <AlertCircle className="w-10 h-10 text-[#E03E1A] mx-auto" />
          <h1 className="text-3xl font-serif italic text-[#1A1A1A]">Form Not Found</h1>
          <p className="text-xs text-[#1A1A1A]/70 uppercase tracking-wider leading-relaxed">
            The feedback form you are looking for does not exist or may have been removed by its author.
          </p>
        </div>
      </div>
    );
  }

  if (form.status === "closed") {
    return (
      <div className="min-h-screen bg-[#F4F1EE] flex flex-col items-center justify-center p-4">
        <div className="max-w-md w-full bg-white border border-[#1A1A1A] p-8 shadow-[6px_6px_0px_0px_#1A1A1A] text-center space-y-4">
          <Lock className="w-10 h-10 text-[#1A1A1A] mx-auto" />
          <h1 className="text-3xl font-serif italic text-[#1A1A1A]">Collection Closed</h1>
          <p className="text-xs font-bold uppercase tracking-wider text-[#1A1A1A]/80 leading-relaxed">
            Thank you for your interest! This feedback form for <span className="text-[#E03E1A]">{form.eventName}</span> is currently closed and no longer accepting new submissions.
          </p>
        </div>
      </div>
    );
  }

  if (submitted) {
    return (
      <div className="min-h-screen bg-[#F4F1EE] flex flex-col items-center justify-center p-4 sm:p-8">
        <div className="max-w-lg w-full bg-white border border-[#1A1A1A] p-8 sm:p-12 shadow-[8px_8px_0px_0px_#1A1A1A] text-center space-y-6 relative">
          <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-[#E03E1A] text-white text-[10px] font-black uppercase tracking-widest px-3 py-0.5 border border-[#1A1A1A]">
            Response Recorded
          </div>

          <div className="w-16 h-16 bg-emerald-100 border border-[#1A1A1A] text-emerald-900 rounded-full flex items-center justify-center mx-auto">
            <CheckCircle2 className="w-8 h-8" />
          </div>

          <h1 className="text-4xl font-serif italic text-[#1A1A1A]">
            Thank You for Your Feedback
          </h1>

          <p className="text-xs font-medium text-[#1A1A1A]/80 leading-relaxed uppercase tracking-wider">
            Your response for <span className="font-bold text-[#E03E1A]">{form.eventName}</span> has been securely recorded. Your insights help shape future iterations!
          </p>

          <div className="pt-4 border-t border-[#1A1A1A]">
            <p className="text-[10px] font-mono text-[#1A1A1A]/50 uppercase">
              Powered by FeedbackForge Editorial AI Platform
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F4F1EE] py-8 px-4 sm:px-6 md:px-8 flex flex-col items-center">
      <div className="max-w-2xl w-full space-y-8">
        
        <div className="bg-white border border-[#1A1A1A] p-6 sm:p-10 shadow-[6px_6px_0px_0px_#1A1A1A] relative">
          <div className="absolute -top-3 left-6 bg-[#1A1A1A] text-white text-[10px] font-black uppercase tracking-widest px-2.5 py-0.5">
            Official Feedback Form
          </div>

          <h1 className="text-3xl sm:text-5xl font-serif italic text-[#1A1A1A] mb-3 mt-2">
            {form.eventName}
          </h1>

          {form.eventPurpose && (
            <p className="text-xs sm:text-sm text-[#1A1A1A]/80 leading-relaxed font-medium">
              {form.eventPurpose}
            </p>
          )}

          <div className="mt-6 pt-4 border-t border-[#E5E5E5] flex items-center justify-between text-[10px] font-black uppercase tracking-widest text-[#1A1A1A]/60">
            <span>{form.questions.length} Questions</span>
            <span className="text-[#E03E1A]">* Required Fields</span>
          </div>
        </div>

        {serverError && (
          <div id="server_error_banner" className="p-5 border-2 border-[#E03E1A] bg-red-50 text-[#E03E1A] text-xs font-bold flex items-start gap-3 shadow-[4px_4px_0px_0px_#1A1A1A]">
            <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <span className="font-black uppercase tracking-wider block">Submission Error</span>
              <p className="leading-relaxed text-[#1A1A1A] font-medium">{serverError}</p>
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">

          {/* Respondent Profile Block (Google Form Style) */}
          <div
            id="respondent_profile_card"
            className={`bg-white border p-6 sm:p-8 shadow-[4px_4px_0px_0px_#1A1A1A] transition-all relative ${
              (validationErrors.respondentName || validationErrors.respondentEmail)
                ? "border-[#E03E1A] bg-red-50/20"
                : "border-[#1A1A1A]"
            }`}
          >
            <span className="absolute -left-3 top-6 bg-[#E03E1A] text-white text-[10px] font-black uppercase tracking-widest px-2 py-0.5 border border-[#1A1A1A]">
              Required Identification
            </span>

            <div className="space-y-4">
              <div>
                <h2 className="font-serif text-2xl font-bold text-[#1A1A1A] block">
                  Respondent Information <span className="text-[#E03E1A]">*</span>
                </h2>
                <p className="text-xs text-[#1A1A1A]/70 mt-1 italic">
                  Your name and email address will be recorded to attribute your feedback and prevent duplicate entries for this form.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                <div className="space-y-1.5">
                  <label className="text-[10px] font-black uppercase tracking-widest text-[#1A1A1A]/80 block">
                    Your Full Name <span className="text-[#E03E1A]">*</span>
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Sarah Jenkins"
                    value={respondentName}
                    onChange={(e) => {
                      setRespondentName(e.target.value);
                      if (validationErrors.respondentName) {
                        setValidationErrors(prev => {
                          const updated = { ...prev };
                          delete updated.respondentName;
                          return updated;
                        });
                      }
                    }}
                    className={`w-full bg-[#F4F1EE] border px-4 py-3 text-xs sm:text-sm font-medium focus:outline-none focus:bg-white transition-colors ${
                      validationErrors.respondentName ? "border-[#E03E1A] bg-red-50" : "border-[#1A1A1A] focus:border-[#E03E1A]"
                    }`}
                  />
                  {validationErrors.respondentName && (
                    <p className="text-[10px] font-bold text-[#E03E1A] flex items-center gap-1 pt-0.5">
                      <AlertCircle className="w-3 h-3 shrink-0" />
                      <span>{validationErrors.respondentName}</span>
                    </p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <label className="text-[10px] font-black uppercase tracking-widest text-[#1A1A1A]/80 block">
                    Your Email Address <span className="text-[#E03E1A]">*</span>
                  </label>
                  <input
                    type="email"
                    placeholder="e.g. sarah@example.com"
                    value={respondentEmail}
                    onChange={(e) => {
                      setRespondentEmail(e.target.value);
                      if (validationErrors.respondentEmail) {
                        setValidationErrors(prev => {
                          const updated = { ...prev };
                          delete updated.respondentEmail;
                          return updated;
                        });
                      }
                    }}
                    className={`w-full bg-[#F4F1EE] border px-4 py-3 text-xs sm:text-sm font-medium focus:outline-none focus:bg-white transition-colors ${
                      validationErrors.respondentEmail ? "border-[#E03E1A] bg-red-50" : "border-[#1A1A1A] focus:border-[#E03E1A]"
                    }`}
                  />
                  {validationErrors.respondentEmail && (
                    <p className="text-[10px] font-bold text-[#E03E1A] flex items-center gap-1 pt-0.5">
                      <AlertCircle className="w-3 h-3 shrink-0" />
                      <span>{validationErrors.respondentEmail}</span>
                    </p>
                  )}
                </div>
              </div>
            </div>
          </div>

          {form.questions.map((q, idx) => {
            const hasError = !!validationErrors[q.id];
            const val = answers[q.id];

            return (
              <div
                key={q.id}
                id={`q_box_${q.id}`}
                className={`bg-white border p-6 sm:p-8 shadow-[4px_4px_0px_0px_#1A1A1A] transition-all relative ${
                  hasError ? "border-[#E03E1A] bg-red-50/20" : "border-[#1A1A1A]"
                }`}
              >
                <span className="absolute -left-3 top-6 bg-[#1A1A1A] text-white text-[10px] font-black uppercase tracking-widest px-2 py-0.5">
                  0{idx + 1}
                </span>

                <div className="space-y-4">
                  <div>
                    <label className="font-serif text-xl sm:text-2xl font-bold text-[#1A1A1A] block leading-tight">
                      {q.label} {q.required && <span className="text-[#E03E1A]">*</span>}
                    </label>

                    {q.description && (
                      <p className="text-xs italic text-[#1A1A1A]/70 mt-1">{q.description}</p>
                    )}
                  </div>

                  {q.type === "nps" && (
                    <div className="space-y-2 pt-2">
                      <div className="grid grid-cols-11 gap-1 sm:gap-2">
                        {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((score) => {
                          const isSelected = val === score;
                          return (
                            <button
                              key={score}
                              type="button"
                              onClick={() => handleAnswerChange(q.id, score)}
                              className={`h-11 sm:h-12 border font-black text-xs sm:text-sm transition-all flex items-center justify-center ${
                                isSelected
                                  ? "bg-[#1A1A1A] text-white border-[#1A1A1A] shadow-[2px_2px_0px_0px_#E03E1A]"
                                  : "bg-[#F4F1EE] border border-[#1A1A1A] text-[#1A1A1A] hover:bg-[#E03E1A] hover:text-white"
                              }`}
                            >
                              {score}
                            </button>
                          );
                        })}
                      </div>
                      <div className="flex justify-between text-[9px] font-black uppercase tracking-widest text-[#1A1A1A]/60 pt-1">
                        <span>0 = Not Likely</span>
                        <span>10 = Extremely Likely</span>
                      </div>
                    </div>
                  )}

                  {q.type === "rating" && (
                    <div className="flex items-center gap-2 sm:gap-3 pt-2">
                      {[1, 2, 3, 4, 5].map((star) => {
                        const isSelected = val === star;
                        return (
                          <button
                            key={star}
                            type="button"
                            onClick={() => handleAnswerChange(q.id, star)}
                            className={`flex-1 min-h-[44px] py-3 border font-black text-xs sm:text-sm uppercase tracking-widest transition-all flex items-center justify-center gap-1 ${
                              isSelected
                                ? "bg-[#E03E1A] text-white border-[#1A1A1A] shadow-[2px_2px_0px_0px_#1A1A1A]"
                                : "bg-[#F4F1EE] border border-[#1A1A1A] text-[#1A1A1A] hover:bg-[#1A1A1A] hover:text-white"
                            }`}
                          >
                            <span>★</span>
                            <span>{star}</span>
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {q.type === "multiple_choice" && (
                    <div className="space-y-2 pt-2">
                      {(q.options || []).map((opt, optIdx) => {
                        const isSelected = val === opt;
                        return (
                          <button
                            key={optIdx}
                            type="button"
                            onClick={() => handleAnswerChange(q.id, opt)}
                            className={`w-full p-3.5 border text-left font-bold text-xs uppercase tracking-wide transition-all flex items-center gap-3 min-h-[44px] ${
                              isSelected
                                ? "bg-[#1A1A1A] text-white border-[#1A1A1A] shadow-[3px_3px_0px_0px_#E03E1A]"
                                : "bg-[#F4F1EE] border border-[#1A1A1A] text-[#1A1A1A] hover:border-[#E03E1A]"
                            }`}
                          >
                            <div className={`w-4 h-4 rounded-full border flex items-center justify-center ${
                              isSelected ? "border-white bg-[#E03E1A]" : "border-[#1A1A1A]"
                            }`}>
                              {isSelected && <div className="w-1.5 h-1.5 rounded-full bg-white" />}
                            </div>
                            <span>{opt}</span>
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {q.type === "short_text" && (
                    <div className="pt-2">
                      <input
                        type="text"
                        placeholder="Type your response..."
                        value={val || ""}
                        onChange={(e) => handleAnswerChange(q.id, e.target.value)}
                        className="w-full bg-[#F4F1EE] border border-[#1A1A1A] px-4 py-3 text-xs sm:text-sm font-medium focus:outline-none focus:border-[#E03E1A] focus:bg-white transition-colors"
                      />
                    </div>
                  )}

                  {q.type === "long_text" && (
                    <div className="pt-2">
                      <textarea
                        rows={4}
                        placeholder="Share your detailed thoughts or observations..."
                        value={val || ""}
                        onChange={(e) => handleAnswerChange(q.id, e.target.value)}
                        className="w-full bg-[#F4F1EE] border border-[#1A1A1A] p-4 text-xs sm:text-sm font-medium focus:outline-none focus:border-[#E03E1A] focus:bg-white transition-colors leading-relaxed"
                      />
                    </div>
                  )}

                  {hasError && (
                    <div className="text-[11px] font-bold text-[#E03E1A] flex items-center gap-1.5 pt-1">
                      <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                      <span>{validationErrors[q.id]}</span>
                    </div>
                  )}
                </div>
              </div>
            );
          })}

          <div className="pt-4">
            <button
              type="submit"
              disabled={submitting}
              className="w-full bg-[#E03E1A] text-white py-4 px-6 text-sm font-black uppercase tracking-widest hover:bg-[#1A1A1A] transition-all flex items-center justify-center gap-2 shadow-[6px_6px_0px_0px_#1A1A1A] active:translate-x-1 active:translate-y-1 active:shadow-[2px_2px_0px_0px_#1A1A1A] disabled:opacity-50"
            >
              {submitting ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  <span>Recording Response...</span>
                </>
              ) : (
                <>
                  <Send className="w-4 h-4" />
                  <span>Submit Official Feedback</span>
                </>
              )}
            </button>
          </div>
        </form>

        <footer className="text-center text-[10px] font-mono text-[#1A1A1A]/50 uppercase tracking-widest pt-4">
          FeedbackForge • Privacy & Confidentiality Ensured
        </footer>

      </div>
    </div>
  );
};
