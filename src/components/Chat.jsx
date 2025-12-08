import React, { useState, useEffect, useRef, useContext } from "react";
import styled from "styled-components";
import { useParams, useNavigate } from "react-router-dom";
import { FiSend, FiArrowLeft, FiMoreVertical, FiPaperclip, FiFile, FiDownload, FiEdit2, FiTrash2, FiCheck } from "react-icons/fi";
import axios from "axios";
import { AuthContext } from "../contexts/AuthContext/AuthContext";
import Intercept from "../Tools/refrech";
import EmojiPicker from 'emoji-picker-react';
import { NotificationManager } from "react-notifications";

function Chat() {
    const { username } = useParams();
    const navigate = useNavigate();
    const { user: currentUser, dispatch } = useContext(AuthContext);
    const [message, setMessage] = useState("");
    const [messages, setMessages] = useState([]);
    const [recipientUser, setRecipientUser] = useState(null);
    const [isTyping, setIsTyping] = useState(false);
    const [showEmojiPicker, setShowEmojiPicker] = useState(false);
    const [selectedFile, setSelectedFile] = useState(null);
    const [filePreview, setFilePreview] = useState(null);
    const [isUserScrolling, setIsUserScrolling] = useState(false);
    const [fullscreenMedia, setFullscreenMedia] = useState(null);
    const [editingMessageId, setEditingMessageId] = useState(null);
    const [editedText, setEditedText] = useState("");
    const [showMessageMenu, setShowMessageMenu] = useState(null);
    const [showHeaderMenu, setShowHeaderMenu] = useState(false); // 👈 Header menyu uchun

    const messagesEndRef = useRef(null);
    const fileInputRef = useRef(null);
    const messagesContainerRef = useRef(null);
    const emojiPickerRef = useRef(null);
    const messageMenuRef = useRef(null);
    const headerMenuRef = useRef(null); // 👈 Header menyu uchun ref

    const axiosJWT = axios.create();
    Intercept(axiosJWT, currentUser, dispatch);

    const scrollToBottom = () => {
        if (!isUserScrolling) {
            messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
        }
    };

    const handleScroll = () => {
        if (messagesContainerRef.current) {
            const { scrollTop, scrollHeight, clientHeight } = messagesContainerRef.current;
            const isAtBottom = scrollHeight - scrollTop - clientHeight < 100;
            setIsUserScrolling(!isAtBottom);
        }
    };

    useEffect(() => {
        scrollToBottom();
    }, [messages]);

    // Tashqaridan bosishni aniqlash
    useEffect(() => {
        const handleClickOutside = (event) => {
            // Emoji Picker
            if (emojiPickerRef.current && !emojiPickerRef.current.contains(event.target)) {
                setShowEmojiPicker(false);
            }

            // Xabar menyusi
            const isMessageMenuButton = event.target.closest('.message-menu-button');
            const isMessageMenu = event.target.closest('.message-menu');
            if (showMessageMenu && !isMessageMenuButton && !isMessageMenu) {
                setShowMessageMenu(null);
            }

            // Header menyu 👈
            const isHeaderMenuButton = event.target.closest('.header-menu-button');
            const isHeaderMenu = event.target.closest('.header-menu');
            if (showHeaderMenu && !isHeaderMenuButton && !isHeaderMenu) {
                setShowHeaderMenu(false);
            }
        };

        document.addEventListener("mousedown", handleClickOutside);
        return () => {
            document.removeEventListener("mousedown", handleClickOutside);
        };
    }, [showMessageMenu, showHeaderMenu]);

    // Fetch recipient user info
    useEffect(() => {
        const fetchUser = async () => {
            try {
                const res = await axios.get(`https://amirshox.uz/api/users/u/${username}/`);
                setRecipientUser(res.data);
            } catch (error) {
                console.error("Error fetching user:", error);
            }
        };
        fetchUser();
    }, [username]);

    // Fetch messages
    useEffect(() => {
        const fetchMessages = async () => {
            try {
                const res = await axiosJWT.get(
                    `https://amirshox.uz/api/messages/${username}/`,
                    {
                        headers: { Authorization: "Bearer " + currentUser.accessToken },
                    }
                );
                setMessages(res.data.data || []);
            } catch (error) {
                console.error("Error fetching messages:", error);
            }
        };

        if (username) {
            fetchMessages();
            const interval = setInterval(fetchMessages, 3000);
            return () => clearInterval(interval);
        }
    }, [username]);

    const handleSendMessage = async (e) => {
        e.preventDefault();
        if (!message.trim() && !selectedFile) return;

        try {
            const formData = new FormData();
            formData.append('recipient_username', username);
            formData.append('content', message);
            if (selectedFile) {
                formData.append('file', selectedFile);
            }

            const res = await axiosJWT.post(
                `https://amirshox.uz/api/messages/${username}/`,
                formData,
                {
                    headers: {
                        Authorization: "Bearer " + currentUser.accessToken,
                        'Content-Type': 'multipart/form-data'
                    },
                }
            );

            setMessages([...messages, res.data.data]);
            setMessage("");
            setSelectedFile(null);
            setFilePreview(null);
            setShowEmojiPicker(false);
            setIsUserScrolling(false);
            NotificationManager.success("Message sent", "Success", 2000);
        } catch (error) {
            console.error("Error sending message:", error);
            NotificationManager.error("Failed to send message", "Error", 3000);
        }
    };

    // 👇 CHATNI O'CHIRISH FUNKSIYASI
    const handleDeleteChat = async () => {
        if (!window.confirm(`Are you sure you want to delete all messages with ${username}? This action cannot be undone.`)) {
            return;
        }

        try {
            const res = await axiosJWT.delete(
                `https://amirshox.uz/api/messages/chat/${username}/delete/`,
                {
                    headers: { Authorization: "Bearer " + currentUser.accessToken },
                }
            );

            NotificationManager.success("Chat deleted successfully", "Success", 2000);
            setShowHeaderMenu(false);

            // Homepage ga yo'naltirish
            setTimeout(() => {
                navigate('/');
            }, 500);
        } catch (error) {
            console.error("Error deleting chat:", error);
            NotificationManager.error("Failed to delete chat", "Error", 3000);
        }
    };

    // Edit message
    const startEditMessage = (msg) => {
        setEditingMessageId(msg.id);
        setEditedText(msg.content);
        setShowMessageMenu(null);
    };

    const cancelEditMessage = () => {
        setEditingMessageId(null);
        setEditedText("");
    };

    const updateMessageHandler = async (messageId) => {
        const currentMessage = messages.find(m => m.id === messageId);

        if (!editedText.trim() && !currentMessage?.file_url) {
            NotificationManager.warning("Message cannot be empty", "Warning", 3000);
            return;
        }

        try {
            const res = await axiosJWT.patch(
                `https://amirshox.uz/api/messages/detail/${messageId}/`,
                { content: editedText.trim() },
                {
                    headers: { Authorization: "Bearer " + currentUser.accessToken },
                }
            );

            setMessages(messages.map(msg =>
                msg.id === messageId
                    ? { ...msg, content: editedText.trim() }
                    : msg
            ));

            setEditingMessageId(null);
            setEditedText("");
            NotificationManager.success("Message updated", "Success", 2000);
        } catch (error) {
            console.error("Error updating message:", error);
            NotificationManager.error("Failed to update message", "Error", 3000);
        }
    };

    // Delete message
    const deleteMessageHandler = async (messageId) => {
        if (!window.confirm("Are you sure you want to delete this message?")) {
            return;
        }

        try {
            await axiosJWT.delete(
                `https://amirshox.uz/api/messages/detail/${messageId}/`,
                {
                    headers: { Authorization: "Bearer " + currentUser.accessToken },
                }
            );

            setMessages(messages.filter(msg => msg.id !== messageId));
            setShowMessageMenu(null);
            NotificationManager.success("Message deleted", "Success", 2000);
        } catch (error) {
            console.error("Error deleting message:", error);
            NotificationManager.error("Failed to delete message", "Error", 3000);
        }
    };

    const handleKeyPress = (e) => {
        if (e.key === "Enter" && !e.shiftKey) {
            e.preventDefault();
            handleSendMessage(e);
        }
    };

    const handleEditKeyPress = (e, messageId) => {
        if (e.key === "Enter" && !e.shiftKey) {
            e.preventDefault();
            updateMessageHandler(messageId);
        } else if (e.key === "Escape") {
            cancelEditMessage();
        }
    };

    const handleFileSelect = (e) => {
        const file = e.target.files[0];
        if (file) {
            setSelectedFile(file);

            if (file.type.startsWith('image/')) {
                const reader = new FileReader();
                reader.onloadend = () => {
                    setFilePreview(reader.result);
                };
                reader.readAsDataURL(file);
            } else {
                setFilePreview(null);
            }
        }
    };

    const handleEmojiClick = (emojiData) => {
        setMessage(prevMessage => prevMessage + emojiData.emoji);
    };

    const formatTime = (timestamp) => {
        const date = new Date(timestamp);
        return date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
    };

    const formatDateHeader = (timestamp) => {
        const date = new Date(timestamp);
        const today = new Date();
        const yesterday = new Date(today);
        yesterday.setDate(yesterday.getDate() - 1);

        if (date.toDateString() === today.toDateString()) {
            return "Today";
        } else if (date.toDateString() === yesterday.toDateString()) {
            return "Yesterday";
        } else {
            return date.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
        }
    };

    const shouldShowDateHeader = (currentMsg, prevMsg) => {
        if (!prevMsg) return true;
        const currentDate = new Date(currentMsg.created_at).toDateString();
        const prevDate = new Date(prevMsg.created_at).toDateString();
        return currentDate !== prevDate;
    };

    const renderReadStatus = (msg, isOwn) => {
        if (!isOwn) return null;
        if (!msg.is_read) return null;

        return (
            <ReadStatus>
                <FiCheck className="checkRead" />
            </ReadStatus>
        );
    };

    const renderMessageContent = (msg, isOwn) => {
        const fileUrl = msg.file_url ? `${msg.file_url}` : null;

        return (
            <>
                {fileUrl && (
                    <FileContent>
                        {msg.file_type === 'image' ? (
                            <img
                                src={fileUrl}
                                alt="attachment"
                                className="messageImage"
                                onClick={() => setFullscreenMedia({ type: 'image', url: fileUrl })}
                            />
                        ) : msg.file_type === 'video' ? (
                            <div className="videoWrapper" onClick={() => setFullscreenMedia({ type: 'video', url: fileUrl })}>
                                <video className="messageVideo" autoPlay loop>
                                    <source src={fileUrl} type="video/mp4" />
                                    Your browser does not support the video tag.
                                </video>
                                <div className="playOverlay">▶</div>
                            </div>
                        ) : (
                            <FileAttachment isOwn={isOwn}>
                                <FiFile size={24} />
                                <div className="fileInfo">
                                    <span className="fileName">{msg.file_name}</span>
                                    <a href={fileUrl} download target="_blank" rel="noopener noreferrer">
                                        <FiDownload size={16} />
                                    </a>
                                </div>
                            </FileAttachment>
                        )}
                    </FileContent>
                )}
                {editingMessageId === msg.id ? (
                    <EditMessageWrapper>
                        <input
                            type="text"
                            className="editMessageInput"
                            value={editedText}
                            onChange={(e) => setEditedText(e.target.value)}
                            onKeyDown={(e) => handleEditKeyPress(e, msg.id)}
                            placeholder="Edit message text..."
                            autoFocus
                        />
                        <div className="editMessageButtons">
                            <button
                                className="saveEditBtn"
                                onClick={() => updateMessageHandler(msg.id)}
                            >
                                Save
                            </button>
                            <button
                                className="cancelEditBtn"
                                onClick={cancelEditMessage}
                            >
                                Cancel
                            </button>
                        </div>
                    </EditMessageWrapper>
                ) : (
                    msg.content && <p>{msg.content}</p>
                )}
                {editingMessageId !== msg.id && (
                    <MessageFooter>
                        <span className="timestamp">{formatTime(msg.created_at)}</span>
                        {renderReadStatus(msg, isOwn)}
                    </MessageFooter>
                )}
            </>
        );
    };

    return (
        <ChatContainer>
            {fullscreenMedia && (
                <FullscreenOverlay onClick={() => setFullscreenMedia(null)}>
                    <button className="closeButton" onClick={() => setFullscreenMedia(null)}>×</button>
                    {fullscreenMedia.type === 'image' ? (
                        <img src={fullscreenMedia.url} alt="fullscreen" className="fullscreenImage" />
                    ) : (
                        <video controls autoPlay loop className="fullscreenVideo">
                            <source src={fullscreenMedia.url} type="video/mp4" />
                        </video>
                    )}
                </FullscreenOverlay>
            )}

            <ChatHeader>
                <div className="headerLeft">
                    <button className="backButton" onClick={() => navigate(-1)}>
                        <FiArrowLeft />
                    </button>
                    <div className="userInfo" onClick={() => navigate(`/profile/${username}`)}>
                        <img
                            src={recipientUser?.profile_picture || "https://cdn-icons-png.flaticon.com/512/149/149071.png"}
                            alt={username}
                            className="avatar"
                        />
                        <div className="userDetails">
                            <h3>{username}</h3>
                            {isTyping && <span className="typingIndicator">typing...</span>}
                        </div>
                    </div>
                </div>
                <div className="headerRight">
                    {/* 👇 FAQAT 3 NUQTA TUGMASI */}
                    <button
                        className="iconButton header-menu-button"
                        onClick={() => setShowHeaderMenu(!showHeaderMenu)}
                    >
                        <FiMoreVertical />
                    </button>

                    {/* 👇 HEADER MENYU */}
                    {showHeaderMenu && (
                        <HeaderMenu className="header-menu" ref={headerMenuRef}>
                            <button onClick={handleDeleteChat} className="delete">
                                <FiTrash2 size={16} /> Delete this chat
                            </button>
                        </HeaderMenu>
                    )}
                </div>
            </ChatHeader>

            <MessagesContainer ref={messagesContainerRef} onScroll={handleScroll}>
                {messages.length === 0 ? (
                    <EmptyState>
                        <img
                            src={recipientUser?.profile_picture || "https://cdn-icons-png.flaticon.com/512/149/149071.png"}
                            alt={username}
                            className="emptyAvatar"
                        />
                        <h2>{username}</h2>
                        <p>Start a conversation with {username}</p>
                    </EmptyState>
                ) : (
                    messages.map((msg, index) => {
                        const isOwn = msg.sender === currentUser.username;
                        const showDateHeader = shouldShowDateHeader(msg, messages[index - 1]);

                        return (
                            <React.Fragment key={msg.id || index}>
                                {showDateHeader && (
                                    <DateHeader>{formatDateHeader(msg.created_at)}</DateHeader>
                                )}
                                <MessageWrapper isOwn={isOwn}>
                                    <Message isOwn={isOwn}>
                                        {renderMessageContent(msg, isOwn)}
                                        {isOwn && editingMessageId !== msg.id && (
                                            <MessageMenuButton
                                                className="message-menu-button"
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    setShowMessageMenu(showMessageMenu === msg.id ? null : msg.id);
                                                }}
                                            >
                                                <FiMoreVertical size={14} />
                                            </MessageMenuButton>
                                        )}
                                        {showMessageMenu === msg.id && (
                                            <MessageMenu isOwn={isOwn} className="message-menu" ref={messageMenuRef}>
                                                {msg.content && (
                                                    <button onClick={() => startEditMessage(msg)}>
                                                        <FiEdit2 size={14} /> Edit
                                                    </button>
                                                )}
                                                <button onClick={() => deleteMessageHandler(msg.id)} className="delete">
                                                    <FiTrash2 size={14} /> Delete
                                                </button>
                                            </MessageMenu>
                                        )}
                                    </Message>
                                </MessageWrapper>
                            </React.Fragment>
                        );
                    })
                )}
                <div ref={messagesEndRef} />
            </MessagesContainer>

            <MessageInputContainer>
                {showEmojiPicker && (
                    <EmojiPickerWrapper ref={emojiPickerRef}>
                        <EmojiPicker onEmojiClick={handleEmojiClick} width="100%" height="350px" />
                    </EmojiPickerWrapper>
                )}
                {selectedFile && (
                    <SelectedFilePreview>
                        <div className="previewContent">
                            {filePreview ? (
                                <img src={filePreview} alt="preview" className="previewImage" />
                            ) : (
                                <div className="fileIcon">
                                    <FiFile size={40} />
                                    <span>{selectedFile.name}</span>
                                </div>
                            )}
                            <button className="removeFile" onClick={() => {
                                setSelectedFile(null);
                                setFilePreview(null);
                            }}>×</button>
                        </div>
                    </SelectedFilePreview>
                )}
                <div className="inputWrapper">
                    <button className="attachButton" onClick={() => fileInputRef.current?.click()}>
                        <FiPaperclip />
                    </button>
                    <input
                        type="file"
                        ref={fileInputRef}
                        style={{ display: 'none' }}
                        onChange={handleFileSelect}
                        accept="image/*,video/*,application/pdf,.doc,.docx,.txt"
                    />
                    <input
                        type="text"
                        placeholder={`Message ${username}...`}
                        value={message}
                        onChange={(e) => setMessage(e.target.value)}
                        onKeyPress={handleKeyPress}
                    />
                    <button
                        className="emojiButton"
                        onClick={() => setShowEmojiPicker(!showEmojiPicker)}
                    >
                        😊
                    </button>
                    <button
                        className={`sendButton ${(message.trim() || selectedFile) ? 'active' : ''}`}
                        onClick={handleSendMessage}
                        disabled={!message.trim() && !selectedFile}
                    >
                        <FiSend />
                    </button>
                </div>
            </MessageInputContainer>
        </ChatContainer>
    );
}

