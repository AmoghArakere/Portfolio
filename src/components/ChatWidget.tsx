"use client";

import { useEffect, useRef, useState } from "react";
import type { ChatResponseBody } from "@/lib/chatTypes";
import { track } from "@/lib/analytics";

const BOT_AVATAR = "/chat/mandabot.png";
const MIN_TYPING_DELAY_MS = 1000;
const CHAT_CLOSE_MS = 380;
const PROMPT_ROTATE_MS = 3200;

const rotatingPrompts = [
  "what projects have you built?",
  "what's your tech stack?",
  "tell me about your experience",
  "what are you reading right now?",
  "where did you study?",
];

const quickPrompts = [
  "What projects have you built?",
  "What's your tech stack?",
  "Tell me about your experience",
  "Where did you study?",
  "What are you currently reading?",
];

function ChatBubbleIcon({ className = "h-7 w-7" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden>
      <path
        d="M12 3C6.5 3 2 6.6 2 11c0 2.6 1.5 4.9 3.8 6.3L5 21l3.7-2.1c1 .2 2.1.4 3.3.4 5.5 0 10-3.6 10-8.1S17.5 3 12 3Z"
        fill="var(--chat-icon-fill)"
      />
      <circle cx="9" cy="11" r="1.2" fill="var(--chat-icon-dot)" />
      <circle cx="12" cy="11" r="1.2" fill="var(--chat-icon-dot)" />
      <circle cx="15" cy="11" r="1.2" fill="var(--chat-icon-dot)" />
    </svg>
  );
}

