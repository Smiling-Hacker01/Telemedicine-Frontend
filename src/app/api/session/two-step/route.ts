import { completeTwoStep } from "@/lib/session/actions";

export const POST = (request: Request) => completeTwoStep(request);