// Styled Components
const ChatContainer = styled.div`
    display: flex;
    flex-direction: column;
    height: 100vh;
    max-width: 935px;
    margin: 0 auto;
    background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
    border-left: 1px solid rgba(255, 255, 255, 0.1);
    border-right: 1px solid rgba(255, 255, 255, 0.1);
    position: relative;

    &::before {
        content: '';
        position: absolute;
        top: 0;
        left: 0;
        right: 0;
        bottom: 0;
        background:
                radial-gradient(circle at 20% 50%, rgba(236, 72, 153, 0.3) 0%, transparent 50%),
                radial-gradient(circle at 80% 80%, rgba(139, 92, 246, 0.3) 0%, transparent 50%),
                radial-gradient(circle at 40% 20%, rgba(59, 130, 246, 0.2) 0%, transparent 50%);
        pointer-events: none;
        z-index: 0;
    }

    > * {
        position: relative;
        z-index: 1;
    }

    @media (max-width: 735px) {
        border: none;
        max-width: 100%;
    }
`;

const ChatHeader = styled.div`
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 12px 20px;
    border-bottom: 1px solid rgba(255, 255, 255, 0.1);
    background: rgba(255, 255, 255, 0.95);
    backdrop-filter: blur(20px);
    position: sticky;
    top: 0;
    z-index: 10;
    box-shadow: 0 4px 20px rgba(0, 0, 0, 0.1);

    .headerLeft {
        display: flex;
        align-items: center;
        gap: 12px;
    }

    .backButton {
        width: 40px;
        height: 40px;
        border: none;
        background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
        cursor: pointer;
        border-radius: 50%;
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 24px;
        color: white;
        transition: all 0.3s ease;
        box-shadow: 0 4px 12px rgba(102, 126, 234, 0.4);

        &:hover {
            transform: translateY(-2px);
            box-shadow: 0 6px 16px rgba(102, 126, 234, 0.5);
        }
    }

    .userInfo {
        display: flex;
        align-items: center;
        gap: 12px;
        cursor: pointer;

        &:hover h3 {
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            -webkit-background-clip: text;
            -webkit-text-fill-color: transparent;
            background-clip: text;
        }
    }

    .avatar {
        width: 44px;
        height: 44px;
        border-radius: 50%;
        object-fit: cover;
        border: 3px solid transparent;
        background: linear-gradient(white, white) padding-box,
        linear-gradient(135deg, #667eea 0%, #764ba2 100%) border-box;
        box-shadow: 0 4px 12px rgba(102, 126, 234, 0.3);
    }

    .userDetails {
        display: flex;
        flex-direction: column;
        gap: 2px;

        h3 {
            margin: 0;
            font-size: 16px;
            font-weight: 600;
            color: #1a1a2e;
            transition: all 0.3s;
        }

        .typingIndicator {
            font-size: 12px;
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            -webkit-background-clip: text;
            -webkit-text-fill-color: transparent;
            background-clip: text;
            font-style: italic;
            font-weight: 500;
        }
    }

    .headerRight {
        display: flex;
        gap: 8px;
        position: relative; /* 👈 Menyu uchun */
    }

    .iconButton {
        width: 40px;
        height: 40px;
        border: none;
        background: rgba(102, 126, 234, 0.1);
        cursor: pointer;
        border-radius: 50%;
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 22px;
        color: #667eea;
        transition: all 0.3s;

        &:hover {
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            color: white;
            transform: translateY(-2px);
            box-shadow: 0 4px 12px rgba(102, 126, 234, 0.4);
        }
    }
`;

