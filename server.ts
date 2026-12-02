import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express, { Request, Response } from 'express';
import { GoogleGenAI } from '@google/genai';
import { WebSocket, WebSocketServer } from 'ws';
import { ProductionQueueEngine, QueueEngineError, ServerStateSnapshot } from './server/queueEngine.ts';
import { OrderPhotoDocType, OrderStatus, PhotoType, ShoeQueueStatus } from './src/types/models.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const app = express();
app.use(express.json({ limit: '10mb' }));
app.use((req, res, next) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PATCH, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, x-actor-id, Authorization');
  res.setHeader('Access-Control-Allow-Private-Network', 'true');
  if (req.method === 'OPTIONS') {
    res.sendStatus(204);
    return;
  }
  next();
});

const queueEngine = new ProductionQueueEngine();
const httpServer = http.createServer(app);
const wss = new WebSocketServer({ noServer: true });
const wsClients = new Set<WebSocket>();

function broadcastSnapshot(event: string, snapshot: ServerStateSnapshot): void {
  const payload = JSON.stringify({
    type: 'state:sync',
    event,
    timestamp: Date.now(),
    snapshot,
  });
  for (const client of wsClients) {
    if (client.readyState === WebSocket.OPEN) {
      client.send(payload);
    }
  }
}

httpServer.on('upgrade', (req, socket, head) => {
  const reqUrl = req.url ?? '';
  if (reqUrl.startsWith('/ws')) {
    wss.handleUpgrade(req, socket, head, (ws) => {
      wss.emit('connection', ws, req);
    });
  } else {
    socket.destroy();
  }
});

wss.on('connection', (ws) => {
  wsClients.add(ws);
  try {
    ws.send(
      JSON.stringify({
        type: 'state:sync',
        event: 'ws:connected',
        timestamp: Date.now(),
        snapshot: queueEngine.getFullSnapshot(),
      })
    );
  } catch {
    // Ignore initial send error
  }
  ws.on('close', () => {
    wsClients.delete(ws);
  });
  ws.on('error', () => {
    wsClients.delete(ws);
  });
});

function actorIdFromReq(req: Request): string | undefined {
  const headerVal = req.header('x-actor-id');
  return typeof headerVal === 'string' && headerVal.trim() ? headerVal.trim() : undefined;
}

function handleRouteError(res: Response, err: unknown): void {
  if (err instanceof QueueEngineError) {
    res.status(err.statusCode).json({ error: err.message, code: err.code });
    return;
  }
  const message = err instanceof Error ? err.message : 'Terjadi kesalahan server.';
  res.status(500).json({ error: message, code: 'INTERNAL_ERROR' });
}

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, clients: wsClients.size, timestamp: Date.now() });
});

app.get('/api/state', (_req, res) => {
  try {
    res.json({ snapshot: queueEngine.getFullSnapshot() });
  } catch (err) {
    handleRouteError(res, err);
  }
});

app.post('/api/state/sync', (req, res) => {
  try {
    const body = (req.body as {
      patch?: Partial<ServerStateSnapshot>;
      auditEntry?: { action: string; entityType: string; entityId: string; details: string };
    }) ?? {};
    const snapshot = queueEngine.syncNonQueueCollections(actorIdFromReq(req), body.patch ?? {}, body.auditEntry);
    broadcastSnapshot('state:patch', snapshot);
    res.json({ snapshot });
  } catch (err) {
    handleRouteError(res, err);
  }
});

app.post('/api/orders', (req, res) => {
  try {
    const result = queueEngine.createOrderWithShoes(actorIdFromReq(req), req.body);
    broadcastSnapshot('order:created', result.snapshot);
    res.status(201).json(result);
  } catch (err) {
    handleRouteError(res, err);
  }
});

app.post('/api/orders/:id/payment', (req, res) => {
  try {
    const { additionalPaidRp, method } = req.body as { additionalPaidRp: number; method: string };
    const snapshot = queueEngine.recordPosPayment(actorIdFromReq(req), req.params.id, Number(additionalPaidRp), String(method || 'Tunai'));
    broadcastSnapshot('order:payment', snapshot);
    res.json({ snapshot });
  } catch (err) {
    handleRouteError(res, err);
  }
});

