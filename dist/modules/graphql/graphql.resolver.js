"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.fieldResolver = void 0;
const graphql_1 = require("graphql");
const comment_service_1 = __importDefault(require("../comment/comment.service"));
const notification_service_1 = __importDefault(require("../notification/notification.service"));
const resolvers = {
    postComments: async ({ post_id }) => (await comment_service_1.default.getPostComments(post_id)).comments,
    notifications: (_args, context) => notification_service_1.default.getUserNotifications(context.userId),
    unreadNotificationsCount: async (_args, context) => (await notification_service_1.default.getUserNotifications(context.userId)).unreadCount,
    createComment: async ({ post_id, content, parent_id }, context) => (await comment_service_1.default.createComment(context.userId, post_id, content, parent_id)).comment,
    updateComment: async ({ comment_id, content }, context) => (await comment_service_1.default.updateComment(context.userId, comment_id, content)).comment,
    deleteComment: async ({ comment_id }, context) => {
        await comment_service_1.default.deleteComment(context.userId, comment_id);
        return true;
    },
    markNotificationSeen: ({ notification_id }, context) => notification_service_1.default.markAsRead(notification_id, context.userId),
    markAllNotificationsSeen: async (_args, context) => {
        await notification_service_1.default.markAllAsRead(context.userId);
        return true;
    },
    deleteNotification: async ({ notification_id }, context) => {
        await notification_service_1.default.deleteNotification(notification_id, context.userId);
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
    if ((0, graphql_1.getNamedType)(info.returnType).name === "ID" && value != null) {
        return typeof value === "object" && value !== null && "_id" in value
            ? String(value._id)
            : String(value);
    }
    return value;
};
exports.fieldResolver = fieldResolver;
exports.default = resolvers;