// 👇 YANGI: HEADER MENYU KOMPONENTI
const HeaderMenu = styled.div`
    position: absolute;
    top: 50px;
    right: 0;
    background: white;
    border: 1px solid #dbdbdb;
    border-radius: 8px;
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
    z-index: 999;
    overflow: hidden;
    min-width: 200px;

    button {
        display: flex;
        align-items: center;
        gap: 12px;
        width: 100%;
        padding: 12px 16px;
        border: none;
        background: white;
        cursor: pointer;
        font-size: 14px;
        font-weight: 500;
        color: #262626;
        transition: background 0.2s;
        text-align: left;

        &:hover {
            background: #f5f5f5;
        }

        &.delete {
            color: #ed4956;

            &:hover {
                background: #fee;
            }
        }
    }
`;

const MessagesContainer = styled.div`
    flex: 1;
    overflow-y: auto;
    padding: 20px;
    background: transparent;
    display: flex;
    flex-direction: column;

    &::-webkit-scrollbar {
        width: 8px;
    }

    &::-webkit-scrollbar-track {
        background: rgba(255, 255, 255, 0.1);
        border-radius: 10px;
    }

    &::-webkit-scrollbar-thumb {
        background: rgba(255, 255, 255, 0.3);
        border-radius: 10px;

        &:hover {
            background: rgba(255, 255, 255, 0.4);
        }
    }
`;

