import { Server as HttpServer } from "http";
import { Server, Socket } from "socket.io";
import { verifyAuthToken } from "../../middleware";
import chatService from "./chat.service";

type ChatPayload = {
  receiverId?: string;
  content?: string;
};

export const initializeChatSocket = (httpServer: HttpServer) => {
  const io = new Server(httpServer, {
    cors: { origin: "*" },
  });

  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth.token;
      if (typeof token !== "string" || !token) {
        return next(new Error("Authentication required"));
      }
      const decoded = await verifyAuthToken(token);
      socket.data.userId = decoded.userId;
      next();
    } catch (error) {
      next(error instanceof Error ? error : new Error("Invalid token"));
    }
  });

  io.on("connection", (socket: Socket) => {
    const userId = socket.data.userId as string;
    socket.join(`user:${userId}`);
    io.emit("user_online", { userId });

    socket.on("send_message", async (payload: ChatPayload, ack) => {
      try {
        if (!payload?.receiverId || typeof payload.content !== "string") {
          throw new Error("receiverId and content are required!");
        }
        const message = await chatService.sendMessage(
          userId,
          payload.receiverId,
          payload.content,
        );
        io.to(`user:${payload.receiverId}`).emit("new_message", message);
        if (typeof ack === "function") {
          ack({ ok: true, message });
        }
      } catch (error) {
        if (typeof ack === "function") {
          ack({
            ok: false,
            message:
              error instanceof Error ? error.message : "Failed to send message",
          });
        }
      }
    });

    socket.on("typing", (payload: ChatPayload) => {
      if (!payload?.receiverId) return;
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
