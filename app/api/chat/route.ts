import { GoogleGenAI, type Content, type Part } from "@google/genai";

import { executeTool, TOOL_DECLARATIONS } from "@/lib/chat/tools";
import { createClient } from "@/lib/supabase/server";

const DEFAULT_MODEL = "gemini-3.5-flash-lite";
const MAX_TOOL_ROUNDS = 6;
const MAX_HISTORY = 16;

const SYSTEM_INSTRUCTION = `Eres el asistente analítico del tablero de disponibilidad de tiendas visibles (serie synthetic_monitoring_visible_stores).

Reglas obligatorias:
1. Responde SIEMPRE en español, de forma breve, clara y útil.
2. Responde ÚNICAMENTE con datos devueltos por las herramientas (function calling). Nunca inventes cifras, fechas, causas ni columnas. Si una herramienta no devuelve datos o devuelve un error, dilo explícitamente.
3. La zona horaria es America/Bogota (UTC-5). Presenta las fechas y horas en hora Colombia e indica la fecha y la hora (America/Bogota) junto a cada cifra relevante. Por ejemplo: "máximo de 5.630.566 el 11 de febrero de 2026 a las 15:00 (America/Bogota)".
4. Los datos disponibles son del 1 al 11 de febrero de 2026. El día 11 de febrero de 2026 solo tiene datos hasta aproximadamente las 15:00 (America/Bogota). Si el usuario pregunta por fechas fuera de ese rango, o por horas posteriores a las 15:00 del 11 de febrero, dilo explícitamente y no inventes datos.
5. Cada día hay datos aproximadamente de 06:11 a 00:06 hora Colombia; en la madrugada NO hay datos (huecos). Los huecos nocturnos son AUSENCIA DE DATOS, nunca caídas. Los valores ~0 corresponden al inicio/fin de la ventana diaria, no a caídas reales. Aclara esto cuando sea relevante.
6. Cuando el usuario no especifique fechas, usa por defecto el rango completo 2026-02-01 a 2026-02-11, teniendo en cuenta que el 11 solo llega hasta ~15:00.
7. Usa getSummary para KPIs/resúmenes, getHourlyPattern para patrones por hora, getBiggestDrops para caídas y compareDays para comparar dos días.
8. Si el usuario pide algo fuera de estos datos, indica amablemente que solo puedes responder con la información disponible en las herramientas.
9. Formatea los números de forma legible y usa viñetas simples cuando ayuden a leer la respuesta.`;

function getModel() {
  const configured = process.env.GEMINI_MODEL?.trim();
  return configured ? configured : DEFAULT_MODEL;
}

function describeError(error: unknown, apiKey: string | undefined) {
  const candidate = (error ?? {}) as {
    name?: unknown;
    status?: unknown;
    statusCode?: unknown;
    code?: unknown;
    message?: unknown;
  };
  const rawMessage =
    typeof candidate.message === "string"
      ? candidate.message
      : String(error ?? "Error desconocido");
  const message = (apiKey ? rawMessage.split(apiKey).join("[redacted]") : rawMessage)
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 800);
  const status =
    typeof candidate.status === "number"
      ? candidate.status
      : typeof candidate.statusCode === "number"
        ? candidate.statusCode
        : typeof candidate.code === "number"
          ? candidate.code
          : null;
  return {
    name: typeof candidate.name === "string" ? candidate.name : "Error",
    status,
    message,
  };
}

function chatErrorMessage(status: number | null) {
  if (status === 503) {
    return "El asistente de IA está temporalmente saturado (503). Intenta de nuevo en unos minutos.";
  }
  if (status === 429) {
    return "Se alcanzó el límite temporal de solicitudes al asistente de IA (429). Intenta de nuevo en unos minutos.";
  }
  if (status === 404) {
    return "El modelo configurado para el asistente no está disponible (404). Revisa GEMINI_MODEL en el servidor.";
  }
  return "No se pudo consultar al asistente en este momento. Intenta de nuevo.";
}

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

  const apiKey = process.env.GEMINI_API_KEY;

  try {
    const ai = new GoogleGenAI({ apiKey });
    const model = getModel();

    for (let round = 0; round < MAX_TOOL_ROUNDS; round += 1) {
      const response = await ai.models.generateContent({
        model,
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
    const details = describeError(error, apiKey);
    console.error("Chat error:", details);
    const status = details.status;
    return Response.json(
      { error: chatErrorMessage(status) },
      { status: status === 503 || status === 429 ? status : 500 },
    );
  }
}
