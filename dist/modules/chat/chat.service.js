"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.ChatService = void 0;
const mongoose_1 = __importDefault(require("mongoose"));
const message_model_1 = require("../../DB/model/message.model");
const user_model_1 = __importDefault(require("../../DB/model/user.model"));
const validateId = (id) => {
    if (!mongoose_1.default.Types.ObjectId.isValid(id)) {
        throw new Error("Invalid ID format!");
    }
};
class ChatService {
    sendMessage = async (senderId, receiverId, content) => {
        validateId(senderId);
        validateId(receiverId);
        if (!content.trim()) {
            throw new Error("Message content is required!");
        }
        if (senderId === receiverId) {
            throw new Error("You cannot send a message to yourself!");
        }
        const receiver = await user_model_1.default.findById(receiverId);
        if (!receiver) {
            throw new Error("Receiver not found!");
        }
        return await message_model_1.Message.create({
            senderId,
            receiverId,
            content: content.trim(),
        });
    };
    getChatHistory = async (userId, receiverId, limit = 50) => {
        validateId(userId);
        validateId(receiverId);
        if (limit < 1 || limit > 100) {
            throw new Error("Limit must be between 1 and 100!");
        }
        const messages = await message_model_1.Message.find({
            $or: [
                { senderId: userId, receiverId },
                { senderId: receiverId, receiverId: userId },
            ],
        })
            .sort({ createdAt: -1 })
            .limit(limit);
        return messages.reverse();
    };
}
exports.ChatService = ChatService;
exports.default = new ChatService();
