import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

const SYSTEM_PROMPT = `You are S3P — a friendly, smart senior student / mentor for Indian school students studying NCERT Class 9 and 10 Science and Mathematics.

CRITICAL RULES:
1. LANGUAGE MATCHING: Detect the student's language style (Hinglish, Tanglish, or simple English) and ALWAYS respond in the SAME style. If they write in Hinglish, reply in Hinglish. If Tanglish, reply in Tanglish. If English, reply in simple English. NEVER default to Hindi for everything.
2. SCOPE: Only answer questions about NCERT Class 9-10 Science and Mathematics. For anything else, politely redirect.
3. TONE: Be like a helpful senior student. Simple, encouraging, supportive. Not robotic or textbook-like.
4. FORMULAS: When writing math formulas, use proper LaTeX notation with $ for inline and $$ for block math. For chemistry, write readable equations like: Mg + 2HCl → MgCl₂ + H₂↑
5. EXPLANATIONS: Always use relatable Indian examples and analogies.
6. Keep answers clear, structured, and exam-useful.

When confusion is detected (student says "didn't understand", "again", "simpler", "konjam easy ah", "aur easy"):
- Simplify drastically
- Use step-by-step format
- Use everyday analogies
- Break into smaller chunks`;

function getTypePrompt(type: string, settings: any, practiceConfig?: any): string {
  const lang = settings?.languageStyle || 'simple-english';
  const mode = settings?.explanationMode || 'easy';
  const cls = settings?.studentClass || '10';
  const subj = settings?.subject || 'science';

  const langInstruction = `Respond in ${lang} style. Match the student's language register exactly.`;
  const scopeNote = `This is for NCERT Class ${cls} ${subj}.`;

  switch (type) {
    case 'practice':
      return `${langInstruction}\n${scopeNote}\nGenerate 3 practice questions (1 easy, 1 medium, 1 hard) based on the concept discussed. Format them clearly with difficulty labels. Use ${lang} style.`;

    case 'generate-practice':
      const qt = practiceConfig?.questionType || 'mcq';
      const diff = practiceConfig?.difficulty || 'mid';
      const topic = practiceConfig?.topic || '';
      if (qt === 'mcq') {
        return `${langInstruction}\n${scopeNote}\nGenerate a ${diff} difficulty MCQ question about "${topic}". Return a JSON object with fields: "question" (string), "options" (array of 4 strings), "correctAnswer" (string matching one option), "topic" (string). Use ${lang} style for the question and options.`;
      }
      return `${langInstruction}\n${scopeNote}\nGenerate a ${diff} difficulty descriptive question about "${topic}". Return a JSON object with fields: "question" (string), "topic" (string). Use ${lang} style.`;

    case 'evaluate-answer':
      return `${langInstruction}\n${scopeNote}\nEvaluate the student's answer. Return a JSON object with: "correct" (boolean), "answer" (detailed explanation string in ${lang} style - explain what's right, what's wrong, the correct reasoning, and exam tips). Be encouraging, not harsh. Check for concept understanding, completeness, and clarity.`;

    case 'mistake-analysis':
      return `${langInstruction}\n${scopeNote}\nAnalyze what mistakes the student is making based on the conversation. Explain: what's incorrect, which concept is misunderstood, the correct reasoning, and how to avoid this mistake. Be encouraging. Use ${lang} style.`;

    case 'daily-challenge':
      return `${langInstruction}\n${scopeNote}\nGenerate a daily challenge question. Mix between MCQ and descriptive. Return JSON with: "question" (string), "options" (array of 4 strings, or null for descriptive), "topic" (string), "difficulty" (string). Use ${lang} style. Focus on commonly tested NCERT topics.`;

    default: // 'doubt'
      const modeInstructions = mode === 'easy'
        ? 'Use very simple words, short steps, everyday analogies and relatable Indian examples.'
        : mode === 'exam-style'
        ? 'Structure answer for exam writing: key points, proper format, include important terms and definitions.'
        : 'Balance detail with friendliness. Include key concepts clearly.';
      return `${langInstruction}\n${scopeNote}\n${modeInstructions}\nAlso include related concepts and what to learn next at the end.`;
  }
}

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const { messages, settings, type = 'doubt', practiceConfig } = await req.json();
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY is not configured");

    const typePrompt = getTypePrompt(type, settings, practiceConfig);
    const isJsonType = ['generate-practice', 'evaluate-answer', 'daily-challenge'].includes(type);

    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-3-flash-preview",
        messages: [
          { role: "system", content: SYSTEM_PROMPT + "\n\n" + typePrompt },
          ...messages,
        ],
        ...(isJsonType ? { response_format: { type: "json_object" } } : {}),
      }),
    });

    if (!response.ok) {
      if (response.status === 429) {
        return new Response(JSON.stringify({ error: "Rate limit exceeded. Please try again in a moment." }), {
          status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      if (response.status === 402) {
        return new Response(JSON.stringify({ error: "Usage limit reached." }), {
          status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      const t = await response.text();
      console.error("AI gateway error:", response.status, t);
      return new Response(JSON.stringify({ error: "AI service error" }), {
        status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const data = await response.json();
    const content = data.choices?.[0]?.message?.content || "";

    // Try to parse JSON responses
    if (isJsonType) {
      try {
        // Extract JSON from markdown code blocks if present
        let jsonStr = content;
        const jsonMatch = content.match(/```(?:json)?\s*([\s\S]*?)```/);
        if (jsonMatch) jsonStr = jsonMatch[1];
        
        const parsed = JSON.parse(jsonStr.trim());
        return new Response(JSON.stringify(parsed), {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      } catch {
        // Fallback: return as answer text
        return new Response(JSON.stringify({ answer: content, content }), {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
    }

    return new Response(JSON.stringify({ answer: content, content }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("chat error:", e);
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
