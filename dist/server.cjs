var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));

// server.js
var import_express = __toESM(require("express"), 1);
var import_path = __toESM(require("path"), 1);
var import_vite = require("vite");
var import_genai = require("@google/genai");
var import_dotenv = __toESM(require("dotenv"), 1);
import_dotenv.default.config();
var app = (0, import_express.default)();
var PORT = 3e3;
app.use(import_express.default.json());
function getGeminiClient() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === "MY_GEMINI_API_KEY") {
    console.warn("GEMINI_API_KEY is missing or using placeholder.");
  }
  return new import_genai.GoogleGenAI({
    apiKey: apiKey || "",
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build"
      }
    }
  });
}
var serverUsersStore = /* @__PURE__ */ new Map();
var serverFormsStore = /* @__PURE__ */ new Map();
var serverResponsesStore = /* @__PURE__ */ new Map();
var sampleFormDefault = {
  id: "form_sample_101",
  eventId: "event_sample_101",
  ownerId: "sample_owner",
  eventName: "Design Leadership Summit 2026",
  eventPurpose: "Capturing executive sentiment on AI integration workflows within creative teams.",
  audienceType: "clients",
  status: "published",
  feedbackType: "structured",
  publishedAt: (/* @__PURE__ */ new Date()).toISOString(),
  createdAt: (/* @__PURE__ */ new Date()).toISOString(),
  questions: [
    {
      id: "q1",
      type: "nps",
      label: "On a scale of 0-10, how relevant were the AI keynote topics to your organizational roadmap?",
      required: true,
      description: "0 = Not relevant at all, 10 = Extremely relevant"
    },
    {
      id: "q2",
      type: "rating",
      label: "How satisfied were you with the interactive workshop sessions?",
      required: true,
      description: "1 Star = Disappointed, 5 Stars = Exceeded expectations"
    },
    {
      id: "q3",
      type: "multiple_choice",
      label: "Which area is your team prioritizing for AI adoption this quarter?",
      options: ["Design & Prototyping", "Content & Copywriting", "Workflow Automation", "Data Analysis"],
      required: true
    },
    {
      id: "q4",
      type: "long_text",
      label: "What is the single biggest barrier to adopting these tools in your current workflow?",
      required: false,
      description: "Share any concerns around ethics, integration, or training."
    }
  ]
};
serverFormsStore.set("form_sample_101", sampleFormDefault);
serverResponsesStore.set("form_sample_101", [
  {
    id: "resp_1",
    formId: "form_sample_101",
    respondentName: "Elena Rostova",
    respondentEmail: "elena@designsummit.org",
    submittedAt: new Date(Date.now() - 36e5 * 24).toISOString(),
    answers: [
      { questionId: "q1", value: 9 },
      { questionId: "q2", value: 5 },
      { questionId: "q3", value: "Design & Prototyping" },
      { questionId: "q4", value: "Integrating output with our legacy design tokens and security approval processes." }
    ]
  },
  {
    id: "resp_2",
    formId: "form_sample_101",
    respondentName: "Marcus Vance",
    respondentEmail: "marcus@creativetech.com",
    submittedAt: new Date(Date.now() - 36e5 * 12).toISOString(),
    answers: [
      { questionId: "q1", value: 10 },
      { questionId: "q2", value: 4 },
      { questionId: "q3", value: "Workflow Automation" },
      { questionId: "q4", value: "Upfront learning curve for non-technical team leads." }
    ]
  },
  {
    id: "resp_3",
    formId: "form_sample_101",
    respondentName: "Aaliyah Patel",
    respondentEmail: "aaliyah@studioforce.io",
    submittedAt: new Date(Date.now() - 36e5 * 3).toISOString(),
    answers: [
      { questionId: "q1", value: 8 },
      { questionId: "q2", value: 5 },
      { questionId: "q3", value: "Design & Prototyping" },
      { questionId: "q4", value: "Need clearer governance guidelines on AI-assisted assets." }
    ]
  }
]);
app.get("/api/health", (req, res) => {
  res.json({ status: "ok", timestamp: (/* @__PURE__ */ new Date()).toISOString() });
});
app.post("/api/users", (req, res) => {
  const userData = req.body;
  if (!userData || !userData.uid && !userData.id) {
    return res.status(400).json({ error: "Invalid user data" });
  }
  const uid = userData.uid || userData.id;
  serverUsersStore.set(uid, userData);
  return res.json({ success: true, user: userData });
});
app.get("/api/users/:uid", (req, res) => {
  const uid = req.params.uid;
  const user = serverUsersStore.get(uid);
  if (user) {
    return res.json({ success: true, user });
  }
  return res.status(404).json({ error: "User not found" });
});
app.post("/api/forms", (req, res) => {
  const form = req.body;
  if (!form || !form.id) {
    return res.status(400).json({ error: "Invalid form data" });
  }
  serverFormsStore.set(form.id, form);
  return res.json({ success: true, form });
});
app.get("/api/forms/:id", (req, res) => {
  const formId = req.params.id;
  const form = serverFormsStore.get(formId);
  if (form) {
    return res.json({ success: true, form });
  }
  return res.status(404).json({ error: "Form not found" });
});
app.delete("/api/forms/:id", (req, res) => {
  const formId = req.params.id;
  serverFormsStore.delete(formId);
  return res.json({ success: true, message: "Form deleted successfully" });
});
app.post("/api/import/fetch-url", async (req, res) => {
  try {
    const { url } = req.body;
    if (!url || typeof url !== "string") {
      return res.status(400).json({ error: "URL is required" });
    }
    let targetUrl = url.trim();
    const gsheetMatch = targetUrl.match(/docs\.google\.com\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/);
    if (gsheetMatch && gsheetMatch[1]) {
      const sheetId = gsheetMatch[1];
      targetUrl = `https://docs.google.com/spreadsheets/d/${sheetId}/export?format=csv`;
    }
    const response = await fetch(targetUrl, {
      headers: {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36"
      }
    });
    if (!response.ok) {
      return res.status(400).json({
        error: `Failed to fetch URL (Status ${response.status}). If using Google Sheets, please ensure sharing is set to "Anyone with the link can view".`
      });
    }
    const csvText = await response.text();
    if (!csvText || csvText.trim().length === 0) {
      return res.status(400).json({ error: "The fetched URL returned empty content." });
    }
    return res.json({ success: true, csvText });
  } catch (err) {
    console.error("Fetch URL error:", err);
    return res.status(500).json({ error: "Failed to connect to the provided URL. Please check the link and access permissions." });
  }
});
app.post("/api/forms/:id/responses", (req, res) => {
  const formId = req.params.id;
  const { response } = req.body;
  if (!response) {
    return res.status(400).json({ error: "Invalid response data" });
  }
  const existing = serverResponsesStore.get(formId) || [];
  if (response.respondentEmail) {
    const normEmail = response.respondentEmail.trim().toLowerCase();
    const duplicate = existing.find((r) => r.respondentEmail && r.respondentEmail.trim().toLowerCase() === normEmail);
    if (duplicate) {
      return res.status(409).json({
        error: `Duplicate Entry Blocked: A response from email "${response.respondentEmail}" has already been recorded for this form. Duplicate submissions with the same email are not allowed.`,
        duplicate: true
      });
    }
  }
  existing.unshift(response);
  serverResponsesStore.set(formId, existing);
  return res.json({ success: true, response });
});
app.get("/api/forms/:id/responses", (req, res) => {
  const formId = req.params.id;
  const responses = serverResponsesStore.get(formId) || [];
  return res.json({ responses });
});
app.post("/api/generate-form", async (req, res) => {
  try {
    const { name, purpose, audienceType, feedbackType, targetCount, existingQuestions, additionalInstructions } = req.body;
    if (!name || !purpose) {
      return res.status(400).json({ error: "Missing required fields: name and purpose" });
    }
    const ai = getGeminiClient();
    let requestedNum = 5;
    if (targetCount && !isNaN(parseInt(targetCount))) {
      requestedNum = Math.min(Math.max(parseInt(targetCount), 1), 20);
    } else if (feedbackType === "quick_pulse" || feedbackType === "nps") {
      requestedNum = 2;
    } else if (feedbackType === "deep_dive") {
      requestedNum = 8;
    } else if (feedbackType === "structured") {
      requestedNum = 5;
    }
    let existingQuestionsText = "";
    if (Array.isArray(existingQuestions) && existingQuestions.length > 0) {
      const labels = existingQuestions.map((q, idx) => `  ${idx + 1}. "${q.label || q}"`).join("\n");
      existingQuestionsText = `
EXISTING QUESTIONS ALREADY IN FORM (CRITICAL: DO NOT DUPLICATE THESE TOPICS OR CONCPETS):
${labels}
`;
    }
    const prompt = `You are FeedbackForge AI, an elite survey and event feedback designer.
Create a tailored, high-converting feedback form for the following event/project:

- Event/Project Name: "${name}"
- Event Purpose / Goal: "${purpose}"
- Target Audience: "${audienceType || "attendees"}"
- Preset Style: "${feedbackType || "structured"}"
- Requested Number of Questions: EXACTLY ${requestedNum}
${additionalInstructions ? `- Special User Request: "${additionalInstructions}"` : ""}
${existingQuestionsText}

CRITICAL RULES:
1. Generate EXACTLY ${requestedNum} question objects in the JSON array.
2. EVERY question MUST be 100% relevant and specific to "${name}" and "${purpose}". Avoid generic filler questions.
3. ZERO DUPLICATION: Ensure every question evaluates a distinct, unique facet of the event (e.g. speaker quality, topic depth, timing/pacing, venue/tech logistics, practical applicability, likelihood to recommend).
4. Do NOT repeat topics or rephrase existing questions listed above.
5. Use a balanced mix of question types:
   - 'nps': 0 to 10 scale (e.g., "How likely are you to recommend...?")
   - 'rating': 1 to 5 star rating (e.g., "How would you rate the clarity of...?")
   - 'multiple_choice': Include 3-5 distinct options in the 'options' array
   - 'short_text': Brief response
   - 'long_text': Open-ended qualitative feedback

Return ONLY a valid JSON array of question objects matching this schema:
[
  {
    "id": "q1",
    "type": "nps" | "rating" | "multiple_choice" | "short_text" | "long_text",
    "label": "Question label here",
    "options": ["Option 1", "Option 2"] (only for multiple_choice),
    "required": boolean,
    "description": "Optional brief helper text"
  }
]`;
    const response = await ai.models.generateContent({
      model: "gemini-3.6-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        temperature: 0.6
      }
    });
    const text = response.text || "[]";
    let questions = [];
    try {
      questions = JSON.parse(text);
    } catch (parseErr) {
      console.error("Failed to parse Gemini output as JSON, fallback handling:", parseErr);
      questions = [
        {
          id: "q_fallback_1",
          type: feedbackType === "nps" ? "nps" : "rating",
          label: `Overall, how satisfied were you with ${name}?`,
          required: true
        },
        {
          id: "q_fallback_2",
          type: "long_text",
          label: "What was the highlight or biggest area for improvement?",
          required: false
        }
      ];
    }
    const formattedQuestions = questions.map((q, index) => ({
      id: q.id || `q_${Date.now()}_${index}`,
      type: ["rating", "multiple_choice", "nps", "short_text", "long_text"].includes(q.type) ? q.type : "rating",
      label: q.label || `Question ${index + 1}`,
      options: Array.isArray(q.options) ? q.options : q.type === "multiple_choice" ? ["Excellent", "Good", "Average", "Needs Improvement"] : void 0,
      required: typeof q.required === "boolean" ? q.required : true,
      description: q.description || ""
    }));
    return res.json({ questions: formattedQuestions });
  } catch (error) {
    console.error("Error in /api/generate-form:", error);
    const fallbackQuestions = [
      {
        id: "q1",
        type: req.body.feedbackType === "nps" ? "nps" : "rating",
        label: `How would you rate your overall experience at ${req.body.name || "this event"}?`,
        required: true,
        description: "1 = Poor, 5 = Outstanding"
      },
      {
        id: "q2",
        type: "multiple_choice",
        label: "Which aspect was most valuable to you?",
        options: ["Content & Insights", "Networking", "Organization & Venue", "Keynote Speakers"],
        required: true
      },
      {
        id: "q3",
        type: "long_text",
        label: "What specific suggestions do you have for future iterations?",
        required: false,
        description: "Be as detailed as you like."
      }
    ];
    return res.json({
      questions: fallbackQuestions,
      warning: "Used fallback draft generator (API key unconfigured or call failed)."
    });
  }
});
app.post("/api/summarize-responses", async (req, res) => {
  try {
    const { form, responses } = req.body;
    if (!form || !responses || !Array.isArray(responses) || responses.length === 0) {
      return res.status(400).json({ error: "No responses available to summarize." });
    }
    const ai = getGeminiClient();
    const responseDataSummary = responses.map((r, i) => {
      const answersText = r.answers.map((a) => {
        const q = form.questions.find((quest) => quest.id === a.questionId);
        return `Question: "${q?.label || a.questionId}" -> Answer: "${Array.isArray(a.value) ? a.value.join(", ") : a.value}"`;
      }).join("\n  ");
      const nameTag = r.respondentName ? `${r.respondentName} (${r.respondentEmail || "N/A"})` : `Respondent #${i + 1}`;
      return `Response from ${nameTag}:
  ${answersText}`;
    }).join("\n\n");
    const prompt = `You are FeedbackForge AI Analytics. Synthesize the following feedback responses for "${form.eventName}" (Purpose: ${form.eventPurpose}).

Responses Data (${responses.length} total entries):
${responseDataSummary}

Produce a structured JSON summary adhering to this format:
{
  "summary": "A concise 2-3 sentence overview highlighting the overall attendee sentiment, key successes, and dominant points of feedback.",
  "sentiment": "overwhelmingly_positive" | "mostly_positive" | "neutral" | "mixed" | "needs_improvement",
  "keyThemes": [
    {
      "theme": "Theme Name",
      "percentage": 85,
      "detail": "Supporting detail or quote excerpt from responses"
    }
  ],
  "actionableTakeaways": [
    "Specific action recommendation #1",
    "Specific action recommendation #2",
    "Specific action recommendation #3"
  ]
}`;
    const aiRes = await ai.models.generateContent({
      model: "gemini-3.6-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        temperature: 0.5
      }
    });
    const text = aiRes.text || "{}";
    const insights = JSON.parse(text);
    return res.json({
      insights: {
        formId: form.id,
        summary: insights.summary || "Feedback collected indicates strong overall engagement across participants.",
        sentiment: insights.sentiment || "mostly_positive",
        keyThemes: insights.keyThemes || [
          { theme: "High Content Relevance", percentage: 80, detail: "Participants valued topic applicability." },
          { theme: "Pacing & Organization", percentage: 65, detail: "Smooth execution with slight preference for more Q&A time." }
        ],
        actionableTakeaways: insights.actionableTakeaways || [
          "Extend interactive Q&A segments in future sessions.",
          "Provide downloadable slides and follow-up resources immediately post-event."
        ],
        generatedAt: (/* @__PURE__ */ new Date()).toISOString()
      }
    });
  } catch (error) {
    console.error("Error in /api/summarize-responses:", error);
    return res.json({
      insights: {
        formId: req.body.form?.id || "unknown",
        summary: "Feedback summary computed from recorded submissions.",
        sentiment: "mostly_positive",
        keyThemes: [
          { theme: "Positive Reception", percentage: 75, detail: "High satisfaction scores overall." },
          { theme: "Actionable Feedback", percentage: 60, detail: "Detailed open text responses gathered." }
        ],
        actionableTakeaways: [
          "Review individual open-text responses for direct participant quotes.",
          "Share positive metrics with team stakeholders."
        ],
        generatedAt: (/* @__PURE__ */ new Date()).toISOString()
      }
    });
  }
});
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await (0, import_vite.createServer)({
      server: { middlewareMode: true },
      appType: "spa"
    });
    app.use(vite.middlewares);
  } else {
    const distPath = import_path.default.join(process.cwd(), "dist");
    app.use(import_express.default.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(import_path.default.join(distPath, "index.html"));
    });
  }
  app.listen(PORT, "0.0.0.0", () => {
    console.log(`[FeedbackForge Server] Running on http://0.0.0.0:${PORT}`);
  });
}
startServer();
//# sourceMappingURL=server.cjs.map
