import React, { useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext.jsx";
import { getForms, getResponsesForForm, getEvents, publishForm, closeForm, deleteForm } from "../lib/db.js";
import { ImportModal } from "../components/ImportModal.jsx";
import { 
  Plus, 
  FileText, 
  BarChart3, 
  Share2, 
  Users, 
  Sparkles,
  Lock,
  Globe,
  Trash2,
  FileSpreadsheet,
  Upload
} from "lucide-react";

export const DashboardView = ({ onNavigate, onSelectForm }) => {
  const { user } = useAuth();
  const [forms, setForms] = useState([]);
  const [events, setEvents] = useState([]);
  const [responseCounts, setResponseCounts] = useState({});
  const [loading, setLoading] = useState(true);

  // Import modal state
  const [isImportOpen, setIsImportOpen] = useState(false);
  const [importTargetForm, setImportTargetForm] = useState(null);
  const [deletingId, setDeletingId] = useState(null);

  const loadDashboardData = async () => {
    if (!user) return;
    setLoading(true);
    try {
      const [userForms, userEvents] = await Promise.all([
        getForms(user.uid),
        getEvents(user.uid)
      ]);

      setForms(userForms);
      setEvents(userEvents);

      const counts = {};
      await Promise.all(
        userForms.map(async (f) => {
          const resps = await getResponsesForForm(f.id);
          counts[f.id] = resps.length;
        })
      );
      setResponseCounts(counts);
    } catch (err) {
      console.error("Dashboard data load error:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboardData();
  }, [user]);

  const handleDeleteForm = async (formItem) => {
    const confirmDelete = window.confirm(
      `Are you sure you want to permanently delete the form "${formItem.eventName}"?\n\nThis will remove the form structure and all collected responses.`
    );
    if (!confirmDelete) return;

    setDeletingId(formItem.id);
    try {
      await deleteForm(formItem.id);
      setForms((prev) => prev.filter((f) => f.id !== formItem.id));
    } catch (e) {
      console.error("Delete form error:", e);
      alert("Failed to delete form. Please try again.");
    } finally {
      setDeletingId(null);
    }
  };

  const handleToggleFormStatus = async (formItem) => {
    try {
      if (formItem.status === "closed") {
        await publishForm(formItem.id);
        setForms(prev => prev.map(f => f.id === formItem.id ? { ...f, status: "published" } : f));
      } else {
        await closeForm(formItem.id);
        setForms(prev => prev.map(f => f.id === formItem.id ? { ...f, status: "closed" } : f));
      }
    } catch (e) {
      console.error("Error toggling status:", e);
    }
  };

  const totalResponses = Object.values(responseCounts).reduce((a, b) => a + b, 0);
  const activePublishedCount = forms.filter(f => f.status === "published").length;

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-[#F4F1EE] p-4 sm:p-8 md:p-12">
      <div className="max-w-6xl mx-auto space-y-10">
        
        {/* Import Modal */}
        <ImportModal
          isOpen={isImportOpen}
          onClose={() => {
            setIsImportOpen(false);
            setImportTargetForm(null);
          }}
          targetForm={importTargetForm}
          user={user}
          onImportSuccess={(importedForm, count, navigateToAnalytics) => {
            loadDashboardData();
            if (navigateToAnalytics) {
              onSelectForm(importedForm.id);
              onNavigate("analytics");
            }
          }}
        />

        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 border-b border-[#1A1A1A] pb-8">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <span className="text-xs font-black uppercase tracking-widest text-[#E03E1A]">
                01. Workspace Dashboard
              </span>
              <span className="text-[10px] bg-[#1A1A1A] text-white px-2 py-0.5 font-mono">
                {forms.length} {forms.length === 1 ? 'FORM' : 'FORMS'}
              </span>
            </div>
            <h1 className="text-4xl sm:text-5xl font-serif italic text-[#1A1A1A]">
              Events & Feedback Forms
            </h1>
            <p className="text-xs font-medium text-[#1A1A1A]/70 uppercase tracking-wider mt-1">
              Manage custom AI survey drafts, publish live links, or import external CSV/Google Form data for AI analysis.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              onClick={() => {
                setImportTargetForm(null);
                setIsImportOpen(true);
              }}
              className="bg-white border-2 border-[#1A1A1A] text-[#1A1A1A] px-4 py-3 text-xs font-black uppercase tracking-widest hover:bg-[#F4F1EE] active:scale-95 transition-all shadow-[3px_3px_0px_0px_#1A1A1A] flex items-center gap-2 cursor-pointer"
            >
              <FileSpreadsheet className="w-4 h-4 text-[#E03E1A]" />
              <span>Import CSV / Link</span>
            </button>

            <button
              onClick={() => onNavigate("create-event")}
              className="bg-[#E03E1A] text-white px-6 py-3 text-xs font-black uppercase tracking-widest hover:bg-[#1A1A1A] hover:scale-[1.02] active:scale-95 transition-all shadow-[4px_4px_0px_0px_#1A1A1A] flex items-center gap-2 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Create New Event Form</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="bg-white border border-[#1A1A1A] p-6 shadow-[3px_3px_0px_0px_#1A1A1A]">
            <span className="text-[10px] font-black uppercase tracking-widest text-[#1A1A1A]/50 block mb-1">
              Total Forms Created
            </span>
            <div className="text-3xl font-serif font-bold text-[#1A1A1A]">{forms.length}</div>
          </div>

          <div className="bg-white border border-[#1A1A1A] p-6 shadow-[3px_3px_0px_0px_#1A1A1A]">
            <span className="text-[10px] font-black uppercase tracking-widest text-[#1A1A1A]/50 block mb-1">
              Active Published Forms
            </span>
            <div className="text-3xl font-serif font-bold text-[#E03E1A]">{activePublishedCount}</div>
          </div>

          <div className="bg-white border border-[#1A1A1A] p-6 shadow-[3px_3px_0px_0px_#1A1A1A]">
            <span className="text-[10px] font-black uppercase tracking-widest text-[#1A1A1A]/50 block mb-1">
              Total Submissions Collected
            </span>
            <div className="text-3xl font-serif font-bold text-[#1A1A1A]">{totalResponses}</div>
          </div>
        </div>

        {loading ? (
          <div className="bg-white border border-[#1A1A1A] p-12 text-center text-xs font-mono uppercase tracking-widest">
            Loading events and forms from database...
          </div>
        ) : forms.length === 0 ? (
          <div className="bg-white border border-[#1A1A1A] p-12 text-center space-y-4 shadow-[4px_4px_0px_0px_#1A1A1A]">
            <div className="w-12 h-12 bg-[#F4F1EE] border border-[#1A1A1A] mx-auto flex items-center justify-center">
              <Sparkles className="w-6 h-6 text-[#E03E1A]" />
            </div>
            <h3 className="text-2xl font-serif italic text-[#1A1A1A]">No Feedback Forms Created Yet</h3>
            <p className="text-xs max-w-md mx-auto text-[#1A1A1A]/70 uppercase tracking-wider leading-relaxed">
              Enter an event or project name to let FeedbackForge AI generate a tailored survey draft in seconds.
            </p>
            <button
              onClick={() => onNavigate("create-event")}
              className="bg-[#1A1A1A] text-white px-6 py-3 text-xs font-black uppercase tracking-widest hover:bg-[#E03E1A] transition-colors inline-flex items-center gap-2"
            >
              <Plus className="w-4 h-4" />
              <span>Create Your First Form</span>
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            <h2 className="text-xs font-black uppercase tracking-widest text-[#1A1A1A]/80 border-b border-[#E5E5E5] pb-2">
              Active Forms Catalog ({forms.length})
            </h2>

            <div className="grid grid-cols-1 gap-4">
              {forms.map((form) => {
                const count = responseCounts[form.id] || 0;
                return (
                  <div
                    key={form.id}
                    className="bg-white border border-[#1A1A1A] p-6 shadow-[4px_4px_0px_0px_#1A1A1A] hover:shadow-[6px_6px_0px_0px_#1A1A1A] transition-all flex flex-col md:flex-row md:items-center justify-between gap-6 relative group"
                  >
                    <div className="space-y-2 max-w-xl">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className={`text-[10px] font-black uppercase tracking-widest px-2 py-0.5 border border-[#1A1A1A] ${
                          form.status === "published" 
                            ? "bg-emerald-200 text-emerald-950" 
                            : form.status === "closed"
                            ? "bg-stone-200 text-stone-800"
                            : "bg-amber-200 text-amber-950"
                        }`}>
                          {form.status.toUpperCase()}
                        </span>

                        <span className="text-[10px] font-mono bg-[#F4F1EE] border border-[#E5E5E5] px-2 py-0.5 text-[#1A1A1A]/80 uppercase">
                          Preset: {form.feedbackType.replace("_", " ")}
                        </span>

                        <span className="text-[10px] font-mono opacity-50">
                          {new Date(form.createdAt).toLocaleDateString()}
                        </span>
                      </div>

                      <h3 className="text-2xl font-serif italic text-[#1A1A1A] group-hover:text-[#E03E1A] transition-colors">
                        {form.eventName}
                      </h3>

                      <p className="text-xs text-[#1A1A1A]/80 line-clamp-2 leading-relaxed">
                        {form.eventPurpose}
                      </p>

                      <div className="flex items-center gap-4 text-[10px] font-bold uppercase tracking-widest text-[#1A1A1A]/60 pt-1">
                        <span className="flex items-center gap-1">
                          <Users className="w-3 h-3 text-[#E03E1A]" />
                          Audience: {form.audienceType}
                        </span>
                        <span>•</span>
                        <span>{form.questions?.length || 0} Questions</span>
                      </div>
                    </div>

                    <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-4 border-t md:border-t-0 md:border-l border-[#E5E5E5] pt-4 md:pt-0 md:pl-6 shrink-0">
                      <div className="text-left md:text-right pr-2">
                        <span className="text-[10px] font-black uppercase tracking-widest text-[#1A1A1A]/50 block">
                          Responses
                        </span>
                        <span className="text-2xl font-serif font-bold text-[#1A1A1A]">
                          {count}
                        </span>
                      </div>

                      <div className="flex flex-wrap md:flex-col gap-2">
                        <button
                          onClick={() => handleToggleFormStatus(form)}
                          title={form.status === "closed" ? "Re-open Form for new submissions" : "Stop accepting responses for this form"}
                          className={`flex-1 md:flex-none border border-[#1A1A1A] px-3 py-1.5 text-[10px] font-black uppercase tracking-widest transition-colors flex items-center justify-center gap-1.5 ${
                            form.status === "closed"
                              ? "bg-emerald-600 text-white hover:bg-emerald-700"
                              : "bg-[#E03E1A] text-white hover:bg-red-700"
                          }`}
                        >
                          {form.status === "closed" ? (
                            <>
                              <Globe className="w-3 h-3" />
                              <span>Reopen Form</span>
                            </>
                          ) : (
                            <>
                              <Lock className="w-3 h-3" />
                              <span>Stop Responses</span>
                            </>
                          )}
                        </button>

                        <button
                          onClick={() => {
                            onSelectForm(form.id);
                            onNavigate("editor");
                          }}
                          className="flex-1 md:flex-none border border-[#1A1A1A] bg-white hover:bg-[#1A1A1A] hover:text-white px-3 py-1.5 text-[10px] font-black uppercase tracking-widest transition-colors flex items-center justify-center gap-1.5"
                        >
                          <FileText className="w-3 h-3" />
                          <span>Edit Form</span>
                        </button>

                        <button
                          onClick={() => {
                            onSelectForm(form.id);
                            onNavigate("publish");
                          }}
                          className="flex-1 md:flex-none border border-[#1A1A1A] bg-[#F4F1EE] hover:bg-[#E03E1A] hover:text-white px-3 py-1.5 text-[10px] font-black uppercase tracking-widest transition-colors flex items-center justify-center gap-1.5"
                        >
                          <Share2 className="w-3 h-3" />
                          <span>Share / Link</span>
                        </button>

                        <button
                          onClick={() => {
                            onSelectForm(form.id);
                            onNavigate("analytics");
                          }}
                          className="flex-1 md:flex-none border border-[#1A1A1A] bg-[#1A1A1A] text-white hover:bg-[#E03E1A] px-3 py-1.5 text-[10px] font-black uppercase tracking-widest transition-colors flex items-center justify-center gap-1.5"
                        >
                          <BarChart3 className="w-3 h-3" />
                          <span>Analytics ({count})</span>
                        </button>

                        <button
                          onClick={() => {
                            setImportTargetForm(form);
                            setIsImportOpen(true);
                          }}
                          title="Import CSV or Google Form data into this form"
                          className="flex-1 md:flex-none border border-[#1A1A1A] bg-emerald-50 text-emerald-900 hover:bg-emerald-600 hover:text-white px-3 py-1.5 text-[10px] font-black uppercase tracking-widest transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          <FileSpreadsheet className="w-3 h-3 text-emerald-700 hover:text-white" />
                          <span>Import Data</span>
                        </button>

                        <button
                          onClick={() => handleDeleteForm(form)}
                          disabled={deletingId === form.id}
                          title="Permanently remove this form and all responses"
                          className="flex-1 md:flex-none border border-red-800 bg-red-50 text-red-900 hover:bg-red-800 hover:text-white px-3 py-1.5 text-[10px] font-black uppercase tracking-widest transition-colors flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                        >
                          <Trash2 className="w-3 h-3 text-red-700" />
                          <span>{deletingId === form.id ? "Deleting..." : "Delete Form"}</span>
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

      </div>
    </div>
  );
};
