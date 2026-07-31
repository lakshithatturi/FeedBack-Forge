import React, { useState } from "react";
import { useAuth } from "../context/AuthContext.jsx";
import { createEvent } from "../lib/db.js";
import { ArrowRight } from "lucide-react";

export const CreateEventView = ({ onEventCreated, onCancel }) => {
  const { user } = useAuth();
  
  const [name, setName] = useState("");
  const [purpose, setPurpose] = useState("");
  const [audienceType, setAudienceType] = useState("attendees");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);

    if (!name.trim()) {
      setError("Please enter the name of your event or project.");
      return;
    }
    if (!purpose.trim()) {
      setError("Please enter the purpose or goal of collecting feedback.");
      return;
    }
    if (!user) {
      setError("User session missing. Please log in.");
      return;
    }

    setSubmitting(true);
    try {
      const created = await createEvent({
        ownerId: user.uid,
        name: name.trim(),
        purpose: purpose.trim(),
        audienceType
      });
      onEventCreated(created);
    } catch (err) {
      console.error("Create event error:", err);
      setError("Failed to create event. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const audienceOptions = [
    { type: "attendees", label: "Conference / Event Attendees", desc: "Keynotes, workshops, summits, webinars" },
    { type: "clients", label: "Clients & Customers", desc: "Product feedback, project handoffs, service reviews" },
    { type: "students", label: "Students & Workshop Participants", desc: "Course feedback, instructor evaluations" },
    { type: "team", label: "Team Members & Employees", desc: "Internal retros, pulse checks, policy feedback" },
    { type: "other", label: "General Public / Other", desc: "Open community polls, market research" },
  ];

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-[#F4F1EE] p-4 sm:p-8 md:p-12 flex items-center justify-center">
      <div className="max-w-3xl w-full bg-white border border-[#1A1A1A] shadow-[8px_8px_0px_0px_#1A1A1A] p-6 sm:p-10 relative">
        
        <div className="absolute -top-3 left-6 bg-[#E03E1A] text-white text-[10px] font-black uppercase tracking-widest px-3 py-1 border border-[#1A1A1A]">
          Step 01 / 03 — Define Context
        </div>

        <div className="mb-8 border-b border-[#1A1A1A] pb-6 mt-2">
          <h1 className="text-3xl sm:text-4xl font-serif italic text-[#1A1A1A] mb-2">
            Create Event or Project
          </h1>
          <p className="text-xs font-bold uppercase tracking-wider text-[#1A1A1A]/70">
            Provide key background context so FeedbackForge AI can draft high-precision questions.
          </p>
        </div>

        {error && (
          <div className="mb-6 p-4 border border-[#E03E1A] bg-[#E03E1A]/10 text-[#E03E1A] text-xs font-semibold">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs font-black uppercase tracking-widest text-[#1A1A1A]">
                01. Event or Project Name <span className="text-[#E03E1A]">*</span>
              </label>
              <span className="text-[10px] font-mono font-bold text-[#E03E1A] uppercase tracking-wider">
                Quick Demo Presets 👇
              </span>
            </div>

            <div className="flex flex-wrap gap-2 mb-3">
              <button
                type="button"
                onClick={() => {
                  setName("2-Day Tech Conference on AI");
                  setPurpose("Capturing attendee sentiment on AI integration workflows, 300 attendees across 3 tracks, speaker ratings, and venue pacing.");
                  setAudienceType("attendees");
                }}
                className="text-[10px] bg-[#1A1A1A] text-white hover:bg-[#E03E1A] font-bold px-2.5 py-1 transition-colors border border-[#1A1A1A] cursor-pointer"
              >
                + "2-Day Tech Conference on AI"
              </button>
              <button
                type="button"
                onClick={() => {
                  setName("30-Second Pitch Competition");
                  setPurpose("Evaluating 50 founder pitches, judge feedback, timing constraints, and audience voting experience.");
                  setAudienceType("attendees");
                }}
                className="text-[10px] bg-[#1A1A1A] text-white hover:bg-[#E03E1A] font-bold px-2.5 py-1 transition-colors border border-[#1A1A1A] cursor-pointer"
              >
                + "30-Sec Pitch Competition"
              </button>
              <button
                type="button"
                onClick={() => {
                  setName("Design Leadership Summit 2026");
                  setPurpose("Capturing executive sentiment on AI integration workflows within creative design teams.");
                  setAudienceType("clients");
                }}
                className="text-[10px] bg-[#1A1A1A] text-white hover:bg-[#E03E1A] font-bold px-2.5 py-1 transition-colors border border-[#1A1A1A] cursor-pointer"
              >
                + "Design Leadership Summit"
              </button>
            </div>

            <input
              type="text"
              required
              placeholder="e.g., 2-day tech conference on AI, 300 attendees, 3 tracks"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full bg-[#F4F1EE] border border-[#1A1A1A] px-4 py-3 text-sm font-medium focus:outline-none focus:border-[#E03E1A] focus:bg-white transition-all"
            />
            <p className="text-[10px] text-[#1A1A1A]/60 uppercase tracking-wide mt-1">
              Give your event or survey project a clear, descriptive title.
            </p>
          </div>

          <div>
            <label className="block text-xs font-black uppercase tracking-widest text-[#1A1A1A] mb-1.5">
              02. Purpose & Objectives <span className="text-[#E03E1A]">*</span>
            </label>
            <textarea
              rows={3}
              required
              placeholder="e.g., Capturing executive sentiment on AI integration workflows, identifying pain points in onboarding, measuring satisfaction with keynote presentations."
              value={purpose}
              onChange={(e) => setPurpose(e.target.value)}
              className="w-full bg-[#F4F1EE] border border-[#1A1A1A] px-4 py-3 text-sm font-medium focus:outline-none focus:border-[#E03E1A] focus:bg-white transition-all leading-relaxed"
            />
            <p className="text-[10px] text-[#1A1A1A]/60 uppercase tracking-wide mt-1">
              What decision or insights are you trying to drive with this feedback?
            </p>
          </div>

          <div>
            <label className="block text-xs font-black uppercase tracking-widest text-[#1A1A1A] mb-2">
              03. Primary Audience Type <span className="text-[#E03E1A]">*</span>
            </label>
            
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {audienceOptions.map((opt) => (
                <button
                  key={opt.type}
                  type="button"
                  onClick={() => setAudienceType(opt.type)}
                  className={`p-3.5 text-left border transition-all ${
                    audienceType === opt.type
                      ? "border-[#1A1A1A] bg-[#1A1A1A] text-white shadow-[3px_3px_0px_0px_#E03E1A]"
                      : "border-[#E5E5E5] bg-[#F4F1EE] text-[#1A1A1A] hover:border-[#1A1A1A]"
                  }`}
                >
                  <div className="font-bold text-xs uppercase tracking-wide mb-0.5">{opt.label}</div>
                  <div className={`text-[10px] ${audienceType === opt.type ? "text-white/70" : "text-[#1A1A1A]/60"}`}>
                    {opt.desc}
                  </div>
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between border-t border-[#1A1A1A] pt-6 mt-8">
            <button
              type="button"
              onClick={onCancel}
              className="text-xs font-black uppercase tracking-widest text-[#1A1A1A]/60 hover:text-[#1A1A1A] transition-colors"
            >
              ← Cancel & Return
            </button>

            <button
              type="submit"
              disabled={submitting}
              className="bg-[#E03E1A] text-white px-8 py-3.5 text-xs font-black uppercase tracking-widest hover:bg-[#1A1A1A] transition-all flex items-center gap-2 shadow-[4px_4px_0px_0px_#1A1A1A] disabled:opacity-50"
            >
              <span>Choose Feedback Type</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </form>

      </div>
    </div>
  );
};
