"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useCallback, useEffect, useRef, useState } from "react";
import { publicEnv } from "@/config/env";
import { browserApi, errorMessage, unwrapData, type Schema } from "@/lib/api";
import { roomKeys } from "../api";
import { mergeMessages } from "../chat-merge";

export type ChatMessage = Schema<"ChatMessage">;
export type Connection =
  "connecting" | "open" | "reconnecting" | "not-open" | "ended" | "offline";
export interface Pending {
  clientMessageId: string;
  body: string;
  failed?: string;
}

type ServerFrame =
  | { type: "ready"; lastSeq: number; status: string }
  | { type: "message"; message: ChatMessage }
  | { type: "ack"; clientMessageId: string; message: ChatMessage }
  | { type: "typing"; userId: string; isTyping: boolean }
  | { type: "status"; status: string }
  | { type: "attachment" }
  | { type: "resync" }
  | { type: "pong" }
  | { type: "error"; code: string; message: string; clientMessageId?: string };

const CLOSE_NOT_OPEN = 4409;
const CLOSE_ENDED = 4410;
const MAX_BACKOFF_MS = 15_000;

/**
 * Live chat for one consultation: history over HTTP, new messages over the
 * socket. Reconnects with backoff (a fresh one-time ticket each time) and
 * fetches whatever was missed using the message sequence numbers.
 */
