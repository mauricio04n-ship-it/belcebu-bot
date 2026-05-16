import http from "http";
import { createBot } from "./bot.js";

const token = process.env.DISCORD_TOKEN;

if (!token) {
  console.error("[bot] DISCORD_TOKEN no está definido.");
  process.exit(1);
}

const client = createBot();

const port = process.env.PORT ? parseInt(process.env.PORT) : 3000;
const server = http.createServer((_req, res) => {
  res.writeHead(200, { "Content-Type": "application/json" });
  res.end(JSON.stringify({ status: "ok", bot: client.isReady() ? "online" : "connecting" }));
});
server.listen(port, () => {
  console.log(`[bot] Health server escuchando en puerto ${port}`);
});

process.on("SIGTERM", () => {
  console.log("[bot] Cerrando...");
  client.destroy();
  server.close();
  process.exit(0);
});

process.on("SIGINT", () => {
  console.log("[bot] Cerrando...");
  client.destroy();
  server.close();
  process.exit(0);
});

client.login(token).catch((err) => {
  console.error("[bot] Error al iniciar sesión:", err);
  process.exit(1);
});
