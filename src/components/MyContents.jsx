import React, { useState, useEffect, useContext, useRef } from "react";
import styled from "styled-components";
import { FiMoreVertical, FiEdit2, FiTrash2, FiImage, FiVideo, FiPlus } from "react-icons/fi";
import { AiFillHeart } from "react-icons/ai";
import { FiMessageCircle } from "react-icons/fi";
import axios from "axios";
import { AuthContext } from "../contexts/AuthContext/AuthContext";
import Intercept from "../Tools/refrech";
import { NotificationManager } from "react-notifications";
import { format } from "timeago.js";
import Topbar from "./Topbar";
import Leftbar from "./LeftBar";
import Modal from "./UI/Modal";
import ShowPost from "./ShowPost";
import ShowReel from "./ShowReel";
import Share from "./Share";

function MyContents() {
    const { user, dispatch } = useContext(AuthContext);
    const [activeTab, setActiveTab] = useState("posts");
    const [posts, setPosts] = useState([]);
    const [reels, setReels] = useState([]);
    const [loading, setLoading] = useState(true);
    const [showMenu, setShowMenu] = useState(null);
    const [editingContent, setEditingContent] = useState(null);
    const [editedText, setEditedText] = useState("");
    const [showCreateModal, setShowCreateModal] = useState(false);
    const [selectedContent, setSelectedContent] = useState(null);
    const [contentType, setContentType] = useState(null);
    const [showContentModal, setShowContentModal] = useState(false);

    const menuRef = useRef(null);
    const axiosJWT = axios.create();
    Intercept(axiosJWT, user, dispatch);

    useEffect(() => {
        const handleClickOutside = (event) => {
            if (menuRef.current && !menuRef.current.contains(event.target)) {
                setShowMenu(null);
            }
        };

        if (showMenu !== null) {
            document.addEventListener("mousedown", handleClickOutside);
        }

        return () => {
            document.removeEventListener("mousedown", handleClickOutside);
        };
    }, [showMenu]);

    useEffect(() => {
        fetchMyPosts();
        fetchMyReels();
    }, []);

    const fetchMyPosts = async () => {
        setLoading(true);
        try {
            const res = await axiosJWT.get(
                `https://instagram-backend-e175.onrender.com/api/posts/u/${user?.username}/`,
                { headers: { Authorization: "Bearer " + user?.accessToken } }
            );
            const postsData = res.data.results || res.data.data || res.data || [];
            setPosts(Array.isArray(postsData) ? postsData : []);
        } catch (error) {
            console.error("Error fetching posts:", error);
            setPosts([]);
        } finally {
            setLoading(false);
        }
    };

    const fetchMyReels = async () => {
        try {
            const res = await axiosJWT.get(
                `https://instagram-backend-e175.onrender.com/api/reels/u/${user?.username}/`,
                { headers: { Authorization: "Bearer " + user?.accessToken } }
            );
            const reelsData = res.data.results || res.data.data || res.data || [];
            setReels(Array.isArray(reelsData) ? reelsData : []);
        } catch (error) {
            console.error("Error fetching reels:", error);
            setReels([]);
        }
    };

    const deletePost = async (id) => {
        if (!window.confirm("Delete this post?")) return;
        try {
            await axiosJWT.delete(`https://instagram-backend-e175.onrender.com/api/posts/${id}/`, {
                headers: { Authorization: "Bearer " + user?.accessToken }
            });
            NotificationManager.success("Post deleted", "Success", 2000);
            setShowMenu(null);
            setPosts(prev => prev.filter(p => p.id !== id));
        } catch (error) {
            NotificationManager.error("Failed to delete", "Error", 3000);
        }
    };

    const deleteReel = async (id) => {
        if (!window.confirm("Delete this reel?")) return;
        try {
            await axiosJWT.delete(`https://instagram-backend-e175.onrender.com/api/reels/${id}/`, {
                headers: { Authorization: "Bearer " + user?.accessToken }
            });
            NotificationManager.success("Reel deleted", "Success", 2000);
            setShowMenu(null);
            setReels(prev => prev.filter(r => r.id !== id));
        } catch (error) {
            NotificationManager.error("Failed to delete", "Error", 3000);
        }
    };

    const updateContent = async (id, type) => {
        if (!editedText.trim()) {
            NotificationManager.warning("Content cannot be empty", "Warning", 2000);
            return;
        }

        try {
            const endpoint = type === "post" ? `posts/${id}` : `reels/${id}`;
            await axiosJWT.patch(
                `https://instagram-backend-e175.onrender.com/api/${endpoint}/`,
                { [type === "post" ? "caption" : "content"]: editedText.trim() },
                { headers: { Authorization: "Bearer " + user?.accessToken } }
            );

            const newText = editedText.trim();
            if (type === "post") {
                setPosts(prev => prev.map(p => p.id === id ? { ...p, caption: newText } : p));
            } else {
                setReels(prev => prev.map(r => r.id === id ? { ...r, content: newText } : r));
            }

            NotificationManager.success("Updated successfully", "Success", 2000);
            setEditingContent(null);
            setEditedText("");

        } catch (error) {
            NotificationManager.error("Failed to update", "Error", 3000);
        }
    };

    const isVideo = (url) => {
        return url && ['.mp4', '.webm', '.mov'].some(ext => url.toLowerCase().endsWith(ext));
    };

    const handleCreateSuccess = () => {
        setShowCreateModal(false);
        fetchMyPosts();
        fetchMyReels();
    };

    const handleMediaClick = (content, type) => {
        setSelectedContent(content);
        setContentType(type);
        setShowContentModal(true);
    };

    const renderPosts = () => (
        <ContentGrid>
            {posts.map((post) => (
                <GridCard key={post.id}>
                    <MenuWrapper ref={showMenu === post.id ? menuRef : null}>
                        <MenuTrigger onClick={(e) => {
                            e.stopPropagation();
                            setShowMenu(showMenu === post.id ? null : post.id);
                        }}>
                            <FiMoreVertical size={20} />
                        </MenuTrigger>

                        {showMenu === post.id && (
                            <MenuDropdown>
                                <MenuOption onClick={() => {
                                    setEditingContent(post.id);
                                    setEditedText(post.caption || "");
                                    setShowMenu(null);
                                }}>
                                    <FiEdit2 size={16} />
                                    <span>Edit</span>
                                </MenuOption>
                                <MenuOption className="danger" onClick={() => deletePost(post.id)}>
                                    <FiTrash2 size={16} />
                                    <span>Delete</span>
                                </MenuOption>
                            </MenuDropdown>
                        )}
                    </MenuWrapper>

                    <MediaWrapper onClick={() => handleMediaClick(post, 'post')}>
                        {isVideo(post.image) ? (
                            <video src={post.image} />
                        ) : (
                            <img src={post.image} alt="Post" />
                        )}
                        <HoverOverlay>
                            <StatItem>
                                <AiFillHeart size={22} />
                                <span>{post.likes_count || 0}</span>
                            </StatItem>
                            <StatItem>
                                <FiMessageCircle size={22} />
                                <span>{post.comments_count || 0}</span>
                            </StatItem>
                        </HoverOverlay>
                    </MediaWrapper>

                    <CardFooter>
                        {editingContent === post.id ? (
                            <EditWrapper>
                                <EditTextarea
                                    value={editedText}
                                    onChange={(e) => setEditedText(e.target.value)}
                                    autoFocus
                                    rows={2}
                                />
                                <EditButtons>
                                    <SaveButton onClick={() => updateContent(post.id, "post")}>
                                        Save
                                    </SaveButton>
                                    <CancelButton onClick={() => {
                                        setEditingContent(null);
                                        setEditedText("");
                                    }}>
                                        Cancel
                                    </CancelButton>
                                </EditButtons>
                            </EditWrapper>
                        ) : (
                            <CaptionText>{post.caption || "No caption"}</CaptionText>
                        )}
                        <TimeText>{format(post.created_at)}</TimeText>
                    </CardFooter>
                </GridCard>
            ))}
        </ContentGrid>
    );

    const renderReels = () => (
        <ContentGrid>
            {reels.map((reel) => (
                <GridCard key={reel.id}>
                    <MenuWrapper ref={showMenu === reel.id ? menuRef : null}>
                        <MenuTrigger onClick={(e) => {
                            e.stopPropagation();
                            setShowMenu(showMenu === reel.id ? null : reel.id);
                        }}>
                            <FiMoreVertical size={20} />
                        </MenuTrigger>

                        {showMenu === reel.id && (
                            <MenuDropdown>
                                <MenuOption onClick={() => {
                                    setEditingContent(reel.id);
                                    setEditedText(reel.content || "");
                                    setShowMenu(null);
                                }}>
                                    <FiEdit2 size={16} />
                                    <span>Edit</span>
                                </MenuOption>
                                <MenuOption className="danger" onClick={() => deleteReel(reel.id)}>
                                    <FiTrash2 size={16} />
                                    <span>Delete</span>
                                </MenuOption>
                            </MenuDropdown>
                        )}
                    </MenuWrapper>

                    <MediaWrapper onClick={() => handleMediaClick(reel, 'reel')}>
                        <video src={reel.file} />
                        <ReelBadge>
                            <FiVideo size={16} />
                        </ReelBadge>
                        <HoverOverlay>
                            <StatItem>
                                <AiFillHeart size={22} />
                                <span>{reel.likes_count || 0}</span>
                            </StatItem>
                            <StatItem>
                                <FiMessageCircle size={22} />
                                <span>{reel.comments_count || 0}</span>
                            </StatItem>
                        </HoverOverlay>
                    </MediaWrapper>

                    <CardFooter>
                        {editingContent === reel.id ? (
                            <EditWrapper>
                                <EditTextarea
                                    value={editedText}
                                    onChange={(e) => setEditedText(e.target.value)}
                                    autoFocus
                                    rows={2}
                                />
                                <EditButtons>
                                    <SaveButton onClick={() => updateContent(reel.id, "reel")}>
                                        Save
                                    </SaveButton>
                                    <CancelButton onClick={() => {
                                        setEditingContent(null);
                                        setEditedText("");
                                    }}>
                                        Cancel
                                    </CancelButton>
                                </EditButtons>
                            </EditWrapper>
                        ) : (
                            <CaptionText>{reel.content || "No description"}</CaptionText>
                        )}
                        <TimeText>{format(reel.created_at)}</TimeText>
                    </CardFooter>
                </GridCard>
            ))}
        </ContentGrid>
    );

    const currentData = activeTab === "posts" ? posts : reels;

    return (
        <PageWrapper>
            <Topbar onChange={() => {}} />
            <Leftbar setShowAddPost={() => setShowCreateModal(true)} onChange={() => {}} />

            <MainContainer>
                <ContentContainer>
                    <HeaderSection>
                        <PageTitle>My Content</PageTitle>
                        <CreateBtn onClick={() => setShowCreateModal(true)}>
                            <FiPlus size={20} />
                            <span>Create New</span>
                        </CreateBtn>
                    </HeaderSection>

                    <TabSection>
                        <TabButton
                            active={activeTab === "posts"}
                            onClick={() => setActiveTab("posts")}
                        >
                            <FiImage size={20} />
                            <span>Posts</span>
                            <TabCount>{posts.length}</TabCount>
                        </TabButton>
                        <TabButton
                            active={activeTab === "reels"}
                            onClick={() => setActiveTab("reels")}
                        >
                            <FiVideo size={20} />
                            <span>Reels</span>
                            <TabCount>{reels.length}</TabCount>
                        </TabButton>
                    </TabSection>

                    {loading ? (
                        <LoadingState>
                            <LoadingSpinner />
                            <LoadingText>Loading your content...</LoadingText>
                        </LoadingState>
                    ) : currentData.length === 0 ? (
                        <EmptyState>
                            {activeTab === "posts" ? <FiImage size={80} /> : <FiVideo size={80} />}
                            <EmptyTitle>No {activeTab} yet</EmptyTitle>
                            <EmptyDesc>
                                Share your first {activeTab === "posts" ? "post" : "reel"} with the world
                            </EmptyDesc>
                            <CreateEmptyBtn onClick={() => setShowCreateModal(true)}>
                                <FiPlus size={20} />
                                Create {activeTab === "posts" ? "Post" : "Reel"}
                            </CreateEmptyBtn>
                        </EmptyState>
                    ) : (
                        activeTab === "posts" ? renderPosts() : renderReels()
                    )}
                </ContentContainer>
            </MainContainer>

            {showCreateModal && (
                <Modal onClose={() => setShowCreateModal(false)}>
                    <Share
                        hideAddPostHandler={handleCreateSuccess}
                        onChange={handleCreateSuccess}
                    />
                </Modal>
            )}

            {showContentModal && selectedContent && (
                <Modal onClose={() => setShowContentModal(false)}>
                    {contentType === 'post' ? (
                        <ShowPost
                            post={selectedContent}
                            onPostUpdate={(postId, isLiked, likesCount) => {
                                setPosts(posts.map(p =>
                                    p.id === postId ? {...p, is_liked: isLiked, likes_count: likesCount} : p
                                ));
                            }}
                            newComment={() => {
                                setPosts(posts.map(p =>
                                    p.id === selectedContent.id ? {...p, comments_count: (p.comments_count || 0) + 1} : p
                                ));
                            }}
                        />
                    ) : (
                        <ShowReel
                            reel={selectedContent}
                            onReelUpdate={(reelId, isLiked, likesCount) => {
                                setReels(reels.map(r =>
                                    r.id === reelId ? {...r, is_liked: isLiked, likes_count: likesCount} : r
                                ));
                            }}
                            newComment={() => {
                                setReels(reels.map(r =>
                                    r.id === selectedContent.id ? {...r, comments_count: (r.comments_count || 0) + 1} : r
                                ));
                            }}
                        />
                    )}
                </Modal>
            )}
        </PageWrapper>
    );
}

