import React, { useState, useEffect, useContext } from "react";
import styled from "styled-components";
import { useNavigate } from "react-router-dom";
import { FiMessageCircle, FiSearch } from "react-icons/fi";
import axios from "axios";
import { AuthContext } from "../contexts/AuthContext/AuthContext";
import Intercept from "../Tools/refrech";
import { format } from "timeago.js";
import Leftbar from "./LeftBar";
import Modal from "./UI/Modal";
import Share from "./Share";

function MyChats() {
    const navigate = useNavigate();
    const { user, dispatch } = useContext(AuthContext);
    const [chats, setChats] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchQuery, setSearchQuery] = useState("");
    const [totalUnread, setTotalUnread] = useState(0);
    const [showCreateModal, setShowCreateModal] = useState(false);

    const axiosJWT = axios.create();
    Intercept(axiosJWT, user, dispatch);

    useEffect(() => {
        fetchChats();
        fetchUnreadCount();

        const interval = setInterval(() => {
            fetchChats();
            fetchUnreadCount();
        }, 1000);

        return () => clearInterval(interval);
    }, []);

    const fetchChats = async () => {
        try {
            const res = await axiosJWT.get(
                "https://instagram-backend-e175.onrender.com/api/messages/",
                {
                    headers: { Authorization: "Bearer " + user?.accessToken },
                }
            );

            setChats(res.data.data || []);
            setLoading(false);
        } catch (error) {
            console.error("Error fetching chats:", error);
            setLoading(false);
        }
    };

    const fetchUnreadCount = async () => {
        try {
            const res = await axiosJWT.get(
                "https://instagram-backend-e175.onrender.com/api/messages/unread-count/",
                {
                    headers: { Authorization: "Bearer " + user?.accessToken },
                }
            );

            setTotalUnread(res.data.data?.unread_count || 0);
        } catch (error) {
            console.error("Error fetching unread count:", error);
        }
    };

    const handleChatClick = (username) => {
        navigate(`/chat/${username}`);
    };

    const formatLastMessageTime = (timestamp) => {
        if (!timestamp) return "";
        return format(timestamp);
    };

    const filteredChats = chats.filter(chat =>
        chat.username.toLowerCase().includes(searchQuery.toLowerCase())
    );

    const handleCreateSuccess = () => {
        setShowCreateModal(false);
    };

    return (
        <MessagesLayout>
            <Leftbar setShowAddPost={() => setShowCreateModal(true)} />

            <MainContentWrapper>
                {showCreateModal && (
                    <Modal onClose={() => setShowCreateModal(false)}>
                        <Share
                            hideAddPostHandler={handleCreateSuccess}
                            onChange={handleCreateSuccess}
                        />
                    </Modal>
                )}
                <MyChatsContainer>
                    <ChatHeader>
                        <div className="headerContent">
                            <h1>Messages</h1>
                            {totalUnread > 0 && (
                                <span className="totalUnreadBadge">{totalUnread}</span>
                            )}
                        </div>
                        <div className="searchBar">
                            <FiSearch className="searchIcon" />
                            <input
                                type="text"
                                placeholder="Search messages..."
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                            />
                        </div>
                    </ChatHeader>

                    <ChatList>
                        {loading ? (
                            <EmptyState>
                                <div className="spinner"></div>
                                <p>Loading chats...</p>
                            </EmptyState>
                        ) : filteredChats.length === 0 ? (
                            <EmptyState>
                                <FiMessageCircle size={64} color="#8e8e8e" />
                                <h2>No Messages</h2>
                                <p>Start a conversation with someone</p>
                            </EmptyState>
                        ) : (
                            filteredChats.map((chat) => (
                                <ChatItem
                                    key={chat.user_id}
                                    onClick={() => handleChatClick(chat.username)}
                                    hasUnread={chat.unread_count > 0}
                                >
                                    <div className="avatarWrapper">
                                        <img
                                            src={chat.profile_picture || "https://cdn-icons-png.flaticon.com/512/149/149071.png"}
                                            alt={chat.username}
                                            className="avatar"
                                        />
                                        {chat.is_online && <div className="onlineIndicator" />}
                                    </div>

                                    <div className="chatInfo">
                                        <div className="topRow">
                                            <span className="username">{chat.username}</span>
                                            <span className="time">
                                                {formatLastMessageTime(chat.last_message_time)}
                                            </span>
                                        </div>
                                        <div className="bottomRow">
                                            <p className="lastMessage">
                                                {chat.last_message || "No messages yet"}
                                            </p>
                                            {chat.unread_count > 0 && (
                                                <span className="unreadBadge">
                                                    {chat.unread_count}
                                                </span>
                                            )}
                                        </div>
                                    </div>
                                </ChatItem>
                            ))
                        )}
                    </ChatList>
                </MyChatsContainer>
            </MainContentWrapper>
        </MessagesLayout>
    );
}

// =========================================================================
// LAYOUT STYLED COMPONENTS
// =========================================================================

const MessagesLayout = styled.div`
    display: flex;
    height: 100vh;
    padding-top: 50px; /* Topbar joyini hisobga olgan holda */
    background: white;
`;

