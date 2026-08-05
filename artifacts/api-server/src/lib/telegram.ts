import { TelegramClient } from "telegram";
import { StringSession } from "telegram/sessions/index.js";
import { Api } from "telegram";
import bigInt from "big-integer";
import { db, telegramSessionTable, savedChannelsTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { logger } from "./logger.js";

const API_ID = parseInt(process.env.TELEGRAM_API_ID || "0");
const API_HASH = process.env.TELEGRAM_API_HASH || "";

let client: TelegramClient | null = null;

/** Save current session string to DB */
async function saveSession(
  phone?: string | null,
  name?: string | null,
  userId?: string | null
) {
  if (!client) return;
  const sessionString = client.session.save() as unknown as string;
  await db
    .insert(telegramSessionTable)
    .values({ id: "default", sessionString, phone, name, userId })
    .onConflictDoUpdate({
      target: telegramSessionTable.id,
      set: { sessionString, phone, name, userId, updatedAt: new Date() },
    });
}

/** Load session from DB and initialize client */
export async function initTelegramClient(): Promise<void> {
  try {
    const rows = await db.select().from(telegramSessionTable).limit(1);
    const row = rows[0];
    const sessionStr = row?.sessionString || "";

    const session = new StringSession(sessionStr);
    client = new TelegramClient(session, API_ID, API_HASH, {
      connectionRetries: 5,
      retryDelay: 1000,
      autoReconnect: true,
    });

    if (sessionStr) {
      await client.connect();
      const connected = await client.checkAuthorization();
      if (!connected) {
        // Session expired — reset
        client = new TelegramClient(new StringSession(""), API_ID, API_HASH, {
          connectionRetries: 5,
          retryDelay: 1000,
          autoReconnect: true,
        });
        logger.info("Telegram session expired, reset to empty session");
      } else {
        logger.info("Telegram client connected with saved session");
      }
    } else {
      await client.connect();
      logger.info("Telegram client initialized (no saved session)");
    }
  } catch (err) {
    logger.error({ err }, "Failed to initialize Telegram client");
    // Initialize with empty session as fallback
    client = new TelegramClient(new StringSession(""), API_ID, API_HASH, {
      connectionRetries: 5,
      retryDelay: 1000,
      autoReconnect: true,
    });
    await client.connect();
  }
}

export function getClient(): TelegramClient | null {
  return client;
}

export async function getAuthStatus() {
  if (!client) return { connected: false, phone: null, name: null, userId: null };
  try {
    const authorized = await client.checkAuthorization();
    if (!authorized) return { connected: false, phone: null, name: null, userId: null };
    const me = (await client.getMe()) as Api.User;
    return {
      connected: true,
      phone: me.phone ? `+${me.phone}` : null,
      name: [me.firstName, me.lastName].filter(Boolean).join(" ") || null,
      userId: me.id?.toString() || null,
    };
  } catch {
    return { connected: false, phone: null, name: null, userId: null };
  }
}

/** Send OTP code to phone */
export async function sendCode(phone: string) {
  if (!client) throw new Error("Client not initialized");
  const result = await client.invoke(
    new Api.auth.SendCode({
      phoneNumber: phone,
      apiId: API_ID,
      apiHash: API_HASH,
      settings: new Api.CodeSettings({}),
    })
  ) as Api.auth.SentCode;
  return { phoneCodeHash: result.phoneCodeHash };
}

/** Verify OTP code — returns { needs2fa } */
export async function verifyCode(phone: string, code: string, phoneCodeHash: string) {
  if (!client) throw new Error("Client not initialized");
  try {
    await client.invoke(
      new Api.auth.SignIn({
        phoneNumber: phone,
        phoneCodeHash,
        phoneCode: code,
      })
    );
    await saveSession(phone);
    return { needs2fa: false, connected: true };
  } catch (err: unknown) {
    const error = err as { errorMessage?: string };
    if (error?.errorMessage === "SESSION_PASSWORD_NEEDED") {
      return { needs2fa: true, connected: false };
    }
    throw err;
  }
}

/** Verify 2FA password */
export async function verify2fa(password: string) {
  if (!client) throw new Error("Client not initialized");
  const { computeCheck } = await import("telegram/Password.js");
  const passwordInfo = await client.invoke(new Api.account.GetPassword());
  const passwordCheck = await computeCheck(passwordInfo, password);
  await client.invoke(new Api.auth.CheckPassword({ password: passwordCheck }));
  const me = (await client.getMe()) as Api.User;
  const phone = me.phone ? `+${me.phone}` : null;
  const name = [me.firstName, me.lastName].filter(Boolean).join(" ") || null;
  const userId = me.id?.toString() || null;
  await saveSession(phone, name, userId);
  return { connected: true, phone, name, userId };
}

/** Logout */
export async function telegramLogout() {
  if (!client) return;
  try {
    await client.invoke(new Api.auth.LogOut());
  } catch {
    // ignore logout errors
  }
  // Clear session from DB
  await db.delete(telegramSessionTable).where(eq(telegramSessionTable.id, "default"));
  // Reinitialize with empty session
  client = new TelegramClient(new StringSession(""), API_ID, API_HASH, {
    connectionRetries: 5,
  });
  await client.connect();
}

/** Convert entity id to peer string */
function toPeerId(entity: Api.Channel | Api.Chat | Api.User): string {
  const id = entity.id.toString();
  if (entity.className === "Channel") {
    return `-100${id}`;
  } else if (entity.className === "Chat") {
    return `-${id}`;
  }
  return id;
}

/** List all channels and groups */
export async function listDialogs() {
  if (!client) throw new Error("Client not initialized");
  const dialogs = await client.getDialogs({ limit: 200 });
  const result = [];
  for (const dialog of dialogs) {
    const entity = dialog.entity;
    if (!entity) continue;
    if (entity.className !== "Channel" && entity.className !== "Chat") continue;

    const channelEntity = entity as Api.Channel | Api.Chat;
    const id = toPeerId(channelEntity);
    const title = dialog.title || "";

    let type: "channel" | "group" | "supergroup" = "group";
    let hasTopics = false;
    let username: string | null = null;
    let participantsCount: number | null = null;

    if (channelEntity.className === "Channel") {
      const ch = channelEntity as Api.Channel;
      type = ch.megagroup ? "supergroup" : ch.gigagroup ? "supergroup" : "channel";
      hasTopics = ch.forum === true;
      username = ch.username || null;
      participantsCount = ch.participantsCount ?? null;
    } else if (channelEntity.className === "Chat") {
      type = "group";
      participantsCount = (channelEntity as Api.Chat).participantsCount ?? null;
    }

    result.push({ id, title, type, username, participantsCount, hasTopics });
  }
  return result;
}

/** Resolve entity from channelId string (e.g. "-1001234567890") */
async function resolveEntity(channelId: string) {
  if (!client) throw new Error("Client not initialized");
  // Try to pass as string (GramJS resolves peer IDs from entity cache)
  try {
    return await client.getEntity(channelId);
  } catch {
    // Try to get from saved channels
    const [saved] = await db
      .select()
      .from(savedChannelsTable)
      .where(eq(savedChannelsTable.channelId, channelId));
    if (saved?.username) {
      return await client.getEntity(saved.username);
    }
    throw new Error(`Cannot resolve entity for channelId: ${channelId}`);
  }
}

/** List topics for a forum supergroup */
export async function listTopics(channelId: string) {
  if (!client) throw new Error("Client not initialized");
  const entity = await resolveEntity(channelId);
  const result = await client.invoke(
    new Api.channels.GetForumTopics({
      channel: entity as unknown as Api.TypeInputChannel,
      offsetDate: 0,
      offsetId: 0,
      offsetTopic: 0,
      limit: 100,
    })
  );
  return result.topics.map((t) => {
    const topic = t as Api.ForumTopic;
    return {
      id: topic.id,
      title: topic.title,
      unreadCount: topic.unreadCount ?? 0,
    };
  });
}

/** Build video info from a message */
function messageToVideo(msg: Api.Message, channelId: string) {
  if (!msg.media) return null;
  const media = msg.media as Api.MessageMediaDocument;
  if (media.className !== "MessageMediaDocument") return null;
  const doc = media.document as Api.Document;
  if (!doc || doc.className !== "Document") return null;

  // Check if it's a video
  const isVideo = doc.attributes?.some(
    (a) =>
      a.className === "DocumentAttributeVideo" ||
      a.className === "DocumentAttributeAnimated"
  );
  if (!isVideo) return null;

  const videoAttr = doc.attributes?.find(
    (a) => a.className === "DocumentAttributeVideo"
  ) as Api.DocumentAttributeVideo | undefined;

  const fileNameAttr = doc.attributes?.find(
    (a) => a.className === "DocumentAttributeFilename"
  ) as Api.DocumentAttributeFilename | undefined;

  return {
    messageId: msg.id,
    channelId,
    date: new Date(msg.date * 1000).toISOString(),
    fileSize: doc.size ? Number(doc.size) : null,
    duration: videoAttr?.duration ?? null,
    width: videoAttr?.w ?? null,
    height: videoAttr?.h ?? null,
    caption: msg.message || null,
    mimeType: doc.mimeType || "video/mp4",
    fileName: fileNameAttr?.fileName ?? null,
    streamUrl: `/api/telegram/stream/${channelId}/${msg.id}`,
    thumbUrl: doc.thumbs?.length
      ? `/api/telegram/thumb/${channelId}/${msg.id}`
      : null,
  };
}

/** List videos in a channel/group */
export async function listChannelVideos(
  channelId: string,
  offsetId = 0,
  limit = 20
) {
  if (!client) throw new Error("Client not initialized");
  const entity = await resolveEntity(channelId);
  const messages = await client.getMessages(entity, {
    limit,
    offsetId: offsetId || undefined,
    filter: new Api.InputMessagesFilterVideo(),
  } as Parameters<typeof client.getMessages>[1]);

  const videos = messages
    .map((m) => messageToVideo(m as Api.Message, channelId))
    .filter(Boolean) as ReturnType<typeof messageToVideo>[];

  const nextOffset =
    messages.length === limit ? messages[messages.length - 1].id : null;

  return {
    videos,
    hasMore: messages.length === limit,
    nextOffset,
    total: null,
  };
}

/** List videos in a topic */
export async function listTopicVideos(
  channelId: string,
  topicId: number,
  offsetId = 0,
  limit = 20
) {
  if (!client) throw new Error("Client not initialized");
  const entity = await resolveEntity(channelId);

  const result = await client.invoke(
    new Api.messages.Search({
      peer: entity as unknown as Api.TypeInputPeer,
      q: "",
      filter: new Api.InputMessagesFilterVideo(),
      topMsgId: topicId,
      limit,
      offsetId: offsetId || 0,
      addOffset: 0,
      maxId: 0,
      minId: 0,
      hash: bigInt(0),
      minDate: 0,
      maxDate: 0,
    })
  );

  const msgs =
    "messages" in result
      ? (result.messages as Api.Message[]).filter(
          (m) => m.className === "Message"
        )
      : [];

  const videos = msgs
    .map((m) => messageToVideo(m, channelId))
    .filter(Boolean) as ReturnType<typeof messageToVideo>[];

  const nextOffset =
    msgs.length === limit ? msgs[msgs.length - 1].id : null;

  return {
    videos,
    hasMore: msgs.length === limit,
    nextOffset,
    total: null,
  };
}

/** Get a specific message for streaming */
export async function getMessage(channelId: string, messageId: number) {
  if (!client) throw new Error("Client not initialized");
  const entity = await resolveEntity(channelId);
  const msgs = await client.getMessages(entity, { ids: [messageId] });
  return msgs[0] as Api.Message | undefined;
}
