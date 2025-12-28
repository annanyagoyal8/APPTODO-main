const samples = [
  // 1: pure JSON
  '{"title":"Build a full-stack website","subtasks":["Design database schema and models","Implement authentication (signup/login) with JWT","Create backend REST APIs for core features","Build frontend UI for listing and creating items","Integrate frontend with backend APIs","Write end-to-end tests for critical flows"]}',
  // 2: code fences and extra text
  'Sure - here is a suggested breakdown:\n```json\n{\n  "title": "Build a full-stack website",\n  "subtasks": [\n    "Design DB schema and ER diagrams",\n    "Implement user authentication and session management",\n    "Build RESTful backend endpoints for CRUD operations",\n    "Develop responsive frontend interfaces (React)",\n    "Connect frontend to backend and handle errors",\n    "Set up CI/CD and deploy to cloud"\n  ]\n}\n```\nLet me know if you want more detail.',
  // 3: single quotes and trailing commas and commentary
  "Output:\n{\n  'title': 'Build a full-stack website',\n  'subtasks': [\n    'Design database schema',\n    'Add authentication',\n    'Implement backend APIs',\n    'Build frontend UI',\n  ],\n}"
];

function repairJsonFromText(text) {
  // Try simple extraction between first { and last }
  let start = text.indexOf('{');
  let end = text.lastIndexOf('}');
  let candidate = start !== -1 && end !== -1 ? text.slice(start, end + 1) : text;

  // First, try direct parse
  try {
    return { parsed: JSON.parse(candidate), fixed: candidate, method: 'direct' };
  } catch (e) {
    // Remove code fences and backticks
    let cleaned = text.replace(/```/g, '').trim();
    start = cleaned.indexOf('{');
    end = cleaned.lastIndexOf('}');
    candidate = start !== -1 && end !== -1 ? cleaned.slice(start, end + 1) : cleaned;

    // Try parse again
    try {
      return { parsed: JSON.parse(candidate), fixed: candidate, method: 'cleaned' };
    } catch (e2) {
      // Heuristic fixes: convert single quotes to double, remove trailing commas
      let heur = candidate
        .replace(/\u2018|\u2019|\u201C|\u201D/g, '"') // smart quotes
        .replace(/'/g, '"') // single -> double
        // remove trailing commas before closing ] or }
        .replace(/,\s*([\]}])/g, '$1')
        // ensure property names are quoted (attempt naive fix)
        .replace(/(\{|,|\s)([a-zA-Z0-9_]+)\s*:/g, '$1"$2":');

      try {
        return { parsed: JSON.parse(heur), fixed: heur, method: 'heuristic' };
      } catch (e3) {
        return { error: 'Failed to parse after heuristics', tried: candidate, heur }; 
      }
    }
  }
}

for (const s of samples) {
  console.log('--- RAW OUTPUT ---');
  console.log(s);
  const result = repairJsonFromText(s);
  console.log('--- REPAIR RESULT ---');
  console.log(JSON.stringify(result, null, 2));
  console.log('\n');
}
