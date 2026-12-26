import { signUp } from "@/lib/session/actions";

export const POST = (request: Request) => signUp(request);
