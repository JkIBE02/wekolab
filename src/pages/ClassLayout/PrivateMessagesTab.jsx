import { useState, useEffect, useRef } from "react";
import { useAuth } from "../../context/AuthContext";
import API from "../../api/axios";
import io from "socket.io-client";
import { FiSearch, FiMic, FiPaperclip, FiSmile, FiMoreVertical } from "react-icons/fi";
import { BsEmojiSmile, BsCheck2All } from "react-icons/bs";

const SOCKET_URL = "http://localhost:5000";

export default function PrivateMessagesTab({ classId, initialRecipientId = null }) {
  const { user } = useAuth();
  const [conversations, setConversations] = useState([]);
  const [selectedConversation, setSelectedConversation] = useState(null);
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState("");
  const [members, setMembers] = useState([]);
  const [showNewChat, setShowNewChat] = useState(false);
  const [showCreateGroup, setShowCreateGroup] = useState(false);
  const [selectedMembers, setSelectedMembers] = useState([]);
  const [groupName, setGroupName] = useState("");
  const [uploadingFile, setUploadingFile] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [showEmojiPicker, setShowEmojiPicker] = useState(null);
  const [recording, setRecording] = useState(false);
  const [recordingTime, setRecordingTime] = useState(0);
  const [onlineUsers, setOnlineUsers] = useState([]);
  const [typingUsers, setTypingUsers] = useState({});
  const [replyingTo, setReplyingTo] = useState(null);
  
  const messagesEndRef = useRef(null);
  const fileInputRef = useRef(null);
  const socketRef = useRef(null);
  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);
  const typingTimeoutRef = useRef(null);
  const recordingIntervalRef = useRef(null);

  const emojis = ['❤️', '👍', '😂', '😮', '😢', '🙏', '👏', '🔥'];

  useEffect(() => {
    socketRef.current = io(SOCKET_URL);

    socketRef.current.on("connect", () => {
      console.log("Socket connected");
      socketRef.current.emit("user:online", user._id);
    });

    socketRef.current.on("users:online", (users) => {
      setOnlineUsers(users);
    });

    socketRef.current.on("message:new", (message) => {
      setMessages(prev => [...prev, message]);
      scrollToBottom();
    });

    socketRef.current.on("message:reaction", ({ messageId, reactions }) => {
      setMessages(prev => prev.map(msg => 
        msg._id === messageId ? { ...msg, reactions } : msg
      ));
    });

    socketRef.current.on("user:typing", ({ userId, userName, isTyping }) => {
      if (userId !== user._id) {
        setTypingUsers(prev => ({
          ...prev,
          [userId]: isTyping ? userName : null
        }));
      }
    });

    return () => {
      if (socketRef.current) {
        socketRef.current.disconnect();
      }
      if (recordingIntervalRef.current) {
        clearInterval(recordingIntervalRef.current);
      }
    };
  }, [user._id]);

  useEffect(() => {
    fetchConversations();
    fetchMembers();
  }, [classId]);

  useEffect(() => {
    if (initialRecipientId) {
      handleStartChat(initialRecipientId);
    }
  }, [initialRecipientId]);

  useEffect(() => {
    if (selectedConversation) {
      fetchMessages();
      socketRef.current?.emit("join:conversation", selectedConversation._id);
      
      return () => {
        socketRef.current?.emit("leave:conversation", selectedConversation._id);
      };
    }
  }, [selectedConversation]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  const fetchConversations = async () => {
    try {
      const res = await API.get(`/messages/${classId}/conversations`);
      setConversations(res.data);
    } catch (err) {
      console.error("Error fetching conversations:", err);
    }
  };

  const fetchMembers = async () => {
    try {
      const res = await API.get(`/messages/${classId}/members`);
      setMembers(res.data);
    } catch (err) {
      console.error("Error fetching members:", err);
    }
  };

  const fetchMessages = async () => {
    if (!selectedConversation) return;
    try {
      const res = await API.get(`/messages/conversation/${selectedConversation._id}/messages`);
      setMessages(res.data);
      await API.post(`/messages/conversation/${selectedConversation._id}/read`);
    } catch (err) {
      console.error("Error fetching messages:", err);
    }
  };

  const handleStartChat = async (recipientId) => {
    try {
      const res = await API.post(`/messages/${classId}/conversation`, { recipientId });
      setSelectedConversation(res.data);
      setShowNewChat(false);
      fetchConversations();
    } catch (err) {
      console.error("Error starting chat:", err);
    }
  };

  const handleCreateGroup = async () => {
    if (!groupName.trim() || selectedMembers.length < 2) {
      alert("Please enter a group name and select at least 2 members");
      return;
    }

    try {
      const res = await API.post(`/messages/${classId}/group`, {
        groupName,
        participantIds: selectedMembers
      });
      setSelectedConversation(res.data);
      setShowCreateGroup(false);
      setGroupName("");
      setSelectedMembers([]);
      fetchConversations();
    } catch (err) {
      console.error("Error creating group:", err);
      alert("Failed to create group");
    }
  };

  const handleTyping = () => {
    if (!selectedConversation) return;

    socketRef.current?.emit("typing:start", {
      conversationId: selectedConversation._id,
      userId: user._id,
      userName: user.fullName
    });

    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }

    typingTimeoutRef.current = setTimeout(() => {
      socketRef.current?.emit("typing:stop", {
        conversationId: selectedConversation._id,
        userId: user._id
      });
    }, 2000);
  };

  const handleSendMessage = async () => {
    if (!newMessage.trim() || !selectedConversation) return;

    try {
      const res = await API.post(`/messages/conversation/${selectedConversation._id}/message`, {
        content: newMessage,
        replyTo: replyingTo?._id
      });
      
      setNewMessage("");
      setReplyingTo(null);
      socketRef.current?.emit("typing:stop", {
        conversationId: selectedConversation._id,
        userId: user._id
      });
      
      fetchConversations();
    } catch (err) {
      console.error("Error sending message:", err);
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const handleFileUpload = async (e) => {
    const file = e.target.files[0];
    if (!file || !selectedConversation) return;

    const formData = new FormData();
    formData.append("file", file);
    formData.append("messageType", file.type.startsWith("image/") ? "image" : "file");

    setUploadingFile(true);
    try {
      await API.post(`/messages/conversation/${selectedConversation._id}/file`, formData, {
        headers: { "Content-Type": "multipart/form-data" }
      });
      fetchConversations();
    } catch (err) {
      console.error("Error uploading file:", err);
      alert("Failed to upload file");
    } finally {
      setUploadingFile(false);
    }
  };

  const handleReaction = async (messageId, emoji) => {
    try {
      await API.post(`/messages/message/${messageId}/reaction`, { emoji });
      setShowEmojiPicker(null);
    } catch (err) {
      console.error("Error adding reaction:", err);
    }
  };

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaRecorderRef.current = new MediaRecorder(stream);
      audioChunksRef.current = [];

      mediaRecorderRef.current.ondataavailable = (event) => {
        audioChunksRef.current.push(event.data);
      };

      mediaRecorderRef.current.onstop = async () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/wav' });
        const formData = new FormData();
        formData.append('audio', audioBlob, 'voice-message.wav');
        formData.append('duration', recordingTime);

        try {
          await API.post(`/messages/conversation/${selectedConversation._id}/voice`, formData, {
            headers: { "Content-Type": "multipart/form-data" }
          });
          fetchConversations();
        } catch (err) {
          console.error("Error sending voice message:", err);
        }

        stream.getTracks().forEach(track => track.stop());
      };

      mediaRecorderRef.current.start();
      setRecording(true);
      setRecordingTime(0);

      recordingIntervalRef.current = setInterval(() => {
        setRecordingTime(prev => prev + 1);
      }, 1000);
    } catch (err) {
      console.error("Error starting recording:", err);
      alert("Could not access microphone");
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && recording) {
      mediaRecorderRef.current.stop();
      setRecording(false);
      if (recordingIntervalRef.current) {
        clearInterval(recordingIntervalRef.current);
      }
    }
  };

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const getConversationName = (conv) => {
    if (conv.isGroup) return conv.groupName;
    const otherUser = conv.participants.find(p => p._id !== user._id);
    return otherUser?.fullName || "Unknown";
  };

  const getConversationImage = (conv) => {
    if (conv.isGroup) return conv.groupImage || "/default-group.png";
    const otherUser = conv.participants.find(p => p._id !== user._id);
    return otherUser?.profileImage ? `http://localhost:5000${otherUser.profileImage}` : "/default-avatar.png";
  };

  const isUserOnline = (userId) => {
    return onlineUsers.includes(userId);
  };

  const filteredMessages = messages.filter(msg =>
    msg.content?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const activeTypingUsers = Object.entries(typingUsers)
    .filter(([_, name]) => name)
    .map(([_, name]) => name);

  return (
    <div className="flex h-[calc(100vh-200px)] bg-white rounded-lg shadow-md overflow-hidden">
      <div className="w-80 border-r border-gray-200 flex flex-col">
        <div className="p-4 border-b border-gray-200">
          <h2 className="text-xl font-bold mb-3">Messages</h2>
          <div className="relative mb-3">
            <FiSearch className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              placeholder="Search conversations..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => setShowNewChat(true)}
              className="flex-1 px-3 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 text-sm"
            >
              + New Chat
            </button>
            <button
              onClick={() => setShowCreateGroup(true)}
              className="flex-1 px-3 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 text-sm"
            >
              + Group
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto">
          {conversations.length === 0 ? (
            <p className="text-gray-500 text-center p-4">No conversations yet</p>
          ) : (
            conversations.map((conv) => {
              const otherUser = conv.participants.find(p => p._id !== user._id);
              const isOnline = otherUser && isUserOnline(otherUser._id);
              
              return (
                <div
                  key={conv._id}
                  onClick={() => setSelectedConversation(conv)}
                  className={`p-4 border-b border-gray-100 cursor-pointer hover:bg-gray-50 ${
                    selectedConversation?._id === conv._id ? "bg-indigo-50" : ""
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div className="relative">
                      <img
                        src={getConversationImage(conv)}
                        alt={getConversationName(conv)}
                        className="w-12 h-12 rounded-full object-cover"
                      />
                      {isOnline && (
                        <span className="absolute bottom-0 right-0 w-3 h-3 bg-green-500 border-2 border-white rounded-full"></span>
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium truncate">{getConversationName(conv)}</p>
                      {conv.isGroup && (
                        <p className="text-xs text-gray-500">{conv.participants.length} members</p>
                      )}
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      <div className="flex-1 flex flex-col">
        {selectedConversation ? (
          <>
            <div className="p-4 border-b border-gray-200 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <img
                  src={getConversationImage(selectedConversation)}
                  alt={getConversationName(selectedConversation)}
                  className="w-10 h-10 rounded-full object-cover"
                />
                <div>
                  <h3 className="font-bold">{getConversationName(selectedConversation)}</h3>
                  {selectedConversation.isGroup ? (
                    <p className="text-xs text-gray-500">
                      {selectedConversation.participants.length} members
                    </p>
                  ) : (
                    <p className="text-xs text-green-500">
                      {isUserOnline(selectedConversation.participants.find(p => p._id !== user._id)?._id) ? "Online" : "Offline"}
                    </p>
                  )}
                </div>
              </div>
              <button className="p-2 hover:bg-gray-100 rounded-full">
                <FiMoreVertical size={20} />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {filteredMessages.map((msg) => {
                const isOwn = msg.sender._id === user._id;
                return (
                  <div key={msg._id} className={`flex ${isOwn ? "justify-end" : "justify-start"}`}>
                    <div className={`flex gap-2 max-w-[70%] ${isOwn ? "flex-row-reverse" : ""}`}>
                      <img
                        src={msg.sender.profileImage ? `http://localhost:5000${msg.sender.profileImage}` : "/default-avatar.png"}
                        alt={msg.sender.fullName}
                        className="w-8 h-8 rounded-full object-cover"
                      />
                      <div>
                        {!isOwn && selectedConversation.isGroup && (
                          <p className="text-xs text-gray-500 mb-1">{msg.sender.fullName}</p>
                        )}
                        <div className="relative group">
                          <div className={`rounded-lg p-3 ${
                            isOwn ? "bg-indigo-600 text-white" : "bg-gray-100 text-gray-900"
                          }`}>
                            {msg.messageType === "text" && <p>{msg.content}</p>}
                            {msg.messageType === "image" && (
                              <div>
                                <img
                                  src={`http://localhost:5000${msg.fileUrl}`}
                                  alt="Sent image"
                                  className="max-w-xs rounded cursor-pointer"
                                  onClick={() => window.open(`http://localhost:5000${msg.fileUrl}`, '_blank')}
                                />
                                {msg.content && <p className="mt-2">{msg.content}</p>}
                              </div>
                            )}
                            {msg.messageType === "file" && (
                              <a
                                href={`http://localhost:5000${msg.fileUrl}`}
                                download={msg.fileName}
                                className="flex items-center gap-2 hover:underline"
                              >
                                📎 {msg.fileName}
                              </a>
                            )}
                            {msg.messageType === "audio" && (
                              <audio controls className="max-w-xs">
                                <source src={`http://localhost:5000${msg.fileUrl}`} type="audio/wav" />
                              </audio>
                            )}
                          </div>
                          
                          <button
                            onClick={() => setShowEmojiPicker(showEmojiPicker === msg._id ? null : msg._id)}
                            className="absolute -top-2 right-0 opacity-0 group-hover:opacity-100 transition-opacity bg-white rounded-full p-1 shadow"
                          >
                            <BsEmojiSmile size={16} />
                          </button>
                          
                          {showEmojiPicker === msg._id && (
                            <div className="absolute top-0 right-0 bg-white rounded-lg shadow-lg p-2 flex gap-1 z-10">
                              {emojis.map(emoji => (
                                <button
                                  key={emoji}
                                  onClick={() => handleReaction(msg._id, emoji)}
                                  className="hover:bg-gray-100 p-1 rounded"
                                >
                                  {emoji}
                                </button>
                              ))}
                            </div>
                          )}
                        </div>
                        
                        {msg.reactions && msg.reactions.length > 0 && (
                          <div className="flex gap-1 mt-1 flex-wrap">
                            {Object.entries(
                              msg.reactions.reduce((acc, r) => {
                                acc[r.emoji] = (acc[r.emoji] || 0) + 1;
                                return acc;
                              }, {})
                            ).map(([emoji, count]) => (
                              <span key={emoji} className="text-xs bg-white border rounded-full px-2 py-0.5">
                                {emoji} {count}
                              </span>
                            ))}
                          </div>
                        )}
                        
                        <div className="flex items-center gap-1 mt-1">
                          <p className="text-xs text-gray-400">
                            {new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </p>
                          {isOwn && msg.readBy && msg.readBy.length > 0 && (
                            <BsCheck2All size={14} className="text-blue-500" />
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
              
              {activeTypingUsers.length > 0 && (
                <div className="text-sm text-gray-500 italic">
                  {activeTypingUsers.join(", ")} {activeTypingUsers.length === 1 ? "is" : "are"} typing...
                </div>
              )}
              
              <div ref={messagesEndRef} />
            </div>

            {replyingTo && (
              <div className="px-4 py-2 bg-gray-50 border-t border-gray-200 flex items-center justify-between">
                <div className="flex-1">
                  <p className="text-xs text-gray-500">Replying to {replyingTo.sender.fullName}</p>
                  <p className="text-sm text-gray-700 truncate">{replyingTo.content}</p>
                </div>
                <button
                  onClick={() => setReplyingTo(null)}
                  className="text-gray-500 hover:text-gray-700"
                >
                  ✕
                </button>
              </div>
            )}

            <div className="p-4 border-t border-gray-200">
              {recording ? (
                <div className="flex items-center gap-4 bg-red-50 p-4 rounded-lg">
                  <div className="w-3 h-3 bg-red-500 rounded-full animate-pulse"></div>
                  <span className="font-mono text-lg">{formatTime(recordingTime)}</span>
                  <button
                    onClick={stopRecording}
                    className="ml-auto px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700"
                  >
                    Send Voice Message
                  </button>
                  <button
                    onClick={() => {
                      setRecording(false);
                      if (recordingIntervalRef.current) {
                        clearInterval(recordingIntervalRef.current);
                      }
                      if (mediaRecorderRef.current) {
                        mediaRecorderRef.current.stop();
                      }
                    }}
                    className="px-4 py-2 bg-gray-200 rounded-lg hover:bg-gray-300"
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <div className="flex gap-2 items-center">
                  <input
                    type="file"
                    ref={fileInputRef}
                    onChange={handleFileUpload}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={uploadingFile}
                    className="p-2 hover:bg-gray-100 rounded-full transition"
                    title="Attach file"
                  >
                    <FiPaperclip size={20} />
                  </button>
                  <button
                    type="button"
                    onClick={startRecording}
                    className="p-2 hover:bg-gray-100 rounded-full transition"
                    title="Record voice message"
                  >
                    <FiMic size={20} />
                  </button>
                  <input
                    type="text"
                    value={newMessage}
                    onChange={(e) => {
                      setNewMessage(e.target.value);
                      handleTyping();
                    }}
                    onKeyPress={handleKeyPress}
                    placeholder="Type a message..."
                    className="flex-1 px-4 py-2 border border-gray-300 rounded-full focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                  <button
                    onClick={handleSendMessage}
                    disabled={!newMessage.trim()}
                    className="px-6 py-2 bg-indigo-600 text-white rounded-full hover:bg-indigo-700 transition disabled:bg-gray-300 disabled:cursor-not-allowed"
                  >
                    Send
                  </button>
                </div>
              )}
            </div>
          </>
        ) : (
          <div className="flex-1 flex items-center justify-center text-gray-500">
            <div className="text-center">
              <FiSearch size={48} className="mx-auto mb-4 text-gray-300" />
              <p>Select a conversation to start messaging</p>
            </div>
          </div>
        )}
      </div>

      {showNewChat && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 max-w-md w-full mx-4">
            <h3 className="text-lg font-bold mb-4">Start New Chat</h3>
            <div className="space-y-2 max-h-96 overflow-y-auto">
              {members.map((member) => {
                const isOnline = isUserOnline(member._id);
                return (
                  <div
                    key={member._id}
                    onClick={() => handleStartChat(member._id)}
                    className="flex items-center gap-3 p-3 hover:bg-gray-50 rounded cursor-pointer"
                  >
                    <div className="relative">
                      <img
                        src={member.profileImage ? `http://localhost:5000${member.profileImage}` : "/default-avatar.png"}
                        alt={member.fullName}
                        className="w-10 h-10 rounded-full object-cover"
                      />
                      {isOnline && (
                        <span className="absolute bottom-0 right-0 w-3 h-3 bg-green-500 border-2 border-white rounded-full"></span>
                      )}
                    </div>
                    <div>
                      <p className="font-medium">{member.fullName}</p>
                      <p className="text-sm text-gray-500">{member.email}</p>
                    </div>
                  </div>
                );
              })}
            </div>
            <button
              onClick={() => setShowNewChat(false)}
              className="mt-4 w-full px-4 py-2 bg-gray-200 rounded hover:bg-gray-300"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {showCreateGroup && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 max-w-md w-full mx-4">
            <h3 className="text-lg font-bold mb-4">Create Group Chat</h3>
            <input
              type="text"
              value={groupName}
              onChange={(e) => setGroupName(e.target.value)}
              placeholder="Group name"
              className="w-full px-4 py-2 border border-gray-300 rounded mb-4"
            />
            <p className="text-sm text-gray-600 mb-2">Select members (min 2):</p>
            <div className="space-y-2 max-h-64 overflow-y-auto mb-4">
              {members.map((member) => (
                <label key={member._id} className="flex items-center gap-3 p-2 hover:bg-gray-50 rounded cursor-pointer">
                  <input
                    type="checkbox"
                    checked={selectedMembers.includes(member._id)}
                    onChange={(e) => {
                      if (e.target.checked) {
                        setSelectedMembers([...selectedMembers, member._id]);
                      } else {
                        setSelectedMembers(selectedMembers.filter(id => id !== member._id));
                      }
                    }}
                    className="w-4 h-4"
                  />
                  <img
                    src={member.profileImage ? `http://localhost:5000${member.profileImage}` : "/default-avatar.png"}
                    alt={member.fullName}
                    className="w-8 h-8 rounded-full object-cover"
                  />
                  <span>{member.fullName}</span>
                </label>
              ))}
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => {
                  setShowCreateGroup(false);
                  setGroupName("");
                  setSelectedMembers([]);
                }}
                className="flex-1 px-4 py-2 bg-gray-200 rounded hover:bg-gray-300"
              >
                Cancel
              </button>
              <button
                onClick={handleCreateGroup}
                className="flex-1 px-4 py-2 bg-indigo-600 text-white rounded hover:bg-indigo-700"
              >
                Create
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}