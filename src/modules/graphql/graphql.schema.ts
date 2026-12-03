import { buildSchema } from "graphql";

const schema = buildSchema(`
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

  type Query {
    postComments(post_id: ID!): [Comment!]!
    notifications: NotificationList!
    unreadNotificationsCount: Int!
  }

  type Mutation {
    createComment(post_id: ID!, content: String!, parent_id: ID): Comment!
    updateComment(comment_id: ID!, content: String!): Comment!
    deleteComment(comment_id: ID!): Boolean!
    markNotificationSeen(notification_id: ID!): Notification!
    markAllNotificationsSeen: Boolean!
    deleteNotification(notification_id: ID!): Boolean!
  }
`);

export default schema;
