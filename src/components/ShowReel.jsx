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

const DEFAULT_PROFILE_PIC = "https://cdn-icons-png.flaticon.com/512/149/149071.png";

function ShowReel(props) {
    const { user, dispatch } = useContext(AuthContext);
    const [yourComment, setYourComment] = useState("");
    const [comments, setComments] = useState([]);
    const [loading, setLoading] = useState(false);
    const [editingCommentId, setEditingCommentId] = useState(null);
    const [editedText, setEditedText] = useState("");

    // Pagination uchun state'lar
    const [currentPage, setCurrentPage] = useState(1);
    const [hasNext, setHasNext] = useState(false);

    // Propsdan reel ma'lumotlarini olish (props.reel yoki to'g'ridan-to'g'ri props)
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

    // =========================================================
    // 🔄 Sharhlarni sahifalab yuklash (GET)
    // =========================================================
    const fetchComments = async (page = 1) => {
        if (!reelId) return;
        setLoading(true);

        try {
            const res = await axiosJWT.get(
                `https://instagram-backend-e175.onrender.com/api/reels/${reelId}/comments/?page=${page}`,
                {
                    headers: { Authorization: "Bearer " + user?.accessToken }
                }
            );

            const responseData = res.data;
            const newComments = responseData.results || [];
            const pagination = responseData.pagination || {};

            if (page === 1) {
                setComments(newComments);
            } else {
                setComments(prev => [...prev, ...newComments]);
            }

            setHasNext(!!pagination.next_page);
            setCurrentPage(page);

        } catch (error) {
            console.error("Error fetching comments:", error);
        } finally {
            setLoading(false);
        }
    };
    // =========================================================

    const loadMoreComments = () => {
        if (hasNext && !loading) {
            fetchComments(currentPage + 1);
        }
    };

    useEffect(() => {
        fetchComments(1);
    }, [reelId]);

    useEffect(() => {
        setLikes(reelLikesCount);
        setIsLiked(reelIsLiked);
    }, [reelLikesCount, reelIsLiked]);

    // =========================================================
    // 👍 Like Handler (Avtomatik yangilanish qo'shildi)
    // =========================================================
    const likeHandler = async () => {
        const prevIsLiked = isLiked;
        const prevLikes = likes;

        // Optimistic Update
        setIsLiked(!prevIsLiked);
        setLikes(prevIsLiked ? prevLikes - 1 : prevLikes + 1);

        try {
            await axiosJWT.post(`https://instagram-backend-e175.onrender.com/api/reels/${reelId}/like/`, null, {
                headers: { Authorization: "Bearer " + user?.accessToken },
            });

            // ✅ ASOSIY YANGILASH: Asosiy sahifani yangilash uchun props.onReelUpdate ni chaqirish
            if (props.onReelUpdate) {
                props.onReelUpdate(reelId, !prevIsLiked, prevIsLiked ? prevLikes - 1 : prevLikes + 1);
            }

        } catch (error) {
            // Revert
            setIsLiked(prevIsLiked);
            setLikes(prevLikes);
            NotificationManager.warning("Like error. Please try again.", "Warning", 3000);
        }
    };
    // =========================================================


    const shareHandler = () => {
        const reelUrl = `${window.location.origin}/reel/${reelId}`;

        if (copyToClipboard(reelUrl)) {
            NotificationManager.success("Reel link copied!", "Success", 3000);
        } else {
            NotificationManager.warning("Failed to copy link.", "Warning", 3000);
        }
    };

    // =========================================================
    // ✍️ submitHandler (Sharh qo'shish - Avtomatik yangilanish qo'shildi)
    // =========================================================
    const submitHandler = async (e) => {
        e.preventDefault();

        if (!yourComment.trim()) {
            NotificationManager.warning("Please enter a comment", "Warning", 3000);
            return;
        }

        setLoading(true);
        try {
            const submitData = {
                text: yourComment.trim()
            };

            const res = await axiosJWT.post(
                `https://instagram-backend-e175.onrender.com/api/reels/${reelId}/comments/`,
                submitData,
                {
                    headers: { Authorization: "Bearer " + user.accessToken },
                }
            );

            const newCommentData = res.data.data;

            // Yangi sharhni ro'yxatning boshiga qo'shish
            setComments(prev => [newCommentData, ...prev]);
            setYourComment("");

            // ✅ ASOSIY YANGILASH: Sharhlar sonini 1 ga oshirish uchun chaqirish
            if (props.newComment) {
                props.newComment(reelId, 1);
            }

            NotificationManager.success("Comment has been created", "Success", 3000);

        } catch (error) {
            console.error("Error creating comment:", error);
            NotificationManager.error("Failed to create comment", "Error", 3000);
        } finally {
            setLoading(false);
        }
    };
    // =========================================================

    const startEditComment = (comment) => {
        setEditingCommentId(comment.id);
        setEditedText(comment.text);
    };

    const cancelEditComment = () => {
        setEditingCommentId(null);
        setEditedText("");
    };

    // =========================================================
    // ✏️ updateCommentHandler (Avtomatik yangilanishsiz - sharh soni o'zgarmaydi)
    // =========================================================
    const updateCommentHandler = async (commentId) => {
        if (!editedText.trim()) {
            NotificationManager.warning("Comment cannot be empty", "Warning", 3000);
            return;
        }

        try {
            await axiosJWT.patch(
                `https://instagram-backend-e175.onrender.com/api/reels/${reelId}/comments/${commentId}/`,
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
    // =========================================================

    // =========================================================
    // 🗑️ deleteCommentHandler (Sharh o'chirish - Avtomatik yangilanish qo'shildi)
    // =========================================================
    const deleteCommentHandler = async (commentId) => {
        try {
            await axiosJWT.delete(
                `https://instagram-backend-e175.onrender.com/api/reels/${reelId}/comments/${commentId}/`,
                {
                    headers: { Authorization: "Bearer " + user.accessToken },
                }
            );

            setComments(comments.filter(comment => comment.id !== commentId));

            // ✅ ASOSIY YANGILASH: Sharhlar sonini 1 ga kamaytirish uchun chaqirish
            if (props.newComment) {
                props.newComment(reelId, -1);
            }

            NotificationManager.success("Comment deleted", "Success", 3000);

        } catch (error) {
            console.error("Error deleting comment:", error);
            NotificationManager.error("Failed to delete comment", "Error", 3000);
        }
    };
    // =========================================================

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
                                src={reelAuthor.profile_picture || DEFAULT_PROFILE_PIC}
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
                                    src={reelAuthor.profile_picture || DEFAULT_PROFILE_PIC}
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
                        {!Array.isArray(comments) || comments.length === 0 ? (
                            <div className="emptyComments">
                                <p>No comments yet.</p>
                                <span>Start the conversation.</span>
                            </div>
                        ) : (
                            <>
                                {comments.map((comment) => (
                                    <div key={comment.id} className="oneComment">
                                        <img
                                            className="pictureUser"
                                            src={comment.userPicture || DEFAULT_PROFILE_PIC}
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
                                ))}

                                {/* Pagination tugmasi */}
                                {hasNext && (
                                    <LoadMoreButton onClick={loadMoreComments} disabled={loading}>
                                        {loading ? "Yuklanmoqda..." : "Yana sharh yuklash"}
                                    </LoadMoreButton>
                                )}
                            </>
                        )}
                    </div>

                    <div className="reelActionsAndStats">
                        <div className="reelActions">
                            <HeartIcon
                                className="actionIcon likeIcon"
                                onClick={likeHandler}
                                color={isLiked ? 'red' : 'black'}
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

// =========================================================
// STYLED COMPONENTS (LoadMoreButton va ShowReelContainer)
// =========================================================

const ShowReelContainer = styled.div`
    /* Tashqi fon va joylashish Modal.css dagi .backdrop ga mos */
    display: flex;
    position: fixed;
    top: 0;
    left: 0;
    width: 100%;
    height: 100%;
    background: rgba(0, 0, 0, 0.9);
    z-index: 3000; /* Modalning z-indexiga moslashtirildi */
    justify-content: center;
    align-items: center;

    .modalContent {
        display: flex;

        /* 👈 OLCHAM TUZATILDI: Modal.css dagi .modal o'lchamlariga moslashtirish */
        width: 90vw;
        max-width: 1500px;
        height: 90vh;
        max-height: 900px;

        background: white;
        border-radius: 14px; /* Modal.css ga moslandi */
        box-shadow: 0 2px 8px rgba(0, 0, 0, 0.25); /* Modal.css ga moslandi */
        overflow: hidden;

        /* Animatsiya qo'shish uchun: */
        animation: modal-content-enter 300ms ease-out forwards;
    }

    @keyframes modal-content-enter {
        from {
            opacity: 0;
            transform: scale(0.9);
        }
        to {
            opacity: 1;
            transform: scale(1);
        }
    }


    .reelVideoSection {
        flex: 3;
        background: black;
        display: flex;
        justify-content: center;
        align-items: center;
    }

    .mainReelVideo {
        width: 100%;
        height: 100%;
        object-fit: contain;
    }

    .commentSection {
        flex: 2;
        display: flex;
        flex-direction: column;
        border-left: 1px solid #dbdbdb;
    }

    .reelHeader, .reelActionsAndStats, .addCommentSection {
        padding: 16px;
        border-bottom: 1px solid #efefef;
    }

    /* ... (Qolgan barcha ichki stillar o'zgarmaydi) ... */

    .reelHeader {
        display: flex;
        align-items: center;
    }

    .authorInfo {
        display: flex;
        align-items: center;
        gap: 12px;
    }

    .reelAuthorImg {
        width: 40px;
        height: 40px;
        border-radius: 50%;
        object-fit: cover;
    }

    .reelAuthorName {
        font-weight: 600;
        color: #262626;
    }

    .contentSection {
        padding: 16px;
        border-bottom: 1px solid #efefef;
        max-height: 150px;
        overflow-y: auto;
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
        font-weight: 600;
        margin-right: 5px;
    }

    .reelContent {
        margin: 0;
        font-size: 14px;
        display: inline;
        word-wrap: break-word;
    }

    .showComments {
        flex-grow: 1;
        overflow-y: auto;
        padding: 16px;
    }

    .emptyComments {
        text-align: center;
        padding: 50px 0;
        color: #8e8e8e;
    }

    .oneComment {
        display: flex;
        gap: 12px;
        margin-bottom: 15px;
        align-items: flex-start;
    }

    .pictureUser {
        width: 32px;
        height: 32px;
        border-radius: 50%;
        object-fit: cover;
        flex-shrink: 0;
    }

    .commentContent {
        display: flex;
        flex-direction: column;
        flex-grow: 1;
    }

    .commentTextWrapper {
        font-size: 14px;
        line-height: 1.4;
    }

    .usernameComment {
        font-weight: 600;
        margin-right: 5px;
        color: #262626;
    }

    .commentText {
        word-wrap: break-word;
    }

    .commentMeta {
        display: flex;
        gap: 10px;
        margin-top: 4px;
        font-size: 12px;
        color: #8e8e8e;
    }

    .editCommentBtn, .deleteCommentBtn {
        background: none;
        border: none;
        color: #8e8e8e;
        cursor: pointer;
        padding: 0;
        font-size: 12px;
        font-weight: 600;

        &:hover {
            color: #262626;
        }
    }

    .editCommentWrapper {
        display: flex;
        flex-direction: column;
        gap: 5px;
        width: 100%;
    }

    .editCommentInput {
        padding: 8px;
        border: 1px solid #dbdbdb;
        border-radius: 8px;
        font-size: 14px;
    }

    .editCommentButtons {
        display: flex;
        gap: 5px;
        justify-content: flex-end;
    }

    .saveEditBtn, .cancelEditBtn {
        padding: 5px 10px;
        border: none;
        border-radius: 6px;
        cursor: pointer;
        font-size: 12px;
        font-weight: 600;
    }

    .saveEditBtn {
        background-color: #0095f6;
        color: white;
    }

    .cancelEditBtn {
        background-color: #efefef;
        color: #262626;
    }


    .reelActions {
        display: flex;
        gap: 16px;
    }

    .actionIcon {
        font-size: 28px;
        cursor: pointer;
        transition: transform 0.1s;
        color: #262626;

        &:hover {
            transform: scale(1.05);
        }
    }

    .reelStats {
        display: flex;
        justify-content: space-between;
        align-items: center;
        margin-top: 8px;
    }

    .likeCountText {
        font-weight: 600;
        font-size: 14px;
        margin: 0;
    }

    .reelTimeAgo {
        font-size: 12px;
        color: #8e8e8e;
    }

    .addCommentSection {
        border-top: 1px solid #efefef;
        border-bottom: none;
        margin-top: auto;
    }

    .addCommentWrapper {
        display: flex;
        align-items: center;
        gap: 10px;
    }

    .emojiButton {
        background: none;
        border: none;
        cursor: pointer;
        padding: 0;
    }

    .addCommentInput {
        flex-grow: 1;
        border: none;
        padding: 8px 0;
        font-size: 14px;
        outline: none;
    }

    .postButton {
        background: none;
        border: none;
        color: #0095f6;
        font-weight: 600;
        font-size: 14px;
        cursor: pointer;
        transition: opacity 0.2s;
    }

    /* Kichik ekranlar uchun to'liq ekran rejimi */
    @media (max-width: 655px) {
        .modalContent {
            width: 100vw;
            height: 100vh;
            max-width: 100%;
            max-height: 100%;
            border-radius: 0;
        }
    }
`;


const LoadMoreButton = styled.button`
    width: 100%;
    padding: 10px;
    margin-top: 10px;
    background-color: #f0f0f0;
    border: 1px solid #ccc;
    border-radius: 8px;
    cursor: pointer;
    font-weight: 600;
    &:hover:not(:disabled) {
        background-color: #e0e0e0;
    }
    &:disabled {
        cursor: not-allowed;
        opacity: 0.6;
    }
`;


export default ShowReel;