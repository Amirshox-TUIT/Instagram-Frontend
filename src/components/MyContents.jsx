import React, { useState, useEffect, useContext, useRef } from "react";
import styled from "styled-components";
import { useNavigate } from "react-router-dom";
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
    const [contentType, setContentType] = useState(null); // 'post' or 'reel'
    const [showContentModal, setShowContentModal] = useState(false);

    const menuRef = useRef(null);
    const axiosJWT = axios.create();
    Intercept(axiosJWT, user, dispatch);

    // ✅ Click outside to close menu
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

    // ✅ Fetch both posts and reels on mount
    useEffect(() => {
        fetchMyPosts();
        fetchMyReels();
    }, []);

    const fetchMyPosts = async () => {
        setLoading(true);
        try {
            const res = await axiosJWT.get(
                `http://localhost:8000/api/posts/u/${user?.username}/`,
                { headers: { Authorization: "Bearer " + user?.accessToken } }
            );
            setPosts(res.data.data || res.data.results || res.data || []);
        } catch (error) {
            console.error("Error fetching posts:", error);
        } finally {
            setLoading(false);
        }
    };

    const fetchMyReels = async () => {
        try {
            const res = await axiosJWT.get(
                `http://localhost:8000/api/reels/u/${user?.username}/`,
                { headers: { Authorization: "Bearer " + user?.accessToken } }
            );
            setReels(res.data.data || res.data.results || res.data || []);
        } catch (error) {
            console.error("Error fetching reels:", error);
        }
    };

    const deletePost = async (id) => {
        if (!window.confirm("Delete this post?")) return;
        try {
            await axiosJWT.delete(`http://localhost:8000/api/posts/${id}/`, {
                headers: { Authorization: "Bearer " + user?.accessToken }
            });
            NotificationManager.success("Post deleted", "Success", 2000);
            setShowMenu(null);
            fetchMyPosts();
        } catch (error) {
            NotificationManager.error("Failed to delete", "Error", 3000);
        }
    };

    const deleteReel = async (id) => {
        if (!window.confirm("Delete this reel?")) return;
        try {
            await axiosJWT.delete(`http://localhost:8000/api/reels/${id}/`, {
                headers: { Authorization: "Bearer " + user?.accessToken }
            });
            NotificationManager.success("Reel deleted", "Success", 2000);
            setShowMenu(null);
            fetchMyReels();
        } catch (error) {
            NotificationManager.error("Failed to delete", "Error", 3000);
        }
    };

    const updateContent = async (id, type) => {
        try {
            const endpoint = type === "post" ? `posts/${id}` : `reels/${id}`;
            await axiosJWT.patch(
                `http://localhost:8000/api/${endpoint}/`,
                { [type === "post" ? "caption" : "content"]: editedText.trim() },
                { headers: { Authorization: "Bearer " + user?.accessToken } }
            );
            NotificationManager.success("Updated successfully", "Success", 2000);
            setEditingContent(null);
            setEditedText("");
            type === "post" ? fetchMyPosts() : fetchMyReels();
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
        <InstagramGrid>
            {posts.map((post) => (
                <GridItem key={post.id}>
                    <MediaContainer onClick={() => handleMediaClick(post, 'post')}>
                        {isVideo(post.image) ? (
                            <video src={post.image} />
                        ) : (
                            <img src={post.image} alt="Post" />
                        )}
                        <HoverOverlay>
                            <StatItem>
                                <AiFillHeart size={20} />
                                <span>{post.likes_count || 0}</span>
                            </StatItem>
                            <StatItem>
                                <FiMessageCircle size={20} />
                                <span>{post.comments_count || 0}</span>
                            </StatItem>
                        </HoverOverlay>
                    </MediaContainer>

                    <ContentInfo>
                        {editingContent === post.id ? (
                            <EditContainer>
                                <EditInput
                                    value={editedText}
                                    onChange={(e) => setEditedText(e.target.value)}
                                    autoFocus
                                />
                                <EditActions>
                                    <SaveBtn onClick={() => updateContent(post.id, "post")}>Save</SaveBtn>
                                    <CancelBtn onClick={() => { setEditingContent(null); setEditedText(""); }}>Cancel</CancelBtn>
                                </EditActions>
                            </EditContainer>
                        ) : (
                            <>
                                <CaptionText>{post.caption || "No caption"}</CaptionText>
                                <MenuContainer ref={showMenu === post.id ? menuRef : null}>
                                    <MenuButton onClick={(e) => {
                                        e.stopPropagation();
                                        setShowMenu(showMenu === post.id ? null : post.id);
                                    }}>
                                        <FiMoreVertical size={18} />
                                    </MenuButton>

                                    {showMenu === post.id && (
                                        <DropdownMenu>
                                            <MenuItem onClick={() => {
                                                setEditingContent(post.id);
                                                setEditedText(post.caption || "");
                                                setShowMenu(null);
                                            }}>
                                                <FiEdit2 size={16} /> Edit
                                            </MenuItem>
                                            <MenuItem className="delete" onClick={() => deletePost(post.id)}>
                                                <FiTrash2 size={16} /> Delete
                                            </MenuItem>
                                        </DropdownMenu>
                                    )}
                                </MenuContainer>
                            </>
                        )}
                        <TimeStamp>{format(post.created_at)}</TimeStamp>
                    </ContentInfo>
                </GridItem>
            ))}
        </InstagramGrid>
    );

    const renderReels = () => (
        <InstagramGrid>
            {reels.map((reel) => (
                <GridItem key={reel.id}>
                    <MediaContainer onClick={() => handleMediaClick(reel, 'reel')}>
                        <video src={reel.file} />
                        <ReelBadge>
                            <FiVideo size={16} />
                        </ReelBadge>
                        <HoverOverlay>
                            <StatItem>
                                <AiFillHeart size={20} />
                                <span>{reel.likes_count || 0}</span>
                            </StatItem>
                            <StatItem>
                                <FiMessageCircle size={20} />
                                <span>{reel.comments_count || 0}</span>
                            </StatItem>
                        </HoverOverlay>
                    </MediaContainer>

                    <ContentInfo>
                        {editingContent === reel.id ? (
                            <EditContainer>
                                <EditInput
                                    value={editedText}
                                    onChange={(e) => setEditedText(e.target.value)}
                                    autoFocus
                                />
                                <EditActions>
                                    <SaveBtn onClick={() => updateContent(reel.id, "reel")}>Save</SaveBtn>
                                    <CancelBtn onClick={() => { setEditingContent(null); setEditedText(""); }}>Cancel</CancelBtn>
                                </EditActions>
                            </EditContainer>
                        ) : (
                            <>
                                <CaptionText>{reel.content || "No description"}</CaptionText>
                                <MenuContainer ref={showMenu === reel.id ? menuRef : null}>
                                    <MenuButton onClick={(e) => {
                                        e.stopPropagation();
                                        setShowMenu(showMenu === reel.id ? null : reel.id);
                                    }}>
                                        <FiMoreVertical size={18} />
                                    </MenuButton>

                                    {showMenu === reel.id && (
                                        <DropdownMenu>
                                            <MenuItem onClick={() => {
                                                setEditingContent(reel.id);
                                                setEditedText(reel.content || "");
                                                setShowMenu(null);
                                            }}>
                                                <FiEdit2 size={16} /> Edit
                                            </MenuItem>
                                            <MenuItem className="delete" onClick={() => deleteReel(reel.id)}>
                                                <FiTrash2 size={16} /> Delete
                                            </MenuItem>
                                        </DropdownMenu>
                                    )}
                                </MenuContainer>
                            </>
                        )}
                        <TimeStamp>{format(reel.created_at)}</TimeStamp>
                    </ContentInfo>
                </GridItem>
            ))}
        </InstagramGrid>
    );

    const currentData = activeTab === "posts" ? posts : reels;

    return (
        <Wrapper>
            <Topbar onChange={() => {}} />
            <Leftbar setShowAddPost={() => setShowCreateModal(true)} onChange={() => {}} />
            <Main>
                <Container>
                    <PageHeader>
                        <Title>My Content</Title>
                        <CreateButton onClick={() => setShowCreateModal(true)}>
                            <FiPlus size={20} /> Create New
                        </CreateButton>
                    </PageHeader>

                    <TabsContainer>
                        <TabButton active={activeTab === "posts"} onClick={() => setActiveTab("posts")}>
                            <FiImage size={20} />
                            <span>Posts</span>
                            <Count>{posts.length}</Count>
                        </TabButton>
                        <TabButton active={activeTab === "reels"} onClick={() => setActiveTab("reels")}>
                            <FiVideo size={20} />
                            <span>Reels</span>
                            <Count>{reels.length}</Count>
                        </TabButton>
                    </TabsContainer>

                    {loading ? (
                        <LoadingContainer>
                            <Spinner />
                            <LoadingText>Loading your content...</LoadingText>
                        </LoadingContainer>
                    ) : currentData.length === 0 ? (
                        <EmptyState>
                            {activeTab === "posts" ? <FiImage size={80} /> : <FiVideo size={80} />}
                            <EmptyTitle>No {activeTab} yet</EmptyTitle>
                            <EmptyDescription>Share your first {activeTab === "posts" ? "post" : "reel"} with the world</EmptyDescription>
                            <EmptyButton onClick={() => setShowCreateModal(true)}>
                                <FiPlus size={18} /> Create {activeTab === "posts" ? "Post" : "Reel"}
                            </EmptyButton>
                        </EmptyState>
                    ) : (
                        activeTab === "posts" ? renderPosts() : renderReels()
                    )}
                </Container>
            </Main>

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
                        <ShowPost post={selectedContent} onPostUpdate={fetchMyPosts} />
                    ) : (
                        <ShowReel reel={selectedContent} onReelUpdate={fetchMyReels} />
                    )}
                </Modal>
            )}
        </Wrapper>
    );
}

