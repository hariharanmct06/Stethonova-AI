/**
 * STETHONOVA AI - Standalone Local ESP32 Stethoscope Gateway & Hardware Simulator
 * Zero-dependency Node.js WebSocket Gateway for testing live streaming and hardware relay.
 *
 * Developer: HARI BOT & BUSINESS SOLUTIONS
 *
 * Run: node gateway/gateway.js
 * Access: ws://localhost:8080/audio
 */

const http = require('http');
const crypto = require('crypto');

const PORT = 8080;
const SAMPLE_RATE = 8000;
const SAMPLES_PER_FRAME = 512;

const server = http.createServer((req, res) => {
  res.writeHead(200, {
    'Content-Type': 'application/json',
    'Access-Control-Allow-Origin': '*',
  });
  res.end(
    JSON.stringify({
      app: 'STETHONOVA AI Gateway',
      version: '1.0.0',
      status: 'active',
      wsEndpoint: `ws://localhost:${PORT}/audio`,
      developer: 'HARI BOT & BUSINESS SOLUTIONS',
    })
  );
});

// Upgrade HTTP to WebSocket with native RFC 6455 framing
server.on('upgrade', (req, socket) => {
  const acceptKey = req.headers['sec-websocket-key'];
  if (!acceptKey) {
    socket.destroy();
    return;
  }

  const hash = crypto
    .createHash('sha1')
    .update(acceptKey + '258EAFA5-E914-47DA-95CA-C5AB0DC85B11')
    .digest('base64');

  const headers = [
    'HTTP/1.1 101 Switching Protocols',
    'Upgrade: websocket',
    'Connection: Upgrade',
    `Sec-WebSocket-Accept: ${hash}`,
    '',
    '',
  ];

  socket.write(headers.join('\r\n'));
  setupWebSocketClient(socket);
});

function setupWebSocketClient(socket) {
  let isStreaming = false;
  let streamTimer = null;
  let seq = 0;
  let currentExam = 'heart';

  console.log('[Gateway] Client connected via WebSocket');

  socket.on('data', (buffer) => {
    // Basic unmasking for incoming text control messages
    try {
      const text = decodeWsFrame(buffer);
      if (!text) return;
      const msg = JSON.parse(text);

      if (msg.cmd === 'HANDSHAKE') {
        sendWsText(
          socket,
          JSON.stringify({
            cmd: 'HANDSHAKE_ACK',
            status: 'OK',
            deviceName: 'ESP32-Gateway-Relay',
            firmware: 'v1.4.2-rel',
            sampleRate: SAMPLE_RATE,
            channels: 1,
            bitDepth: 16,
            battery: 95,
          })
        );
      } else if (msg.cmd === 'START') {
        currentExam = msg.examType || 'heart';
        isStreaming = true;
        seq = 0;
        console.log(`[Gateway] Starting audio stream (${currentExam}) @ ${SAMPLE_RATE} Hz`);

        if (streamTimer) clearInterval(streamTimer);
        const intervalMs = Math.round((SAMPLES_PER_FRAME / SAMPLE_RATE) * 1000); // 64ms

        streamTimer = setInterval(() => {
          if (!isStreaming) return;
          const frame = generateAudioFrame(seq++, currentExam);
          sendWsBinary(socket, frame);
        }, intervalMs);
      } else if (msg.cmd === 'STOP') {
        isStreaming = false;
        if (streamTimer) clearInterval(streamTimer);
        console.log('[Gateway] Streaming stopped by client');
      }
    } catch {
      // Ignore unparseable frames
    }
  });

  socket.on('close', () => {
    isStreaming = false;
    if (streamTimer) clearInterval(streamTimer);
    console.log('[Gateway] Client disconnected');
  });

  socket.on('error', () => {
    isStreaming = false;
    if (streamTimer) clearInterval(streamTimer);
  });
}

