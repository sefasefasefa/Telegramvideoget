import { Router, type IRouter } from "express";
import { getClient, getMessage } from "../../lib/telegram.js";
import { Api } from "telegram";
import { logger } from "../../lib/logger.js";

const router: IRouter = Router();

/** Serve video thumbnail */
router.get("/thumb/:channelId/:messageId", async (req, res): Promise<void> => {
  const client = getClient();
  if (!client) {
    res.status(503).json({ error: "Telegram client not ready" });
    return;
  }
  try {
    const rawChannelId = Array.isArray(req.params.channelId)
      ? req.params.channelId[0]
      : req.params.channelId;
    const rawMsgId = Array.isArray(req.params.messageId)
      ? req.params.messageId[0]
      : req.params.messageId;
    const messageId = parseInt(rawMsgId, 10);

    const msg = await getMessage(rawChannelId, messageId);
    if (!msg || !msg.media) {
      res.status(404).json({ error: "Message not found" });
      return;
    }

    const buffer = await client.downloadMedia(msg, { thumb: 0 } as Parameters<typeof client.downloadMedia>[1]);
    if (!buffer) {
      res.status(404).json({ error: "No thumbnail available" });
      return;
    }
    res.writeHead(200, {
      "Content-Type": "image/jpeg",
      "Cache-Control": "public, max-age=3600",
    });
    const thumbBytes = Buffer.isBuffer(buffer)
      ? buffer
      : Buffer.from(buffer as unknown as string, "binary");
    res.end(thumbBytes);
  } catch (err: unknown) {
    logger.error({ err }, "Error fetching thumbnail");
    if (!res.headersSent) res.status(500).json({ error: "Failed to fetch thumbnail" });
  }
});

/** Stream video with range-request support */
router.get(
  "/stream/:channelId/:messageId",
  async (req, res): Promise<void> => {
    const client = getClient();
    if (!client) {
      res.status(503).json({ error: "Telegram client not ready" });
      return;
    }
    try {
      const rawChannelId = Array.isArray(req.params.channelId)
        ? req.params.channelId[0]
        : req.params.channelId;
      const rawMsgId = Array.isArray(req.params.messageId)
        ? req.params.messageId[0]
        : req.params.messageId;
      const messageId = parseInt(rawMsgId, 10);

      const msg = await getMessage(rawChannelId, messageId);
      if (!msg || !msg.media) {
        res.status(404).json({ error: "Message not found" });
        return;
      }

      const media = msg.media as Api.MessageMediaDocument;
      if (media.className !== "MessageMediaDocument") {
        res.status(404).json({ error: "Not a document" });
        return;
      }
      const doc = media.document as Api.Document;
      if (!doc || doc.className !== "Document") {
        res.status(404).json({ error: "Document not found" });
        return;
      }

      const fileSize = Number(doc.size);
      const mimeType = doc.mimeType || "video/mp4";
      const rangeHeader = req.headers.range;

      if (rangeHeader) {
        const [startStr, endStr] = rangeHeader.replace(/bytes=/, "").split("-");
        const start = parseInt(startStr, 10);
        // Limit chunk to 2MB for responsiveness
        const end = endStr
          ? Math.min(parseInt(endStr, 10), fileSize - 1)
          : Math.min(start + 2 * 1024 * 1024 - 1, fileSize - 1);
        const chunkSize = end - start + 1;

        res.writeHead(206, {
          "Content-Range": `bytes ${start}-${end}/${fileSize}`,
          "Accept-Ranges": "bytes",
          "Content-Length": chunkSize,
          "Content-Type": mimeType,
        });

        const buffer = await client.downloadMedia(msg, {
          start,
          end: end + 1,
        } as Parameters<typeof client.downloadMedia>[1]);

        const rangeBytes = Buffer.isBuffer(buffer)
          ? buffer
          : Buffer.from((buffer ?? "") as unknown as string, "binary");
        res.end(rangeBytes);
      } else {
        // No range: send Accept-Ranges header and stream entire file
        res.writeHead(200, {
          "Content-Length": fileSize,
          "Content-Type": mimeType,
          "Accept-Ranges": "bytes",
        });

        const buffer = await client.downloadMedia(msg, {} as Parameters<typeof client.downloadMedia>[1]);
        const fullBytes = Buffer.isBuffer(buffer)
          ? buffer
          : Buffer.from((buffer ?? "") as unknown as string, "binary");
        res.end(fullBytes);
      }
    } catch (err: unknown) {
      logger.error({ err }, "Error streaming video");
      if (!res.headersSent) {
        res.status(500).json({ error: "Failed to stream video" });
      }
    }
  }
);

export default router;
