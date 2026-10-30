import https from "node:https";
import net from "node:net";
import tls from "node:tls";

function headerEnd(buffer: Buffer) {
  const crlf = buffer.indexOf("\r\n\r\n");
  const lf = buffer.indexOf("\n\n");
  if (crlf === -1) return lf === -1 ? -1 : lf + 2;
  if (lf === -1) return crlf + 4;
  return Math.min(crlf + 4, lf + 2);
}

function parseStatus(head: string) {
  const lines = head.split(/\r?\n/);
  const first = lines.shift() || "";
  const match = /^HTTP\/\d(?:\.\d)?\s+(\d{3})\b(.*)$/.exec(first.trim());
  if (!match) return null;
  return { code: Number(match[1]), text: match[2]!.trim(), headers: lines };
}

/**
 * HTTPS agent for an HTTP CONNECT proxy.
 *
 * The target provider terminates its CONNECT response with LF instead of
 * CRLF ("HTTP/1.1 200 Connection established\n\n").  Node's stock
 * https-proxy-agent only accepts CRLF and drops the tunnel, so this agent
 * parses both forms and preserves the proxy's rejection body for diagnostics.
 */
export interface ConnectAgentOptions extends https.AgentOptions { connectTimeout?: number }
export class TolerantHttpProxyAgent extends https.Agent {
  declare proxy: URL;
  declare connectTimeout: number;
  constructor(proxy: string | URL, options: ConnectAgentOptions = {}) {
    super(options);
    this.proxy = typeof proxy === "string" ? new URL(proxy) : proxy;
    this.connectTimeout = Number(options.connectTimeout) || Number(process.env.PROXY_CONNECT_TIMEOUT_MS) || 5000;
  }

  createConnection(options: https.RequestOptions, callback?: (error: Error | null, stream: import("node:stream").Duplex) => void): undefined {
    const proxy = this.proxy;
    const proxyHost = proxy.hostname.replace(/^\[|\]$/g, "");
    const proxyPort = Number(proxy.port) || (proxy.protocol === "https:" ? 443 : 80);
    const targetHost = options.host as string;
    const targetPort = Number(options.port) || 443;
    const socket = net.connect({ host: proxyHost, port: proxyPort });
    let buffer = Buffer.alloc(0);
    let settled = false;
    let timer: ReturnType<typeof setTimeout>;

    const cleanup = () => {
      clearTimeout(timer);
      socket.removeListener("data", onData);
      socket.removeListener("error", onError);
      socket.removeListener("close", onClose);
    };
    const finish = (error: Error | null, tlsSocket?: tls.TLSSocket) => {
      if (settled) return;
      settled = true;
      cleanup();
      if (error) {
        socket.destroy();
        (callback as (error: Error) => void)(error);
        return;
      }
      callback!(null, tlsSocket!);
    };
    const onError = (error: Error) => finish(error);
    const onClose = () => finish(new Error("proxy_connection_closed"));
    const onData = (chunk: Buffer) => {
      buffer = Buffer.concat([buffer, chunk]);
      const end = headerEnd(buffer);
      if (end < 0) {
        if (buffer.length > 16 * 1024) finish(new Error("proxy_response_too_large"));
        return;
      }
      const head = buffer.subarray(0, end).toString("latin1");
      const rest = buffer.subarray(end);
      const status = parseStatus(head);
      if (!status) {
        finish(new Error(`proxy_invalid_response: ${head.slice(0, 160)}`));
        return;
      }
      if (status.code < 200 || status.code >= 300) {
        const body = rest.toString("utf8").trim();
        finish(new Error(`proxy_http_${status.code}${body ? `: ${body.slice(0, 300)}` : ""}`));
        return;
      }
      socket.pause();
      if (rest.length) socket.unshift(rest);
      const tlsOptions = { ...options };
      delete tlsOptions.host;
      delete tlsOptions.port;
      delete tlsOptions.path;
      if (!tlsOptions.servername && !net.isIP(targetHost)) tlsOptions.servername = targetHost;
      const tlsSocket = tls.connect({ ...tlsOptions, socket } as tls.ConnectionOptions);
      tlsSocket.once("error", (error) => finish(error));
      tlsSocket.once("secureConnect", () => {
        socket.resume();
        finish(null, tlsSocket);
      });
    };

    timer = setTimeout(() => finish(new Error("proxy_connect_timeout")), this.connectTimeout);
    socket.once("error", onError);
    socket.once("close", onClose);
    socket.once("connect", () => {
      const auth = proxy.username || proxy.password
        ? `Proxy-Authorization: Basic ${Buffer.from(`${decodeURIComponent(proxy.username)}:${decodeURIComponent(proxy.password)}`).toString("base64")}\r\n`
        : "";
      socket.write(`CONNECT ${targetHost}:${targetPort} HTTP/1.1\r\nHost: ${targetHost}:${targetPort}\r\n${auth}Proxy-Connection: keep-alive\r\n\r\n`);
      socket.on("data", onData);
    });
  }
}
