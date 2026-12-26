import { signIn } from "@/lib/session/actions";

export const POST = (request: Request) => signIn(request);
