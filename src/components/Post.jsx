import { useState, useEffect, useContext } from "react";
import styled from "styled-components";
import Intercept from "../Tools/refrech";
import { FiMoreVertical, FiEdit2, FiTrash2 } from "react-icons/fi";
import { AuthContext } from "../contexts/AuthContext/AuthContext";
import { AiFillHeart, AiOutlineHeart } from "react-icons/ai";
import { FiMessageCircle, FiSend } from "react-icons/fi";
import { Link, useNavigate } from "react-router-dom";
import axios from "axios";
import Modal from "./UI/Modal";
import ShowPost from "./ShowPost";
import { NotificationManager } from "react-notifications";
import { format } from "timeago.js";
import Backdrop from "./UI/Backdrop";

function Post(props) {
    const post = props.post || {};
    const { user, dispatch } = useContext(AuthContext);
    const navigate = useNavigate();

    const [likes, setLikes] = useState(post.likes_count || 0);
    const [isLiked, setIsLiked] = useState(post.is_liked || false);
    const [commentsCount, setCommentsCount] = useState(post.comments_count || 0);
    const [showMenu, setShowMenu] = useState(false);
    const [showPost, setShowPost] = useState(false);
    const [editingCaption, setEditingCaption] = useState(false);
    const [editedCaption, setEditedCaption] = useState(post.caption || "");

    const videoFormats = ['.mp4', '.webm', '.mov', '.ogg', '.avi', '.mkv'];
    const imageFormats = ['.jpg', '.jpeg', '.png', '.gif', '.webp', '.bmp', '.tiff'];

    const imageUrl = post.image ? post.image.toLowerCase() : '';
    const isVideo = imageUrl && videoFormats.some(ext => imageUrl.endsWith(ext));
    const isImage = imageUrl && imageFormats.some(ext => imageUrl.endsWith(ext));

    const axiosJWT = axios.create();
    Intercept(axiosJWT, user, dispatch);

    useEffect(() => {
        setLikes(post.likes_count || 0);
        setIsLiked(post.is_liked || false);
        setCommentsCount(post.comments_count || 0);
        setEditedCaption(post.caption || "");
    }, [post.likes_count, post.is_liked, post.comments_count, post.caption]);

    const deleteHandler = async () => {
        if (!window.confirm("Are you sure you want to delete this post?")) {
            return;
        }

        try {
            await axiosJWT.delete(`https://instagram-backend-e175.onrender.com/api/posts/${post.id}/`, {
                headers: { Authorization: "Bearer " + user?.accessToken },
            });
            NotificationManager.success("Post deleted successfully", "Success", 2000);
            setShowMenu(false);
            if (props.onChange) {
                props.onChange(1);
            }
        } catch (error) {
            console.error("Delete error:", error);
            NotificationManager.error("Failed to delete post", "Error", 3000);
        }
    };

    const updateCaptionHandler = async () => {
        try {
            const res = await axiosJWT.patch(
                `https://instagram-backend-e175.onrender.com/api/posts/${post.id}/`,
                { caption: editedCaption.trim() },
                {
                    headers: { Authorization: "Bearer " + user?.accessToken },
                }
            );

            NotificationManager.success("Caption updated", "Success", 2000);
            setEditingCaption(false);

            if (props.onChange) {
                props.onChange(1);
            }
        } catch (error) {
            console.error("Update error:", error);
            const errorMessage = error.response?.data?.message || "Failed to update caption";
            NotificationManager.error(errorMessage, "Error", 3000);
        }
    };

    const likeHandler = async () => {
        const prevIsLiked = isLiked;
        const prevLikes = likes;

        setIsLiked(!prevIsLiked);
        setLikes(prevIsLiked ? prevLikes - 1 : prevLikes + 1);

        try {
            await axiosJWT.post(`https://instagram-backend-e175.onrender.com/api/posts/${post.id}/like/`, null, {
                headers: { Authorization: "Bearer " + user?.accessToken },
            });

            if (props.onLikeUpdate) {
                props.onLikeUpdate(post.id, !prevIsLiked, prevIsLiked ? prevLikes - 1 : prevLikes + 1);
            }
        } catch (error) {
            setIsLiked(prevIsLiked);
            setLikes(prevLikes);
            NotificationManager.warning("Like error. Please try again.", "Warning", 3000);
        }
    };

    const shareHandler = () => {
        const postUrl = `${window.location.origin}/post/${post.id}`;
        navigator.clipboard.writeText(postUrl);
        NotificationManager.success("Link copied to clipboard!", "Success", 3000);
    };

    const showMenuHandler = () => {
        setShowMenu(!showMenu);
    };

    const setCommentHandler = () => {
        setCommentsCount(commentsCount + 1);
    };

    const handleLikeChangeFromShowPost = (postId, newIsLiked, newLikesCount) => {
        if (postId === post.id) {
            setIsLiked(newIsLiked);
            setLikes(newLikesCount);

            if (props.onLikeUpdate) {
                props.onLikeUpdate(postId, newIsLiked, newLikesCount);
            }
        }
    };

    const HeartIcon = isLiked ? AiFillHeart : AiOutlineHeart;

    return (
        <>
            {showMenu && <Backdrop onClose={showMenuHandler} />}
            {showPost && (
                <Modal onClose={() => setShowPost(false)}>
                    <ShowPost
                        post={{
                            ...post,
                            likes_count: likes,
                            is_liked: isLiked,
                            comments_count: commentsCount,
                            caption: editedCaption
                        }}
                        newComment={setCommentHandler}
                        onLikeChange={handleLikeChangeFromShowPost}
                        onPostUpdate={() => {
                            if (props.onChange) {
                                props.onChange(1);
                            }
                        }}
                    />
                </Modal>
            )}
            <PostContainer>
                <div className="postHeader">
                    <Link to={`/profile/${post.author?.username}`} className="authorLink">
                        <img
                            src={post.author?.profile_picture || "https://cdn-icons-png.flaticon.com/512/149/149071.png"}
                            alt={post.author?.username}
                            className="postProfileImg"
                        />
                        <div className="headerInfo">
                            <span className="postUsername">{post.author?.username || "Unknown"}</span>
                            <span className="postTime">{format(post.created_at)}</span>
                        </div>
                    </Link>

                    {post.author?.username === user.username && (
                        <div className="postMenu">
                            <FiMoreVertical onClick={showMenuHandler} className="menuIcon" />
                            {showMenu && (
                                <div className="menuPanel">
                                    <button
                                        className="menuItem editItem"
                                        onClick={() => {
                                            setEditingCaption(true);
                                            setShowMenu(false);
                                        }}
                                    >
                                        <FiEdit2 size={16} /> Edit Caption
                                    </button>
                                    <button
                                        className="menuItem deleteItem"
                                        onClick={deleteHandler}
                                    >
                                        <FiTrash2 size={16} /> Delete Post
                                    </button>
                                </div>
                            )}
                        </div>
                    )}
                </div>

                <div className="postImgWrapper" onClick={() => !editingCaption && setShowPost(true)}>
                    {isImage && !isVideo && (
                        <img src={post.image} alt="Post" className="postImg" />
                    )}
                    {isVideo && (
                        <video controls className="postImg" autoPlay={true} loop>
                            <source src={post.image} />
                            Your browser does not support the video tag.
                        </video>
                    )}
                    {!post.image || (!isImage && !isVideo) && (
                        <img src="https://via.placeholder.com/500" alt="No content" className="postImg" />
                    )}
                </div>

                <div className="postActions">
                    <div className="leftActions">
                        <div className="actionWithCount">
                            <HeartIcon
                                onClick={likeHandler}
                                className="actionIcon"
                                color={isLiked ? "#ed4956" : "#262626"}
                            />
                            {likes > 0 && <span className="actionCount">{likes.toLocaleString()}</span>}
                        </div>
                        <div className="actionWithCount">
                            <FiMessageCircle className="actionIcon" onClick={() => setShowPost(true)} />
                            {commentsCount > 0 && <span className="actionCount">{commentsCount.toLocaleString()}</span>}
                        </div>
                        <FiSend className="actionIcon" onClick={shareHandler} />
                    </div>
                </div>

                <div className="postCaption">
                    <Link to={`/profile/${post.author?.username}`} className="captionUsername">
                        {post.author?.username}
                    </Link>
                    {editingCaption ? (
                        <div className="editCaptionWrapper">
                            <input
                                type="text"
                                value={editedCaption}
                                onChange={(e) => setEditedCaption(e.target.value)}
                                className="editCaptionInput"
                                placeholder="Write a caption..."
                                autoFocus
                                onKeyDown={(e) => {
                                    if (e.key === 'Enter') {
                                        updateCaptionHandler();
                                    } else if (e.key === 'Escape') {
                                        setEditingCaption(false);
                                        setEditedCaption(post.caption || "");
                                    }
                                }}
                            />
                            <div className="editCaptionButtons">
                                <button className="saveCaptionBtn" onClick={updateCaptionHandler}>
                                    Save
                                </button>
                                <button
                                    className="cancelCaptionBtn"
                                    onClick={() => {
                                        setEditingCaption(false);
                                        setEditedCaption(post.caption || "");
                                    }}
                                >
                                    Cancel
                                </button>
                            </div>
                        </div>
                    ) : (
                        <span className="captionText">{editedCaption}</span>
                    )}
                </div>
            </PostContainer>
        </>
    );
}

