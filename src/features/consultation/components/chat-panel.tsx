"use client";

import { AlertCircle, RotateCcw, SendHorizontal, WifiOff } from "lucide-react";
import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent,
} from "react";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { formatDate } from "@/lib/format";
import { cn } from "@/lib/utils";
import { useViewerTimeZone } from "@/components/shared/date-time";
import { useChat, type Connection } from "../hooks/use-chat";

const STATUS: Partial<Record<Connection, string>> = {
  connecting: "Connecting…",
  reconnecting: "Reconnecting… messages you send are still delivered.",
  offline: "You're offline. Messages will send when you reconnect.",
  "not-open": "Chat opens 10 minutes before the start time.",
  ended: "This consultation has ended. The conversation is read-only.",
};

/** The consultation's written conversation. Works without the call. */
export function ChatPanel({
  consultationId,
  selfId,
  otherName,
  live,
}: {
  consultationId: string;
  selfId: string;
  otherName: string;
  live: boolean;
}) {
  const tz = useViewerTimeZone();
  const chat = useChat(consultationId, selfId, live);
  const [draft, setDraft] = useState("");
  const list = useRef<HTMLOListElement>(null);
  const typingTimer = useRef<number | undefined>(undefined);
  const canSend =
    live && chat.connection !== "ended" && chat.connection !== "not-open";

  useEffect(() => {
    list.current?.lastElementChild?.scrollIntoView({ block: "end" });
  }, [chat.messages.length, chat.pending.length]);

  function submit(e?: FormEvent) {
    e?.preventDefault();
    const body = draft.trim();
    if (!body) return;
    void chat.send(body);
    setDraft("");
    chat.typing(false);
  }

  function onKey(e: KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      submit();
    }
  }

  function onChange(value: string) {
    setDraft(value);
    chat.typing(true);
    window.clearTimeout(typingTimer.current);
    typingTimer.current = window.setTimeout(() => chat.typing(false), 2500);
  }

  const notice = STATUS[chat.connection];
  return (
    <div className="flex h-full min-h-[420px] flex-col">
      {notice ? (
        <p
          className={cn(
            "flex items-center gap-2 border-b border-border px-4 py-2 text-caption",
            chat.connection === "offline"
              ? "bg-warning-tint text-warning"
              : "bg-surface-muted text-ink-secondary",
          )}
          role="status"
        >
          {chat.connection === "offline" ? (
            <WifiOff className="size-3.5" aria-hidden />
          ) : chat.connection === "connecting" ||
            chat.connection === "reconnecting" ? (
            <Spinner className="size-3.5" />
          ) : null}
          {notice}
        </p>
      ) : null}
      <div className="flex-1 overflow-y-auto px-4 py-3">
        {chat.hasOlder ? (
          <div className="mb-3 flex justify-center">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => void chat.loadOlder()}
            >
              Show earlier messages
            </Button>
          </div>
        ) : null}
        {chat.historyError ? (
          <p className="mb-2 text-caption text-danger">{chat.historyError}</p>
        ) : null}
        {chat.messages.length === 0 && chat.pending.length === 0 ? (
          <p className="py-10 text-center text-body-sm text-ink-tertiary">
            No messages yet.
          </p>
        ) : null}
        <ol
          ref={list}
          className="flex flex-col gap-2"
          aria-live="polite"
          aria-relevant="additions"
          aria-label="Messages"
        >
          {chat.messages.map((m) => {
            const mine = m.senderId === selfId;
            return (
              <li
                key={m.id}
                className={cn(
                  "flex max-w-[85%] flex-col gap-0.5",
                  mine ? "items-end self-end" : "items-start self-start",
                )}
              >
                <span className="sr-only">{mine ? "You" : otherName}:</span>
                <p
                  className={cn(
                    "rounded-card px-3 py-2 text-body break-words whitespace-pre-wrap",
                    mine
                      ? "bg-primary text-on-primary"
                      : "bg-surface-muted text-ink",
                  )}
                >
                  {m.body ?? (
                    <em className="text-caption">
                      This message couldn&apos;t be shown.
                    </em>
                  )}
                </p>
                <time
                  dateTime={m.createdAt}
                  className="text-[11px] text-ink-tertiary"
                >
                  {formatDate(m.createdAt, "time", tz)}
                </time>
              </li>
            );
          })}
          {chat.pending.map((p) => (
            <li
              key={p.clientMessageId}
              className="flex max-w-[85%] flex-col items-end gap-0.5 self-end"
            >
              <p
                className={cn(
                  "rounded-card px-3 py-2 text-body break-words whitespace-pre-wrap",
                  p.failed
                    ? "border border-danger bg-danger-tint text-ink"
                    : "bg-primary/70 text-on-primary",
                )}
              >
                {p.body}
              </p>
              {p.failed ? (
                <span className="flex items-center gap-1 text-[11px] text-danger">
                  <AlertCircle className="size-3" aria-hidden />
                  Not sent: {p.failed}
                  <button
                    type="button"
                    className="ml-1 inline-flex items-center gap-0.5 font-semibold underline"
                    onClick={() => void chat.send(p.body, p.clientMessageId)}
                  >
                    <RotateCcw className="size-3" aria-hidden />
                    Retry
                  </button>
                </span>
              ) : (
                <span className="text-[11px] text-ink-tertiary">Sending…</span>
              )}
            </li>
          ))}
        </ol>
        {chat.otherTyping ? (
          <p className="mt-2 text-caption text-ink-tertiary">
            {otherName} is typing…
          </p>
        ) : null}
      </div>
      <form
        onSubmit={submit}
        className="flex items-end gap-2 border-t border-border p-3"
      >
        <label htmlFor={`chat-${consultationId}`} className="sr-only">
          Message
        </label>
        <textarea
          id={`chat-${consultationId}`}
          value={draft}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={onKey}
          disabled={!canSend}
          rows={1}
          maxLength={4000}
          placeholder={canSend ? "Write a message" : "Chat is closed"}
          className="max-h-32 min-h-10 flex-1 resize-none rounded-control border border-border-strong bg-surface px-3 py-2 text-body text-ink outline-none placeholder:text-ink-tertiary focus-visible:border-primary focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-primary disabled:bg-surface-muted"
        />
        <Button
          type="submit"
          size="icon"
          disabled={!canSend || !draft.trim()}
          aria-label="Send message"
        >
          <SendHorizontal aria-hidden />
        </Button>
      </form>
    </div>
  );
}
