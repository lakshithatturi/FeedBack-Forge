import React, { useState } from "react";
import { useAuth } from "../context/AuthContext.jsx";
import { PlusCircle, LayoutDashboard, FileText, Edit3, UserCheck } from "lucide-react";
import { AdminNameModal } from "./AdminNameModal.jsx";

export const Header = ({ currentView, onNavigate, selectedFormId }) => {
  const { user } = useAuth();
  const [isModalOpen, setIsModalOpen] = useState(false);

  const getInitials = (name, email) => {
    if (name) {
      const parts = name.trim().split(" ");
      if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
      return name.substring(0, 2).toUpperCase();
    }
    if (email) return email.substring(0, 2).toUpperCase();
    return "AD";
  };

  const adminNameDisplay = user?.displayName || "Admin";

  return (
    <>
      <nav className="h-16 border-b border-[#1A1A1A] flex items-center justify-between px-4 sm:px-8 bg-white sticky top-0 z-40">
        <div className="flex items-center gap-6 md:gap-12">
          <button 
            onClick={() => onNavigate("dashboard")}
            className="flex items-center gap-2 text-left group cursor-pointer"
          >
            <span className="font-black text-xl md:text-2xl tracking-tighter uppercase text-[#1A1A1A] group-hover:text-[#E03E1A] transition-colors">
              FeedbackForge
            </span>
            <span className="hidden sm:inline-block text-[9px] bg-[#E03E1A] text-white px-1.5 py-0.5 font-bold uppercase tracking-widest">
              AI
            </span>
          </button>

          <div className="flex gap-4 md:gap-8 text-xs font-bold uppercase tracking-widest">
            <button
              onClick={() => onNavigate("dashboard")}
              className={`flex items-center gap-1.5 pb-1 transition-all cursor-pointer ${
                currentView === "dashboard"
                  ? "border-b-2 border-[#1A1A1A] text-[#1A1A1A]"
                  : "opacity-40 hover:opacity-100 text-[#1A1A1A]"
              }`}
            >
              <LayoutDashboard className="w-3.5 h-3.5" />
              <span>Dashboard</span>
            </button>

            <button
              onClick={() => onNavigate("create-event")}
              className={`flex items-center gap-1.5 pb-1 transition-all cursor-pointer ${
                currentView === "create-event" || currentView === "preset-select" || currentView === "editor"
                  ? "border-b-2 border-[#E03E1A] text-[#E03E1A]"
                  : "opacity-40 hover:opacity-100 text-[#1A1A1A]"
              }`}
            >
              <PlusCircle className="w-3.5 h-3.5 text-[#E03E1A]" />
              <span className="text-[#E03E1A]">New Form</span>
            </button>

            {selectedFormId && (
              <button
                onClick={() => onNavigate("editor")}
                className={`hidden md:flex items-center gap-1.5 pb-1 transition-all cursor-pointer ${
                  currentView === "editor"
                    ? "border-b-2 border-[#1A1A1A] text-[#1A1A1A]"
                    : "opacity-40 hover:opacity-100 text-[#1A1A1A]"
                }`}
              >
                <FileText className="w-3.5 h-3.5" />
                <span>Editor</span>
              </button>
            )}
          </div>
        </div>

        <div className="flex items-center gap-3 md:gap-4">
          <div className="flex items-center gap-2 bg-[#F4F1EE] border border-[#1A1A1A] p-1.5 pl-3 pr-2">
            <div className="flex flex-col text-right">
              <span className="text-[9px] font-black uppercase tracking-widest text-[#E03E1A]">Admin Host</span>
              <span className="text-xs font-bold text-[#1A1A1A] truncate max-w-[130px]">
                {adminNameDisplay}
              </span>
            </div>

            <div 
              title={`Admin: ${adminNameDisplay}`}
              className="w-7 h-7 rounded-full bg-[#1A1A1A] text-white flex items-center justify-center text-[11px] font-bold border border-[#1A1A1A] shrink-0"
            >
              {getInitials(adminNameDisplay, user?.email)}
            </div>

            <button
              onClick={() => setIsModalOpen(true)}
              title="Edit Admin Name"
              className="p-1 hover:bg-white text-[#1A1A1A] border border-transparent hover:border-[#1A1A1A] transition-all cursor-pointer ml-1"
            >
              <Edit3 className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </nav>

      <AdminNameModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        isEditing={true}
      />
    </>
  );
};