const PostContainer = styled.div`
    width: 100%;
    max-width: 470px;
    background: white;
    margin-bottom: 20px;

    @media (max-width: 735px) {
        margin-bottom: 12px;
    }

    .postHeader {
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding: 14px 4px;
    }

    .authorLink {
        display: flex;
        align-items: center;
        gap: 12px;
        text-decoration: none;
        color: #262626;
    }

    .postProfileImg {
        width: 32px;
        height: 32px;
        border-radius: 50%;
        object-fit: cover;
        border: 2px solid #dbdbdb;
    }

    .headerInfo {
        display: flex;
        align-items: center;
        gap: 8px;
    }

    .postUsername {
        font-size: 14px;
        font-weight: 600;
        color: #262626;
    }

    .postTime {
        font-size: 12px;
        color: #8e8e8e;
    }

    .postMenu {
        position: relative;
    }

    .menuIcon {
        font-size: 20px;
        cursor: pointer;
        color: #262626;
        transition: opacity 0.2s;

        &:hover {
            opacity: 0.6;
        }
    }

    .menuPanel {
        position: absolute;
        top: 25px;
        right: 0;
        background: white;
        border: 1px solid #dbdbdb;
        border-radius: 8px;
        padding: 4px 0;
        box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
        z-index: 100;
        min-width: 160px;
    }

    .menuItem {
        display: flex;
        align-items: center;
        gap: 10px;
        width: 100%;
        padding: 12px 16px;
        border: none;
        background: transparent;
        cursor: pointer;
        font-size: 14px;
        font-weight: 600;
        text-align: left;
        transition: background 0.2s;

        &:hover {
            background: #fafafa;
        }
    }

    .editItem {
        color: #262626;
    }

    .deleteItem {
        color: #ed4956;

        &:hover {
            background: #fee;
        }
    }

    .editCaptionWrapper {
        display: flex;
        flex-direction: column;
        gap: 8px;
        margin-top: 8px;
        width: 100%;
    }

    .editCaptionInput {
        width: 100%;
        padding: 10px 12px;
        border: 2px solid #dbdbdb;
        border-radius: 8px;
        font-size: 14px;
        font-family: inherit;
        outline: none;
        transition: border-color 0.2s;

        &:focus {
            border-color: #0095f6;
        }
    }

    .editCaptionButtons {
        display: flex;
        gap: 8px;
    }

    .saveCaptionBtn,
    .cancelCaptionBtn {
        padding: 8px 16px;
        border: none;
        border-radius: 6px;
        font-size: 13px;
        font-weight: 600;
        cursor: pointer;
        transition: all 0.2s;
    }

    .saveCaptionBtn {
        background-color: #0095f6;
        color: white;

        &:hover {
            background-color: #1877f2;
        }
    }

    .cancelCaptionBtn {
        background-color: #efefef;
        color: #262626;

        &:hover {
            background-color: #dbdbdb;
        }
    }

    .postImgWrapper {
        width: 100%;
        cursor: pointer;
        border: 1px solid #dbdbdb;
        border-radius: 3px;
        overflow: hidden;
        position: relative;
        padding-top: 125%;
    }

    .postImg {
        position: absolute;
        top: 0;
        left: 0;
        width: 100%;
        height: 100%;
        object-fit: cover;
        display: block;
    }

    .postActions {
        display: flex;
        justify-content: space-between;
        align-items: center;
        padding: 8px 8px;
    }

    .leftActions {
        display: flex;
        align-items: center;
        gap: 16px;
    }

    .actionWithCount {
        display: flex;
        align-items: center;
        gap: 4px;
    }

    .actionIcon {
        font-size: 24px;
        cursor: pointer;
        color: #262626;
        transition: opacity 0.1s ease;

        &:hover {
            opacity: 0.6;
        }

        &:active {
            opacity: 0.5;
            transform: scale(0.95);
        }
    }

    .actionCount {
        font-size: 14px;
        font-weight: 600;
        color: #262626;
        margin-left: 2px;
    }

    .postCaption {
        padding: 0 8px 12px 8px;
        font-size: 14px;
        line-height: 18px;
        color: #262626;
    }

    .captionUsername {
        font-weight: 600;
        color: #262626;
        text-decoration: none;
        margin-right: 6px;

        &:hover {
            opacity: 0.6;
        }
    }

    .captionText {
        color: #262626;
        word-wrap: break-word;
    }
`;

export default Post;