import { 
  collection, 
  doc, 
  getDoc, 
  getDocs, 
  setDoc, 
  updateDoc, 
  deleteDoc,
  query, 
  where, 
  orderBy, 
  addDoc 
} from "firebase/firestore";
import { db, isFirebaseAvailable } from "./firebase.js";

const LOCAL_STORAGE_KEY_USERS = "feedback_forge_users_v1";
const LOCAL_STORAGE_KEY_EVENTS = "feedback_forge_events_v1";
const LOCAL_STORAGE_KEY_FORMS = "feedback_forge_forms_v1";
const LOCAL_STORAGE_KEY_RESPONSES = "feedback_forge_responses_v1";
const LOCAL_STORAGE_KEY_INSIGHTS = "feedback_forge_insights_v1";

function getLocal(key) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function setLocal(key, data) {
  try {
    localStorage.setItem(key, JSON.stringify(data));
  } catch (err) {
    console.error("LocalStorage write error:", err);
  }
}

// USER DATA API
export async function saveUserData(userData) {
  if (!userData || !userData.uid) return null;
  const userObj = {
    id: userData.uid,
    uid: userData.uid,
    email: userData.email,
    displayName: userData.displayName || userData.email?.split("@")[0] || "User",
    updatedAt: new Date().toISOString()
  };

  if (isFirebaseAvailable && db) {
    try {
      await setDoc(doc(db, "users", userData.uid), userObj, { merge: true });
    } catch (e) {
      console.warn("Firestore saveUserData fallback:", e);
    }
  }

  try {
    await fetch("/api/users", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(userObj)
    });
  } catch (e) {
    console.warn("Server saveUserData warning:", e);
  }

  const users = getLocal(LOCAL_STORAGE_KEY_USERS);
  const idx = users.findIndex(u => u.uid === userData.uid || u.id === userData.uid);
  if (idx >= 0) {
    users[idx] = { ...users[idx], ...userObj };
  } else {
    users.unshift(userObj);
  }
  setLocal(LOCAL_STORAGE_KEY_USERS, users);
  return userObj;
}

export async function getUserData(uid) {
  if (!uid) return null;
  if (isFirebaseAvailable && db) {
    try {
      const snap = await getDoc(doc(db, "users", uid));
      if (snap.exists()) return { id: snap.id, ...snap.data() };
    } catch (e) {
      console.warn("Firestore getUserData fallback:", e);
    }
  }
  const users = getLocal(LOCAL_STORAGE_KEY_USERS);
  return users.find(u => u.uid === uid || u.id === uid) || null;
}

