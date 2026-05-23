export type CEFRLevel = "A1" | "A2" | "B1" | "B2" | "C1" | "C2";

export interface Sentence {
  turkish: string;
  english: string;
  hint: string;
  theme: string;
}

export async function generateSentences(
  level: CEFRLevel,
  userName: string
): Promise<Sentence[]> {
  const response = await fetch("/api/generate", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ level, userName }),
  });

  if (!response.ok) {
    const errorBody = await response.json().catch(() => ({ error: "Request failed" }));
    throw new Error(errorBody.error || `API request failed (${response.status})`);
  }

  const sentences: Sentence[] = await response.json();
  return sentences;
}