app.post('/api/orders/:id/photos', (req, res) => {
  try {
    const { photos } = req.body as {
      photos: Array<{ dataUrl: string; sizeBytes: number; docType: OrderPhotoDocType; caption?: string; shoeId?: string | null }>;
    };
    const snapshot = queueEngine.addOrderPhotos(actorIdFromReq(req), req.params.id, photos ?? []);
    broadcastSnapshot('order:photos', snapshot);
    res.json({ snapshot });
  } catch (err) {
    handleRouteError(res, err);
  }
});

app.patch('/api/orders/:id/status', (req, res) => {
  try {
    const { status } = req.body as { status: OrderStatus };
    const snapshot = queueEngine.updateOrderStatus(actorIdFromReq(req), req.params.id, status);
    broadcastSnapshot('order:status', snapshot);
    res.json({ snapshot });
  } catch (err) {
    handleRouteError(res, err);
  }
});

app.patch('/api/shoes/:id/financials', (req, res) => {
  try {
    const { posPriceRp, directMaterialCostRp } = req.body as { posPriceRp: number; directMaterialCostRp: number };
    const snapshot = queueEngine.updateShoeFinancials(actorIdFromReq(req), req.params.id, Number(posPriceRp), Number(directMaterialCostRp));
    broadcastSnapshot('shoe:financials', snapshot);
    res.json({ snapshot });
  } catch (err) {
    handleRouteError(res, err);
  }
});

app.delete('/api/orders/:id', (req, res) => {
  try {
    const snapshot = queueEngine.deleteOrder(actorIdFromReq(req), req.params.id);
    broadcastSnapshot('order:deleted', snapshot);
    res.json({ snapshot });
  } catch (err) {
    handleRouteError(res, err);
  }
});

app.post('/api/queue/claim', (req, res) => {
  try {
    const actorId = actorIdFromReq(req) ?? '';
    const { assignmentId, technicianId, idempotencyKey } = req.body as {
      assignmentId: string;
      technicianId?: string;
      idempotencyKey?: string;
    };
    const result = queueEngine.claimStageTask({ actorId, assignmentId, technicianId, idempotencyKey });
    broadcastSnapshot('queue:claimed', result.snapshot);
    res.json(result);
  } catch (err) {
    handleRouteError(res, err);
  }
});

app.post('/api/queue/start', (req, res) => {
  try {
    const actorId = actorIdFromReq(req) ?? '';
    const { assignmentId } = req.body as { assignmentId: string };
    const result = queueEngine.startStageTask({ actorId, assignmentId });
    broadcastSnapshot('queue:started', result.snapshot);
    res.json(result);
  } catch (err) {
    handleRouteError(res, err);
  }
});

app.post('/api/queue/photo', (req, res) => {
  try {
    const actorId = actorIdFromReq(req) ?? '';
    const { assignmentId, photoType, imageDataUrl, fileSizeBytes, caption } = req.body as {
      assignmentId: string;
      photoType: PhotoType;
      imageDataUrl: string;
      fileSizeBytes: number;
      caption?: string;
    };
    const snapshot = queueEngine.uploadWorkPhoto({
      actorId,
      assignmentId,
      photoType,
      imageDataUrl,
      fileSizeBytes: Number(fileSizeBytes),
      caption,
    });
    broadcastSnapshot('queue:photo', snapshot);
    res.json({ snapshot });
  } catch (err) {
    handleRouteError(res, err);
  }
});

app.post('/api/queue/complete', (req, res) => {
  try {
    const actorId = actorIdFromReq(req) ?? '';
    const { assignmentId, workNotes, idempotencyKey } = req.body as {
      assignmentId: string;
      workNotes: string;
      idempotencyKey?: string;
    };
    const result = queueEngine.completeStageTask({ actorId, assignmentId, workNotes, idempotencyKey });
    broadcastSnapshot('queue:completed', result.snapshot);
    res.json(result);
  } catch (err) {
    handleRouteError(res, err);
  }
});

