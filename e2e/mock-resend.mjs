// Minimal stand-in for the Resend API, used by e2e tests (AUTH_RESEND_API_URL).
// POST /emails stores a message; GET /emails?to=<address> lists messages for that address.
import http from "node:http";

const port = Number(process.env.MOCK_RESEND_PORT ?? 3199);
const emails = [];

http
  .createServer((req, res) => {
    const url = new URL(req.url ?? "/", `http://localhost:${port}`);
    if (req.method === "POST" && url.pathname === "/emails") {
      let body = "";
      req.on("data", (chunk) => (body += chunk));
      req.on("end", () => {
        emails.push(JSON.parse(body));
        res.writeHead(200, { "content-type": "application/json" });
        res.end(JSON.stringify({ id: String(emails.length) }));
      });
      return;
    }
    if (req.method === "GET" && url.pathname === "/emails") {
      const to = url.searchParams.get("to");
      res.writeHead(200, { "content-type": "application/json" });
      res.end(JSON.stringify(emails.filter((e) => [].concat(e.to).includes(to))));
      return;
    }
    if (url.pathname === "/health") return void res.end("ok");
    res.writeHead(404).end();
  })
  .listen(port, "127.0.0.1");
