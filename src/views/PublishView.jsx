import React, { useState } from "react";
import { publishForm, closeForm, seedDemoResponsesForForm } from "../lib/db.js";
import { QRCodeSVG } from "qrcode.react";
import { 
  Copy, 
  Check, 
  ExternalLink, 
  ArrowLeft, 
  BarChart3,
  Globe,
  Lock,
  FileSpreadsheet,
  Sparkles,
  Loader2
} from "lucide-react";

export const PublishView = ({ form, onFormUpdated, onNavigate }) => {
  const [copied, setCopied] = useState(false);
  const [updatingStatus, setUpdatingStatus] = useState(false);
  const [seeding, setSeeding] = useState(false);

  const baseUrl = window.location.origin;
  const publicFormUrl = `${baseUrl}/?view=public&formId=${form.id}`;

  const handleCopyLink = () => {
    navigator.clipboard.writeText(publicFormUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  const handleSeedDemo = async () => {
    setSeeding(true);
    try {
      await seedDemoResponsesForForm(form);
      onNavigate("analytics");
    } catch (e) {
      console.error("Seed error:", e);
    } finally {
      setSeeding(false);
    }
  };

  const handleToggleStatus = async () => {
    setUpdatingStatus(true);
    try {
      if (form.status === "published") {
        const closed = await closeForm(form.id);
        if (closed) onFormUpdated(closed);
      } else {
        const published = await publishForm(form.id);
        if (published) onFormUpdated(published);
      }
    } catch (e) {
      console.error("Status toggle error:", e);
    } finally {
      setUpdatingStatus(false);
    }
  };

  const isOpen = form.status === "published";

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-[#F4F1EE] p-4 sm:p-8 md:p-12 flex items-center justify-center">
      <div className="max-w-3xl w-full space-y-8">
        
        <div className="bg-white border border-[#1A1A1A] p-6 sm:p-10 shadow-[6px_6px_0px_0px_#1A1A1A] relative">
          
          <div className="flex items-center justify-between border-b border-[#1A1A1A] pb-6 mb-8">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <span className="text-[10px] font-black uppercase tracking-widest bg-[#E03E1A] text-white px-2 py-0.5">
                  Publishing & Distribution
                </span>
                <span className={`text-[10px] font-black uppercase tracking-widest px-2 py-0.5 border border-[#1A1A1A] ${
                  isOpen ? "bg-emerald-200 text-emerald-950" : "bg-stone-200 text-stone-800"
                }`}>
                  {form.status.toUpperCase()}
                </span>
              </div>
              <h1 className="text-3xl font-serif italic text-[#1A1A1A]">{form.eventName}</h1>
              <p className="text-xs text-[#1A1A1A]/70 uppercase font-bold tracking-wider mt-1">
                Share this link or QR code with respondents. Unique email deduplication is active.
              </p>
            </div>

            <button
              onClick={() => onNavigate("dashboard")}
              className="p-2 border border-[#1A1A1A] hover:bg-[#1A1A1A] hover:text-white transition-colors"
              title="Return to Dashboard"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-start">
            
            <div className="md:col-span-7 space-y-6">
              
              <div>
                <label className="block text-[10px] font-black uppercase tracking-widest text-[#1A1A1A]/70 mb-1.5">
                  01. Direct Public Survey URL (Instant Feedback)
                </label>
                <div className="flex border border-[#1A1A1A]">
                  <input
                    type="text"
                    readOnly
                    value={publicFormUrl}
                    className="flex-1 bg-[#F4F1EE] px-3 py-2.5 text-xs font-mono focus:outline-none select-all text-[#1A1A1A]"
                  />
                  <button
                    onClick={handleCopyLink}
                    className="bg-[#1A1A1A] text-white px-4 text-xs font-black uppercase tracking-widest hover:bg-[#E03E1A] transition-colors flex items-center gap-1.5 shrink-0"
                  >
                    {copied ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-400" />
                        <span>Copied!</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>Copy</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-black uppercase tracking-widest text-[#1A1A1A]/70 mb-1.5">
                  02. Live Interactive Form (Google Forms API & AWS Sync Ready)
                </label>
                <div className="flex border border-[#1A1A1A]">
                  <input
                    type="text"
                    readOnly
                    value={publicFormUrl}
                    className="flex-1 bg-[#F4F1EE] px-3 py-2.5 text-xs font-mono focus:outline-none select-all text-[#1A1A1A]"
                  />
                  <a
                    href={publicFormUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="bg-white border-l border-[#1A1A1A] text-[#1A1A1A] px-3 text-xs font-black uppercase tracking-widest hover:bg-[#F4F1EE] transition-colors flex items-center gap-1 shrink-0 py-2.5"
                  >
                    <span>Open Live Form</span>
                    <ExternalLink className="w-3.5 h-3.5 text-[#E03E1A]" />
                  </a>
                </div>
              </div>

              <div className="bg-white border-2 border-[#1A1A1A] p-5 shadow-[4px_4px_0px_0px_#1A1A1A] space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className={`w-3 h-3 rounded-full ${isOpen ? "bg-emerald-500 animate-pulse" : "bg-red-500"}`} />
                    <span className="font-black text-xs uppercase tracking-widest text-[#1A1A1A]">
                      Response Collection Control
                    </span>
                  </div>

                  <span className={`text-[10px] font-black uppercase tracking-widest px-2.5 py-0.5 border border-[#1A1A1A] ${
                    isOpen ? "bg-emerald-100 text-emerald-900" : "bg-red-100 text-red-900"
                  }`}>
                    {isOpen ? "Currently Accepting Responses" : "Responses Paused / Closed"}
                  </span>
                </div>

                <p className="text-xs text-[#1A1A1A]/70 font-medium">
                  {isOpen 
                    ? "Your public form link and QR code are active. Click below if you wish to pause or halt incoming survey submissions." 
                    : "Form is closed to new submissions. Respondents visiting the public link will see a Collection Closed screen."}
                </p>

                <div className="pt-1">
                  <button
                    onClick={handleToggleStatus}
                    disabled={updatingStatus}
                    className={`w-full py-3 px-4 text-xs font-black uppercase tracking-widest border-2 border-[#1A1A1A] flex items-center justify-center gap-2 shadow-[3px_3px_0px_0px_#1A1A1A] active:translate-x-0.5 active:translate-y-0.5 transition-all cursor-pointer ${
                      isOpen 
                        ? "bg-[#E03E1A] hover:bg-red-700 text-white" 
                        : "bg-emerald-600 hover:bg-emerald-700 text-white"
                    }`}
                  >
                    {isOpen ? (
                      <>
                        <Lock className="w-4 h-4" />
                        <span>Stop Accepting Responses (Close Form)</span>
                      </>
                    ) : (
                      <>
                        <Globe className="w-4 h-4" />
                        <span>Re-Open Form (Resume Accepting Responses)</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              <div className="p-4 border-2 border-dashed border-[#E03E1A] bg-[#E03E1A]/5 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-black uppercase tracking-widest text-[#E03E1A] flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Live Hackathon Demo Mode</span>
                  </span>
                  <span className="text-[9px] font-mono bg-[#E03E1A] text-white px-1.5 py-0.5">3-Min Pitch Helper</span>
                </div>
                <p className="text-[11px] text-[#1A1A1A]/80 font-medium leading-relaxed">
                  Need mock responses immediately for your presentation? Seed 5 realistic attendee responses with 1 click to test AI Insights!
                </p>
                <button
                  onClick={handleSeedDemo}
                  disabled={seeding}
                  className="w-full bg-[#1A1A1A] text-white py-2.5 text-xs font-black uppercase tracking-widest hover:bg-[#E03E1A] transition-colors flex items-center justify-center gap-2 border border-[#1A1A1A] shadow-[2px_2px_0px_0px_#E03E1A]"
                >
                  {seeding ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin text-white" />
                      <span>Seeding 5 Demo Responses...</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-3.5 h-3.5 text-[#E03E1A]" />
                      <span>Seed Demo Responses & View AI Analytics</span>
                    </>
                  )}
                </button>
              </div>

              <div className="flex gap-3 pt-2">
                <a
                  href={publicFormUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1 border border-[#1A1A1A] bg-white py-3 text-xs font-black uppercase tracking-widest text-[#1A1A1A] hover:bg-[#F4F1EE] transition-colors flex items-center justify-center gap-2 shadow-[2px_2px_0px_0px_#1A1A1A]"
                >
                  <Globe className="w-4 h-4 text-[#E03E1A]" />
                  <span>Open Public Form</span>
                  <ExternalLink className="w-3.5 h-3.5 opacity-50" />
                </a>

                <button
                  onClick={() => onNavigate("analytics")}
                  className="flex-1 bg-[#1A1A1A] text-white py-3 text-xs font-black uppercase tracking-widest hover:bg-[#E03E1A] transition-colors flex items-center justify-center gap-2 shadow-[2px_2px_0px_0px_#1A1A1A]"
                >
                  <BarChart3 className="w-4 h-4 text-[#E03E1A]" />
                  <span>View Analytics</span>
                </button>
              </div>

            </div>

            <div className="md:col-span-5 flex flex-col items-center justify-center p-6 bg-[#F4F1EE] border border-[#1A1A1A] text-center space-y-4">
              <span className="text-[10px] font-black uppercase tracking-widest text-[#1A1A1A]">
                Scan to Open on Mobile
              </span>

              <div className="bg-white p-4 border border-[#1A1A1A] shadow-[4px_4px_0px_0px_#1A1A1A]">
                <QRCodeSVG
                  value={publicFormUrl}
                  size={160}
                  bgColor={"#FFFFFF"}
                  fgColor={"#1A1A1A"}
                  level={"M"}
                />
              </div>

              <p className="text-[10px] text-[#1A1A1A]/70 uppercase tracking-widest font-mono">
                FeedbackForge • QR Key #{form.id.substring(0, 8)}
              </p>
            </div>

          </div>

        </div>

      </div>
    </div>
  );
};
