import { confirmMfaEnrolment } from "@/lib/session/actions";

export const POST = (request: Request) => confirmMfaEnrolment(request);