// =========================================================================
// STYLED COMPONENTS
// =========================================================================

const PageWrapper = styled.div`
    min-height: 100vh;
    background: #fafafa;
`;

const MainContainer = styled.div`
    margin-left: 250px;
    margin-top: 50px;
    padding: 40px 20px;
    display: flex;
    justify-content: center;

    @media (max-width: 1000px) {
        margin-left: 70px;
    }

    @media (max-width: 655px) {
        margin-left: 0;
        padding: 24px 4px;
    }
`;

const ContentContainer = styled.div`
    max-width: 935px;
    width: 100%;
`;

const HeaderSection = styled.div`
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 48px;

    @media (max-width: 655px) {
        margin-bottom: 32px;
    }
`;

const PageTitle = styled.h1`
    font-size: 32px;
    font-weight: 300;
    color: #262626;
    margin: 0;

    @media (max-width: 655px) {
        font-size: 24px;
    }
`;

const CreateBtn = styled.button`
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 12px 24px;
    background: #0095f6;
    color: white;
    border: none;
    border-radius: 8px;
    font-size: 15px;
    font-weight: 600;
    cursor: pointer;
    transition: all 0.2s;

    &:hover {
        background: #1877f2;
        transform: translateY(-1px);
    }

    @media (max-width: 655px) {
        padding: 10px 20px;

        span {
            display: none;
        }
    }
`;

