// external imports
const express = require("express");

// internal imports
const {
  getInbox,
  searchUser,
  addConversation,
  createGroupChat,
  getMessages,
  sendMessage,
} = require("../controller/inboxController");
const decorateHtmlResponse = require("../middlewares/common/decorateHtmlResponse");
const { checkLogin } = require("../middlewares/common/checkLogin");
const attachmentUpload = require("../middlewares/inbox/attachmentUpload");
const People = require("../models/People");

const router = express.Router();

// inbox page
router.get("/", decorateHtmlResponse("Inbox"), checkLogin, getInbox);

// search user for conversation
router.post("/search", checkLogin, searchUser);

// add conversation
router.post("/conversation", checkLogin, addConversation);

// create group chat
router.post("/create-group", checkLogin, createGroupChat);

// get messages of a conversation
router.get("/messages/:conversation_id", checkLogin, getMessages);

// send message
router.post("/message", checkLogin, attachmentUpload, sendMessage);

// get all users status
router.get("/user-status", checkLogin, async (req, res) => {
  try {
    const users = await People.find().select("_id name isOnline");
    res.json({ users });
  } catch (err) {
    res.status(500).json({ error: "Error fetching user status" });
  }
});

module.exports = router;
