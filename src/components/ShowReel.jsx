import axios from "axios";
import { useContext, useEffect, useState } from "react";
import styled from "styled-components";
import { NotificationManager } from "react-notifications";
import { FiSend, FiSmile } from "react-icons/fi";
import { AuthContext } from "../contexts/AuthContext/AuthContext";
import Intercept from "../Tools/refrech";
import { AiFillHeart, AiOutlineHeart, AiOutlineComment } from "react-icons/ai";
import { format } from "timeago.js";

function copyToClipboard(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
        return navigator.clipboard.writeText(text)
            .then(() => true)
            .catch(() => false);
    }
    return false;
}

function ShowReel(props) {
    const { user, dispatch } = useContext(AuthContext);
    const [yourComment, setYourComment] = useState("");
    const [comments, setComments] = useState([]);
    const [loading, setLoading] = useState(false);
    const [editingCommentId, setEditingCommentId] = useState(null);
    const [editedText, setEditedText] = useState("");

    const reel = props.reel || props;
    const reelId = reel.id;
    const reelFile = reel.file;
    const reelContent = reel.content || "";
    const reelAuthor = reel.author;
    const reelCreatedAt = reel.created_at;
    const reelLikesCount = reel.likes_count || 0;
    const reelIsLiked = reel.is_liked || false;

    const [likes, setLikes] = useState(reelLikesCount);
    const [isLiked, setIsLiked] = useState(reelIsLiked);

    const HeartIcon = isLiked ? AiFillHeart : AiOutlineHeart;
    const axiosJWT = axios.create();
    Intercept(axiosJWT, user, dispatch);

    useEffect(() => {
        const fetchComments = async () => {
            if (!reelId) return;

            try {
                const res = await axios.get(
                    `http://localhost:8000/api/reels/${reelId}/comments/`, {
                        headers: { Authorization: "Bearer " + user?.accessToken },}
                );
                setComments(res.data.data || res.data || []);
            } catch (error) {
                console.error("Error fetching comments:", error);
            }
        };

        fetchComments();
    }, [reelId, user, dispatch]);

    useEffect(() => {
        setLikes(reelLikesCount);
        setIsLiked(reelIsLiked);
    }, [reelLikesCount, reelIsLiked]);

    const likeHandler = async () => {
        const prevIsLiked = isLiked;
        const prevLikes = likes;

        setIsLiked(!prevIsLiked);
        setLikes(prevIsLiked ? prevLikes - 1 : prevLikes + 1);

        try {
            await axiosJWT.post(`http://localhost:8000/api/reels/${reelId}/like/`, null, {
                headers: { Authorization: "Bearer " + user?.accessToken },
            });

            if (props.onLikeChange) {
                props.onLikeChange(reelId, !prevIsLiked, prevIsLiked ? prevLikes - 1 : prevLikes + 1);
            }
        } catch (error) {
            setIsLiked(prevIsLiked);
            setLikes(prevLikes);
            NotificationManager.warning("Like error. Please try again.", "Warning", 3000);
        }
    };

    const shareHandler = () => {
        const reelUrl = `${window.location.origin}/reel/${reelId}`;

        if (copyToClipboard(reelUrl)) {
            NotificationManager.success("Reel link copied!", "Success", 3000);
        } else {
            NotificationManager.warning("Failed to copy link.", "Warning", 3000);
        }
    };

    const submitHandler = async (e) => {
        e.preventDefault();

        if (!yourComment.trim()) {
            NotificationManager.warning("Please enter a comment", "Warning", 3000);
            return;
        }

        setLoading(true);
        try {
            const submitData = {
                reel: reelId,
                text: yourComment.trim()
            };

            const res = await axiosJWT.post(
                `http://localhost:8000/api/reels/${reelId}/comments/`,
                submitData,
                {
                    headers: { Authorization: "Bearer " + user.accessToken },
                }
            );

            setComments([res.data.data || res.data, ...comments]);
            setYourComment("");

            if (props.newComment) {
                props.newComment();
            }

            NotificationManager.success("Comment has been created", "Success", 3000);

        } catch (error) {
            console.error("Error creating comment:", error);
            NotificationManager.error("Failed to create comment", "Error", 3000);
        } finally {
            setLoading(false);
        }
    };

    const startEditComment = (comment) => {
        setEditingCommentId(comment.id);
        setEditedText(comment.text);
    };

    const cancelEditComment = () => {
        setEditingCommentId(null);
        setEditedText("");
    };

    const updateCommentHandler = async (commentId) => {
        if (!editedText.trim()) {
            NotificationManager.warning("Comment cannot be empty", "Warning", 3000);
            return;
        }

        try {
            await axiosJWT.patch(
                `http://localhost:8000/api/reels/${reelId}/comments/${commentId}/`,
                { text: editedText.trim() },
                {
                    headers: { Authorization: "Bearer " + user.accessToken },
                }
            );

            setComments(comments.map(comment =>
                comment.id === commentId
                    ? { ...comment, text: editedText.trim() }
                    : comment
            ));

            setEditingCommentId(null);
            setEditedText("");
            NotificationManager.success("Comment updated", "Success", 3000);

        } catch (error) {
            console.error("Error updating comment:", error);
            NotificationManager.error("Failed to update comment", "Error", 3000);
        }
    };

    const deleteCommentHandler = async (commentId) => {
        try {
            await axiosJWT.delete(
                `http://localhost:8000/api/reels/${reelId}/comments/${commentId}/`,
                {
                    headers: { Authorization: "Bearer " + user.accessToken },
                }
            );

            setComments(comments.filter(comment => comment.id !== commentId));
            NotificationManager.success("Comment deleted", "Success", 3000);

        } catch (error) {
            console.error("Error deleting comment:", error);
            NotificationManager.error("Failed to delete comment", "Error", 3000);
        }
    };

    const handleKeyPress = (e) => {
        if (e.key === "Enter" && !e.shiftKey) {
            e.preventDefault();
            submitHandler(e);
        }
    };

    const handleEditKeyPress = (e, commentId) => {
        if (e.key === "Enter" && !e.shiftKey) {
            e.preventDefault();
            updateCommentHandler(commentId);
        } else if (e.key === "Escape") {
            cancelEditComment();
        }
    };

    return (
        <ShowReelContainer>
            <div className="modalContent">
                <div className="reelVideoSection">
                    <video
                        controls
                        className="mainReelVideo"
                        preload="metadata"
                        autoPlay={true}
                        loop
                    >
                        <source src={reelFile} />
                        Your browser does not support the video tag.
                    </video>
                </div>

                <div className="commentSection">
                    <div className="reelHeader">
                        <div className="authorInfo">
                            <img
                                src={reelAuthor.profile_picture || "https://cdn-icons-png.flaticon.com/512/149/149071.png"}
                                alt={reelAuthor.username}
                                className="reelAuthorImg"
                            />
                            <span className="reelAuthorName">{reelAuthor.username}</span>
                        </div>
                    </div>

                    {reelContent && (
                        <div className="contentSection">
                            <div className="contentWrapper">
                                <img
                                    src={reelAuthor.profile_picture || "https://cdn-icons-png.flaticon.com/512/149/149071.png"}
                                    alt={reelAuthor.username}
                                    className="contentAvatar"
                                />
                                <div>
                                    <span className="contentUsername">{reelAuthor.username}</span>
                                    <p className="reelContent">{reelContent}</p>
                                </div>
                            </div>
                        </div>
                    )}

                    <div className="showComments">
                        {comments.length === 0 ? (
                            <div className="emptyComments">
                                <p>No comments yet.</p>
                                <span>Start the conversation.</span>
                            </div>
                        ) : (
                            comments.map((comment) => (
                                <div key={comment.id} className="oneComment">
                                    <img
                                        className="pictureUser"
                                        src={comment.userPicture || "https://cdn-icons-png.flaticon.com/512/149/149071.png"}
                                        alt={comment.username}
                                    />
                                    <div className="commentContent">
                                        {editingCommentId === comment.id ? (
                                            <div className="editCommentWrapper">
                                                <input
                                                    type="text"
                                                    className="editCommentInput"
                                                    value={editedText}
                                                    onChange={(e) => setEditedText(e.target.value)}
                                                    onKeyDown={(e) => handleEditKeyPress(e, comment.id)}
                                                    autoFocus
                                                />
                                                <div className="editCommentButtons">
                                                    <button
                                                        className="saveEditBtn"
                                                        onClick={() => updateCommentHandler(comment.id)}
                                                    >
                                                        Save
                                                    </button>
                                                    <button
                                                        className="cancelEditBtn"
                                                        onClick={cancelEditComment}
                                                    >
                                                        Cancel
                                                    </button>
                                                </div>
                                            </div>
                                        ) : (
                                            <>
                                                <div className="commentTextWrapper">
                                                    <span className="usernameComment">{comment.username}</span>
                                                    <span className="commentText">{comment.text}</span>
                                                </div>
                                                <div className="commentMeta">
                                                    <span className="commentTime">
                                                        {format(comment.created_at)}
                                                    </span>
                                                    {user.username === comment.username && (
                                                        <>
                                                            <button
                                                                className="editCommentBtn"
                                                                onClick={() => startEditComment(comment)}
                                                                title="Edit comment"
                                                            >
                                                                Edit
                                                            </button>
                                                            <button
                                                                className="deleteCommentBtn"
                                                                onClick={() => deleteCommentHandler(comment.id)}
                                                                title="Delete comment"
                                                            >
                                                                Delete
                                                            </button>
                                                        </>
                                                    )}
                                                </div>
                                            </>
                                        )}
                                    </div>
                                </div>
                            ))
                        )}
                    </div>

                    <div className="reelActionsAndStats">
                        <div className="reelActions">
                            <HeartIcon
                                className="actionIcon likeIcon"
                                onClick={likeHandler}
                                color={isLiked ? 'red' : 'white'}
                            />
                            <AiOutlineComment className="actionIcon commentIcon" />
                            <FiSend className="actionIcon shareIcon" onClick={shareHandler} />
                        </div>

                        <div className="reelStats">
                            <p className="likeCountText">
                                {likes} {likes === 1 ? 'like' : 'likes'}
                            </p>
                            <span className="reelTimeAgo">
                                {reelCreatedAt && format(reelCreatedAt)}
                            </span>
                        </div>
                    </div>

                    <div className="addCommentSection">
                        <div className="addCommentWrapper">
                            <button className="emojiButton">
                                <FiSmile size={24} color="#8e8e8e" />
                            </button>
                            <input
                                className="addCommentInput"
                                placeholder="Add a comment..."
                                type="text"
                                value={yourComment}
                                onChange={(e) => setYourComment(e.target.value)}
                                onKeyPress={handleKeyPress}
                                disabled={loading}
                            />
                            <button
                                className="postButton"
                                onClick={submitHandler}
                                disabled={loading || !yourComment.trim()}
                                style={{
                                    opacity: yourComment.trim() ? 1 : 0.3,
                                    cursor: yourComment.trim() ? 'pointer' : 'default'
                                }}
                            >
                                {loading ? "Posting..." : "Post"}
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        </ShowReelContainer>
    );
}