const EmptyState = styled.div`
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    height: 100%;
    text-align: center;

    .emptyAvatar {
        width: 100px;
        height: 100px;
        border-radius: 50%;
        object-fit: cover;
        border: 4px solid rgba(255, 255, 255, 0.3);
        margin-bottom: 20px;
        box-shadow: 0 8px 24px rgba(0, 0, 0, 0.2);
    }

    h2 {
        font-size: 24px;
        font-weight: 600;
        color: white;
        margin: 0 0 8px 0;
        text-shadow: 0 2px 8px rgba(0, 0, 0, 0.2);
    }

    p {
        font-size: 14px;
        color: rgba(255, 255, 255, 0.8);
        margin: 0;
    }
`;

const DateHeader = styled.div`
    text-align: center;
    margin: 20px 0;
    font-size: 12px;
    color: rgba(255, 255, 255, 0.9);
    font-weight: 600;
    background: rgba(255, 255, 255, 0.15);
    backdrop-filter: blur(10px);
    padding: 6px 16px;
    border-radius: 20px;
    display: inline-block;
    align-self: center;
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
`;

const MessageWrapper = styled.div`
    display: flex;
    margin-bottom: 4px;
    justify-content: ${props => props.isOwn ? 'flex-end' : 'flex-start'};
`;