const TabSection = styled.div`
    display: flex;
    border-top: 1px solid #dbdbdb;
    margin-bottom: 32px;
`;

const TabButton = styled.button`
    flex: 1;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 10px;
    padding: 18px 12px;
    background: none;
    border: none;
    border-top: 2px solid ${props => props.active ? '#262626' : 'transparent'};
    color: ${props => props.active ? '#262626' : '#8e8e8e'};
    font-size: 13px;
    font-weight: 600;
    letter-spacing: 0.5px;
    text-transform: uppercase;
    cursor: pointer;
    margin-top: -1px;
    transition: all 0.2s;

    &:hover {
        color: #262626;
        border-top-color: ${props => props.active ? '#262626' : '#dbdbdb'};
    }

    span {
        @media (max-width: 480px) {
            display: none;
        }
    }
`;

const TabCount = styled.span`
    font-size: 13px;
    font-weight: 600;
`;

const ContentGrid = styled.div`
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 28px;

    @media (max-width: 735px) {
        gap: 4px;
    }
`;

const GridCard = styled.div`
    position: relative;
    background: white;
    border-radius: 8px;
    overflow: hidden;
    box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
    transition: all 0.3s;

    &:hover {
        box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
        transform: translateY(-2px);
    }

    @media (max-width: 735px) {
        border-radius: 0;
        box-shadow: none;

        &:hover {
            transform: none;
        }
    }
`;

