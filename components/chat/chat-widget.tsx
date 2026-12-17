"use client";

import { useEffect, useRef, useState } from "react";
import {
  Bot,
  MessageCircle,
  Send,
  Sparkles,
  Trash2,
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
  "¿Cuál fue el pico del 6 de febrero?",
  "¿Cuáles fueron las mayores caídas?",
  "Dame el resumen del 1 al 11 de febrero",
  "Compara el 10 y el 11 de febrero",
];

let messageCounter = 0;
function nextId() {
  messageCounter += 1;
  return `msg-${Date.now()}-${messageCounter}`;
}

function TypingDots() {
  return (
    <span className="inline-flex items-center gap-1" aria-hidden>
      {[0, 1, 2].map((index) => (
        <span
          key={index}
          className="size-1.5 animate-bounce rounded-full bg-muted-foreground/70"
          style={{ animationDelay: `${index * 0.15}s` }}
        />
      ))}
    </span>
  );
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
          className="fixed inset-x-3 top-4 bottom-20 z-50 flex flex-col overflow-hidden rounded-3xl border border-border bg-card text-card-foreground shadow-2xl shadow-black/20 dark:shadow-black/60 sm:inset-x-auto sm:top-auto sm:right-6 sm:bottom-24 sm:h-[min(78vh,620px)] sm:w-[410px]"
        >
          <header className="flex items-center gap-3 border-b border-border bg-card px-4 py-3">
            <span className="relative flex size-9 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-md shadow-primary/25">
              <Bot className="size-[18px]" />
            </span>
            <div className="min-w-0 flex-1 leading-tight">
              <p className="text-sm font-bold tracking-tight">
                <span>rappi</span>
                <span className="mx-1 text-primary">·</span>
                <span className="font-semibold text-foreground/80">
                  asistente
                </span>
              </p>
              <p className="flex items-center gap-1.5 truncate text-[11px] text-muted-foreground">
                <span className="size-1.5 rounded-full bg-emerald-500" />
                Gemini Flash · solo datos del tablero
              </p>
            </div>
            {messages.length > 0 && (
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                onClick={clearConversation}
                disabled={loading}
                aria-label="Limpiar conversación"
                title="Limpiar conversación"
              >
                <Trash2 />
              </Button>
            )}
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              onClick={() => setOpen(false)}
              aria-label="Cerrar asistente"
              title="Cerrar"
            >
              <X />
            </Button>
          </header>

          <div
            ref={scrollRef}
            className="flex-1 space-y-3 overflow-y-auto bg-background/50 px-4 py-4"
          >
            {messages.length === 0 && (
              <div className="space-y-4">
                <div className="mr-auto max-w-[92%] rounded-2xl rounded-bl-md bg-muted px-4 py-3 text-sm leading-relaxed text-foreground">
                  <p className="mb-1.5 flex items-center gap-1.5 font-semibold">
                    <Sparkles className="size-3.5 text-primary" />
                    ¡Hola! Soy tu asistente
                  </p>
                  <p className="text-muted-foreground">
                    Pregúntame por las tiendas visibles entre el 1 y el 11 de
                    febrero de 2026 (hora Colombia). Respondo solo con datos de
                    las herramientas.
                  </p>
                </div>
                <div className="space-y-2">
                  <p className="text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">
                    Prueba preguntando
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {SUGGESTIONS.map((suggestion) => (
                      <button
                        key={suggestion}
                        type="button"
                        onClick={() => void sendMessage(suggestion)}
                        className="rounded-full border border-primary/20 bg-primary/5 px-3 py-1.5 text-left text-xs font-medium text-foreground transition-colors hover:border-primary/40 hover:bg-primary/10 hover:text-primary"
                      >
                        {suggestion}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {messages.map((message) =>
              message.role === "user" ? (
                <div
                  key={message.id}
                  className="ml-auto max-w-[86%] rounded-2xl rounded-br-md bg-primary px-4 py-2.5 text-sm leading-relaxed whitespace-pre-wrap text-primary-foreground shadow-sm shadow-primary/20"
                >
                  {message.content}
                </div>
              ) : (
                <div
                  key={message.id}
                  className="mr-auto flex max-w-[92%] items-start gap-2"
                >
                  <span className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                    <Bot className="size-3.5" />
                  </span>
                  <div className="rounded-2xl rounded-bl-md bg-muted px-4 py-2.5 text-sm leading-relaxed whitespace-pre-wrap text-foreground">
                    {message.content}
                  </div>
                </div>
              ),
            )}

            {loading && (
              <div className="mr-auto flex max-w-[85%] items-center gap-2">
                <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                  <Bot className="size-3.5" />
                </span>
                <div className="flex items-center gap-2 rounded-2xl rounded-bl-md bg-muted px-4 py-3 text-xs text-muted-foreground">
                  <TypingDots />
                  escribiendo...
                </div>
              </div>
            )}

            {error && (
              <div className="rounded-2xl border border-red-500/20 bg-red-500/10 px-3.5 py-2.5 text-xs font-medium text-red-600 dark:text-red-400">
                {error}
              </div>
            )}
          </div>

          <form
            onSubmit={handleSubmit}
            className="border-t border-border bg-card p-3"
          >
            <div className="relative">
              <Input
                value={input}
                onChange={(event) => setInput(event.target.value)}
                placeholder="Pregunta sobre la disponibilidad…"
                aria-label="Mensaje para el asistente"
                maxLength={2000}
                disabled={loading}
                className="h-11 rounded-full border-border bg-background pr-12 pl-4"
              />
              <Button
                type="submit"
                size="icon"
                disabled={loading || input.trim().length === 0}
                aria-label="Enviar mensaje"
                className="absolute top-1/2 right-1.5 size-8 -translate-y-1/2"
              >
                <Send className="size-3.5" />
              </Button>
            </div>
          </form>
        </section>
      )}

      <Button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-label={open ? "Cerrar asistente" : "Abrir asistente"}
        className="fixed right-5 bottom-5 z-50 size-14 rounded-full shadow-xl shadow-primary/30 transition-transform hover:scale-105 active:scale-95 relative"
      >
        {open ? (
          <X className="size-6" />
        ) : (
          <>
            <MessageCircle className="size-6" />
            <span className="absolute top-0.5 right-0.5 size-3 rounded-full bg-emerald-400 ring-2 ring-background" />
          </>
        )}
      </Button>
    </>
  );
}