// =========================================================================
// STYLED COMPONENTS
// =========================================================================

const Wrapper = styled.div`
    display: flex;
    flex-direction: column;
    min-height: 100vh;
    background: #fafafa;
`;

const Main = styled.div`
    margin-left: 250px;
    margin-top: 50px;
    padding: 30px 20px;
    min-height: calc(100vh - 50px);
    display: flex;
    justify-content: center;

    @media (max-width: 1000px) {
        margin-left: 70px;
    }

    @media (max-width: 655px) {
        margin-left: 0;
        padding: 20px 4px;
    }
`;

const Container = styled.div`
    max-width: 935px;
    margin: 0 auto;
`;

const PageHeader = styled.div`
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 40px;

    @media (max-width: 655px) {
        margin-bottom: 24px;
    }
`;

const Title = styled.h1`
    font-size: 28px;
    font-weight: 300;
    color: #262626;
    margin: 0;

    @media (max-width: 655px) {
        font-size: 22px;
    }
`;

const CreateButton = styled.button`
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 10px 20px;
    background: #0095f6;
    color: white;
    border: none;
    border-radius: 8px;
    font-size: 14px;
    font-weight: 600;
    cursor: pointer;
    transition: all 0.2s;

    &:hover {
        background: #1877f2;
    }

    @media (max-width: 655px) {
        padding: 8px 16px;
        font-size: 13px;

        svg {
            width: 18px;
            height: 18px;
        }
    }
`;

