// Swarm Protocol endpoint, served by the shared Swarm app (src/lib/swarm).
// Code generated with SI assistance (Claude Code).
import { routeHandlers } from "@/lib/swarm/next";

// Every Swarm path lands here (see the rewrites in next.config.ts): one function, one memory.
// /swarm/events is a long-lived stream; the page reconnects when the platform cuts it.
export const maxDuration = 300;
export const { GET, POST, PUT, DELETE, OPTIONS } = routeHandlers;