app.post('/api/queue/qc', (req, res) => {
  try {
    const actorId = actorIdFromReq(req) ?? '';
    const { assignmentId, approved, notes, rejectionReason, targetStageId } = req.body as {
      assignmentId: string;
      approved: boolean;
      notes?: string;
      rejectionReason?: string;
      targetStageId?: string;
    };
    const snapshot = queueEngine.qcDecision({
      actorId,
      assignmentId,
      approved: Boolean(approved),
      notes,
      rejectionReason,
      targetStageId,
    });
    broadcastSnapshot('queue:qc', snapshot);
    res.json({ snapshot });
  } catch (err) {
    handleRouteError(res, err);
  }
});

app.post('/api/queue/supervisor/override', (req, res) => {
  try {
    const actorId = actorIdFromReq(req) ?? '';
    const { assignmentId, newQueueNumber, reason } = req.body as {
      assignmentId: string;
      newQueueNumber: number;
      reason: string;
    };
    const snapshot = queueEngine.supervisorOverrideQueue({
      actorId,
      assignmentId,
      newQueueNumber: Number(newQueueNumber),
      reason,
    });
    broadcastSnapshot('supervisor:override', snapshot);
    res.json({ snapshot });
  } catch (err) {
    handleRouteError(res, err);
  }
});

app.post('/api/queue/supervisor/hold', (req, res) => {
  try {
    const actorId = actorIdFromReq(req) ?? '';
    const { shoeId, queueStatus, reason } = req.body as {
      shoeId: string;
      queueStatus: ShoeQueueStatus;
      reason: string;
    };
    const snapshot = queueEngine.supervisorHoldRelease({ actorId, shoeId, queueStatus, reason });
    broadcastSnapshot('supervisor:hold', snapshot);
    res.json({ snapshot });
  } catch (err) {
    handleRouteError(res, err);
  }
});

app.post('/api/queue/supervisor/reassign', (req, res) => {
  try {
    const actorId = actorIdFromReq(req) ?? '';
    const { assignmentId, technicianId, reason } = req.body as {
      assignmentId: string;
      technicianId: string;
      reason?: string;
    };
    const snapshot = queueEngine.supervisorReassign({ actorId, assignmentId, technicianId, reason });
    broadcastSnapshot('supervisor:reassign', snapshot);
    res.json({ snapshot });
  } catch (err) {
    handleRouteError(res, err);
  }
});

app.post('/api/notifications/read', (req, res) => {
  try {
    const { notificationIds } = (req.body as { notificationIds?: string[] }) ?? {};
    const snapshot = queueEngine.markNotificationsRead(actorIdFromReq(req), notificationIds);
    broadcastSnapshot('notifications:read', snapshot);
    res.json({ snapshot });
  } catch (err) {
    handleRouteError(res, err);
  }
});

app.post('/api/queue/scan-alerts', (_req, res) => {
  try {
    const result = queueEngine.scanOverdueAndReminders();
    if (result.createdCount > 0) {
      broadcastSnapshot('alerts:scan', result.snapshot);
    }
    res.json(result);
  } catch (err) {
    handleRouteError(res, err);
  }
});

app.post('/api/demo/load', (req, res) => {
  try {
    const snapshot = queueEngine.loadDemoWorkshopData(actorIdFromReq(req));
    broadcastSnapshot('demo:loaded', snapshot);
    res.json({ snapshot });
  } catch (err) {
    handleRouteError(res, err);
  }
});

app.post('/api/demo/clear', (req, res) => {
  try {
    const snapshot = queueEngine.clearAllOperationalData(actorIdFromReq(req));
    broadcastSnapshot('demo:cleared', snapshot);
    res.json({ snapshot });
  } catch (err) {
    handleRouteError(res, err);
  }
});

