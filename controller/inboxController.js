// external imports
const createError = require("http-errors");
// internal imports
const User = require("../models/People");
const Conversation = require("../models/Conversation");
const Message = require("../models/Message");
const escape = require("../utilities/escape");

// get inbox page
async function getInbox(req, res, next) {
  try {
    const conversations = await Conversation.find({
      $or: [
        { "creator.id": req.user.userid },
        { "participant.id": req.user.userid },
        { "members.id": req.user.userid },
      ],
    }).sort({ updatedAt: -1 });
    res.locals.data = conversations;
    res.render("inbox");
  } catch (err) {
    next(err);
  }
}

// search user
async function searchUser(req, res, next) {
  const user = req.body.user;
  const searchQuery = user.replace("+88", "");

  const name_search_regex = new RegExp(escape(searchQuery), "i");
  const mobile_search_regex = new RegExp("^" + escape("+88" + searchQuery));
  const email_search_regex = new RegExp("^" + escape(searchQuery) + "$", "i");

  try {
    if (searchQuery !== "") {
      const users = await User.find(
        {
          $or: [
            {
              name: name_search_regex,
            },
            {
              mobile: mobile_search_regex,
            },
            {
              email: email_search_regex,
            },
          ],
        },
        "name avatar"
      );

      res.json(users);
    } else {
      throw createError("You must provide some text to search!");
    }
  } catch (err) {
    res.status(500).json({
      errors: {
        common: {
          msg: err.message,
        },
      },
    });
  }
}

// add conversation
async function addConversation(req, res, next) {
  try {
    const newConversation = new Conversation({
      creator: {
        id: req.user.userid,
        name: req.user.username,
        avatar: req.user.avatar || null,
      },
      participant: {
        name: req.body.participant,
        id: req.body.id,
        avatar: req.body.avatar || null,
      },
    });

    const result = await newConversation.save();
    res.status(200).json({
      message: "Conversation was added successfully!",
    });
  } catch (err) {
    res.status(500).json({
      errors: {
        common: {
          msg: err.message,
        },
      },
    });
  }
}

// create group chat
async function createGroupChat(req, res, next) {
  try {
    const { groupName, memberIds } = req.body;

    if (!groupName || !groupName.trim()) {
      return res.status(400).json({
        errors: {
          common: { msg: "Group name is required!" },
        },
      });
    }

    if (!memberIds || !Array.isArray(memberIds) || memberIds.length === 0) {
      return res.status(400).json({
        errors: {
          common: { msg: "At least one member is required!" },
        },
      });
    }

    // Fetch all member details
    const members = [];
    for (let memberId of memberIds) {
      const user = await User.findById(memberId);
      if (user) {
        members.push({
          id: user._id,
          name: user.name,
          avatar: user.avatar || null,
        });
      }
    }

    // Add creator to members
    const creatorExists = members.some(
      (m) => m.id.toString() === req.user.userid.toString()
    );
    if (!creatorExists) {
      members.push({
        id: req.user.userid,
        name: req.user.username,
        avatar: req.user.avatar || null,
      });
    }

    // Create group conversation
    const groupConversation = new Conversation({
      creator: {
        id: req.user.userid,
        name: req.user.username,
        avatar: req.user.avatar || null,
      },
      groupName: groupName.trim(),
      members: members,
      isGroup: true,
    });

    await groupConversation.save();

    res.status(200).json({
      message: "Group created successfully!",
      conversationId: groupConversation._id,
    });
  } catch (err) {
    console.error("Error creating group:", err);
    res.status(500).json({
      errors: {
        common: { msg: err.message },
      },
    });
  }
}

// get messages of a conversation
async function getMessages(req, res, next) {
  try {
    const messages = await Message.find({
      conversation_id: req.params.conversation_id,
    }).sort("-createdAt");

    const conversation = await Conversation.findById(
      req.params.conversation_id
    );

    // For group chats, set a dummy participant object
    const participant = conversation.isGroup
      ? { id: null, name: conversation.groupName, avatar: null }
      : conversation.participant;

    res.status(200).json({
      data: {
        messages: messages,
        participant,
        isGroup: conversation.isGroup,
      },
      user: req.user.userid,
      conversation_id: req.params.conversation_id,
    });
  } catch (err) {
    res.status(500).json({
      errors: {
        common: {
          msg: "Unknown error occurred!",
        },
      },
    });
  }
}

// send new message
async function sendMessage(req, res, next) {
  if (req.body.message || (req.files && req.files.length > 0)) {
    try {
      // save message text/attachment in database
      let attachments = null;

      if (req.files && req.files.length > 0) {
        attachments = [];

        req.files.forEach((file) => {
          attachments.push(file.filename);
        });
      }

      // Get conversation to check if it's a group
      const conversation = await Conversation.findById(req.body.conversationId);
      const isGroup = conversation && conversation.isGroup;

      // Build receiver object - null for groups
      let receiver = null;
      if (!isGroup) {
        receiver = {
          id: req.body.receiverId,
          name: req.body.receiverName,
          avatar: req.body.avatar || null,
        };
      }

      const messageData = {
        text: req.body.message,
        attachment: attachments,
        sender: {
          id: req.user.userid,
          name: req.user.username,
          avatar: req.user.avatar || null,
        },
        receiver: receiver,
        conversation_id: req.body.conversationId,
      };

      const newMessage = new Message(messageData);
      const result = await newMessage.save();

      // Prepare socket data - use text field from result
      const socketData = {
        message: {
          conversation_id: req.body.conversationId,
          sender: {
            id: req.user.userid,
            name: req.user.username,
            avatar: req.user.avatar || null,
          },
          message: result.text,
          attachment: result.attachment,
          date_time: result.createdAt,
        },
      };

      // For group chats, emit to room; for individual chats, emit to all
      if (isGroup) {
        console.log(
          `Emitting message to room: conversation-${req.body.conversationId}`
        );
        global.io
          .to(`conversation-${req.body.conversationId}`)
          .emit("new_message", socketData);
      } else {
        console.log("Emitting message to all clients");
        global.io.emit("new_message", socketData);
      }

      res.status(200).json({
        message: "Successful!",
        data: result,
      });
    } catch (err) {
      console.error("Message sending error:", err);
      res.status(500).json({
        errors: {
          common: {
            msg: err.message,
          },
        },
      });
    }
  } else {
    res.status(500).json({
      errors: {
        common: "message text or attachment is required!",
      },
    });
  }
}

module.exports = {
  getInbox,
  searchUser,
  addConversation,
  createGroupChat,
  getMessages,
  sendMessage,
};
