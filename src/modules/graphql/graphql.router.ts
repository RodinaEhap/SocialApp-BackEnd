import { Router } from "express";
import { authMiddleware } from "../../middleware";
import graphqlController from "./graphql.controller";

const router = Router();

router.post("/", authMiddleware, graphqlController.execute);

export default router;
