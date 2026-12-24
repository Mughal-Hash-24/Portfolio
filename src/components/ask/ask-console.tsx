"use client";

import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type FormEvent,
  type KeyboardEvent as ReactKeyboardEvent,
  type ReactNode,
} from "react";
import type { AskMessage } from "@/lib/ask/messages";
import { ASK_FOCUS_EVENT, ASK_PREFILL_EVENT, type AskPrefillDetail } from "./ask-events";
import { RollText } from "./roll-text";
import type { AskCategory } from "./types";
import { WipeHeading } from "./wipe-heading";
import styles from "./ask.module.css";

type ChatMessage = AskMessage & { id: number };
type ChatStatus = "idle" | "streaming";

type AskConsoleProps = {
  categories: AskCategory[];
  starterQuestions: string[];
  contactEmail: string;
};

const SIGNAL_BARS = [0, 1, 2, 3, 4];

function errorMessageFrom(payload: unknown): string {
  if (
    typeof payload === "object" &&
    payload !== null &&
    "error" in payload &&
    typeof (payload as { error?: unknown }).error === "string"
  ) {
    return (payload as { error: string }).error;
  }

  return "Ask my AI is unavailable right now.";
}

function cleanAssistantText(content: string): string {
  return content
    .replace(/\r\n/g, "\n")
    .replace(/\*\*(.*?)\*\*/g, "$1")
    .replace(/__(.*?)__/g, "$1")
    .replace(/`([^`]+)`/g, "$1")
    .replace(/\*([^*\n]+)\*/g, "$1")
    .replace(/\[([^\]]+)\]\((https?:\/\/[^)]+)\)/g, "$1 ($2)")
    .replace(/^#{1,6}\s+/gm, "")
    .replace(/^\s*[-*]\s+/gm, "• ")
    .replace(/\*\*/g, "")
    .trim();
}

function splitAnswerRows(content: string): string[] {
  const trimmed = content.trim();
  if (!trimmed) return [];

  return trimmed
    .split(/\n+/)
    .map((line) => line.trim())
    .filter(Boolean);
}

function renderTextWithLinks(text: string): ReactNode[] {
  return text.split(/(https?:\/\/[^\s)]+)/g).map((part, index) =>
    part.startsWith("http") ? (
      <a key={index} href={part} target="_blank" rel="noreferrer">
        {part}
      </a>
    ) : (
      part
    ),
  );
}

export function AskConsole({ categories, starterQuestions, contactEmail }: AskConsoleProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [status, setStatus] = useState<ChatStatus>("idle");
  const [error, setError] = useState<string | null>(null);
  const nextId = useRef(0);
  const abortRef = useRef<AbortController | null>(null);
  const streamingRef = useRef(false);
  const logRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLTextAreaElement | null>(null);
  const sendRef = useRef<(text: string) => void>(() => {});

  async function send(text: string) {
    const question = text.trim();
    if (!question || streamingRef.current) return;

    streamingRef.current = true;
    setError(null);

    const userMessage: ChatMessage = {
      id: nextId.current++,
      role: "user",
      content: question,
    };
    const assistantId = nextId.current++;
    const history = [...messages, userMessage]
      .slice(-8)
      .map(({ role, content }) => ({ role, content }));

    setMessages((previous) => [
      ...previous,
      userMessage,
      { id: assistantId, role: "assistant", content: "" },
    ]);
    setInput("");
    setStatus("streaming");

    const controller = new AbortController();
    abortRef.current = controller;
    let received = "";

    try {
      const response = await fetch("/api/ask", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: history }),
        signal: controller.signal,
      });

      if (!response.ok) {
        const payload: unknown = await response.json().catch(() => null);
        setError(errorMessageFrom(payload));
        setMessages((previous) => previous.filter((message) => message.id !== assistantId));
        return;
      }

      if (!response.body) {
        throw new Error("No response stream");
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();

      const append = (chunk: string) => {
        setMessages((previous) =>
          previous.map((message) =>
            message.id === assistantId ? { ...message, content: message.content + chunk } : message,
          ),
        );
      };

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        const chunk = decoder.decode(value, { stream: true });
        if (chunk) {
          received += chunk;
          append(chunk);
        }
      }

      const tail = decoder.decode();
      if (tail) {
        received += tail;
        append(tail);
      }

      if (!received) {
        setError("No answer came back. Try again or read the manual below.");
        setMessages((previous) => previous.filter((message) => message.id !== assistantId));
      }
    } catch {
      if (controller.signal.aborted) {
        if (received.length === 0) {
          setMessages((previous) => previous.filter((message) => message.id !== assistantId));
        }
        return;
      }

      setError("The connection dropped. Try again or read the manual below.");
      setMessages((previous) =>
        previous.filter((message) => message.id !== assistantId || message.content.length > 0),
      );
    } finally {
      streamingRef.current = false;
      setStatus("idle");
      abortRef.current = null;
    }
  }

  useEffect(() => {
    sendRef.current = (text: string) => {
      void send(text);
    };
  });

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  useEffect(() => {
    const log = logRef.current;
    if (!log) return;
    log.scrollTop = log.scrollHeight;
  }, [messages, status]);

  useEffect(() => {
    const onPrefill = (event: Event) => {
      const detail = (event as CustomEvent<AskPrefillDetail>).detail;
      if (!detail?.prompt) return;

      if (detail.send) {
        sendRef.current(detail.prompt);
        return;
      }

      setInput(detail.prompt);
      inputRef.current?.focus({ preventScroll: true });
    };

    const onFocus = () => {
      inputRef.current?.focus({ preventScroll: true });
    };

    window.addEventListener(ASK_PREFILL_EVENT, onPrefill);
    window.addEventListener(ASK_FOCUS_EVENT, onFocus);

    return () => {
      window.removeEventListener(ASK_PREFILL_EVENT, onPrefill);
      window.removeEventListener(ASK_FOCUS_EVENT, onFocus);
    };
  }, []);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void send(input);
  }

  function handleKeyDown(event: ReactKeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      void send(input);
    }
  }

  function stop() {
    abortRef.current?.abort();
  }

  const isStreaming = status === "streaming";

  return (
    <section id="ask-record" className={styles.console} aria-labelledby="console-title">
      <div className={styles.consoleRail} aria-hidden="true" />

      <div className={styles.consoleInner}>
        <header className={styles.consoleHead}>
          <div className={styles.consoleHeadCopy}>
            <p className={`${styles.micro} ${styles.consoleLabel}`}>
              <span
                className={styles.lamp}
                data-live={isStreaming || undefined}
                aria-hidden="true"
              />
              The AI guide
            </p>
            <WipeHeading
              text="Ask the record."
              id="console-title"
              className={styles.consoleTitle}
            />
            <p className={styles.consoleLede}>
              Type a question, or start on a channel. Answers come from Ibtasaam&apos;s public work
              — and say so when the record is silent.
            </p>
          </div>
          <p className={styles.consoleState} aria-live="polite">
            {isStreaming ? "Receiving" : "Ready"}
          </p>
        </header>

        <div className={styles.channelStrip} role="group" aria-label="Ask about a channel">
          {categories.map((category) => (
            <button
              key={category.key}
              type="button"
              className={`${styles.channelBtn} ${styles.hoverRoll} ${styles.press}`}
              onClick={() => void send(category.prompt)}
              disabled={isStreaming}
            >
              <span className={styles.channelBtnCount}>
                {String(category.count).padStart(3, "0")}
              </span>
              <span className={styles.channelBtnLabel}>
                <RollText text={category.label} />
              </span>
              <span className={styles.channelBtnRule} aria-hidden="true" />
            </button>
          ))}
        </div>

        <div
          ref={logRef}
          role="log"
          aria-live="polite"
          aria-relevant="additions text"
          aria-busy={isStreaming}
          aria-label="Conversation with Ask my AI"
          tabIndex={0}
          data-lenis-prevent
          className={styles.log}
        >
          {messages.length === 0 ? (
            <div className={styles.empty}>
              <p className={styles.micro}>Ready to tune</p>
              <p className={styles.emptyTitle}>What do you want to know?</p>
              <ul className={styles.starters}>
                {starterQuestions.map((question, index) => (
                  <li key={question}>
                    <button
                      type="button"
                      className={`${styles.starter} ${styles.hoverRoll} ${styles.press}`}
                      onClick={() => void send(question)}
                      disabled={isStreaming}
                    >
                      <span className={styles.starterNum}>
                        {String(index + 1).padStart(2, "0")}
                      </span>
                      <span className={styles.starterQ}>
                        <RollText text={question} />
                      </span>
                      <span className={styles.starterArrow} aria-hidden="true">
                        ↗
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          ) : (
            <div className={styles.messages}>
              {messages.map((message, messageIndex) => {
                if (message.role === "user") {
                  return (
                    <div key={message.id} className={styles.userMsg}>
                      <p className={styles.userTag}>You</p>
                      <p className={styles.userText}>{message.content}</p>
                    </div>
                  );
                }

                const isActiveAssistant =
                  isStreaming &&
                  messageIndex === messages.length - 1 &&
                  message.role === "assistant";
                const rows = splitAnswerRows(cleanAssistantText(message.content));

                return (
                  <div key={message.id} className={styles.aiMsg}>
                    <div className={styles.aiMeta}>
                      <span
                        className={styles.aiLamp}
                        data-live={isActiveAssistant || undefined}
                        aria-hidden="true"
                      />
                      <span className={styles.aiName}>Ask my AI</span>
                      <span className={styles.aiState}>
                        {isActiveAssistant ? "Receiving" : "From the record"}
                      </span>
                      {isActiveAssistant ? (
                        <span className={styles.signalBars} aria-hidden="true">
                          {SIGNAL_BARS.map((index) => (
                            <span key={index} style={{ "--i": index } as CSSProperties} />
                          ))}
                        </span>
                      ) : null}
                    </div>

                    {rows.length === 0 && isActiveAssistant ? (
                      <p className={styles.typing}>Tuning the record…</p>
                    ) : (
                      <div className={styles.answer}>
                        {rows.map((row, rowIndex) => (
                          <p key={`${message.id}-${rowIndex}`} className={styles.answerRow}>
                            {renderTextWithLinks(row)}
                          </p>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {error ? (
          <div role="alert" className={styles.errorRow}>
            <span className={styles.errorLamp} aria-hidden="true" />
            <p>
              {error} <a href="#manual">Read the manual</a> or email{" "}
              <a href={`mailto:${contactEmail}`}>{contactEmail}</a>.
            </p>
          </div>
        ) : null}

        <form className={styles.composer} onSubmit={handleSubmit} aria-busy={isStreaming}>
          <div className={styles.composerTop}>
            <label htmlFor="ask-input" className={styles.composerLabel}>
              Your question
            </label>
            <span id="ask-input-hint" className={styles.composerHint}>
              Enter to ask · Shift + Enter for a new line
            </span>
          </div>

          <div className={styles.composerField}>
            <textarea
              ref={inputRef}
              id="ask-input"
              value={input}
              onChange={(event) => setInput(event.target.value)}
              onKeyDown={handleKeyDown}
              maxLength={1000}
              rows={2}
              placeholder="Ask about projects, experience, skills or honors…"
              aria-describedby="ask-input-hint"
              className={styles.textarea}
            />

            {isStreaming ? (
              <button
                type="button"
                className={`${styles.stopBtn} ${styles.hoverRoll} ${styles.press}`}
                onClick={stop}
              >
                <RollText text="Stop" />
              </button>
            ) : (
              <button
                type="submit"
                className={`${styles.askBtn} ${styles.hoverRoll} ${styles.press}`}
                disabled={!input.trim()}
              >
                <RollText text="Ask" />
                <span aria-hidden="true">↑</span>
              </button>
            )}
          </div>
        </form>

        <p className={styles.consoleDisclaimer}>
          Ask my AI is an AI guide. It answers from Ibtasaam&apos;s public record and can make
          mistakes — check anything important. <a href={`mailto:${contactEmail}`}>{contactEmail}</a>
        </p>
      </div>
    </section>
  );
}
