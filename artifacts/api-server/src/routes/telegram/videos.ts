import { Router, type IRouter } from "express";
import {
  listChannelVideos,
  listTopicVideos,
  getAuthStatus,
} from "../../lib/telegram.js";
import {
  GetChannelVideosParams,
  GetChannelVideosQueryParams,
  GetTopicVideosParams,
  GetTopicVideosQueryParams,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.get(
  "/dialogs/:channelId/videos",
  async (req, res): Promise<void> => {
    const status = await getAuthStatus();
    if (!status.connected) {
      res.status(401).json({ error: "Not authenticated with Telegram" });
      return;
    }
    const pathParsed = GetChannelVideosParams.safeParse(req.params);
    if (!pathParsed.success) {
      res.status(400).json({ error: pathParsed.error.message });
      return;
    }
    const queryParsed = GetChannelVideosQueryParams.safeParse(req.query);
    if (!queryParsed.success) {
      res.status(400).json({ error: queryParsed.error.message });
      return;
    }
    const { channelId } = pathParsed.data;
    const { offset = 0, limit = 20 } = queryParsed.data;
    const result = await listChannelVideos(channelId, offset, limit);
    res.json(result);
  }
);

router.get(
  "/dialogs/:channelId/topics/:topicId/videos",
  async (req, res): Promise<void> => {
    const status = await getAuthStatus();
    if (!status.connected) {
      res.status(401).json({ error: "Not authenticated with Telegram" });
      return;
    }
    const pathParsed = GetTopicVideosParams.safeParse(req.params);
    if (!pathParsed.success) {
      res.status(400).json({ error: pathParsed.error.message });
      return;
    }
    const queryParsed = GetTopicVideosQueryParams.safeParse(req.query);
    if (!queryParsed.success) {
      res.status(400).json({ error: queryParsed.error.message });
      return;
    }
    const { channelId, topicId } = pathParsed.data;
    const { offset = 0, limit = 20 } = queryParsed.data;
    const result = await listTopicVideos(channelId, topicId, offset, limit);
    res.json(result);
  }
);

export default router;
