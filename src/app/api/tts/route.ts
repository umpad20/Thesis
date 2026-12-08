import { NextResponse } from "next/server";
import WebSocket from "ws";
import crypto from "crypto";

export const runtime = "nodejs";

const TRUSTED_CLIENT_TOKEN = "6A5AA1D4EAFF4E9FB37E23D68491D6F4";
const CHROMIUM_FULL_VERSION = "143.0.3650.75";
const CHROMIUM_MAJOR_VERSION = "143";
const WIN_EPOCH = 11644473600;

const VOICE_MAP = {
  filipino: {
    female: { voice: "en-PH-RosaNeural", lang: "en-PH" },
    male: { voice: "en-PH-JamesNeural", lang: "en-PH" },
  },
  american: {
    female: { voice: "en-US-JennyNeural", lang: "en-US" },
    male: { voice: "en-US-GuyNeural", lang: "en-US" },
  },
} as const;

// Simple in-memory LRU cache (keeps up to 150 story sentences for instant replay)
const audioCache = new Map<string, Buffer>();
const MAX_CACHE_ENTRIES = 150;

function escapeXml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function formatSsmlRate(rate: number): string {
  const clamped = Math.max(0.6, Math.min(1.5, Number.isFinite(rate) ? rate : 0.9));
  const pct = Math.round((clamped - 1) * 100);
  return `${pct >= 0 ? "+" : ""}${pct}%`;
}

function formatSsmlPitch(pitch: number): string {
  const clamped = Math.max(0.7, Math.min(1.4, Number.isFinite(pitch) ? pitch : 1.0));
  const hz = Math.round((clamped - 1) * 40);
  return `${hz >= 0 ? "+" : ""}${hz}Hz`;
}

function generateSecMsGec(): string {
  let ticks = Math.floor(Date.now() / 1000) + WIN_EPOCH;
  ticks -= ticks % 300;
  return crypto
    .createHash("sha256")
    .update(`${(ticks * 1e7).toFixed(0)}${TRUSTED_CLIENT_TOKEN}`, "ascii")
    .digest("hex")
    .toUpperCase();
}

