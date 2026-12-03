import { Comment } from "../../DB/model/comment.model";
import Notification from "../../DB/model/notification.model";
import { Post } from "../../DB/model/post.model";
import User from "../../DB/model/user.model";
import notificationService from "../notification/notification.service";
export class CommentService {
  createComment = async (
    userId: string,
    postId: string,
    content: string,
    parentId?: string,
  ) => {
    const post = await Post.findById(postId);
    if (!post) throw new Error("Post not found!");
    let parentComment = null;
    if (parentId) {
      parentComment = await Comment.findOne({ _id: parentId, postId });
      if (!parentComment) throw new Error("Parent comment not found!");
    }
    const comment = await Comment.create({
      content,
      postId,
      createdBy: userId,
      parentId: parentComment?._id ?? null,
    });
    const recipientId = parentComment
      ? parentComment.createdBy.toString()
      : post.createdBy.toString();
    if (recipientId !== userId) {
      try {
        const commenter = await User.findById(userId);
        const recipient = await User.findById(recipientId);
        await notificationService.sendPushNotification(
          recipientId,
          recipient?.fcmTokens || [],
          parentComment ? "New Reply!" : "New Comment!",
          parentComment
            ? `${commenter?.username || "Someone"} replied to your comment`
            : `${commenter?.username || "Someone"} commented on your post`,
          {
            type: parentComment ? "reply" : "comment",
            postId,
            commentId: comment.id,
          },
          { senderId: userId, commentId: comment.id },
        );
      } catch (error) {
        await Comment.deleteOne({ _id: comment._id });
        throw error;
      }
    }
    return { message: "Comment added successfully", comment };
  };
  getPostComments = async (postId: string) => {
    const comments = await Comment.find({ postId })
      .where({ parentId: null })
      .populate("createdBy", "username email profileImage")
      .sort({ createdAt: -1 });
    const replies = await Comment.find({ postId, parentId: { $ne: null } })
      .populate("createdBy", "username email profileImage")
      .sort({ createdAt: 1 });
    const repliesByParent = new Map<string, typeof replies>();
    for (const reply of replies) {
      const parentKey = reply.parentId!.toString();
      const parentReplies = repliesByParent.get(parentKey) || [];
      parentReplies.push(reply);
      repliesByParent.set(parentKey, parentReplies);
    }
    const addReplies = (
      comment: (typeof comments)[number],
    ): Record<string, unknown> => ({
      ...comment.toObject(),
      replies: (repliesByParent.get(comment.id) || []).map(addReplies),
    });
    const commentsWithReplies = comments.map(addReplies);
    return { message: "Success", comments: commentsWithReplies };
  };
  getSingleComment = async (commentId: string) => {
    const comment = await Comment.findById(commentId).populate(
      "createdBy",
      "username email profileImage",
    );
    if (!comment) throw new Error("Comment not found!");
    return { message: "Success", comment };
  };
  updateComment = async (
    userId: string,
    commentId: string,
    content: string,
  ) => {
    const comment = await Comment.findById(commentId);
    if (!comment) throw new Error("Comment not found!");
    if (comment.createdBy.toString() !== userId) {
      throw new Error("Unauthorized! You can only update your own comment.");
    }
    comment.content = content;
    await comment.save();
    return { message: "Comment updated successfully", comment };
  };
  deleteComment = async (userId: string, commentId: string) => {
    const comment = await Comment.findById(commentId);
    if (!comment) throw new Error("Comment not found!");
    const post = await Post.findById(comment.postId);
    const isCommentOwner = comment.createdBy.toString() === userId;
    const isPostOwner = post && post.createdBy.toString() === userId;
    if (!isCommentOwner && !isPostOwner) {
      throw new Error("Unauthorized! You cannot delete this comment.");
    }
    let parentsToCheck = [comment._id];
    const commentIds = [...parentsToCheck];
    while (parentsToCheck.length > 0) {
      const replies = await Comment.find({
        parentId: { $in: parentsToCheck },
      }).select("_id");
      parentsToCheck = replies.map((reply) => reply._id);
      commentIds.push(...parentsToCheck);
    }
    await Notification.deleteMany({ commentId: { $in: commentIds } });
    await Comment.deleteMany({ _id: { $in: commentIds } });
    return { message: "Comment deleted successfully" };
  };
}
export default new CommentService();
