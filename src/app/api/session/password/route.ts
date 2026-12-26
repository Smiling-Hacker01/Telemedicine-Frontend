import { changePassword } from "@/lib/session/actions";

export const POST = (request: Request) => changePassword(request);