const ShowReelContainer = styled.div`
    width: 100%;
    height: 100%;
    display: flex;
    align-items: center;
    justify-content: center;
    
    .modalContent {
        display: flex;
        width: 95vw;
        max-width: 1200px;
        height: 90vh;
        max-height: 800px;
        background: black;
        border-radius: 4px;
        overflow: hidden;
        box-shadow: 0 0 20px rgba(0, 0, 0, 0.5);

        @media (max-width: 900px) {
            flex-direction: column;
            width: 100%;
            height: 100%;
            border-radius: 0;
            max-height: none;
        }
    }

    .reelVideoSection {
        flex: 2;
        background: #000;
        position: relative;
        display: flex;
        align-items: center;
        justify-content: center;

        @media (max-width: 900px) {
            flex: none;
            height: 60%;
        }
    }

    .mainReelVideo {
        width: 100%;
        height: 100%;
        object-fit: contain;
    }

    .commentSection {
        flex: 1;
        display: flex;
        flex-direction: column;
        background: white;
        min-width: 350px;

        @media (max-width: 900px) {
            flex: 1;
            min-width: auto;
        }
    }

    .reelHeader {
        padding: 14px 16px;
        border-bottom: 1px solid #efefef;
        display: flex;
        align-items: center;
        justify-content: space-between;
    }

    .authorInfo {
        display: flex;
        align-items: center;
        gap: 12px;
    }

    .reelAuthorImg {
        width: 32px;
        height: 32px;
        border-radius: 50%;
        object-fit: cover;
    }

    .reelAuthorName {
        font-size: 14px;
        font-weight: 600;
        color: #262626;
    }

    .contentSection {
        padding: 10px 16px 0 16px;
        border-bottom: 1px solid #efefef;
        padding-bottom: 12px;
    }

    .contentWrapper {
        display: flex;
        gap: 12px;
    }

    .contentAvatar {
        width: 32px;
        height: 32px;
        border-radius: 50%;
        object-fit: cover;
        flex-shrink: 0;
    }

    .contentUsername {
        font-size: 14px;
        font-weight: 600;
        color: #262626;
        margin-right: 8px;
    }

    .reelContent {
        display: inline;
        font-size: 14px;
        color: #262626;
        line-height: 1.5;
        margin: 0;
        word-wrap: break-word;
    }

    .showComments {
        flex: 1;
        overflow-y: auto;
        padding: 10px 16px;

        &::-webkit-scrollbar {
            width: 8px;
        }

        &::-webkit-scrollbar-thumb {
            background: #dbdbdb;
            border-radius: 4px;
        }
    }

    .emptyComments {
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        height: 100%;
        text-align: center;
        color: #8e8e8e;

        p {
            font-size: 16px;
            font-weight: 600;
            margin: 0 0 8px 0;
        }

        span {
            font-size: 14px;
        }
    }

    .oneComment {
        display: flex;
        gap: 12px;
        margin-bottom: 16px;
    }

    .pictureUser {
        width: 32px;
        height: 32px;
        border-radius: 50%;
        object-fit: cover;
        flex-shrink: 0;
    }

    .commentContent {
        flex: 1;
        display: flex;
        flex-direction: column;
        gap: 4px;
    }

    .commentTextWrapper {
        display: block;
    }

    .usernameComment {
        font-size: 14px;
        font-weight: 600;
        margin-right: 8px;
    }

    .commentText {
        font-size: 14px;
        font-weight: 400;
        line-height: 1.4;
        word-wrap: break-word;
    }

    .commentMeta {
        display: flex;
        gap: 12px;
        align-items: center;
    }

    .commentTime {
        font-size: 12px;
        color: #8e8e8e;
    }

    .editCommentBtn,
    .deleteCommentBtn {
        border: none;
        background: transparent;
        cursor: pointer;
        color: #8e8e8e;
        font-size: 12px;
        font-weight: 600;
        padding: 0;
        transition: color 0.2s;

        &:hover {
            color: #262626;
        }
    }

    .deleteCommentBtn:hover {
        color: #ed4956;
    }

    .editCommentWrapper {
        display: flex;
        flex-direction: column;
        gap: 8px;
        width: 100%;
    }

    .editCommentInput {
        width: 100%;
        padding: 8px 12px;
        border: 1px solid #dbdbdb;
        border-radius: 4px;
        font-size: 14px;
        outline: none;

        &:focus {
            border-color: #0095f6;
        }
    }

    .editCommentButtons {
        display: flex;
        gap: 8px;
    }

    .saveEditBtn,
    .cancelEditBtn {
        padding: 6px 12px;
        border: none;
        border-radius: 4px;
        font-size: 12px;
        font-weight: 600;
        cursor: pointer;
        transition: all 0.2s;
    }

    .saveEditBtn {
        background-color: #0095f6;
        color: white;

        &:hover {
            background-color: #1877f2;
        }
    }

    .cancelEditBtn {
        background-color: #efefef;
        color: #262626;

        &:hover {
            background-color: #dbdbdb;
        }
    }

    .reelActionsAndStats {
        display: flex;
        flex-direction: column;
        padding: 0 16px;
        border-top: 1px solid #efefef;
    }

    .reelActions {
        display: flex;
        align-items: center;
        padding: 8px 0;
    }

    .actionIcon {
        font-size: 26px;
        margin-right: 16px;
        cursor: pointer;
        color: #262626;
        transition: transform 0.1s;

        &:active {
            transform: scale(0.9);
        }
    }

    .reelStats {
        display: flex;
        flex-direction: column;
        gap: 4px;
        padding-bottom: 8px;
        padding-top: 4px;
    }

    .likeCountText {
        font-size: 14px;
        font-weight: 600;
        color: #262626;
        margin: 0;
    }

    .reelTimeAgo {
        font-size: 10px;
        color: #8e8e8e;
        text-transform: uppercase;
    }

    .addCommentSection {
        border-top: 1px solid #efefef;
        padding: 10px 16px;
    }

    .addCommentWrapper {
        display: flex;
        align-items: center;
        gap: 8px;
    }

    .emojiButton {
        border: none;
        background: transparent;
        cursor: pointer;
        padding: 0;
        display: flex;
        align-items: center;
        justify-content: center;
    }

    .addCommentInput {
        flex: 1;
        border: none;
        padding: 10px 8px;
        font-size: 14px;
        outline: none;
        background: transparent;
        color: #262626;

        &::placeholder {
            color: #8e8e8e;
            font-weight: 400;
        }
    }

    .postButton {
        border: none;
        background: transparent;
        color: #0095f6;
        font-size: 14px;
        font-weight: 600;
        cursor: pointer;
        padding: 10px 0;
        transition: opacity 0.2s;

        &:disabled {
            cursor: not-allowed;
        }
    }
`;

export default ShowReel;