const Message = styled.div`
    max-width: 60%;
    padding: 10px 14px;
    border-radius: 20px;
    position: relative;
    animation: slideIn 0.3s ease;
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
    z-index: 10;
    background: ${props => props.isOwn
            ? 'linear-gradient(135deg, #C71585 0%, #FF1493 100%);'
            : 'rgba(255, 255, 255, 0.95)'};
    color: ${props => props.isOwn ? 'white' : '#1a1a2e'};
    backdrop-filter: blur(10px);

    &:hover button {
        opacity: 1;
    }

    @keyframes slideIn {
        from {
            opacity: 0;
            transform: translateY(10px);
        }
        to {
            opacity: 1;
            transform: translateY(0);
        }
    }

    p {
        margin: 0 0 4px 0;
        font-size: 14px;
        line-height: 1.4;
        word-wrap: break-word;
        font-weight: ${props => props.isOwn ? '400' : '500'};
    }

    @media (max-width: 735px) {
        max-width: 75%;
    }
`;

const MessageFooter = styled.div`
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    margin-top: 4px;

    .timestamp {
        font-size: 11px;
        opacity: 0.7;
    }
`;

const ReadStatus = styled.div`
    display: flex;
    align-items: center;

    .checkRead {
        font-size: 14px;
        opacity: 0.8;
        color: #4fc3f7;
    }
`;