const MainContentWrapper = styled.div`
    margin-left: 70px; 
    flex-grow: 1;
    display: flex;
    justify-content: center; 
    
    @media (max-width: 655px) {
        margin-left: 0;
    }
`;

// =========================================================================
// MYCHATS STYLED COMPONENTS
// =========================================================================

const MyChatsContainer = styled.div`
    max-width: 600px;
    width: 100%;
    margin: 0;
    height: 100%;
    background: white;
    display: flex;
    flex-direction: column;

    @media (max-width: 735px) {
        max-width: 100%;
    }
`;

const ChatHeader = styled.div`
    padding: 16px 20px;
    border-bottom: 1px solid #dbdbdb;
    background: white;
    position: sticky;
    top: 0;
    z-index: 10;

    .headerContent {
        display: flex;
        align-items: center;
        gap: 12px;
        margin-bottom: 16px;

        h1 {
            margin: 0;
            font-size: 24px;
            font-weight: 700;
            color: #262626;
        }

        .totalUnreadBadge {
            background: #ed4956;
            color: white;
            font-size: 13px;
            font-weight: 600;
            padding: 4px 10px;
            border-radius: 12px;
            min-width: 24px;
            text-align: center;
        }
    }

    .searchBar {
        display: flex;
        align-items: center;
        background: #efefef;
        border-radius: 8px;
        padding: 8px 12px;
        gap: 8px;

        .searchIcon {
            font-size: 18px;
            color: #8e8e8e;
        }

        input {
            flex: 1;
            border: none;
            background: transparent;
            font-size: 14px;
            outline: none;
            color: #262626;

            &::placeholder {
                color: #8e8e8e;
            }
        }
    }
`;

const ChatList = styled.div`
    flex: 1;
    overflow-y: auto;

    &::-webkit-scrollbar {
        width: 8px;
    }

    &::-webkit-scrollbar-track {
        background: #fafafa;
    }

    &::-webkit-scrollbar-thumb {
        background: #dbdbdb;
        border-radius: 4px;

        &:hover {
            background: #c7c7c7;
        }
    }
`;

const EmptyState = styled.div`
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    height: 100%;
    padding: 40px 20px;
    text-align: center;

    .spinner {
        width: 48px;
        height: 48px;
        border: 4px solid #f3f3f3;
        border-top: 4px solid #0095f6;
        border-radius: 50%;
        animation: spin 1s linear infinite;
    }

    @keyframes spin {
        0% { transform: rotate(0deg); }
        100% { transform: rotate(360deg); }
    }

    h2 {
        margin: 16px 0 8px 0;
        font-size: 22px;
        font-weight: 700;
        color: #262626;
    }

    p {
        margin: 0;
        font-size: 14px;
        color: #8e8e8e;
    }
`;

const ChatItem = styled.div`
    display: flex;
    align-items: center;
    padding: 12px 20px;
    gap: 12px;
    cursor: pointer;
    transition: background 0.2s;
    border-bottom: 1px solid #efefef;
    background: ${props => props.hasUnread ? 'rgba(0, 149, 246, 0.05)' : 'white'};

    &:hover {
        background: #fafafa;
    }

    &:active {
        background: #f0f0f0;
    }

    .avatarWrapper {
        position: relative;
        flex-shrink: 0;

        .avatar {
            width: 56px;
            height: 56px;
            border-radius: 50%;
            object-fit: cover;
            border: 2px solid ${props => props.hasUnread ? '#0095f6' : '#dbdbdb'};
        }

        .onlineIndicator {
            position: absolute;
            bottom: 2px;
            right: 2px;
            width: 14px;
            height: 14px;
            background: #44b700;
            border: 2px solid white;
            border-radius: 50%;
        }
    }

    .chatInfo {
        flex: 1;
        min-width: 0;
        display: flex;
        flex-direction: column;
        gap: 4px;

        .topRow {
            display: flex;
            justify-content: space-between;
            align-items: center;

            .username {
                font-size: 15px;
                font-weight: ${props => props.hasUnread ? '600' : '400'};
                color: #262626;
            }

            .time {
                font-size: 12px;
                color: ${props => props.hasUnread ? '#0095f6' : '#8e8e8e'};
                font-weight: ${props => props.hasUnread ? '600' : '400'};
                flex-shrink: 0;
                margin-left: 8px;
            }
        }

        .bottomRow {
            display: flex;
            justify-content: space-between;
            align-items: center;

            .lastMessage {
                margin: 0;
                font-size: 14px;
                color: ${props => props.hasUnread ? '#262626' : '#8e8e8e'};
                font-weight: ${props => props.hasUnread ? '500' : '400'};
                white-space: nowrap;
                overflow: hidden;
                text-overflow: ellipsis;
                flex: 1;
            }

            .unreadBadge {
                background: #0095f6;
                color: white;
                font-size: 12px;
                font-weight: 600;
                padding: 3px 8px;
                border-radius: 12px;
                min-width: 20px;
                text-align: center;
                flex-shrink: 0;
                margin-left: 8px;
            }
        }
    }
`;

export default MyChats;