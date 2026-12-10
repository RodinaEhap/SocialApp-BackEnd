import { Router } from "express";
import graphqlController from "./graphql.controller";

const router = Router();

router.post("/", graphqlController.execute);

export default router;