const MediaWrapper = styled.div`
    position: relative;
    padding-top: 100%;
    cursor: pointer;
    overflow: hidden;
    background: #000;

    img, video {
        position: absolute;
        top: 0;
        left: 0;
        width: 100%;
        height: 100%;
        object-fit: cover;
    }
`;

const ReelBadge = styled.div`
    position: absolute;
    top: 12px;
    left: 12px;
    background: rgba(0, 0, 0, 0.7);
    color: white;
    padding: 6px 10px;
    border-radius: 6px;
    display: flex;
    align-items: center;
    z-index: 2;
    backdrop-filter: blur(4px);
    pointer-events: none;
`;

const HoverOverlay = styled.div`
    position: absolute;
    top: 0;
    left: 0;
    right: 0;
    bottom: 0;
    background: rgba(0, 0, 0, 0.4);
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 32px;
    opacity: 0;
    transition: opacity 0.3s;

    ${MediaWrapper}:hover & {
        opacity: 1;
    }
`;

const StatItem = styled.div`
    display: flex;
    align-items: center;
    gap: 8px;
    color: white;
    font-weight: 700;
    font-size: 16px;
`;

const CardFooter = styled.div`
    padding: 14px 16px;
    background: white;
    display: flex;
    flex-direction: column;
    gap: 8px;
`;

const CaptionText = styled.p`
    flex: 1;
    font-size: 14px;
    color: #262626;
    line-height: 1.5;
    margin: 0;
    word-wrap: break-word;
    overflow-wrap: break-word;
`;