const TabsContainer = styled.div`
    display: flex;
    gap: 0;
    border-top: 1px solid #dbdbdb;
    margin-bottom: 28px;
`;

const TabButton = styled.button`
    flex: 1;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 8px;
    padding: 16px 12px;
    background: none;
    border: none;
    border-top: 2px solid ${props => props.active ? '#262626' : 'transparent'};
    color: ${props => props.active ? '#262626' : '#8e8e8e'};
    font-size: 12px;
    font-weight: 600;
    letter-spacing: 1px;
    text-transform: uppercase;
    cursor: pointer;
    transition: all 0.2s;
    margin-top: -1px;

    span {
        @media (max-width: 480px) {
            display: none;
        }
    }

    &:hover {
        color: #262626;
        border-top-color: ${props => props.active ? '#262626' : '#dbdbdb'};
    }
`;

const Count = styled.span`
    font-weight: 600;
    font-size: 12px;
`;

const InstagramGrid = styled.div`
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 28px;

    @media (max-width: 735px) {
        gap: 3px;
    }
`;

const GridItem = styled.div`
    display: flex;
    flex-direction: column;
    background: white;
    border: 1px solid #dbdbdb;
    border-radius: 3px;
    overflow: hidden;

    @media (max-width: 735px) {
        border: none;
        border-radius: 0;
    }
`;

const MediaContainer = styled.div`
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
    right: 12px;
    background: rgba(0, 0, 0, 0.6);
    color: white;
    padding: 6px 8px;
    border-radius: 4px;
    display: flex;
    align-items: center;
    z-index: 2;
`;

const HoverOverlay = styled.div`
    position: absolute;
    top: 0;
    left: 0;
    right: 0;
    bottom: 0;
    background: rgba(0, 0, 0, 0.3);
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 30px;
    opacity: 0;
    transition: opacity 0.2s;

    ${MediaContainer}:hover & {
        opacity: 1;
    }
`;

