import { Router, type IRouter } from "express";
import { listDialogs, listTopics } from "../../lib/telegram.js";
import { getAuthStatus } from "../../lib/telegram.js";

const router: IRouter = Router();

router.get("/dialogs", async (req, res): Promise<void> => {
  const status = await getAuthStatus();
  if (!status.connected) {
    res.status(401).json({ error: "Not authenticated with Telegram" });
    return;
  }
  const dialogs = await listDialogs();
  res.json(dialogs);
});

router.get("/dialogs/:channelId/topics", async (req, res): Promise<void> => {
  const status = await getAuthStatus();
  if (!status.connected) {
    res.status(401).json({ error: "Not authenticated with Telegram" });
    return;
  }
  const raw = req.params.channelId;
  const channelId = Array.isArray(raw) ? raw[0] : raw;
  const topics = await listTopics(channelId);
  res.json(topics);
});

export default router;