app.post('/api/payroll/generate', (req, res) => {
  try {
    const { periodMonth } = req.body as { periodMonth: string };
    const result = queueEngine.generateMonthlyPayroll(actorIdFromReq(req), periodMonth);
    broadcastSnapshot('payroll:generated', result.snapshot);
    res.json(result);
  } catch (err) {
    handleRouteError(res, err);
  }
});

app.post('/api/payroll/payment', (req, res) => {
  try {
    const snapshot = queueEngine.recordPayrollPayment(actorIdFromReq(req), req.body);
    broadcastSnapshot('payroll:payment', snapshot);
    res.json({ snapshot });
  } catch (err) {
    handleRouteError(res, err);
  }
});

app.post('/api/archive/execute-reset', (req, res) => {
  try {
    const { batchId } = req.body as { batchId: string };
    const snapshot = queueEngine.executeArchiveReset(actorIdFromReq(req), batchId);
    broadcastSnapshot('archive:reset', snapshot);
    res.json({ snapshot });
  } catch (err) {
    handleRouteError(res, err);
  }
});

const SYSTEM_INSTRUCTION = `Anda adalah Senior Financial Controller & Business Advisor profesional untuk Owner ReShoes Shoecare.
ATURAN KETAT:
1. Gunakan HANYA angka riil yang diberikan dalam data. JANGAN PERNAH mengarang atau mengasumsikan angka baru.
2. Jika suatu pos bernilai Rp0 atau data belum lengkap, nyatakan secara jujur dan jelas.
3. Tulis dalam Bahasa Indonesia eksekutif yang ringkas, tajam, dan mudah dipahami Owner bisnis.
4. Struktur wajib mencakup 8 bagian:
   1) Executive Summary
   2) Financial Performance
   3) Operational Performance
   4) Financial Impact
   5) Business Risk
   6) Strategic Insight
   7) Recommended Actions (spesifik & terukur)
   8) Priority Level (Tinggi / Sedang / Rendah)
5. Jawab langsung isi analisis tanpa basa-basi pembuka.`;

app.post('/api/owner/ai-analysis', async (req, res) => {
  const { payload } = req.body as { payload?: string };
  if (!payload || typeof payload !== 'string' || !payload.trim()) {
    res.status(400).json({ error: 'Payload ringkasan keuangan tidak boleh kosong.' });
    return;
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    res.status(503).json({
      error: 'GEMINI_API_KEY belum dikonfigurasi di server. Gunakan narasi terstruktur deterministik di bawah atau atur GEMINI_API_KEY di panel Secrets.',
    });
    return;
  }

  try {
    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });

    const prompt = `Berikut data keuangan & operasional aktual ReShoes yang telah terverifikasi (akrual, bebas double-counting):
${payload}

Susun narasi analisis keuangan eksekutif sesuai kerangka What Happened, So What, Why It Happened, dan Now What dalam 8 bagian wajib.`;

    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: prompt,
      config: {
        systemInstruction: SYSTEM_INSTRUCTION,
      },
    });

    const text = response.text?.trim() ?? '';
    if (!text) {
      res.status(502).json({ error: 'Model AI tidak mengembalikan teks analisis. Coba ulangi.' });
      return;
    }

    res.json({ text });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Gagal terhubung ke layanan Gemini AI.';
    res.status(500).json({ error: message });
  }
});

async function startServer() {
  if (process.env.NODE_ENV === 'production') {
    const distDir = path.join(__dirname, 'dist');
    app.use(express.static(distDir));
    app.use('/api', (_req, res) => {
      res.status(404).json({ error: 'Endpoint API tidak ditemukan.', code: 'NOT_FOUND' });
    });
    app.get('/{*splat}', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  // Periodic background overdue & reminder scanner (60s)
  setInterval(() => {
    try {
      const result = queueEngine.scanOverdueAndReminders();
      if (result.createdCount > 0) {
        broadcastSnapshot('alerts:scan', result.snapshot);
      }
    } catch {
      // Ignore background scan failure
    }
  }, 60_000);

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`ReShoes Technician server + Realtime WS listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