export function useChat(consultationId: string, selfId: string, live: boolean) {
  const client = useQueryClient();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [pending, setPending] = useState<Pending[]>([]);
  const [connection, setConnection] = useState<Connection>("connecting");
  const [otherTyping, setOtherTyping] = useState(false);
  const [historyError, setHistoryError] = useState<string | null>(null);
  const [hasOlder, setHasOlder] = useState(false);
  const socket = useRef<WebSocket | null>(null);
  const lastSeq = useRef(0);
  const attempts = useRef(0);

  const api = browserApi();
  const add = useCallback((incoming: ChatMessage[]) => {
    if (!incoming.length) return;
    setMessages((prev) => {
      const next = mergeMessages(prev, incoming);
      lastSeq.current = next.at(-1)?.seq ?? 0;
      return next;
    });
    const ids = new Set(incoming.map((m) => m.clientMessageId));
    setPending((p) => p.filter((x) => !ids.has(x.clientMessageId)));
  }, []);

  const catchUp = useCallback(async () => {
    try {
      let more = true;
      while (more) {
        const page = await unwrapData(
          api.GET("/api/v1/consultations/{id}/messages", {
            params: {
              path: { id: consultationId },
              query: { after: lastSeq.current, limit: 100 },
            },
          }),
        );
        add(page.messages);
        more = page.hasMore && page.messages.length > 0;
      }
    } catch (e) {
      setHistoryError(errorMessage(e));
    }
  }, [api, consultationId, add]);

  // First load: the latest page of history.
  useEffect(() => {
    let cancelled = false;
    unwrapData(
      api.GET("/api/v1/consultations/{id}/messages", {
        params: { path: { id: consultationId }, query: { limit: 50 } },
      }),
    )
      .then((page) => {
        if (cancelled) return;
        add(page.messages);
        setHasOlder(page.hasMore);
      })
      .catch((e) => !cancelled && setHistoryError(errorMessage(e)));
    return () => {
      cancelled = true;
    };
  }, [api, consultationId, add]);

  const loadOlder = useCallback(async () => {
    const first = messages[0]?.seq;
    if (!first) return;
    const page = await unwrapData(
      api.GET("/api/v1/consultations/{id}/messages", {
        params: {
          path: { id: consultationId },
          query: { before: first, limit: 50 },
        },
      }),
    );
    add(page.messages);
    setHasOlder(page.hasMore);
  }, [api, consultationId, messages, add]);

  useEffect(() => {
    if (!live) {
      setConnection("not-open");
      return;
    }
    let stopped = false;
    let timer: number | undefined;

    async function connect() {
      if (stopped) return;
      setConnection(attempts.current === 0 ? "connecting" : "reconnecting");
      let path: string;
      try {
        path = (
          await unwrapData(
            api.POST("/api/v1/consultations/{id}/chat-ticket", {
              params: { path: { id: consultationId } },
            }),
          )
        ).path;
      } catch {
        return retry();
      }
      if (stopped) return;
      const ws = new WebSocket(`${publicEnv.NEXT_PUBLIC_WS_BASE_URL}${path}`);
      socket.current = ws;
      ws.onmessage = (event) => {
        let frame: ServerFrame;
        try {
          frame = JSON.parse(String(event.data)) as ServerFrame;
        } catch {
          return;
        }
        switch (frame.type) {
          case "ready":
            attempts.current = 0;
            setConnection("open");
            if (frame.lastSeq > lastSeq.current) void catchUp();
            break;
          case "message":
            add([frame.message]);
            if (frame.message.senderId !== selfId) setOtherTyping(false);
            break;
          case "ack":
            add([frame.message]);
            break;
          case "typing":
            if (frame.userId !== selfId) setOtherTyping(frame.isTyping);
            break;
          case "status":
            void client.invalidateQueries({
              queryKey: roomKeys.consultation(consultationId),
            });
            break;
          case "attachment":
            void client.invalidateQueries({
              queryKey: roomKeys.attachments(consultationId),
            });
            break;
          case "resync":
            void catchUp();
            break;
          case "error":
            if (frame.clientMessageId) {
              setPending((p) =>
                p.map((x) =>
                  x.clientMessageId === frame.clientMessageId
                    ? { ...x, failed: frame.message }
                    : x,
                ),
              );
            }
            break;
        }
      };
      ws.onclose = (event) => {
        socket.current = null;
        if (stopped) return;
        if (event.code === CLOSE_ENDED) return setConnection("ended");
        if (event.code === CLOSE_NOT_OPEN) return setConnection("not-open");
        retry();
      };
    }

    function retry() {
      if (stopped) return;
      attempts.current += 1;
      setConnection(navigator.onLine ? "reconnecting" : "offline");
      const delay = Math.min(
        MAX_BACKOFF_MS,
        1000 * 2 ** Math.min(attempts.current - 1, 4),
      );
      timer = window.setTimeout(connect, delay);
    }

    const online = () => {
      if (!socket.current) {
        window.clearTimeout(timer);
        void connect();
      }
    };
    window.addEventListener("online", online);
    void connect();
    const ping = window.setInterval(
      () =>
        socket.current?.readyState === WebSocket.OPEN &&
        socket.current.send(JSON.stringify({ type: "ping" })),
      25_000,
    );
    return () => {
      stopped = true;
      window.clearTimeout(timer);
      window.clearInterval(ping);
      window.removeEventListener("online", online);
      socket.current?.close(1000);
    };
  }, [live, api, consultationId, selfId, add, catchUp, client]);

  const send = useCallback(
    async (body: string, existingId?: string) => {
      const clientMessageId = existingId ?? crypto.randomUUID();
      setPending((p) => [
        ...p.filter((x) => x.clientMessageId !== clientMessageId),
        { clientMessageId, body },
      ]);
      const ws = socket.current;
      if (ws?.readyState === WebSocket.OPEN) {
        ws.send(JSON.stringify({ type: "message", clientMessageId, body }));
        return;
      }
      // No socket right now: the HTTP route stores it the same way (same id, no duplicates).
      try {
        const { message } = await unwrapData(
          api.POST("/api/v1/consultations/{id}/messages", {
            params: { path: { id: consultationId } },
            body: { clientMessageId, body },
          }),
        );
        add([message]);
      } catch (e) {
        setPending((p) =>
          p.map((x) =>
            x.clientMessageId === clientMessageId
              ? { ...x, failed: errorMessage(e) }
              : x,
          ),
        );
      }
    },
    [api, consultationId, add],
  );

  const typing = useCallback((isTyping: boolean) => {
    if (socket.current?.readyState === WebSocket.OPEN)
      socket.current.send(JSON.stringify({ type: "typing", isTyping }));
  }, []);

  return {
    messages,
    pending,
    connection,
    otherTyping,
    historyError,
    hasOlder,
    loadOlder,
    send,
    typing,
  };
}
