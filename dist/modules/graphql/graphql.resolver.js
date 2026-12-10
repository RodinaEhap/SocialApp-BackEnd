"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.fieldResolver = void 0;
const graphql_1 = require("graphql");
const mongoose_1 = __importDefault(require("mongoose"));
const comment_service_1 = __importDefault(require("../comment/comment.service"));
const notification_service_1 = __importDefault(require("../notification/notification.service"));
const user_service_1 = __importDefault(require("../user/user.service"));
const post_service_1 = __importDefault(require("../post/post.service"));
const chat_service_1 = __importDefault(require("../chat/chat.service"));
const requireAuth = (context) => {
    if (!context.userId) {
        throw new Error(context.authError || "Authentication required");
    }
    return context.userId;
};
const validateId = (id) => {
    if (!mongoose_1.default.Types.ObjectId.isValid(id)) {
        throw new Error("Invalid ID format!");
    }
};
const resolvers = {
    profile: async (_args, context) => {
        const userId = requireAuth(context);
        return (await user_service_1.default.getProfile(userId)).user;
    },
    post: async ({ post_id }, context) => {
        requireAuth(context);
        validateId(post_id);
        return (await post_service_1.default.getSinglePost(post_id)).post;
    },
    posts: async (_args, context) => {
        requireAuth(context);
        return (await post_service_1.default.getAllPosts()).posts;
    },
    feed: async (_args, context) => {
        const userId = requireAuth(context);
        return (await post_service_1.default.getFeedPosts(userId)).posts;
    },
    postComments: async ({ post_id }, context) => {
        requireAuth(context);
        validateId(post_id);
        return (await comment_service_1.default.getPostComments(post_id)).comments;
    },
    chatHistory: async ({ input, }, context) => {
        const userId = requireAuth(context);
        validateId(input.receiver_id);
        return await chat_service_1.default.getChatHistory(userId, input.receiver_id, input.limit);
    },
    notifications: (_args, context) => notification_service_1.default.getUserNotifications(requireAuth(context)),
    unreadNotificationsCount: async (_args, context) => (await notification_service_1.default.getUserNotifications(requireAuth(context))).unreadCount,
    updateProfile: async ({ input, }, context) => {
        const userId = requireAuth(context);
        return (await user_service_1.default.updateProfile(userId, input)).user;
    },
    createComment: async ({ post_id, content, parent_id }, context) => {
        const userId = requireAuth(context);
        validateId(post_id);
        if (parent_id)
            validateId(parent_id);
        return (await comment_service_1.default.createComment(userId, post_id, content, parent_id)).comment;
    },
    updateComment: async ({ comment_id, content }, context) => {
        const userId = requireAuth(context);
        validateId(comment_id);
        return (await comment_service_1.default.updateComment(userId, comment_id, content)).comment;
    },
    deleteComment: async ({ comment_id }, context) => {
        const userId = requireAuth(context);
        validateId(comment_id);
        await comment_service_1.default.deleteComment(userId, comment_id);
        return true;
    },
    markNotificationSeen: ({ notification_id }, context) => {
        const userId = requireAuth(context);
        validateId(notification_id);
        return notification_service_1.default.markAsRead(notification_id, userId);
    },
    markAllNotificationsSeen: async (_args, context) => {
        await notification_service_1.default.markAllAsRead(requireAuth(context));
        return true;
    },
    deleteNotification: async ({ notification_id }, context) => {
        const userId = requireAuth(context);
        validateId(notification_id);
        await notification_service_1.default.deleteNotification(notification_id, userId);
        return true;
    },
};
const fieldResolver = (source, args, context, info) => {
    const value = (0, graphql_1.defaultFieldResolver)(source, args, context, info);
    if (info.parentType.name === "Comment" && info.fieldName === "replies") {
        return value || [];
    }
    if (info.fieldName === "id" && value == null && source._id != null) {
        return String(source._id);
    }
    if (info.parentType.name === "Notification" &&
        info.fieldName === "recipientId" &&
        value == null) {
        return source.userId;
    }
    if (info.fieldName === "createdAt" && value instanceof Date) {
        return value.toISOString();
    }
    if (info.parentType.name === "User" &&
        (info.fieldName === "followersCount" ||
            info.fieldName === "followingCount")) {
        const field = info.fieldName === "followersCount" ? "followers" : "following";
        return Array.isArray(source[field]) ? source[field].length : 0;
    }
    if (info.parentType.name === "Post" && info.fieldName === "likesCount") {
        return Array.isArray(source.likes) ? source.likes.length : 0;
    }
    if ((0, graphql_1.getNamedType)(info.returnType).name === "ID" && value != null) {
        return typeof value === "object" && value !== null && "_id" in value
            ? String(value._id)
            : String(value);
    }
    return value;
};
exports.fieldResolver = fieldResolver;
exports.default = resolvers;