const MessageMenuButton = styled.button`
    position: absolute;
    top: 4px;
    right: 4px;
    width: 24px;
    height: 24px;
    border: none;
    background: rgba(0, 0, 0, 0.2);
    border-radius: 50%;
    display: flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    opacity: 0;
    transition: all 0.2s;
    color: white;
    z-index: 50;

    &:hover {
        background: rgba(0, 0, 0, 0.3);
        transform: scale(1.1);
    }
`;

const MessageMenu = styled.div`
    position: absolute;
    top: -45px;
    right: ${props => props.isOwn ? '0' : 'auto'};
    left: ${props => props.isOwn ? 'auto' : '0'};
    background-color: white;
    border: 1px solid #ccc;
    border-radius: 8px;
    box-shadow: 0 4px 8px rgba(0, 0, 0, 0.2);
    z-index: 999;
    overflow: hidden;

    button {
        display: flex;
        align-items: center;
        gap: 8px;
        width: 100%;
        padding: 10px 16px;
        border: none;
        background: white;
        cursor: pointer;
        font-size: 14px;
        color: #262626;
        transition: background 0.2s;

        &:hover {
            background: #f5f5f5;
        }

        &.delete {
            color: #ed4956;

            &:hover {
                background: #fee;
            }
        }
    }
`;

