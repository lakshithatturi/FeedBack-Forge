import React, { useEffect, useState } from "react";
import { AuthProvider, useAuth } from "./context/AuthContext.jsx";
import { Header } from "./components/Header.jsx";
import { AdminNameModal } from "./components/AdminNameModal.jsx";
import { DashboardView } from "./views/DashboardView.jsx";
import { CreateEventView } from "./views/CreateEventView.jsx";
import { FeedbackTypeSelector } from "./views/FeedbackTypeSelector.jsx";
import { FormEditorView } from "./views/FormEditorView.jsx";
import { PublishView } from "./views/PublishView.jsx";
import { PublicFormView } from "./views/PublicFormView.jsx";
import { AnalyticsView } from "./views/AnalyticsView.jsx";
import { getFormById, seedInitialSampleDataIfEmpty } from "./lib/db.js";
import { Loader2 } from "lucide-react";

function MainAppContent() {
  const { user, adminName, loading: authLoading } = useAuth();

  const [showAdminPrompt, setShowAdminPrompt] = useState(false);

  const [currentView, setCurrentView] = useState(() => {
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      if (params.get("formId") || params.get("view") === "public") {
        return "public";
      }
    }
    return "dashboard";
  });

  useEffect(() => {
    if (currentView !== "public" && (!adminName || !adminName.trim())) {
      setShowAdminPrompt(true);
    }
  }, [adminName, currentView]);

  const [selectedFormId, setSelectedFormId] = useState(() => {
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      return params.get("formId");
    }
    return null;
  });

  const [currentForm, setCurrentForm] = useState(null);
  const [currentEvent, setCurrentEvent] = useState(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const formIdParam = params.get("formId");
    const viewParam = params.get("view");

    if (formIdParam) {
      setSelectedFormId(formIdParam);
      if (viewParam === "public") {
        setCurrentView("public");
      }
    }
  }, []);

  useEffect(() => {
    async function syncForm() {
      if (selectedFormId && currentView !== "public") {
        const fetched = await getFormById(selectedFormId);
        if (fetched) setCurrentForm(fetched);
      }
    }
    syncForm();
  }, [selectedFormId, currentView]);

  useEffect(() => {
    seedInitialSampleDataIfEmpty(user?.uid || "usr_editorial_lead");
  }, [user]);

  if (authLoading) {
    return (
      <div className="h-screen bg-[#F4F1EE] flex flex-col items-center justify-center space-y-4">
        <Loader2 className="w-8 h-8 animate-spin text-[#E03E1A]" />
        <div className="text-xs font-black uppercase tracking-widest text-[#1A1A1A]">
          Loading FeedbackForge Application...
        </div>
      </div>
    );
  }

  if (currentView === "public") {
    const params = new URLSearchParams(window.location.search);
    const publicFormId = params.get("formId") || selectedFormId || "form_sample_101";

    return <PublicFormView formId={publicFormId} />;
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#F4F1EE] font-sans selection:bg-[#E03E1A] selection:text-white">
      <Header 
        currentView={currentView} 
        onNavigate={(v) => setCurrentView(v)}
        selectedFormId={selectedFormId} 
      />

      <main className="flex-1">
        {currentView === "dashboard" && (
          <DashboardView
            onNavigate={(v) => setCurrentView(v)}
            onSelectForm={(formId) => {
              setSelectedFormId(formId);
            }}
          />
        )}

        {currentView === "create-event" && (
          <CreateEventView
            onEventCreated={(ev) => {
              setCurrentEvent(ev);
              setCurrentView("preset-select");
            }}
            onCancel={() => setCurrentView("dashboard")}
          />
        )}

        {currentView === "preset-select" && currentEvent && (
          <FeedbackTypeSelector
            event={currentEvent}
            onFormGenerated={(generatedForm) => {
              setCurrentForm(generatedForm);
              setSelectedFormId(generatedForm.id);
              setCurrentView("editor");
            }}
            onBack={() => setCurrentView("create-event")}
          />
        )}

        {currentView === "editor" && currentForm && (
          <FormEditorView
            form={currentForm}
            onFormUpdated={(updated) => setCurrentForm(updated)}
            onPublish={(published) => {
              setCurrentForm(published);
              setCurrentView("publish");
            }}
            onBack={() => setCurrentView("dashboard")}
          />
        )}

        {currentView === "publish" && currentForm && (
          <PublishView
            form={currentForm}
            onFormUpdated={(updated) => setCurrentForm(updated)}
            onNavigate={(v) => setCurrentView(v)}
          />
        )}

        {currentView === "analytics" && currentForm && (
          <AnalyticsView
            form={currentForm}
            onNavigate={(v) => setCurrentView(v)}
          />
        )}
      </main>

      <footer className="border-t border-[#1A1A1A] bg-white py-3 px-6 sm:px-8 flex flex-col sm:flex-row items-center justify-between text-[10px] font-mono uppercase tracking-widest text-[#1A1A1A]/70 gap-2">
        <div className="flex items-center gap-4">
          <span className="font-bold text-[#1A1A1A]">FeedbackForge v2.5.0</span>
          <span>•</span>
          <span className="text-[#E03E1A]">● Gemini 2.5 Flash Active</span>
        </div>
        <div className="flex items-center gap-4">
          <span>Editorial Aesthetic Engine</span>
          <span>•</span>
          <span>Admin: {user?.displayName || "Admin"}</span>
        </div>
      </footer>

      <AdminNameModal
        isOpen={showAdminPrompt}
        onClose={() => setShowAdminPrompt(false)}
        isEditing={false}
      />
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <MainAppContent />
    </AuthProvider>
  );
}