function ArrowUpIcon({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden>
      <path d="m5 12 7-7 7 7" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M12 19V5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

function CloseIcon({ className = "h-3.5 w-3.5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden>
      <path d="M18 6 6 18M6 6l12 12" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

export default function ChatWidget() {
  const [open, setOpen] = useState(false);
  const [closing, setClosing] = useState(false);
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<
    Array<{ role: "user" | "bot"; text: string; sources?: ChatResponseBody["sources"] }>
  >([]);
  const [typing, setTyping] = useState(false);
  const [promptIndex, setPromptIndex] = useState(0);
  const desktopMessagesRef = useRef<HTMLDivElement | null>(null);
  const mobileMessagesRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLTextAreaElement | null>(null);
  const closeTimerRef = useRef<number | null>(null);

  const panelVisible = open || closing;

  useEffect(() => {
    desktopMessagesRef.current && (desktopMessagesRef.current.scrollTop = desktopMessagesRef.current.scrollHeight);
    mobileMessagesRef.current && (mobileMessagesRef.current.scrollTop = mobileMessagesRef.current.scrollHeight);
  }, [messages, typing, open]);

  useEffect(() => {
    if (panelVisible) return;
    const id = window.setInterval(() => {
      setPromptIndex((i) => (i + 1) % rotatingPrompts.length);
    }, PROMPT_ROTATE_MS);
    return () => window.clearInterval(id);
  }, [panelVisible]);

  useEffect(() => {
    return () => {
      if (closeTimerRef.current !== null) window.clearTimeout(closeTimerRef.current);
    };
  }, []);

  const openChat = () => {
    if (closeTimerRef.current !== null) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
    setClosing(false);
    setOpen(true);
    track("chat_opened");
  };

  const closeChat = () => {
    if (!open || closing) return;
    setClosing(true);
    closeTimerRef.current = window.setTimeout(() => {
      setOpen(false);
      setClosing(false);
      setInput("");
      setMessages([]);
      setTyping(false);
      closeTimerRef.current = null;
    }, CHAT_CLOSE_MS);
  };

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const typingTarget =
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.isContentEditable);
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "j") {
        if (typingTarget && open) return;
        event.preventDefault();
        if (open) closeChat();
        else openChat();
        return;
      }
      if (event.key === "Escape" && open) closeChat();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  useEffect(() => {
    if (!open) return;
    const frame = window.requestAnimationFrame(() => inputRef.current?.focus());
    return () => window.cancelAnimationFrame(frame);
  }, [open]);

  const sendMessage = async (rawText: string) => {
    const text = rawText.trim();
    if (!text || typing) return;
    track("chat_message_sent");
    setMessages((prev) => [...prev, { role: "user", text }]);
    setTyping(true);
    setInput("");

    try {
      const [response] = await Promise.all([
        fetch("/api/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ message: text }),
        }),
        new Promise((resolve) => window.setTimeout(resolve, MIN_TYPING_DELAY_MS)),
      ]);
      if (!response.ok) throw new Error("chat_api_error");
      const payload = (await response.json()) as ChatResponseBody;
      setMessages((prev) => [...prev, { role: "bot", text: payload.answer, sources: payload.sources }]);
    } catch {
      setMessages((prev) => [
        ...prev,
        { role: "bot", text: "I could not answer right now. Please try again." },
      ]);
    } finally {
      setTyping(false);
    }
  };

  const resizeTextarea = () => {
    const el = inputRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 120)}px`;
  };

  return (
    <>
      {/* Desktop FAB + panel */}
      {!panelVisible ? (
        <button
          onClick={openChat}
          className="fixed bottom-5 right-5 z-50 hidden h-14 w-14 items-center justify-center rounded-2xl border border-[var(--chat-panel-border)] bg-[var(--surface)]/95 text-[var(--text)] shadow-[var(--chat-fab-shadow)] transition-colors hover:bg-[var(--chat-fab-hover)] md:inline-flex"
          aria-label="Open mandabot chat"
        >
          <ChatBubbleIcon className="h-8 w-8" />
        </button>
      ) : null}

      {panelVisible ? (
        <div
          className={`fixed bottom-5 right-5 z-50 hidden h-[520px] w-[360px] max-w-[calc(100vw-2rem)] overflow-hidden rounded-2xl border border-[var(--chat-panel-border)] bg-[var(--chat-panel-bg)] text-[var(--text)] shadow-[var(--chat-panel-shadow)] will-change-transform md:block ${
            closing ? "chat-panel-exit" : "chat-panel-enter"
          }`}
          role="dialog"
          aria-modal="true"
          aria-label="mandabot chat"
        >
          <div className="flex items-center justify-between border-b border-[var(--chat-panel-divider)] px-4 py-3">
            <div className="flex items-center gap-3">
              <img src={BOT_AVATAR} alt="mandabot avatar" className="h-8 w-8 rounded-full object-cover object-[50%_18%]" />
              <div>
                <p className="text-xs font-semibold">mandabot</p>
                <p className="text-[11px] text-[var(--muted)]">
                  <span className="mr-1 inline-block h-2 w-2 rounded-full bg-emerald-400" />
                  online
                </p>
              </div>
            </div>
            <button onClick={closeChat} className="text-2xl leading-none text-[var(--muted)]" aria-label="Close chat">
              ×
            </button>
          </div>
          <div className="flex h-[calc(100%-56px)] flex-col space-y-3 p-4">
            <div>
              <img src={BOT_AVATAR} alt="mandabot avatar" className="h-9 w-9 rounded-full object-cover object-[50%_18%]" />
              <p className="mt-3 text-xs text-[var(--muted)]">Hi, I&apos;m mandakini</p>
              <p className="mt-2 text-sm font-medium leading-tight">what can I do for you?</p>
            </div>
            <div ref={desktopMessagesRef} className="chat-scrollbar max-h-[360px] space-y-2 overflow-y-auto px-1">
              {quickPrompts.map((prompt) => (
                <button
                  key={prompt}
                  onClick={() => {
                    void sendMessage(prompt);
                  }}
                  className="block origin-left rounded-full border border-[var(--chat-panel-subtle-border)] bg-[var(--nav-pill)] px-3 py-1.5 text-left text-xs text-[var(--muted)] transition-all duration-200 hover:scale-[1.02] hover:bg-[var(--nav-time-bg)] hover:text-[var(--text)]"
                >
                  {prompt}
                </button>
              ))}
              {messages.map((message, index) =>
                message.role === "user" ? (
                  <p
                    key={`d-${message.role}-${index}`}
                    className="ml-auto max-w-[92%] rounded-xl border border-[var(--chat-user-border)] bg-[var(--chat-user-bg)] px-3 py-2 text-xs leading-relaxed text-[var(--chat-user-text)]"
                  >
                    {message.text}
                  </p>
                ) : (
                  <div key={`d-${message.role}-${index}`} className="flex items-start gap-2">
                    <img src={BOT_AVATAR} alt="mandabot avatar" className="mt-0.5 h-6 w-6 rounded-full object-cover object-[50%_18%]" />
                    <div className="max-w-[90%] rounded-xl border border-[var(--chat-panel-subtle-border)] bg-[var(--surface)] px-3 py-2 text-xs leading-relaxed text-[var(--muted)]">
                      <p>{message.text}</p>
                    </div>
                  </div>
                ),
              )}
              {typing ? (
                <div className="flex items-start gap-2">
                  <img src={BOT_AVATAR} alt="mandabot avatar" className="mt-0.5 h-6 w-6 rounded-full object-cover object-[50%_18%]" />
                  <p className="rounded-xl border border-[var(--chat-panel-subtle-border)] bg-[var(--surface)] px-3 py-2 text-xs leading-relaxed text-[var(--muted)]">
                    ...
                  </p>
                </div>
              ) : null}
            </div>
            <form
              onSubmit={(event) => {
                event.preventDefault();
                void sendMessage(input);
              }}
              className="mt-auto flex items-center gap-2 rounded-2xl border border-[var(--chat-panel-subtle-border)] bg-[var(--nav-pill)] px-3 py-2"
            >
              <input
                value={input}
                onChange={(event) => setInput(event.target.value)}
                placeholder="ask me anything..."
                className="w-full bg-transparent text-xs text-[var(--text)] outline-none placeholder:text-[var(--input-placeholder)]"
              />
              <button
                type="submit"
                className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-[var(--nav-pill)] text-[var(--text)] transition-colors hover:bg-[var(--nav-time-bg)]"
                aria-label="Send message"
              >
                ↑
              </button>
            </form>
          </div>
        </div>
      ) : null}

      {/* Mobile bottom island — height morph like navbar */}
      <div className="pointer-events-none fixed inset-x-0 bottom-0 z-50 flex justify-center px-3 pb-[max(1.25rem,env(safe-area-inset-bottom))] md:hidden">
        <div className="pointer-events-auto relative w-full max-w-[640px]">
          <div
            aria-hidden
            className="pointer-events-none absolute inset-x-8 -inset-y-2 rounded-full bg-indigo-400/20 blur-3xl"
          />
          <div
            className="chat-island relative overflow-hidden rounded-[22px] shadow-[0_12px_44px_-14px_rgba(0,0,0,0.55)]"
            role={panelVisible ? "dialog" : undefined}
            aria-modal={panelVisible ? true : undefined}
            aria-label={panelVisible ? "mandabot chat" : undefined}
          >
            <div className="chat-island-border absolute inset-0 rounded-[inherit]" aria-hidden />
            <div className="chat-island-surface relative overflow-hidden rounded-[inherit]">
              {/* Top row: prompt pill ↔ panel header */}
              <div className="relative">
                <button
                  type="button"
                  onClick={openChat}
                  className={`group flex w-full items-center gap-3 px-4 py-2.5 text-left transition-[opacity,transform] duration-[380ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${
                    panelVisible
                      ? "pointer-events-none absolute inset-0 scale-[0.99] opacity-0"
                      : "relative opacity-100"
                  }`}
                  tabIndex={panelVisible ? -1 : 0}
                  aria-hidden={panelVisible}
                  aria-label="Open mandabot chat"
                >
                  <img
                    src={BOT_AVATAR}
                    alt=""
                    draggable={false}
                    className="h-7 w-7 shrink-0 rounded-full object-cover object-[50%_18%] ring-1 ring-white/10 transition-transform duration-300 group-hover:scale-105"
                  />
                  <span className="min-w-0 flex-1 truncate text-[14.5px] text-[var(--muted)] transition-colors group-hover:text-[var(--text)]">
                    {rotatingPrompts[promptIndex]}
                  </span>
                </button>

                <div
                  className={`flex items-center justify-between px-4 py-2.5 transition-[opacity,transform] duration-[380ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${
                    panelVisible
                      ? "relative opacity-100"
                      : "pointer-events-none absolute inset-x-0 top-0 scale-[1.01] opacity-0"
                  }`}
                  aria-hidden={!panelVisible}
                >
                  <span className="font-mono text-[10px] uppercase tracking-[0.22em] text-[var(--muted)]">
                    ask mandabot
                  </span>
                  <button
                    type="button"
                    onClick={closeChat}
                    tabIndex={panelVisible ? 0 : -1}
                    className="rounded-md p-1 text-[var(--muted)] transition-colors hover:text-[var(--text)]"
                    aria-label="Close chat"
                  >
                    <CloseIcon />
                  </button>
                </div>
              </div>

              {/* Expandable body */}
              <div
                className={`grid transition-[grid-template-rows] duration-[380ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${
                  panelVisible ? "grid-rows-[1fr]" : "pointer-events-none grid-rows-[0fr]"
                }`}
                aria-hidden={!panelVisible}
              >
                <div className="min-h-0 overflow-hidden">
                  <div
                    className={`border-t border-[var(--chat-panel-divider)] transition-opacity duration-200 ease-out ${
                      panelVisible ? "opacity-100 delay-75" : "opacity-0"
                    }`}
                  >
                    <div
                      ref={mobileMessagesRef}
                      className="chat-scrollbar max-h-[min(52vh,420px)] overflow-y-auto px-4 py-4"
                    >
                      {messages.length === 0 && !typing ? (
                        <div>
                          <div className="mb-4 flex items-start gap-3">
                            <img
                              src={BOT_AVATAR}
                              alt=""
                              draggable={false}
                              className="h-9 w-9 shrink-0 rounded-full object-cover object-[50%_18%] ring-1 ring-white/10"
                            />
                            <p className="text-[15px] leading-snug text-[var(--muted)] italic">
                              ask me about the systems, the writing, what i&apos;m listening to, or what i
                              pushed this week. i answer as amogh, from what&apos;s actually on this site.
                            </p>
                          </div>
                          <div className="flex flex-wrap gap-2">
                            {quickPrompts.slice(0, 4).map((prompt) => (
                              <button
                                key={prompt}
                                type="button"
                                disabled={typing}
                                tabIndex={panelVisible ? 0 : -1}
                                onClick={() => {
                                  void sendMessage(prompt);
                                }}
                                className="rounded-full border border-[var(--chat-panel-subtle-border)] px-3 py-1.5 text-left text-[12.5px] text-[var(--muted)] transition-colors hover:border-[var(--nav-divider)] hover:text-[var(--text)] disabled:opacity-40"
                              >
                                {prompt.toLowerCase()}
                              </button>
                            ))}
                          </div>
                        </div>
                      ) : (
                        <div className="space-y-3">
                          {messages.map((message, index) =>
                            message.role === "user" ? (
                              <p
                                key={`m-${message.role}-${index}`}
                                className="ml-auto max-w-[92%] rounded-2xl border border-[var(--chat-user-border)] bg-[var(--chat-user-bg)] px-3 py-2 text-[13px] leading-relaxed text-[var(--chat-user-text)]"
                              >
                                {message.text}
                              </p>
                            ) : (
                              <div key={`m-${message.role}-${index}`} className="flex items-start gap-2.5">
                                <img
                                  src={BOT_AVATAR}
                                  alt=""
                                  className="mt-0.5 h-7 w-7 shrink-0 rounded-full object-cover object-[50%_18%] ring-1 ring-white/10"
                                />
                                <p className="max-w-[90%] text-[14px] leading-relaxed text-[var(--muted)]">
                                  {message.text}
                                </p>
                              </div>
                            ),
                          )}
                          {typing ? (
                            <div className="flex items-start gap-2.5">
                              <img
                                src={BOT_AVATAR}
                                alt=""
                                className="mt-0.5 h-7 w-7 shrink-0 rounded-full object-cover object-[50%_18%] ring-1 ring-white/10"
                              />
                              <p className="text-[14px] text-[var(--muted)]">...</p>
                            </div>
                          ) : null}
                        </div>
                      )}
                    </div>
                    <form
                      onSubmit={(event) => {
                        event.preventDefault();
                        void sendMessage(input);
                      }}
                      className="flex items-end gap-2 border-t border-[var(--chat-panel-divider)] px-3 py-2.5"
                    >
                      <textarea
                        ref={inputRef}
                        rows={1}
                        value={input}
                        tabIndex={panelVisible ? 0 : -1}
                        onChange={(event) => {
                          setInput(event.target.value);
                          resizeTextarea();
                        }}
                        onKeyDown={(event) => {
                          if (event.key === "Enter" && !event.shiftKey) {
                            event.preventDefault();
                            void sendMessage(input);
                          }
                        }}
                        placeholder="ask anything…"
                        aria-label="Ask mandabot a question"
                        className="max-h-[120px] min-h-[38px] flex-1 resize-none bg-transparent px-1 py-2 text-[15px] text-[var(--text)] outline-none placeholder:text-[var(--input-placeholder)]"
                      />
                      <button
                        type="submit"
                        disabled={!input.trim() || typing}
                        tabIndex={panelVisible ? 0 : -1}
                        className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-[var(--text)] transition-colors hover:bg-[var(--nav-pill)] disabled:opacity-25"
                        aria-label="Send question"
                      >
                        <ArrowUpIcon />
                      </button>
                    </form>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
