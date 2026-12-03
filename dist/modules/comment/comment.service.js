"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.CommentService = void 0;
const comment_model_1 = require("../../DB/model/comment.model");
const notification_model_1 = __importDefault(require("../../DB/model/notification.model"));
const post_model_1 = require("../../DB/model/post.model");
const user_model_1 = __importDefault(require("../../DB/model/user.model"));
const notification_service_1 = __importDefault(require("../notification/notification.service"));
class CommentService {
    createComment = async (userId, postId, content, parentId) => {
        const post = await post_model_1.Post.findById(postId);
        if (!post)
            throw new Error("Post not found!");
        let parentComment = null;
        if (parentId) {
            parentComment = await comment_model_1.Comment.findOne({ _id: parentId, postId });
            if (!parentComment)
                throw new Error("Parent comment not found!");
        }
        const comment = await comment_model_1.Comment.create({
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
                const commenter = await user_model_1.default.findById(userId);
                const recipient = await user_model_1.default.findById(recipientId);
                await notification_service_1.default.sendPushNotification(recipientId, recipient?.fcmTokens || [], parentComment ? "New Reply!" : "New Comment!", parentComment
                    ? `${commenter?.username || "Someone"} replied to your comment`
                    : `${commenter?.username || "Someone"} commented on your post`, {
                    type: parentComment ? "reply" : "comment",
                    postId,
                    commentId: comment.id,
                }, { senderId: userId, commentId: comment.id });
            }
            catch (error) {
                await comment_model_1.Comment.deleteOne({ _id: comment._id });
                throw error;
            }
        }
        return { message: "Comment added successfully", comment };
    };
    getPostComments = async (postId) => {
        const comments = await comment_model_1.Comment.find({ postId })
            .where({ parentId: null })
            .populate("createdBy", "username email profileImage")
            .sort({ createdAt: -1 });
        const replies = await comment_model_1.Comment.find({ postId, parentId: { $ne: null } })
            .populate("createdBy", "username email profileImage")
            .sort({ createdAt: 1 });
        const repliesByParent = new Map();
        for (const reply of replies) {
            const parentKey = reply.parentId.toString();
            const parentReplies = repliesByParent.get(parentKey) || [];
            parentReplies.push(reply);
            repliesByParent.set(parentKey, parentReplies);
        }
        const addReplies = (comment) => ({
            ...comment.toObject(),
            replies: (repliesByParent.get(comment.id) || []).map(addReplies),
        });
        const commentsWithReplies = comments.map(addReplies);
        return { message: "Success", comments: commentsWithReplies };
    };
    getSingleComment = async (commentId) => {
        const comment = await comment_model_1.Comment.findById(commentId).populate("createdBy", "username email profileImage");
        if (!comment)
            throw new Error("Comment not found!");
        return { message: "Success", comment };
    };
    updateComment = async (userId, commentId, content) => {
        const comment = await comment_model_1.Comment.findById(commentId);
        if (!comment)
            throw new Error("Comment not found!");
        if (comment.createdBy.toString() !== userId) {
            throw new Error("Unauthorized! You can only update your own comment.");
        }
        comment.content = content;
        await comment.save();
        return { message: "Comment updated successfully", comment };
    };
    deleteComment = async (userId, commentId) => {
        const comment = await comment_model_1.Comment.findById(commentId);
        if (!comment)
            throw new Error("Comment not found!");
        const post = await post_model_1.Post.findById(comment.postId);
        const isCommentOwner = comment.createdBy.toString() === userId;
        const isPostOwner = post && post.createdBy.toString() === userId;
        if (!isCommentOwner && !isPostOwner) {
            throw new Error("Unauthorized! You cannot delete this comment.");
        }
        let parentsToCheck = [comment._id];
        const commentIds = [...parentsToCheck];
        while (parentsToCheck.length > 0) {
            const replies = await comment_model_1.Comment.find({
                parentId: { $in: parentsToCheck },
            }).select("_id");
            parentsToCheck = replies.map((reply) => reply._id);
            commentIds.push(...parentsToCheck);
        }
        await notification_model_1.default.deleteMany({ commentId: { $in: commentIds } });
        await comment_model_1.Comment.deleteMany({ _id: { $in: commentIds } });
        return { message: "Comment deleted successfully" };
    };
}
exports.CommentService = CommentService;
exports.default = new CommentService();