const MenuWrapper = styled.div`
    position: absolute;
    top: 12px;
    right: 12px;
    z-index: 10;
`;

const MenuTrigger = styled.button`
    background: rgba(255, 255, 255, 0.9);
    border: none;
    cursor: pointer;
    padding: 6px;
    color: #262626;
    display: flex;
    align-items: center;
    justify-content: center;
    border-radius: 50%;
    transition: background 0.2s, box-shadow 0.2s;
    box-shadow: 0 2px 8px rgba(0, 0, 0, 0.15);
    backdrop-filter: blur(4px);

    &:hover {
        background: white;
        box-shadow: 0 4px 12px rgba(0, 0, 0, 0.2);
    }
`;

const MenuDropdown = styled.div`
    position: absolute;
    top: calc(100% + 8px);
    right: 0;
    background: white;
    border-radius: 10px;
    box-shadow: 0 4px 16px rgba(0, 0, 0, 0.2);
    overflow: hidden;
    z-index: 9999;
    min-width: 180px;
    animation: fadeIn 0.2s;

    @keyframes fadeIn {
        from {
            opacity: 0;
            transform: translateY(4px);
        }
        to {
            opacity: 1;
            transform: translateY(0);
        }
    }
`;

const MenuOption = styled.button`
    display: flex;
    align-items: center;
    gap: 12px;
    width: 100%;
    padding: 14px 18px;
    border: none;
    background: white;
    color: #262626;
    font-size: 14px;
    font-weight: 500;
    cursor: pointer;
    text-align: left;
    transition: all 0.2s;

    &:hover {
        background: #fafafa;
    }

    &.danger {
        color: #ed4956;

        &:hover {
            background: #fff5f5;
        }
    }

    svg {
        flex-shrink: 0;
    }
`;

const EditWrapper = styled.div`
    flex: 1;
    display: flex;
    flex-direction: column;
    gap: 10px;
`;

const EditTextarea = styled.textarea`
    width: 100%;
    padding: 10px 12px;
    border: 1.5px solid #dbdbdb;
    border-radius: 8px;
    font-size: 14px;
    font-family: inherit;
    resize: vertical;
    min-height: 60px;
    transition: border-color 0.2s;

    &:focus {
        outline: none;
        border-color: #0095f6;
    }
`;

const EditButtons = styled.div`
    display: flex;
    gap: 8px;
`;

const SaveButton = styled.button`
    flex: 1;
    padding: 8px 16px;
    border: none;
    border-radius: 6px;
    background: #0095f6;
    color: white;
    font-size: 13px;
    font-weight: 600;
    cursor: pointer;
    transition: all 0.2s;

    &:hover {
        background: #1877f2;
    }
`;

const CancelButton = styled.button`
    flex: 1;
    padding: 8px 16px;
    border: 1px solid #dbdbdb;
    border-radius: 6px;
    background: white;
    color: #262626;
    font-size: 13px;
    font-weight: 600;
    cursor: pointer;
    transition: all 0.2s;

    &:hover {
        background: #fafafa;
    }
`;

const TimeText = styled.span`
    font-size: 11px;
    color: #8e8e8e;
    text-transform: uppercase;
    letter-spacing: 0.3px;
`;

const LoadingState = styled.div`
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    padding: 100px 20px;
`;

const LoadingSpinner = styled.div`
    width: 48px;
    height: 48px;
    border: 4px solid #f3f3f3;
    border-top: 4px solid #0095f6;
    border-radius: 50%;
    animation: spin 0.8s linear infinite;

    @keyframes spin {
        0% { transform: rotate(0deg); }
        100% { transform: rotate(360deg); }
    }
`;

const LoadingText = styled.p`
    margin-top: 20px;
    color: #8e8e8e;
    font-size: 15px;
`;

const EmptyState = styled.div`
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    padding: 100px 20px;
    text-align: center;

    svg {
        color: #c7c7c7;
        margin-bottom: 20px;
    }
`;

const EmptyTitle = styled.h2`
    font-size: 24px;
    font-weight: 300;
    color: #262626;
    margin: 0 0 10px 0;
`;

const EmptyDesc = styled.p`
    font-size: 15px;
    color: #8e8e8e;
    margin: 0 0 28px 0;
`;

const CreateEmptyBtn = styled.button`
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 12px 28px;
    background: #0095f6;
    color: white;
    border: none;
    border-radius: 8px;
    font-size: 15px;
    font-weight: 600;
    cursor: pointer;
    transition: all 0.2s;

    &:hover {
        background: #1877f2;
        transform: translateY(-1px);
    }
`;

export default MyContents;