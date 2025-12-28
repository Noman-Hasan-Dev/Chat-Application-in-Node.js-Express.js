const mongoose = require("mongoose");

const conversationSchema = mongoose.Schema(
  {
    creator: {
      id: mongoose.Types.ObjectId,
      name: String,
      avatar: String,
    },

    participant: {
      id: mongoose.Types.ObjectId,
      name: String,
      avatar: String,
    },

    // For group chats
    groupName: {
      type: String,
      default: null,
    },
    members: [
      {
        id: mongoose.Types.ObjectId,
        name: String,
        avatar: String,
      },
    ],
    isGroup: {
      type: Boolean,
      default: false,
    },

    last_updated: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
  }
);

const Conversation = mongoose.model("Conversation", conversationSchema);

module.exports = Conversation;
