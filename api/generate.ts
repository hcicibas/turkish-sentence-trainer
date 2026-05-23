import type { VercelRequest, VercelResponse } from "@vercel/node";

const OPENAI_API_KEY = process.env.OPENAI_API_KEY;

const THEMES = [
  "daily routines",
  "emotions and feelings",
  "travel and transport",
  "food and cooking",
  "work and career",
  "nature and environment",
  "technology and social media",
  "health and body",
  "shopping",
  "relationships",
  "city life",
  "sports and hobbies",
];

const SYSTEM_PROMPT = `You are a Turkish language teacher. Generate diverse, creative Turkish sentences. NEVER repeat sentence structures you have used before in this session. Vary the topics widely: family, food, travel, work, emotions, nature, technology, shopping, health, time, relationships, city life, sports, weather, hobbies.`;

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  if (!OPENAI_API_KEY) {
    return res.status(500).json({ error: "OPENAI_API_KEY is not configured" });
  }

  const { level, userName } = req.body;
  if (!level || !userName) {
    return res.status(400).json({ error: "level and userName are required" });
  }

  const theme = THEMES[Math.floor(Math.random() * THEMES.length)];
  const sessionId = `${Date.now()}-${Math.random()}`;

  const prompt = `Generate 10 Turkish sentences for ${level} level.

Rules:
- Each sentence must have a DIFFERENT grammatical structure
- Each sentence must be about a DIFFERENT topic
- Do NOT use the same subject (Ali, Ayşe etc.) more than once
- Do NOT repeat any verb across the 10 sentences
- Vary sentence types: questions, negatives, positives, commands
- Make sentences feel natural and real-life, not textbook-like
- The learner's name is ${userName}, you may use it in 1-2 sentences

Focus theme for this set: "${theme}"
At least 3 sentences should relate to this theme, the rest should cover other topics.

Session ID: ${sessionId}

Return JSON array with fields: turkish, english, hint, theme`;

  try {
    const response = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${OPENAI_API_KEY}`,
      },
      body: JSON.stringify({
        model: "gpt-4o-mini",
        messages: [
          { role: "system", content: SYSTEM_PROMPT },
          { role: "user", content: prompt },
        ],
        temperature: 1.0,
      }),
    });

    if (!response.ok) {
      const errorBody = await response.text();
      return res
        .status(response.status)
        .json({ error: `OpenAI API error (${response.status}): ${errorBody}` });
    }

    const data = (await response.json()) as { choices: { message: { content: string } }[] };
    const text = data.choices[0].message.content;

    const jsonMatch = text.match(/\[[\s\S]*\]/);
    if (!jsonMatch) {
      return res.status(500).json({ error: "No JSON array found in response" });
    }

    const sentences = JSON.parse(jsonMatch[0]);
    return res.status(200).json(sentences);
  } catch (e) {
    const message = e instanceof Error ? e.message : "Unknown error";
    return res.status(500).json({ error: message });
  }
}
