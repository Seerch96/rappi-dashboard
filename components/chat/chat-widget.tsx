"use client";

import { useEffect, useRef, useState } from "react";
import {
  Bot,
  Loader2,
  MessageCircle,
  Send,
  Sparkles,
  X,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

type ChatMessage = {
  id: string;
  role: "user" | "assistant";
  content: string;
};

const SUGGESTIONS = [
  "Dame el resumen del 1 al 11 de febrero",
  "¿Cómo es el patrón por hora del día?",
  "¿Cuáles fueron las mayores caídas?",
  "Compara el 10 y el 11 de febrero",
];

let messageCounter = 0;
function nextId() {
  messageCounter += 1;
  return `msg-${Date.now()}-${messageCounter}`;
}

export function ChatWidget() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = scrollRef.current;
    if (container) {
      container.scrollTop = container.scrollHeight;
    }
  }, [messages, loading, open]);

  async function sendMessage(rawText: string) {
    const text = rawText.trim();
    if (!text || loading) return;

    const userMessage: ChatMessage = {
      id: nextId(),
      role: "user",
      content: text,
    };
    const nextHistory = [...messages, userMessage];

    setMessages(nextHistory);
    setInput("");
    setError(null);
    setLoading(true);

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: nextHistory.map((message) => ({
            role: message.role,
            content: message.content,
          })),
        }),
      });

      const data = (await response.json()) as {
        reply?: string;
        error?: string;
      };

      if (!response.ok) {
        throw new Error(data.error ?? "No se pudo obtener respuesta.");
      }
      if (!data.reply) {
        throw new Error("El asistente no devolvió texto.");
      }

      setMessages((previous) => [
        ...previous,
        { id: nextId(), role: "assistant", content: data.reply as string },
      ]);
    } catch (caught) {
      setError(
        caught instanceof Error
          ? caught.message
          : "No se pudo contactar al asistente.",
      );
    } finally {
      setLoading(false);
    }
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void sendMessage(input);
  }

  function clearConversation() {
    setMessages([]);
    setError(null);
    setInput("");
  }

  return (
    <>
      {open && (
        <section
          aria-label="Asistente de datos"
          className="fixed inset-x-3 bottom-24 z-50 flex h-[min(72vh,580px)] flex-col overflow-hidden rounded-2xl border bg-card text-card-foreground shadow-2xl shadow-black/40 sm:inset-x-auto sm:right-5 sm:w-[400px]"
        >
          <header className="flex items-center gap-2.5 border-b bg-muted/30 px-4 py-3">
            <span className="flex size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
              <Bot className="size-4" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold">Asistente de datos</p>
              <p className="truncate text-[11px] text-muted-foreground">
                Gemini Flash · consultas en servidor
              </p>
            </div>
            {messages.length > 0 && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={clearConversation}
                disabled={loading}
              >
                Limpiar
              </Button>
            )}
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              onClick={() => setOpen(false)}
              aria-label="Cerrar asistente"
            >
              <X />
            </Button>
          </header>

          <div
            ref={scrollRef}
            className="flex-1 space-y-3 overflow-y-auto px-4 py-4"
          >
            {messages.length === 0 && (
              <div className="space-y-3">
                <div className="rounded-2xl rounded-tl-sm border bg-muted/40 px-3.5 py-3 text-sm leading-relaxed">
                  <p className="mb-1 flex items-center gap-1.5 font-medium">
                    <Sparkles className="size-3.5 text-primary" />
                    Hola, soy tu asistente
                  </p>
                  <p className="text-muted-foreground">
                    Pregúntame por las tiendas visibles entre el 1 y el 11 de
                    febrero de 2026 (hora Colombia). Respondo solo con datos de
                    las herramientas.
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  {SUGGESTIONS.map((suggestion) => (
                    <button
                      key={suggestion}
                      type="button"
                      onClick={() => void sendMessage(suggestion)}
                      className="rounded-full border bg-background px-3 py-1.5 text-left text-xs text-muted-foreground transition-colors hover:border-primary/50 hover:text-foreground"
                    >
                      {suggestion}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {messages.map((message) => (
              <div
                key={message.id}
                className={
                  message.role === "user"
                    ? "ml-auto max-w-[88%] rounded-2xl rounded-tr-sm bg-primary px-3.5 py-2.5 text-sm leading-relaxed whitespace-pre-wrap text-primary-foreground"
                    : "mr-auto max-w-[92%] rounded-2xl rounded-tl-sm border bg-muted/40 px-3.5 py-2.5 text-sm leading-relaxed whitespace-pre-wrap"
                }
              >
                {message.content}
              </div>
            ))}

            {loading && (
              <div className="mr-auto flex max-w-[80%] items-center gap-2 rounded-2xl rounded-tl-sm border bg-muted/40 px-3.5 py-2.5 text-sm text-muted-foreground">
                <Loader2 className="size-3.5 animate-spin text-primary" />
                Consultando datos…
              </div>
            )}

            {error && (
              <div className="rounded-xl border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive">
                {error}
              </div>
            )}
          </div>

          <form
            onSubmit={handleSubmit}
            className="flex items-center gap-2 border-t bg-background/60 p-3"
          >
            <Input
              value={input}
              onChange={(event) => setInput(event.target.value)}
              placeholder="Pregunta sobre la disponibilidad…"
              aria-label="Mensaje para el asistente"
              maxLength={2000}
              disabled={loading}
              className="h-9"
            />
            <Button
              type="submit"
              size="icon"
              disabled={loading || input.trim().length === 0}
              aria-label="Enviar mensaje"
            >
              <Send />
            </Button>
          </form>
        </section>
      )}

      <Button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-label={open ? "Cerrar asistente" : "Abrir asistente"}
        className="fixed right-5 bottom-5 z-50 size-14 rounded-full shadow-xl shadow-primary/30"
      >
        {open ? (
          <X className="size-6" />
        ) : (
          <MessageCircle className="size-6" />
        )}
      </Button>
    </>
  );
}