const EditMessageWrapper = styled.div`
    display: flex;
    flex-direction: column;
    gap: 8px;
    width: 100%;

    .editMessageInput {
        width: 100%;
        padding: 8px 12px;
        border: 2px solid rgba(255, 255, 255, 0.3);
        border-radius: 12px;
        background: rgba(255, 255, 255, 0.15);
        backdrop-filter: blur(10px);
        color: white;
        font-size: 14px;
        outline: none;
        font-weight: 500;

        &::placeholder {
            color: rgba(255, 255, 255, 0.6);
        }

        &:focus {
            border-color: rgba(255, 255, 255, 0.5);
            background: rgba(255, 255, 255, 0.2);
        }
    }

    .editMessageButtons {
        display: flex;
        gap: 6px;
        justify-content: flex-end;
    }

    .saveEditBtn, .cancelEditBtn {
        padding: 6px 16px;
        border: none;
        border-radius: 12px;
        font-size: 12px;
        font-weight: 600;
        cursor: pointer;
        transition: all 0.3s;
    }

    .saveEditBtn {
        background: white;
        color: #667eea;
        box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);

        &:hover {
            transform: translateY(-2px);
            box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
        }
    }

    .cancelEditBtn {
        background: rgba(255, 255, 255, 0.2);
        color: white;

        &:hover {
            background: rgba(255, 255, 255, 0.3);
        }
    }
`;

const FileContent = styled.div`
    margin-bottom: 8px;

    .messageImage {
        width: 100%;
        max-width: 300px;
        height: auto;
        border-radius: 12px;
        display: block;
        cursor: pointer;
        transition: opacity 0.2s;

        &:hover {
            opacity: 0.9;
        }
    }

    .videoWrapper {
        position: relative;
        cursor: pointer;
        width: 100%;
        max-width: 300px;

        &:hover .playOverlay {
            background: rgba(0, 0, 0, 0.6);
        }
    }

    .messageVideo {
        width: 100%;
        max-width: 300px;
        max-height: 400px;
        border-radius: 12px;
        display: block;
        background: #000;
        pointer-events: none;
    }

    .playOverlay {
        position: absolute;
        top: 50%;
        left: 50%;
        transform: translate(-50%, -50%);
        width: 60px;
        height: 60px;
        background: rgba(0, 0, 0, 0.5);
        border-radius: 50%;
        display: flex;
        align-items: center;
        justify-content: center;
        color: white;
        font-size: 24px;
        transition: background 0.2s;
        pointer-events: none;
    }
`;

const FullscreenOverlay = styled.div`
    position: fixed;
    top: 0;
    left: 0;
    right: 0;
    bottom: 0;
    background: rgba(0, 0, 0, 0.95);
    z-index: 9999;
    display: flex;
    align-items: center;
    justify-content: center;
    animation: fadeIn 0.2s ease;

    @keyframes fadeIn {
        from {
            opacity: 0;
        }
        to {
            opacity: 1;
        }
    }

    .closeButton {
        position: absolute;
        top: 20px;
        right: 20px;
        width: 50px;
        height: 50px;
        background: rgba(255, 255, 255, 0.2);
        border: none;
        border-radius: 50%;
        color: white;
        font-size: 36px;
        cursor: pointer;
        display: flex;
        align-items: center;
        justify-content: center;
        transition: background 0.2s;
        z-index: 10000;

        &:hover {
            background: rgba(255, 255, 255, 0.3);
        }
    }

    .fullscreenImage {
        max-width: 90vw;
        max-height: 90vh;
        object-fit: contain;
        animation: zoomIn 0.3s ease;
    }

    .fullscreenVideo {
        max-width: 90vw;
        max-height: 90vh;
        animation: zoomIn 0.3s ease;
    }

    @keyframes zoomIn {
        from {
            transform: scale(0.8);
            opacity: 0;
        }
        to {
            transform: scale(1);
            opacity: 1;
        }
    }
`;

