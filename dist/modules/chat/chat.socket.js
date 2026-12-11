"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.initializeChatSocket = void 0;
const socket_io_1 = require("socket.io");
const middleware_1 = require("../../middleware");
const chat_service_1 = __importDefault(require("./chat.service"));
const initializeChatSocket = (httpServer) => {
    const io = new socket_io_1.Server(httpServer, {
        cors: { origin: "*" },
    });
    io.use(async (socket, next) => {
        try {
            const token = socket.handshake.auth.token;
            if (typeof token !== "string" || !token) {
                return next(new Error("Authentication required"));
            }
            const decoded = await (0, middleware_1.verifyAuthToken)(token);
            socket.data.userId = decoded.userId;
            next();
        }
        catch (error) {
            next(error instanceof Error ? error : new Error("Invalid token"));
        }
    });
    io.on("connection", (socket) => {
        const userId = socket.data.userId;
        socket.join(`user:${userId}`);
        io.emit("user_online", { userId });
        socket.on("send_message", async (payload, ack) => {
            try {
                if (!payload?.receiverId || typeof payload.content !== "string") {
                    throw new Error("receiverId and content are required!");
                }
                const message = await chat_service_1.default.sendMessage(userId, payload.receiverId, payload.content);
                io.to(`user:${payload.receiverId}`).emit("new_message", message);
                if (typeof ack === "function") {
                    ack({ ok: true, message });
                }
            }
            catch (error) {
                if (typeof ack === "function") {
                    ack({
                        ok: false,
                        message: error instanceof Error ? error.message : "Failed to send message",
                    });
                }
            }
        });
        socket.on("typing", (payload) => {
            if (!payload?.receiverId)
                return;
            io.to(`user:${payload.receiverId}`).emit("user_typing", {
                userId,
            });
        });
        socket.on("disconnect", () => {
            const roomName = `user:${userId}`;
            const remainingSockets = io.sockets.adapter.rooms.get(roomName)?.size ?? 0;
            if (remainingSockets === 0) {
                io.emit("user_offline", { userId });
            }
        });
    });
    return io;
};
exports.initializeChatSocket = initializeChatSocket;
