import { type NextRequest, NextResponse } from "next/server";

/**
 * Only answers requests addressed to this computer. Otherwise a web page could
 * point its own address here and control the team from the user's browser.
 */
export function proxy(request: NextRequest) {
  const host = request.headers.get("host")?.replace(/:\d+$/, "");
  return host === "127.0.0.1" || host === "localhost"
    ? NextResponse.next()
    : new NextResponse("Open the app at http://127.0.0.1:3000", {
        status: 403,
      });
}
