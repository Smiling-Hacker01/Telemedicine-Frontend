import { signOut } from "@/lib/session/actions";

export const POST = (request: Request) => signOut(request, true);