const FileAttachment = styled.div`
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 12px;
    background: ${props => props.isOwn ? 'rgba(255,255,255,0.2)' : 'rgba(0,0,0,0.05)'};
    border-radius: 12px;

    .fileInfo {
        display: flex;
        align-items: center;
        gap: 8px;
        flex: 1;

        .fileName {
            font-size: 13px;
            font-weight: 500;
        }

        a {
            color: inherit;
            opacity: 0.8;
            transition: opacity 0.2s;

            &:hover {
                opacity: 1;
            }
        }
    }
`;

const EmojiPickerWrapper = styled.div`
    position: absolute;
    bottom: 80px;
    right: 20px;
    z-index: 100;
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
    border-radius: 8px;
    overflow: hidden;
`;

const SelectedFilePreview = styled.div`
    padding: 12px 20px;
    border-bottom: 1px solid #dbdbdb;

    .previewContent {
        position: relative;
        display: inline-block;
        max-width: 200px;

        .previewImage {
            max-width: 100%;
            max-height: 150px;
            border-radius: 12px;
            display: block;
        }

        .fileIcon {
            display: flex;
            flex-direction: column;
            align-items: center;
            gap: 8px;
            padding: 20px;
            background: #f5f5f5;
            border-radius: 12px;

            span {
                font-size: 12px;
                color: #666;
                text-align: center;
                max-width: 150px;
                overflow: hidden;
                text-overflow: ellipsis;
                white-space: nowrap;
            }
        }

        .removeFile {
            position: absolute;
            top: -8px;
            right: -8px;
            width: 28px;
            height: 28px;
            border-radius: 50%;
            background: #ff3b30;
            color: white;
            border: 2px solid white;
            font-size: 20px;
            cursor: pointer;
            display: flex;
            align-items: center;
            justify-content: center;
            box-shadow: 0 2px 8px rgba(0,0,0,0.2);

            &:hover {
                background: #d32f2f;
            }
        }
    }
`;

const MessageInputContainer = styled.div`
    border-top: 1px solid rgba(255, 255, 255, 0.1);
    background: rgba(255, 255, 255, 0.95);
    backdrop-filter: blur(20px);
    position: relative;
    box-shadow: 0 -4px 20px rgba(0, 0, 0, 0.1);

    .inputWrapper {
        display: flex;
        align-items: center;
        gap: 8px;
        background: rgba(102, 126, 234, 0.1);
        border: 2px solid transparent;
        border-radius: 24px;
        padding: 8px 16px;
        margin: 16px 20px;
        transition: all 0.3s;

        &:focus-within {
            border-color: #667eea;
            background: white;
            box-shadow: 0 4px 16px rgba(102, 126, 234, 0.2);
        }
    }

    input[type="text"] {
        flex: 1;
        min-width: 100px;
        border: none;
        background: transparent;
        font-size: 14px;
        outline: none;
        padding: 4px 8px;
        color: #1a1a2e;
        font-weight: 500;

        &::placeholder {
            color: #8e8e8e;
        }
    }

    .attachButton, .emojiButton {
        width: 32px;
        height: 32px;
        border: none;
        background: transparent;
        cursor: pointer;
        border-radius: 50%;
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 20px;
        color: #667eea;
        transition: all 0.3s;
        flex-shrink: 0;

        &:hover {
            background: rgba(102, 126, 234, 0.15);
            transform: scale(1.1);
        }
    }

    .sendButton {
        width: 36px;
        height: 36px;
        border: none;
        background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
        cursor: pointer;
        border-radius: 50%;
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 18px;
        color: white;
        transition: all 0.3s;
        opacity: 0.5;
        flex-shrink: 0;
        box-shadow: 0 4px 12px rgba(102, 126, 234, 0.3);

        &.active {
            opacity: 1;

            &:hover {
                transform: scale(1.1) rotate(15deg);
                box-shadow: 0 6px 16px rgba(102, 126, 234, 0.5);
            }
        }

        &:disabled {
            cursor: not-allowed;
            opacity: 0.3;
        }
    }
`;

export default Chat;