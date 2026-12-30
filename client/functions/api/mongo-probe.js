import { connect } from "cloudflare:sockets";

// זמני, לתצוגה מקדימה בלבד: בודק אם שרתי MongoDB מקבלים חיבור מקלאודפלייר. בלי סיסמה ובלי נתונים.
const limit = (promise, step) =>
  Promise.race([promise, new Promise((_, reject) => setTimeout(() => reject(new Error(`${step} timed out`)), 6000))]);

const attempt = async (hostname, port, secureTransport) => {
  const started = Date.now();
  let socket;
  try {
    socket = connect({ hostname, port }, { secureTransport });
    socket.closed.catch(() => {});
    await limit(socket.opened, "open");
    if (secureTransport === "off") return `open ${Date.now() - started}ms`;
    // hello command: OP_MSG { hello: 1, $db: "admin" }
    const text = new TextEncoder();
    const doc = [0x10, ...text.encode("hello"), 0, 1, 0, 0, 0, 0x02, ...text.encode("$db"), 0, 6, 0, 0, 0, ...text.encode("admin"), 0, 0];
    const size = 16 + 4 + 1 + 4 + doc.length;
    const bytes = new Uint8Array(size);
    const view = new DataView(bytes.buffer);
    view.setInt32(0, size, true);
    view.setInt32(4, 1, true);
    view.setInt32(12, 2013, true);
    view.setInt32(21, doc.length + 4, true);
    bytes.set(doc, 25);
    await limit(socket.writable.getWriter().write(bytes), "write");
    const { value, done } = await limit(socket.readable.getReader().read(), "read");
    return `${done ? "closed without reply" : `reply ${value.length} bytes`} ${Date.now() - started}ms`;
  } catch (error) {
    return `${error.message} ${Date.now() - started}ms`;
  } finally {
    socket?.close().catch(() => {});
  }
};

export const onRequestGet = async () => {
  const answer = await fetch("https://cloudflare-dns.com/dns-query?name=_mongodb._tcp.recipes.wgthh.mongodb.net&type=SRV", {
    headers: { accept: "application/dns-json" },
  }).then((response) => response.json());
  const hosts = (answer.Answer ?? []).map(({ data }) => data.split(" ")).map(([, , port, host]) => [host.replace(/\.$/, ""), Number(port)]);
  const servers = await Promise.all(hosts.map(async ([host, port]) => ({
    tcp: await attempt(host, port, "off"),
    tls: await attempt(host, port, "on"),
  })));
  return Response.json({ dnsStatus: answer.Status, servers });
};
