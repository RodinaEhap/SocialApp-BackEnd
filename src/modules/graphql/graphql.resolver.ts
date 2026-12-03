import {
  defaultFieldResolver,
  getNamedType,
  GraphQLFieldResolver,
} from "graphql";
import commentService from "../comment/comment.service";
import notificationService from "../notification/notification.service";

export type GraphQLContext = { userId: string };
type GraphQLSource = Record<string, unknown>;

const resolvers = {
  postComments: async ({ post_id }: { post_id: string }) =>
    (await commentService.getPostComments(post_id)).comments,
  notifications: (_args: unknown, context: GraphQLContext) =>
    notificationService.getUserNotifications(context.userId),
  unreadNotificationsCount: async (_args: unknown, context: GraphQLContext) =>
    (await notificationService.getUserNotifications(context.userId)).unreadCount,
  createComment: async (
    { post_id, content, parent_id }: {
      post_id: string;
      content: string;
      parent_id?: string;
    },
    context: GraphQLContext,
  ) =>
    (
      await commentService.createComment(
        context.userId,
        post_id,
        content,
        parent_id,
      )
    ).comment,
  updateComment: async (
    { comment_id, content }: { comment_id: string; content: string },
    context: GraphQLContext,
  ) =>
    (
      await commentService.updateComment(
        context.userId,
        comment_id,
        content,
      )
    ).comment,
  deleteComment: async (
    { comment_id }: { comment_id: string },
    context: GraphQLContext,
  ) => {
    await commentService.deleteComment(context.userId, comment_id);
    return true;
  },
  markNotificationSeen: (
    { notification_id }: { notification_id: string },
    context: GraphQLContext,
  ) => notificationService.markAsRead(notification_id, context.userId),
  markAllNotificationsSeen: async (
    _args: unknown,
    context: GraphQLContext,
  ) => {
    await notificationService.markAllAsRead(context.userId);
    return true;
  },
  deleteNotification: async (
    { notification_id }: { notification_id: string },
    context: GraphQLContext,
  ) => {
    await notificationService.deleteNotification(
      notification_id,
      context.userId,
    );
    return true;
  },
};

export const fieldResolver: GraphQLFieldResolver<
  GraphQLSource,
  GraphQLContext
> = (source, args, context, info) => {
  const value = defaultFieldResolver(source, args, context, info);
  if (info.parentType.name === "Comment" && info.fieldName === "replies") {
    return value || [];
  }
  if (info.fieldName === "id" && value == null && source._id != null) {
    return String(source._id);
  }
  if (
    info.parentType.name === "Notification" &&
    info.fieldName === "recipientId" &&
    value == null
  ) {
    return source.userId;
  }
  if (info.fieldName === "createdAt" && value instanceof Date) {
    return value.toISOString();
  }
  if (getNamedType(info.returnType).name === "ID" && value != null) {
    return typeof value === "object" && value !== null && "_id" in value
      ? String(value._id)
      : String(value);
  }
  return value;
};

export default resolvers;
