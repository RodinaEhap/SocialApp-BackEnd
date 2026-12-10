"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const graphql_1 = require("graphql");
const schema = (0, graphql_1.buildSchema)(`
  type AuthError {
    message: String!
  }

  type Error {
    message: String!
  }

  type User {
    id: ID!
    username: String!
    email: String!
    phone: String
    profileImage: String
    isPrivate: Boolean!
    followersCount: Int!
    followingCount: Int!
    createdAt: String
  }

  type Post {
    id: ID!
    content: String!
    image: String
    createdBy: User!
    likesCount: Int!
    createdAt: String
  }

  type Comment {
    id: ID!
    content: String!
    postId: ID!
    createdBy: ID!
    parentId: ID
    replies: [Comment!]!
    createdAt: String
  }

  type Notification {
    id: ID!
    userId: ID!
    recipientId: ID!
    senderId: ID
    commentId: ID
    title: String!
    body: String!
    isSeen: Boolean!
    createdAt: String
  }

  type NotificationList {
    notifications: [Notification!]!
    unreadCount: Int!
  }

  type Message {
    id: ID!
    senderId: ID!
    receiverId: ID!
    content: String!
    createdAt: String
  }

  input MessageHistoryInput {
    receiver_id: ID!
    limit: Int
  }

  input UpdateProfileInput {
    username: String
    phone: String
  }

  type Query {
    profile: User!
    post(post_id: ID!): Post
    posts: [Post!]!
    feed: [Post!]!
    postComments(post_id: ID!): [Comment!]!
    chatHistory(input: MessageHistoryInput!): [Message!]!
    notifications: NotificationList!
    unreadNotificationsCount: Int!
  }

  type Mutation {
    updateProfile(input: UpdateProfileInput!): User!
    createComment(post_id: ID!, content: String!, parent_id: ID): Comment!
    updateComment(comment_id: ID!, content: String!): Comment!
    deleteComment(comment_id: ID!): Boolean!
    markNotificationSeen(notification_id: ID!): Notification!
    markAllNotificationsSeen: Boolean!
    deleteNotification(notification_id: ID!): Boolean!
  }
`);
exports.default = schema;
