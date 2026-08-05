import { Router, type IRouter } from "express";
import authRouter from "./auth.js";
import dialogsRouter from "./dialogs.js";
import savedRouter from "./saved.js";
import videosRouter from "./videos.js";
import streamRouter from "./stream.js";

const router: IRouter = Router();

router.use("/telegram", authRouter);
router.use("/telegram", dialogsRouter);
router.use("/telegram", savedRouter);
router.use("/telegram", videosRouter);
router.use("/telegram", streamRouter);

export default router;
