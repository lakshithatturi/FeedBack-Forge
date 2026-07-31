/**
 * Parses CSV, TSV, or Excel copy-pasted text into structured question headers and respondent records.
 */

export function parseCsvText(rawText, existingQuestions = []) {
  if (!rawText || typeof rawText !== "string") {
    return { headers: [], rows: [], parsedResponses: [], questions: [] };
  }

  const lines = rawText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);

  if (lines.length === 0) {
    return { headers: [], rows: [], parsedResponses: [], questions: [] };
  }

  // Auto-detect delimiter: comma, tab, or semicolon
  const sampleLine = lines[0];
  let delimiter = ",";
  if (sampleLine.includes("\t")) {
    delimiter = "\t";
  } else if ((sampleLine.match(/;/g) || []).length > (sampleLine.match(/,/g) || []).length) {
    delimiter = ";";
  }

  function parseLine(line) {
    const result = [];
    let current = "";
    let inQuotes = false;

    for (let i = 0; i < line.length; i++) {
      const char = line[i];
      if (char === '"' || char === "'") {
        if (inQuotes && line[i + 1] === char) {
          current += char;
          i++;
        } else {
          inQuotes = !inQuotes;
        }
      } else if (char === delimiter && !inQuotes) {
        result.push(current.trim().replace(/^["']|["']$/g, ""));
        current = "";
      } else {
        current += char;
      }
    }
    result.push(current.trim().replace(/^["']|["']$/g, ""));
    return result;
  }

  const rawHeaders = parseLine(lines[0]);
  const rows = lines.slice(1).map(parseLine);

  // Identify special metadata column indices
  let timestampIdx = -1;
  let nameIdx = -1;
  let emailIdx = -1;

  const questionColumnIndices = [];

  rawHeaders.forEach((h, colIdx) => {
    const lower = h.toLowerCase().replace(/[^a-z0-9]/g, "");
    if (lower.includes("timestamp") || lower.includes("date") || lower.includes("time")) {
      if (timestampIdx === -1) timestampIdx = colIdx;
      else questionColumnIndices.push(colIdx);
    } else if (lower.includes("email")) {
      if (emailIdx === -1) emailIdx = colIdx;
      else questionColumnIndices.push(colIdx);
    } else if (lower.includes("name") && !lower.includes("event") && !lower.includes("company")) {
      if (nameIdx === -1) nameIdx = colIdx;
      else questionColumnIndices.push(colIdx);
    } else {
      questionColumnIndices.push(colIdx);
    }
  });

  // Build question schema
  const questions = [];
  questionColumnIndices.forEach((colIdx, qIdx) => {
    const headerText = rawHeaders[colIdx] || `Question ${qIdx + 1}`;
    
    // Check if this header matches an existing question in the form
    let matchedQ = existingQuestions.find(
      (eq) => eq.label.trim().toLowerCase() === headerText.trim().toLowerCase()
    );

    if (matchedQ) {
      questions.push({
        id: matchedQ.id,
        colIdx,
        label: matchedQ.label,
        type: matchedQ.type || "short_text"
      });
    } else {
      // Determine probable type from row sample values
      let type = "short_text";
      const sampleVal = rows[0]?.[colIdx] || "";
      if (!isNaN(parseFloat(sampleVal)) && parseFloat(sampleVal) >= 0 && parseFloat(sampleVal) <= 10) {
        type = parseFloat(sampleVal) <= 5 ? "rating" : "nps";
      } else if (sampleVal.length > 80) {
        type = "long_text";
      }

      questions.push({
        id: `q_imp_${colIdx}_${Date.now()}`,
        colIdx,
        label: headerText,
        type
      });
    }
  });

  // Convert rows into parsed responses
  const parsedResponses = [];

  rows.forEach((row, rowIdx) => {
    if (!row || row.length === 0 || row.every((c) => !c)) return;

    const timestampVal = timestampIdx >= 0 && row[timestampIdx] ? row[timestampIdx] : new Date().toISOString();
    const nameVal = nameIdx >= 0 && row[nameIdx] ? row[nameIdx] : `Respondent #${rowIdx + 1}`;
    const emailVal = emailIdx >= 0 && row[emailIdx] ? row[emailIdx] : `respondent_${rowIdx + 1}_${Date.now().toString(36)}@imported.csv`;

    const answers = questions.map((q) => {
      let val = row[q.colIdx] || "";
      
      // Convert numbers if rating/nps
      if ((q.type === "rating" || q.type === "nps") && !isNaN(Number(val)) && val.trim() !== "") {
        val = Number(val);
      }

      return {
        questionId: q.id,
        questionLabel: q.label,
        value: val
      };
    });

    parsedResponses.push({
      id: `resp_imp_${Date.now()}_${rowIdx}`,
      respondentName: nameVal,
      respondentEmail: emailVal,
      submittedAt: timestampVal,
      answers
    });
  });

  return {
    headers: rawHeaders,
    rowsCount: parsedResponses.length,
    questions,
    parsedResponses
  };
}
