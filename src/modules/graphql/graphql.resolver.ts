import {
  defaultFieldResolver,
  getNamedType,
  GraphQLFieldResolver,
} from "graphql";
import mongoose from "mongoose";
import commentService from "../comment/comment.service";
import notificationService from "../notification/notification.service";
import userService from "../user/user.service";
import postService from "../post/post.service";
import chatService from "../chat/chat.service";

export type GraphQLContext = {
  userId?: string;
  authError?: string;
};
type GraphQLSource = Record<string, unknown>;

const requireAuth = (context: GraphQLContext) => {
  if (!context.userId) {
    throw new Error(context.authError || "Authentication required");
  }
  return context.userId;
};

const validateId = (id: string) => {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new Error("Invalid ID format!");
  }
};

const resolvers = {
  profile: async (_args: unknown, context: GraphQLContext) => {
    const userId = requireAuth(context);
    return (await userService.getProfile(userId)).user;
  },
  post: async (
    { post_id }: { post_id: string },
    context: GraphQLContext,
  ) => {
    requireAuth(context);
    validateId(post_id);
    return (await postService.getSinglePost(post_id)).post;
  },
  posts: async (_args: unknown, context: GraphQLContext) => {
    requireAuth(context);
    return (await postService.getAllPosts()).posts;
  },
  feed: async (_args: unknown, context: GraphQLContext) => {
    const userId = requireAuth(context);
    return (await postService.getFeedPosts(userId)).posts;
  },
  postComments: async (
    { post_id }: { post_id: string },
    context: GraphQLContext,
  ) => {
    requireAuth(context);
    validateId(post_id);
    return (await commentService.getPostComments(post_id)).comments;
  },
  chatHistory: async (
    {
      input,
    }: {
      input: { receiver_id: string; limit?: number };
    },
    context: GraphQLContext,
  ) => {
    const userId = requireAuth(context);
    validateId(input.receiver_id);
    return await chatService.getChatHistory(
      userId,
      input.receiver_id,
      input.limit,
    );
  },
  notifications: (_args: unknown, context: GraphQLContext) =>
    notificationService.getUserNotifications(requireAuth(context)),
  unreadNotificationsCount: async (
    _args: unknown,
    context: GraphQLContext,
  ) =>
    (
      await notificationService.getUserNotifications(requireAuth(context))
    ).unreadCount,
  updateProfile: async (
    {
      input,
    }: {
      input: { username?: string; phone?: string };
    },
    context: GraphQLContext,
  ) => {
    const userId = requireAuth(context);
    return (await userService.updateProfile(userId, input)).user;
  },
  createComment: async (
    { post_id, content, parent_id }: {
      post_id: string;
      content: string;
      parent_id?: string;
    },
    context: GraphQLContext,
  ) => {
    const userId = requireAuth(context);
    validateId(post_id);
    if (parent_id) validateId(parent_id);
    return (
      await commentService.createComment(
        userId,
        post_id,
        content,
        parent_id,
      )
    ).comment;
  },
  updateComment: async (
    { comment_id, content }: { comment_id: string; content: string },
    context: GraphQLContext,
  ) => {
    const userId = requireAuth(context);
    validateId(comment_id);
    return (
      await commentService.updateComment(
        userId,
        comment_id,
        content,
      )
    ).comment;
  },
  deleteComment: async (
    { comment_id }: { comment_id: string },
    context: GraphQLContext,
  ) => {
    const userId = requireAuth(context);
    validateId(comment_id);
    await commentService.deleteComment(userId, comment_id);
    return true;
  },
  markNotificationSeen: (
    { notification_id }: { notification_id: string },
    context: GraphQLContext,
  ) => {
    const userId = requireAuth(context);
    validateId(notification_id);
    return notificationService.markAsRead(notification_id, userId);
  },
  markAllNotificationsSeen: async (
    _args: unknown,
    context: GraphQLContext,
  ) => {
    await notificationService.markAllAsRead(requireAuth(context));
    return true;
  },
  deleteNotification: async (
    { notification_id }: { notification_id: string },
    context: GraphQLContext,
  ) => {
    const userId = requireAuth(context);
    validateId(notification_id);
    await notificationService.deleteNotification(
      notification_id,
      userId,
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
  if (
    info.parentType.name === "User" &&
    (info.fieldName === "followersCount" ||
      info.fieldName === "followingCount")
  ) {
    const field =
      info.fieldName === "followersCount" ? "followers" : "following";
    return Array.isArray(source[field]) ? source[field].length : 0;
  }
  if (info.parentType.name === "Post" && info.fieldName === "likesCount") {
    return Array.isArray(source.likes) ? source.likes.length : 0;
  }
  if (getNamedType(info.returnType).name === "ID" && value != null) {
    return typeof value === "object" && value !== null && "_id" in value
      ? String(value._id)
      : String(value);
  }
  return value;
};

export default resolvers;
