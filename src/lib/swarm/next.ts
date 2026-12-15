// Runs the Swarm app (a node-style (req, res) handler) inside Next.js route handlers,
// which speak Web Request/Response. Streams the response, so the screen's event stream
// (/swarm/events, server-sent events) works, and tells the handler when the browser leaves.
// It also gives each new browser an anonymous visitor cookie.
// Code generated with SI assistance (Claude Code).
import { newSession, readSession, SESSION_COOKIE } from "./identity";
import { swarmApp } from "./server";

type Listener = () => void;

const ROUTE_PREFIX = "/swarm/_route/";

interface NodeLikeReq {
  method: string;
  url: string;
  headers: Record<string, string | undefined>;
  socket: { encrypted: boolean };
  on(event: string, fn: Listener): NodeLikeReq;
  [Symbol.asyncIterator](): AsyncIterator<Buffer>;
}

function cookieValue(header: string | null, name: string): string | undefined {
  for (const part of (header || "").split(";")) {
    const [k, ...v] = part.trim().split("=");
    if (k === name) return decodeURIComponent(v.join("="));
  }
  return undefined;
}

export async function handleSwarm(request: Request): Promise<Response> {
  const url = new URL(request.url);
  // next.config.ts rewrites /mcp, /api/tools/*, /api/openapi.json and the manifest here
  if (url.pathname.startsWith(ROUTE_PREFIX)) url.pathname = url.pathname.slice(ROUTE_PREFIX.length - 1);
  const headers: Record<string, string | undefined> = {};
  request.headers.forEach((v, k) => {
    headers[k] = v;
  });
  // the host the browser used (behind a proxy, Next may see its own)
  headers.host = headers["x-forwarded-host"] || headers.host || url.host;
  const https = (headers["x-forwarded-proto"] || url.protocol.replace(":", "")) === "https";
  if (https) headers["x-forwarded-proto"] = "https";

  // a browser without a visitor cookie gets one (never for /mcp, which only takes tokens)
  let setCookie: string | null = null;
  const hasSession = readSession(cookieValue(request.headers.get("cookie"), SESSION_COOKIE));
  if (!hasSession && !headers.authorization && url.pathname !== "/mcp" && !url.pathname.startsWith("/.well-known/")) {
    const s = newSession();
    setCookie = `${SESSION_COOKIE}=${s.cookie}; Path=/; HttpOnly; SameSite=Lax; Max-Age=31536000${https ? "; Secure" : ""}`;
    const others = (headers.cookie || "").split(";").map((c) => c.trim()).filter((c) => c && !c.startsWith(`${SESSION_COOKIE}=`));
    headers.cookie = [...others, `${SESSION_COOKIE}=${s.cookie}`].join("; ");
  }

  const body = request.method === "GET" || request.method === "HEAD" ? null : Buffer.from(await request.arrayBuffer());
  const closeListeners: Listener[] = [];
  const req: NodeLikeReq = {
    method: request.method,
    url: url.pathname + url.search,
    headers,
    socket: { encrypted: https },
    on(event, fn) {
      if (event === "close") closeListeners.push(fn);
      return req;
    },
    async *[Symbol.asyncIterator]() {
      if (body && body.length) yield body;
    },
  };
  const fireClose = () => closeListeners.splice(0).forEach((fn) => {
    try {
      fn();
    } catch {
      /* */
    }
  });
  request.signal.addEventListener("abort", fireClose, { once: true });

  return new Promise<Response>((resolve) => {
    const enc = new TextEncoder();
    let controller: ReadableStreamDefaultController<Uint8Array> | null = null;
    let closed = false;
    const queued: Uint8Array[] = [];
    const stream = new ReadableStream<Uint8Array>({
      start(c) {
        controller = c;
        for (const q of queued.splice(0)) c.enqueue(q);
        if (closed) c.close();
      },
      cancel() {
        closed = true;
        fireClose();
      },
    });
    const push = (chunk: unknown) => {
      if (closed || chunk == null) return;
      const bytes = typeof chunk === "string" ? enc.encode(chunk) : new Uint8Array(chunk as ArrayBuffer);
      if (controller) controller.enqueue(bytes);
      else queued.push(bytes);
    };
    let status = 200;
    const out = new Headers();
    let started = false;
    const start = () => {
      if (started) return;
      started = true;
      if (setCookie) out.append("set-cookie", setCookie);
      const nullBody = status === 204 || status === 304;
      resolve(new Response(nullBody ? null : stream, { status, headers: out }));
    };
    const res = {
      get headersSent() {
        return started;
      },
      statusCode: 200,
      setHeader(k: string, v: string | string[]) {
        for (const x of Array.isArray(v) ? v : [v]) out.append(k, String(x));
      },
      writeHead(code: number, hdrs: Record<string, string | number | string[]> = {}) {
        status = code;
        res.statusCode = code;
        for (const [k, v] of Object.entries(hdrs)) for (const x of Array.isArray(v) ? v : [v]) out.set(k, String(x));
        start();
        return res;
      },
      write(chunk: unknown) {
        start();
        push(chunk);
        return true;
      },
      end(chunk?: unknown) {
        start();
        push(chunk);
        if (!closed) {
          closed = true;
          try {
            controller?.close();
          } catch {
            /* already closed */
          }
        }
        fireClose();
        return res;
      },
      flushHeaders() {
        start();
      },
    };

    swarmApp()
      .handle(req, res, () => {
        status = 404;
        res.end(JSON.stringify({ error: "not found", code: "not_found" }));
      })
      .catch((e: unknown) => {
        console.error("[swarm]", e);
        if (!started) {
          status = 500;
          out.set("content-type", "application/json");
        }
        res.end(started ? undefined : JSON.stringify({ error: "internal error", code: "internal" }));
      });
  });
}

export const routeHandlers = {
  GET: handleSwarm,
  POST: handleSwarm,
  PUT: handleSwarm,
  DELETE: handleSwarm,
  OPTIONS: handleSwarm,
};
