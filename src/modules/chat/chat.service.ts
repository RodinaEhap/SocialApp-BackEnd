import mongoose from "mongoose";
import { Message } from "../../DB/model/message.model";
import User from "../../DB/model/user.model";

const validateId = (id: string) => {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new Error("Invalid ID format!");
  }
};

export class ChatService {
  sendMessage = async (
    senderId: string,
    receiverId: string,
    content: string,
  ) => {
    validateId(senderId);
    validateId(receiverId);
    if (!content.trim()) {
      throw new Error("Message content is required!");
    }
    if (senderId === receiverId) {
      throw new Error("You cannot send a message to yourself!");
    }
    const receiver = await User.findById(receiverId);
    if (!receiver) {
      throw new Error("Receiver not found!");
    }
    return await Message.create({
      senderId,
      receiverId,
      content: content.trim(),
    });
  };

  getChatHistory = async (
    userId: string,
    receiverId: string,
    limit = 50,
  ) => {
    validateId(userId);
    validateId(receiverId);
    if (limit < 1 || limit > 100) {
      throw new Error("Limit must be between 1 and 100!");
    }
    const messages = await Message.find({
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

export default new ChatService();
