import { Router, type IRouter } from "express";
import {
  getAuthStatus,
  sendCode,
  verifyCode,
  verify2fa,
  telegramLogout,
} from "../../lib/telegram.js";
import {
  SendCodeBody,
  VerifyCodeBody,
  Verify2faBody,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/auth/status", async (req, res): Promise<void> => {
  const status = await getAuthStatus();
  res.json(status);
});

router.post("/auth/send-code", async (req, res): Promise<void> => {
  const parsed = SendCodeBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const { phone } = parsed.data;
  // Store phone in process state for subsequent verify calls
  process.env._TG_PHONE = phone;
  const result = await sendCode(phone);
  res.json(result);
});

router.post("/auth/verify-code", async (req, res): Promise<void> => {
  const parsed = VerifyCodeBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const { code, phoneCodeHash } = parsed.data;
  const phone = process.env._TG_PHONE || "";
  if (!phone) {
    res.status(400).json({ error: "No phone number in session. Send code first." });
    return;
  }
  const result = await verifyCode(phone, code, phoneCodeHash);
  res.json(result);
});

router.post("/auth/verify-2fa", async (req, res): Promise<void> => {
  const parsed = Verify2faBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const { password } = parsed.data;
  const status = await verify2fa(password);
  res.json({ ...status });
});

router.post("/auth/logout", async (req, res): Promise<void> => {
  await telegramLogout();
  res.json({ success: true });
});

export default router;