function synthesizeEdgeNeuralAudio(
  text: string,
  voice: string,
  lang: string,
  ssmlRate: string,
  ssmlPitch: string
): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const connId = crypto.randomUUID().replace(/-/g, "");
    const secMsGec = generateSecMsGec();
    const url =
      `wss://api.msedgeservices.com/tts/cognitiveservices/websocket/v1` +
      `?Ocp-Apim-Subscription-Key=${TRUSTED_CLIENT_TOKEN}` +
      `&Sec-MS-GEC=${secMsGec}` +
      `&Sec-MS-GEC-Version=1-${CHROMIUM_FULL_VERSION}` +
      `&ConnectionId=${connId}`;

    const ws = new WebSocket(url, {
      headers: {
        Pragma: "no-cache",
        "Cache-Control": "no-cache",
        Origin: "chrome-extension://jdiccldimpdaibmpdkjnbmckianbfold",
        "User-Agent": `Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/${CHROMIUM_MAJOR_VERSION}.0.0.0 Safari/537.36 Edg/${CHROMIUM_MAJOR_VERSION}.0.0.0`,
        "Accept-Encoding": "gzip, deflate, br",
        "Accept-Language": "en-US,en;q=0.9",
        Cookie: `muid=${crypto.randomBytes(16).toString("hex").toUpperCase()};`,
      },
    });

    const chunks: Buffer[] = [];
    let settled = false;

    const finishError = (err: Error) => {
      if (settled) return;
      settled = true;
      clearTimeout(timeout);
      try {
        ws.terminate();
      } catch {
        // ignore
      }
      reject(err);
    };

    const timeout = setTimeout(() => {
      finishError(new Error("Neural TTS synthesis timed out"));
    }, 8000);

    ws.on("open", () => {
      const ts = new Date().toUTCString();
      ws.send(
        `X-Timestamp:${ts}\r\n` +
          `Content-Type:application/json; charset=utf-8\r\n` +
          `Path:speech.config\r\n\r\n` +
          `{"context":{"synthesis":{"audio":{"metadataoptions":{"sentenceBoundaryEnabled":"false","wordBoundaryEnabled":"false"},"outputFormat":"audio-24khz-48kbitrate-mono-mp3"}}}}\r\n`
      );

      const reqId = crypto.randomUUID().replace(/-/g, "");
      const ssml =
        `<speak version='1.0' xmlns='http://www.w3.org/2001/10/synthesis' xml:lang='${lang}'>` +
        `<voice name='${voice}'>` +
        `<prosody pitch='${ssmlPitch}' rate='${ssmlRate}' volume='+0%'>${escapeXml(text)}</prosody>` +
        `</voice></speak>`;

      ws.send(
        `X-RequestId:${reqId}\r\n` +
          `Content-Type:application/ssml+xml\r\n` +
          `X-Timestamp:${ts}\r\n` +
          `Path:ssml\r\n\r\n` +
          ssml
      );
    });

    ws.on("message", (data: WebSocket.RawData, isBinary: boolean) => {
      if (isBinary) {
        const buf = Buffer.isBuffer(data)
          ? data
          : Array.isArray(data)
          ? Buffer.concat(data)
          : Buffer.from(data);

        if (buf.length < 2) return;
        const headerLen = buf.readUInt16BE(0);
        if (2 + headerLen > buf.length) return;
        const headerText = buf.subarray(2, 2 + headerLen).toString("utf8");
        if (headerText.includes("Path:audio")) {
          const audioPart = buf.subarray(2 + headerLen);
          if (audioPart.length > 0) chunks.push(audioPart);
        }
      } else {
        const str = data.toString("utf8");
        if (str.includes("Path:turn.end")) {
          if (settled) return;
          settled = true;
          clearTimeout(timeout);
          try {
            ws.close();
          } catch {
            // ignore
          }
          const combined = Buffer.concat(chunks);
          if (combined.length === 0) {
            reject(new Error("Empty audio returned"));
          } else {
            resolve(combined);
          }
        }
      }
    });

    ws.on("unexpected-response", (_req, res) => {
      finishError(new Error(`TTS handshake rejected: HTTP ${res.statusCode}`));
    });

    ws.on("error", (err) => {
      finishError(err instanceof Error ? err : new Error("WebSocket TTS error"));
    });

    ws.on("close", () => {
      if (!settled) {
        if (chunks.length > 0) {
          settled = true;
          clearTimeout(timeout);
          resolve(Buffer.concat(chunks));
        } else {
          finishError(new Error("TTS connection closed before audio finished"));
        }
      }
    });
  });
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const rawText = String(body?.text || "").trim();
    const accent = body?.accent === "american" ? "american" : "filipino";
    const gender = body?.gender === "male" ? "male" : "female";
    const rate = typeof body?.rate === "number" ? body.rate : 0.9;
    const pitch = typeof body?.pitch === "number" ? body.pitch : 1.0;

    if (!rawText) {
      return NextResponse.json({ error: "Text is required." }, { status: 400 });
    }

    const cleanText = rawText.slice(0, 800);
    const { voice, lang } = VOICE_MAP[accent][gender];
    const ssmlRate = formatSsmlRate(rate);
    const ssmlPitch = formatSsmlPitch(pitch);
    const cacheKey = `${voice}|${ssmlRate}|${ssmlPitch}|${cleanText}`;

    let audioBuffer = audioCache.get(cacheKey);
    if (!audioBuffer) {
      audioBuffer = await synthesizeEdgeNeuralAudio(
        cleanText,
        voice,
        lang,
        ssmlRate,
        ssmlPitch
      );
      if (audioCache.size >= MAX_CACHE_ENTRIES) {
        const oldestKey = audioCache.keys().next().value;
        if (oldestKey) audioCache.delete(oldestKey);
      }
      audioCache.set(cacheKey, audioBuffer);
    }

    return new NextResponse(new Uint8Array(audioBuffer), {
      status: 200,
      headers: {
        "Content-Type": "audio/mpeg",
        "Cache-Control": "public, max-age=86400",
        "X-ReadSmart-Voice": voice,
      },
    });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Failed to synthesize neural audio";
    return NextResponse.json({ error: msg }, { status: 502 });
  }
}
