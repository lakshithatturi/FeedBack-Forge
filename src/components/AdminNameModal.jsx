import React, { useState } from "react";
import { UserCheck, ShieldCheck, ArrowRight, Edit3 } from "lucide-react";
import { useAuth } from "../context/AuthContext.jsx";

export function AdminNameModal({ isOpen, onClose, isEditing = false }) {
  const { user, updateAdminName } = useAuth();
  const [nameInput, setNameInput] = useState(user?.displayName || "");
  const [error, setError] = useState("");

  if (!isOpen) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    const clean = nameInput.trim();
    if (!clean) {
      setError("Please enter an admin name to proceed.");
      return;
    }
    updateAdminName(clean);
    setError("");
    if (onClose) onClose();
  };

  const handleUseDefault = () => {
    updateAdminName("Lead Editor");
    setError("");
    if (onClose) onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#1A1A1A]/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-[#F4F1EE] border-2 border-[#1A1A1A] p-6 sm:p-8 max-w-lg w-full shadow-[8px_8px_0px_0px_#1A1A1A] relative space-y-6 animate-in fade-in zoom-in duration-150">
        <div className="flex items-center justify-between border-b-2 border-[#1A1A1A] pb-4">
          <div className="flex items-center gap-2">
            <span className="bg-[#E03E1A] text-white text-[10px] font-black uppercase tracking-widest px-2 py-0.5 border border-[#1A1A1A]">
              Admin Identity
            </span>
            <span className="bg-[#1A1A1A] text-white text-[10px] font-mono px-2 py-0.5">
              Workspace Access
            </span>
          </div>

          {isEditing && (
            <button
              onClick={onClose}
              className="text-xs font-bold uppercase tracking-wider text-[#1A1A1A] hover:text-[#E03E1A] cursor-pointer"
            >
              Close ✕
            </button>
          )}
        </div>

        <div className="space-y-2">
          <div className="flex items-center gap-2 text-[#E03E1A]">
            <ShieldCheck className="w-6 h-6 shrink-0" />
            <h2 className="font-serif text-2xl sm:text-3xl font-bold text-[#1A1A1A]">
              {isEditing ? "Update Admin Name" : "Welcome, Administrator"}
            </h2>
          </div>
          <p className="text-xs text-[#1A1A1A]/80 leading-relaxed font-medium">
            {isEditing 
              ? "Change the name associated with your forms, generated AI feedback, and admin logs."
              : "What is your name? Please enter your administrator name to access the event management workspace."}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <label className="text-[10px] font-black uppercase tracking-widest text-[#1A1A1A] block">
              Admin Name <span className="text-[#E03E1A]">*</span>
            </label>
            <div className="relative">
              <input
                type="text"
                autoFocus
                placeholder="e.g. Sarah Jenkins or Event Host"
                value={nameInput}
                onChange={(e) => {
                  setNameInput(e.target.value);
                  if (error) setError("");
                }}
                className={`w-full bg-white border-2 border-[#1A1A1A] px-4 py-3 text-sm font-bold text-[#1A1A1A] focus:outline-none focus:border-[#E03E1A] shadow-[3px_3px_0px_0px_#1A1A1A] ${
                  error ? "border-[#E03E1A] bg-red-50" : ""
                }`}
              />
            </div>
            {error && (
              <p className="text-[10px] font-bold text-[#E03E1A]">{error}</p>
            )}
          </div>

          <div className="pt-2 flex flex-col sm:flex-row items-center justify-between gap-3">
            {!isEditing && (
              <button
                type="button"
                onClick={handleUseDefault}
                className="w-full sm:w-auto text-xs font-mono font-bold text-[#1A1A1A]/60 hover:text-[#1A1A1A] underline cursor-pointer py-2"
              >
                Use "Lead Editor"
              </button>
            )}

            <button
              type="submit"
              className="w-full sm:w-auto bg-[#1A1A1A] hover:bg-[#E03E1A] text-white px-6 py-3 text-xs font-bold uppercase tracking-widest border-2 border-[#1A1A1A] flex items-center justify-center gap-2 shadow-[3px_3px_0px_0px_#1A1A1A] active:translate-x-0.5 active:translate-y-0.5 transition-all cursor-pointer ml-auto"
            >
              <span>{isEditing ? "Save Name" : "Enter Admin Workspace"}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