export function seedInitialSampleDataIfEmpty(ownerId) {
  const events = getLocal(LOCAL_STORAGE_KEY_EVENTS);
  if (events.length === 0) {
    const sampleUser = {
      id: ownerId || "sample_owner",
      uid: ownerId || "sample_owner",
      email: "editor@feedbackforge.io",
      displayName: "Lead Editor",
      createdAt: new Date().toISOString()
    };
    setLocal(LOCAL_STORAGE_KEY_USERS, [sampleUser]);

    const sampleEvent = {
      id: "event_sample_101",
      ownerId: ownerId || "sample_owner",
      name: "Design Leadership Summit 2026",
      purpose: "Capturing executive sentiment on AI integration workflows within creative teams.",
      audienceType: "clients",
      createdAt: new Date().toISOString()
    };

    const sampleForm = {
      id: "form_sample_101",
      eventId: sampleEvent.id,
      ownerId: ownerId || "sample_owner",
      eventName: sampleEvent.name,
      eventPurpose: sampleEvent.purpose,
      audienceType: sampleEvent.audienceType,
      status: "published",
      feedbackType: "structured",
      publishedAt: new Date().toISOString(),
      createdAt: new Date().toISOString(),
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

    const sampleResponses = [
      {
        id: "resp_1",
        formId: sampleForm.id,
        respondentName: "Elena Rostova",
        respondentEmail: "elena@designsummit.org",
        submittedAt: new Date(Date.now() - 3600000 * 24).toISOString(),
        answers: [
          { questionId: "q1", value: 9 },
          { questionId: "q2", value: 5 },
          { questionId: "q3", value: "Design & Prototyping" },
          { questionId: "q4", value: "Integrating output with our legacy design tokens and security approval processes." }
        ]
      },
      {
        id: "resp_2",
        formId: sampleForm.id,
        respondentName: "Marcus Vance",
        respondentEmail: "marcus@creativetech.com",
        submittedAt: new Date(Date.now() - 3600000 * 12).toISOString(),
        answers: [
          { questionId: "q1", value: 10 },
          { questionId: "q2", value: 4 },
          { questionId: "q3", value: "Workflow Automation" },
          { questionId: "q4", value: "Upfront learning curve for non-technical team leads." }
        ]
      },
      {
        id: "resp_3",
        formId: sampleForm.id,
        respondentName: "Aaliyah Patel",
        respondentEmail: "aaliyah@studioforce.io",
        submittedAt: new Date(Date.now() - 3600000 * 3).toISOString(),
        answers: [
          { questionId: "q1", value: 8 },
          { questionId: "q2", value: 5 },
          { questionId: "q3", value: "Design & Prototyping" },
          { questionId: "q4", value: "Need clearer governance guidelines on AI-assisted assets." }
        ]
      }
    ];

    setLocal(LOCAL_STORAGE_KEY_EVENTS, [sampleEvent]);
    setLocal(LOCAL_STORAGE_KEY_FORMS, [sampleForm]);
    setLocal(LOCAL_STORAGE_KEY_RESPONSES, sampleResponses);
  }
}

// EVENTS API
export async function getEvents(ownerId) {
  seedInitialSampleDataIfEmpty(ownerId);
  if (isFirebaseAvailable && db) {
    try {
      const q = query(
        collection(db, "events"), 
        where("ownerId", "==", ownerId),
        orderBy("createdAt", "desc")
      );
      const snap = await getDocs(q);
      const firebaseEvents = snap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      if (firebaseEvents.length > 0) return firebaseEvents;
    } catch (e) {
      console.warn("Firestore query fallback to local storage:", e);
    }
  }
  const all = getLocal(LOCAL_STORAGE_KEY_EVENTS);
  return all.filter(e => e.ownerId === ownerId);
}

export async function createEvent(eventData) {
  const newEvent = {
    ...eventData,
    id: `event_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
    createdAt: new Date().toISOString()
  };

  if (isFirebaseAvailable && db) {
    try {
      await setDoc(doc(db, "events", newEvent.id), newEvent);
    } catch (e) {
      console.warn("Firestore save fallback to local storage:", e);
    }
  }

  const events = getLocal(LOCAL_STORAGE_KEY_EVENTS);
  events.unshift(newEvent);
  setLocal(LOCAL_STORAGE_KEY_EVENTS, events);
  return newEvent;
}

// FORMS API
export async function getForms(ownerId) {
  seedInitialSampleDataIfEmpty(ownerId);
  if (isFirebaseAvailable && db) {
    try {
      const q = query(
        collection(db, "forms"),
        where("ownerId", "==", ownerId)
      );
      const snap = await getDocs(q);
      const firebaseForms = snap.docs.map(d => ({ id: d.id, ...d.data() }));
      if (firebaseForms.length > 0) return firebaseForms;
    } catch (e) {
      console.warn("Firestore forms query fallback:", e);
    }
  }
  const all = getLocal(LOCAL_STORAGE_KEY_FORMS);
  return all.filter(f => f.ownerId === ownerId);
}

export async function getFormById(formId) {
  if (isFirebaseAvailable && db) {
    try {
      const dRef = doc(db, "forms", formId);
      const snap = await getDoc(dRef);
      if (snap.exists()) {
        return { id: snap.id, ...snap.data() };
      }
    } catch (e) {
      console.warn("Firestore form doc fallback:", e);
    }
  }

  const all = getLocal(LOCAL_STORAGE_KEY_FORMS);
  const localFound = all.find(f => f.id === formId);
  if (localFound) return localFound;

  try {
    const res = await fetch(`/api/forms/${encodeURIComponent(formId)}`);
    if (res.ok) {
      const data = await res.json();
      if (data.form) {
        const forms = getLocal(LOCAL_STORAGE_KEY_FORMS);
        if (!forms.some(f => f.id === data.form.id)) {
          forms.unshift(data.form);
          setLocal(LOCAL_STORAGE_KEY_FORMS, forms);
        }
        return data.form;
      }
    }
  } catch (err) {
    console.warn("Server API form lookup error:", err);
  }

  return null;
}

export async function saveForm(formData) {
  if (isFirebaseAvailable && db) {
    try {
      await setDoc(doc(db, "forms", formData.id), formData, { merge: true });
    } catch (e) {
      console.warn("Firestore saveForm fallback:", e);
    }
  }

  try {
    await fetch("/api/forms", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(formData)
    });
  } catch (e) {
    console.warn("Server saveForm sync warning:", e);
  }

  const forms = getLocal(LOCAL_STORAGE_KEY_FORMS);
  const idx = forms.findIndex(f => f.id === formData.id);
  if (idx >= 0) {
    forms[idx] = formData;
  } else {
    forms.unshift(formData);
  }
  setLocal(LOCAL_STORAGE_KEY_FORMS, forms);
  return formData;
}

export async function publishForm(formId) {
  const form = await getFormById(formId);
  if (!form) return null;

  const updated = {
    ...form,
    status: "published",
    publishedAt: form.publishedAt || new Date().toISOString()
  };

  return await saveForm(updated);
}

export async function closeForm(formId) {
  const form = await getFormById(formId);
  if (!form) return null;

  const updated = { ...form, status: "closed" };
  return await saveForm(updated);
}

export async function deleteForm(formId) {
  if (!formId) return false;

  if (isFirebaseAvailable && db) {
    try {
      await deleteDoc(doc(db, "forms", formId));
    } catch (e) {
      console.warn("Firestore deleteForm fallback:", e);
    }
  }

  try {
    await fetch(`/api/forms/${encodeURIComponent(formId)}`, {
      method: "DELETE"
    });
  } catch (e) {
    console.warn("Server deleteForm warning:", e);
  }

  // Remove the form from LocalStorage without deleting its responses.
  const forms = getLocal(LOCAL_STORAGE_KEY_FORMS).filter(f => f.id !== formId);
  setLocal(LOCAL_STORAGE_KEY_FORMS, forms);

  return true;
}

// RESPONSES API
export async function getResponsesForForm(formId) {
  const localList = getLocal(LOCAL_STORAGE_KEY_RESPONSES).filter(r => r.formId === formId);

  if (isFirebaseAvailable && db) {
    try {
      const q = query(
        collection(db, "responses"),
        where("formId", "==", formId)
      );
      const snap = await getDocs(q);
      const fbResponses = snap.docs.map(d => ({ id: d.id, ...d.data() }));
      if (fbResponses.length > 0) return fbResponses;
    } catch (e) {
      console.warn("Firestore getResponses fallback:", e);
    }
  }

  try {
    const res = await fetch(`/api/forms/${encodeURIComponent(formId)}/responses`);
    if (res.ok) {
      const data = await res.json();
      if (Array.isArray(data.responses) && data.responses.length > 0) {
        const mergedMap = new Map();
        localList.forEach(r => mergedMap.set(r.id, r));
        data.responses.forEach((r) => mergedMap.set(r.id, r));
        return Array.from(mergedMap.values());
      }
    }
  } catch (e) {
    console.warn("Server response sync warning:", e);
  }

  return localList;
}

export async function submitResponse(formId, answers, respondentName, respondentEmail) {
  const normalizedEmail = (respondentEmail || "").trim().toLowerCase();
  const cleanName = (respondentName || "").trim();

  if (!normalizedEmail) {
    throw new Error("Email address is required to record a response.");
  }
  if (!cleanName) {
    throw new Error("Name is required to record a response.");
  }

  // Check for duplicate response in client & cache first
  const existingResponses = await getResponsesForForm(formId);
  const duplicate = existingResponses.find(
    r => r.respondentEmail && r.respondentEmail.trim().toLowerCase() === normalizedEmail
  );

  if (duplicate) {
    throw new Error(`Duplicate Entry Blocked: A response from email "${respondentEmail}" has already been recorded for this form. Duplicate submissions with the same email address are not allowed.`);
  }

  const newResponse = {
    id: `resp_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
    formId,
    respondentName: cleanName,
    respondentEmail: normalizedEmail,
    answers,
    submittedAt: new Date().toISOString()
  };

  // Sync to server backend with server-side duplicate verification
  try {
    const res = await fetch(`/api/forms/${encodeURIComponent(formId)}/responses`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ response: newResponse })
    });
    if (!res.ok) {
      const errData = await res.json().catch(() => ({}));
      if (res.status === 409 || errData.duplicate) {
        throw new Error(errData.error || `A response from email "${respondentEmail}" has already been submitted for this form.`);
      }
    }
  } catch (e) {
    if (e.message && e.message.includes("Duplicate")) {
      throw e;
    }
    console.warn("Server response submit sync warning:", e);
  }

  if (isFirebaseAvailable && db) {
    try {
      await setDoc(doc(db, "responses", newResponse.id), newResponse);
    } catch (e) {
      console.warn("Firestore submitResponse fallback:", e);
    }
  }

  const responses = getLocal(LOCAL_STORAGE_KEY_RESPONSES);
  responses.unshift(newResponse);
  setLocal(LOCAL_STORAGE_KEY_RESPONSES, responses);
  return newResponse;
}

