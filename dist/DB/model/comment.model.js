"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Comment = void 0;
const mongoose_1 = require("mongoose");
const commentSchema = new mongoose_1.Schema({
    content: { type: String, required: true, trim: true },
    postId: { type: mongoose_1.Schema.Types.ObjectId, ref: "Post", required: true },
    createdBy: { type: mongoose_1.Schema.Types.ObjectId, ref: "User", required: true },
    parentId: { type: mongoose_1.Schema.Types.ObjectId, ref: "Comment", default: null },
}, { timestamps: true });
exports.Comment = (0, mongoose_1.model)("Comment", commentSchema);
