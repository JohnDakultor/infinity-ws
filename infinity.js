// attendance.js
import fetch from "node-fetch";
import { WebSocketServer, WebSocket } from "ws";
import { NFC } from "nfc-pcsc";

//
// --- WebSocket Server ---
//
const wss = new WebSocketServer({ port: 4000 });
console.log("📡 WebSocket Server running on ws://localhost:4000");

wss.on("connection", (ws) => {
  console.log("🔗 WebSocket client connected");

  ws.send(JSON.stringify({ message: "connected" }));

  ws.on("message", (data) => {
    try {
      const parsed = JSON.parse(data.toString());
      console.log("📥 Message from client:", parsed);

      // ✅ Broadcast to all connected clients
      wss.clients.forEach((client) => {
        if (client.readyState === WebSocket.OPEN) {
          client.send(JSON.stringify(parsed));
        }
      });
    } catch (err) {
      console.error("❌ Invalid message from client", err);
    }
  });
});

//
// --- NFC Reader ---
//
const ws = new WebSocket("ws://localhost:4000");
const nfc = new NFC();

console.log("🟢 Waiting for NFC card...");

nfc.on("reader", (reader) => {
  console.log(`📶 NFC Reader connected: ${reader.reader.name}`);

  reader.on("card", async (card) => {
    const uid = card.uid;
    console.log(`💳 Detected card UID: ${uid}`);

    try {
      const res = await fetch("https://infinity-delta-eight.vercel.app/api/attendance", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ uid }),
      });

      const result = await res.json();

      if (!res.ok || result.error) {
        console.error("❌ Error:", result.error || res.statusText);
        if (ws.readyState === WebSocket.OPEN) {
          ws.send(JSON.stringify({ uid }));
        }
      } else {
        console.log("✅ Client Info:", result);
        if (ws.readyState === WebSocket.OPEN) {
          ws.send(JSON.stringify({ ...result, uid }));
        }
      }
    } catch (err) {
      console.error("❌ Failed to send UID", err);
    }
  });

  reader.on("error", (err) => {
    console.error("💥 Reader error", err);
  });

  reader.on("end", () => {
    console.log("🔌 Reader disconnected");
  });
});

nfc.on("error", (err) => {
  console.error("💥 NFC error", err);
});
