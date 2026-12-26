import type { DataOf } from "@/lib/api/types";

/** The signed-in user as `GET /auth/me` returns it. Safe to pass to the browser (no tokens). */
export type SessionUser = DataOf<"/api/v1/auth/me", "get">["user"];
export type { Role } from "./claims";