function generateAudioFrame(seq, examType) {
  const buffer = Buffer.alloc(4 + SAMPLES_PER_FRAME * 2);
  // Header: 2 bytes sequence number, 2 bytes timestamp
  buffer.writeUInt16LE(seq & 0xffff, 0);
  buffer.writeUInt16LE(Date.now() & 0xffff, 2);

  // Payload: 16-bit PCM little-endian
  const tBase = (seq * SAMPLES_PER_FRAME) / SAMPLE_RATE;
  for (let i = 0; i < SAMPLES_PER_FRAME; i++) {
    const t = tBase + i / SAMPLE_RATE;
    let sampleVal = 0;

    if (examType === 'heart') {
      // S1 & S2 synthesis at 72 BPM
      const cycleT = t % (60 / 72);
      if (cycleT < 0.1) {
        sampleVal = Math.sin(2 * Math.PI * 95 * cycleT) * 0.7 * Math.exp(-20 * cycleT);
      } else if (cycleT > 0.32 && cycleT < 0.4) {
        const s2t = cycleT - 0.32;
        sampleVal = Math.sin(2 * Math.PI * 130 * s2t) * 0.55 * Math.exp(-25 * s2t);
      }
    } else {
      // Pulmonary breath sounds (14 breaths/min)
      const cycleT = t % (60 / 14);
      if (cycleT < 1.8) {
        sampleVal = (Math.random() * 2 - 1) * 0.28 * Math.sin((Math.PI * cycleT) / 1.8);
      } else if (cycleT < 3.4) {
        sampleVal = (Math.random() * 2 - 1) * 0.14 * Math.sin((Math.PI * (cycleT - 1.8)) / 1.6);
      }
    }

    const int16 = Math.max(-32767, Math.min(32767, Math.round(sampleVal * 32767)));
    buffer.writeInt16LE(int16, 4 + i * 2);
  }

  return buffer;
}

function decodeWsFrame(buf) {
  if (buf.length < 2) return null;
  const isMasked = (buf[1] & 0x80) !== 0;
  let len = buf[1] & 0x7f;
  let offset = 2;

  if (len === 126) {
    len = buf.readUInt16BE(2);
    offset = 4;
  } else if (len === 127) {
    return null;
  }

  let mask = null;
  if (isMasked) {
    mask = buf.slice(offset, offset + 4);
    offset += 4;
  }

  const payload = buf.slice(offset, offset + len);
  if (isMasked && mask) {
    for (let i = 0; i < payload.length; i++) {
      payload[i] ^= mask[i % 4];
    }
  }

  return payload.toString('utf8');
}

function sendWsText(socket, text) {
  const payload = Buffer.from(text, 'utf8');
  const frame = Buffer.alloc(2 + payload.length);
  frame[0] = 0x81; // FIN + text opcode
  frame[1] = payload.length;
  payload.copy(frame, 2);
  socket.write(frame);
}

function sendWsBinary(socket, binaryBuf) {
  const len = binaryBuf.length;
  let frame;
  if (len < 126) {
    frame = Buffer.alloc(2 + len);
    frame[0] = 0x82; // FIN + binary opcode
    frame[1] = len;
    binaryBuf.copy(frame, 2);
  } else {
    frame = Buffer.alloc(4 + len);
    frame[0] = 0x82;
    frame[1] = 126;
    frame.writeUInt16BE(len, 2);
    binaryBuf.copy(frame, 4);
  }
  socket.write(frame);
}

server.listen(PORT, () => {
  console.log(`====================================================`);
  console.log(`  STETHONOVA AI - ESP32 Hardware Streaming Gateway  `);
  console.log(`  DEVELOPED BY HARI BOT & BUSINESS SOLUTIONS        `);
  console.log(`====================================================`);
  console.log(`> Listening on HTTP/WS port: ${PORT}`);
  console.log(`> WebSocket audio stream endpoint: ws://localhost:${PORT}/audio`);
  console.log(`> Ready to connect with Stethonova AI companion app.\n`);
});