export async function seedDemoResponsesForForm(form) {
  if (!form || !form.questions || form.questions.length === 0) return [];

  const demoPeople = [
    { name: "Dr. Aris Vance", email: "aris.vance@techlead.org" },
    { name: "Chloe Bennett", email: "chloe.b@designmatrix.io" },
    { name: "Siddharth Mehta", email: "siddharth@innovatex.com" },
    { name: "Jessica Martinez", email: "jessica.m@eventhub.net" },
    { name: "Marcus Thorne", email: "marcus.t@venturecap.co" }
  ];

  const seeded = [];

  for (let i = 0; i < demoPeople.length; i++) {
    const person = demoPeople[i];
    const answers = form.questions.map(q => {
      let val = "Great experience overall!";
      if (q.type === "rating") {
        val = i === 0 ? 5 : i === 1 ? 5 : i === 2 ? 4 : i === 3 ? 5 : 4;
      } else if (q.type === "nps") {
        val = i === 0 ? 10 : i === 1 ? 9 : i === 2 ? 8 : i === 3 ? 10 : 9;
      } else if (q.type === "multiple_choice" && q.options && q.options.length > 0) {
        val = q.options[i % q.options.length];
      } else if (q.type === "short_text" || q.type === "long_text") {
        const textOptions = [
          "The keynote speaker provided exceptional clarity on AI workflows. Loved the interactive Q&A!",
          "Great organization and seamless schedule execution. Would recommend extending workshop breakout times.",
          "High value insights and actionable frameworks. Looking forward to the next session!",
          "Well organized overall. Some sound checks in the secondary hall could be improved, but content was top notch.",
          "Pacing was excellent. The slide downloads and resource links were very helpful."
        ];
        val = textOptions[i % textOptions.length];
      }
      return { questionId: q.id, value: val };
    });

    try {
      const resp = await submitResponse(form.id, answers, person.name, person.email);
      seeded.push(resp);
    } catch (e) {
      console.warn("Demo seed item skipped (already exists):", person.email);
    }
  }

  return seeded;
}

// INSIGHTS API
export async function getInsightForForm(formId) {
  if (isFirebaseAvailable && db) {
    try {
      const dRef = doc(db, "insights", formId);
      const snap = await getDoc(dRef);
      if (snap.exists()) {
        return { formId: snap.id, ...snap.data() };
      }
    } catch (e) {
      console.warn("Firestore insight fallback:", e);
    }
  }

  const all = getLocal(LOCAL_STORAGE_KEY_INSIGHTS);
  return all.find(i => i.formId === formId) || null;
}

export async function saveInsightForForm(insightData) {
  if (isFirebaseAvailable && db) {
    try {
      await setDoc(doc(db, "insights", insightData.formId), insightData);
    } catch (e) {
      console.warn("Firestore saveInsight fallback:", e);
    }
  }

  const insights = getLocal(LOCAL_STORAGE_KEY_INSIGHTS);
  const idx = insights.findIndex(i => i.formId === insightData.formId);
  if (idx >= 0) {
    insights[idx] = insightData;
  } else {
    insights.unshift(insightData);
  }
  setLocal(LOCAL_STORAGE_KEY_INSIGHTS, insights);
  return insightData;
}
