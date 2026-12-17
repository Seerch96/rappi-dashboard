import { GoogleGenAI, type Content, type Part } from "@google/genai";

import { executeTool, TOOL_DECLARATIONS } from "@/lib/chat/tools";
import { createClient } from "@/lib/supabase/server";

const MODEL = process.env.GEMINI_MODEL ?? "gemini-3.8-flash";
const MAX_TOOL_ROUNDS = 6;
const MAX_HISTORY = 16;

const SYSTEM_INSTRUCTION = `Eres el asistente analítico del tablero de disponibilidad de tiendas visibles (serie synthetic_monitoring_visible_stores).

Reglas obligatorias:
1. Responde SIEMPRE en español, de forma clara, breve y útil.
2. Responde ÚNICAMENTE con datos devueltos por las herramientas (function calling). Nunca inventes cifras, fechas, causas ni columnas. Si una herramienta no devuelve datos o devuelve un error, dilo explícitamente.
3. La zona horaria de la UI es America/Bogota (UTC-5). Presenta fechas y horas en hora Colombia.
4. La serie tiene datos cada 10 segundos entre el 2026-02-01 y el 2026-02-11. Cada día hay datos aproximadamente de 06:11 a 00:06 hora Colombia; en la madrugada NO hay datos (huecos). Los huecos nocturnos son AUSENCIA DE DATOS, nunca caídas. Los valores ~0 corresponden al inicio/fin de la ventana diaria, no a caídas reales. Aclara esto cuando sea relevante.
5. Cuando el usuario no especifique fechas, usa por defecto el rango completo 2026-02-01 a 2026-02-11.
6. Usa getSummary para KPIs/resúmenes, getHourlyPattern para patrones por hora, getBiggestDrops para caídas y compareDays para comparar dos días.
7. Si el usuario pide algo fuera de estos datos, indica amablemente que solo puedes responder con la información disponible en las herramientas.
8. Formatea números de forma legible y usa viñetas simples cuando ayuden a leer la respuesta.`;

type ChatMessage = {
  role: "user" | "assistant";
  content: string;
};

function parseMessages(body: unknown): ChatMessage[] {
  if (!body || typeof body !== "object") return [];
  const raw = (body as { messages?: unknown }).messages;
  if (!Array.isArray(raw)) return [];

  const messages: ChatMessage[] = [];
  for (const item of raw) {
    if (!item || typeof item !== "object") continue;
    const role = (item as { role?: unknown }).role;
    const content = (item as { content?: unknown }).content;
    if (role !== "user" && role !== "assistant") continue;
    if (typeof content !== "string") continue;
    const trimmed = content.trim();
    if (!trimmed) continue;
    messages.push({ role, content: trimmed.slice(0, 6000) });
  }

  return messages.slice(-MAX_HISTORY);
}

export async function POST(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return Response.json(
      { error: "No autorizado. Inicia sesión nuevamente." },
      { status: 401 },
    );
  }

  if (!process.env.GEMINI_API_KEY) {
    return Response.json(
      { error: "Falta configurar GEMINI_API_KEY en el servidor." },
      { status: 500 },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Solicitud inválida." }, { status: 400 });
  }

  const messages = parseMessages(body);
  const lastMessage = messages[messages.length - 1];
  if (!lastMessage || lastMessage.role !== "user") {
    return Response.json(
      { error: "Debes enviar al menos un mensaje del usuario." },
      { status: 400 },
    );
  }

  const contents: Content[] = messages.map((message) => ({
    role: message.role === "assistant" ? "model" : "user",
    parts: [{ text: message.content }],
  }));

  try {
    const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

    for (let round = 0; round < MAX_TOOL_ROUNDS; round += 1) {
      const response = await ai.models.generateContent({
        model: MODEL,
        contents,
        config: {
          systemInstruction: SYSTEM_INSTRUCTION,
          temperature: 0.2,
          tools: [{ functionDeclarations: TOOL_DECLARATIONS }],
        },
      });

      const functionCalls = response.functionCalls;
      if (!functionCalls || functionCalls.length === 0) {
        const reply = response.text?.trim();
        if (!reply) {
          return Response.json(
            { error: "El asistente no generó una respuesta." },
            { status: 502 },
          );
        }
        return Response.json({ reply });
      }

      const modelParts: Part[] =
        response.candidates?.[0]?.content?.parts ??
        functionCalls.map((call) => ({ functionCall: call }));
      contents.push({ role: "model", parts: modelParts });

      const responseParts: Part[] = await Promise.all(
        functionCalls.map(async (call) => {
          const result = await executeTool(
            call.name ?? "",
            call.args as Record<string, unknown> | undefined,
          );
          return {
            functionResponse: {
              id: call.id,
              name: call.name,
              response: result,
            },
          };
        }),
      );
      contents.push({ role: "user", parts: responseParts });
    }

    return Response.json(
      { error: "El asistente superó el límite de consultas de herramientas." },
      { status: 502 },
    );
  } catch (error) {
    console.error("Chat error:", error);
    return Response.json(
      {
        error:
          "No se pudo consultar al asistente en este momento. Intenta de nuevo.",
      },
      { status: 500 },
    );
  }
}