const StatItem = styled.div`
    display: flex;
    align-items: center;
    gap: 8px;
    color: white;
    font-weight: 600;
    font-size: 16px;
`;

const ContentInfo = styled.div`
    padding: 12px;
    position: relative;
    display: flex;
    flex-direction: column;
    gap: 4px;
`;

const CaptionText = styled.p`
    font-size: 14px;
    color: #262626;
    margin: 0;
    padding-right: 30px;
    line-height: 1.4;
    word-wrap: break-word;
    overflow-wrap: break-word;
    white-space: pre-wrap;
`;

const MenuContainer = styled.div`
    position: absolute;
    top: 8px;
    right: 8px;
`;

const MenuButton = styled.button`
    background: none;
    border: none;
    cursor: pointer;
    padding: 4px;
    color: #262626;
    display: flex;
    align-items: center;
    justify-content: center;
    transition: opacity 0.2s;

    &:hover {
        opacity: 0.6;
    }
`;

const DropdownMenu = styled.div`
    position: absolute;
    top: 100%;
    right: 0;
    margin-top: 4px;
    background: white;
    border-radius: 8px;
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
    overflow: hidden;
    z-index: 1000;
    min-width: 150px;
`;

const MenuItem = styled.button`
    display: flex;
    align-items: center;
    gap: 12px;
    width: 100%;
    padding: 12px 16px;
    border: none;
    background: white;
    color: #262626;
    font-size: 14px;
    font-weight: 400;
    cursor: pointer;
    text-align: left;
    transition: background 0.2s;

    &:hover {
        background: #fafafa;
    }

    &.delete {
        color: #ed4956;

        &:hover {
            background: #ffebee;
        }
    }
`;

const EditContainer = styled.div`
    display: flex;
    flex-direction: column;
    gap: 8px;
    width: 100%;
    z-index: 300;
`;

const EditInput = styled.input`
    width: 100%;
    padding: 8px 12px;
    border: 1px solid #dbdbdb;
    border-radius: 6px;
    font-size: 14px;
    font-family: inherit;

    &:focus {
        outline: none;
        border-color: #0095f6;
    }
`;

const EditActions = styled.div`
    display: flex;
    gap: 8px;
`;

const SaveBtn = styled.button`
    flex: 1;
    padding: 6px 16px;
    border: none;
    border-radius: 6px;
    background: #0095f6;
    color: white;
    font-size: 13px;
    font-weight: 600;
    cursor: pointer;

    &:hover {
        background: #1877f2;
    }
`;

const CancelBtn = styled.button`
    flex: 1;
    padding: 6px 16px;
    border: 1px solid #dbdbdb;
    border-radius: 6px;
    background: white;
    color: #262626;
    font-size: 13px;
    font-weight: 600;
    cursor: pointer;

    &:hover {
        background: #fafafa;
    }
`;

const TimeStamp = styled.span`
    font-size: 11px;
    color: #8e8e8e;
    text-transform: uppercase;
`;

const LoadingContainer = styled.div`
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    padding: 80px 20px;
`;

const Spinner = styled.div`
    width: 40px;
    height: 40px;
    border: 3px solid #f3f3f3;
    border-top: 3px solid #0095f6;
    border-radius: 50%;
    animation: spin 0.8s linear infinite;

    @keyframes spin {
        0% { transform: rotate(0deg); }
        100% { transform: rotate(360deg); }
    }
`;

const LoadingText = styled.p`
    margin-top: 16px;
    color: #8e8e8e;
    font-size: 14px;
`;

const EmptyState = styled.div`
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    padding: 80px 20px;
    text-align: center;

    svg {
        color: #c7c7c7;
        margin-bottom: 16px;
    }
`;

const EmptyTitle = styled.h2`
    font-size: 22px;
    font-weight: 300;
    color: #262626;
    margin: 0 0 8px 0;
`;

const EmptyDescription = styled.p`
    font-size: 14px;
    color: #8e8e8e;
    margin: 0 0 24px 0;
`;

const EmptyButton = styled.button`
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 10px 20px;
    background: #0095f6;
    color: white;
    border: none;
    border-radius: 8px;
    font-size: 14px;
    font-weight: 600;
    cursor: pointer;
    transition: all 0.2s;

    &:hover {
        background: #1877f2;
    }
`;

export default MyContents;