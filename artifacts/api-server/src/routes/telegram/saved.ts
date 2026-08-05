import { Router, type IRouter } from "express";
import { db, savedChannelsTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import {
  AddSavedChannelBody,
  UpdateSavedTopicsBody,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/saved", async (req, res): Promise<void> => {
  const channels = await db
    .select()
    .from(savedChannelsTable)
    .orderBy(savedChannelsTable.addedAt);
  res.json(
    channels.map((c) => ({
      id: c.channelId,
      title: c.title,
      type: c.type,
      username: c.username ?? null,
      hasTopics: c.hasTopics,
      selectedTopics: c.selectedTopics ?? null,
      addedAt: c.addedAt.toISOString(),
    }))
  );
});

router.post("/saved", async (req, res): Promise<void> => {
  const parsed = AddSavedChannelBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const { channelId, title, type, username, hasTopics } = parsed.data;

  const [row] = await db
    .insert(savedChannelsTable)
    .values({ channelId, title, type, username, hasTopics })
    .onConflictDoUpdate({
      target: savedChannelsTable.channelId,
      set: { title, type, username, hasTopics },
    })
    .returning();

  res.status(201).json({
    id: row.channelId,
    title: row.title,
    type: row.type,
    username: row.username ?? null,
    hasTopics: row.hasTopics,
    selectedTopics: (row.selectedTopics as number[] | null) ?? null,
    addedAt: row.addedAt.toISOString(),
  });
});

router.delete("/saved/:channelId", async (req, res): Promise<void> => {
  const raw = req.params.channelId;
  const channelId = Array.isArray(raw) ? raw[0] : raw;
  await db
    .delete(savedChannelsTable)
    .where(eq(savedChannelsTable.channelId, channelId));
  res.sendStatus(204);
});

router.patch("/saved/:channelId", async (req, res): Promise<void> => {
  const raw = req.params.channelId;
  const channelId = Array.isArray(raw) ? raw[0] : raw;
  const parsed = UpdateSavedTopicsBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const { topicIds } = parsed.data;
  const [row] = await db
    .update(savedChannelsTable)
    .set({ selectedTopics: topicIds })
    .where(eq(savedChannelsTable.channelId, channelId))
    .returning();
  if (!row) {
    res.status(404).json({ error: "Channel not found" });
    return;
  }
  res.json({
    id: row.channelId,
    title: row.title,
    type: row.type,
    username: row.username ?? null,
    hasTopics: row.hasTopics,
    selectedTopics: (row.selectedTopics as number[] | null) ?? null,
    addedAt: row.addedAt.toISOString(),
  });
});

export default router;
