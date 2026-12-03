"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const middleware_1 = require("../../middleware");
const graphql_controller_1 = __importDefault(require("./graphql.controller"));
const router = (0, express_1.Router)();
router.post("/", middleware_1.authMiddleware, graphql_controller_1.default.execute);
exports.default = router;
