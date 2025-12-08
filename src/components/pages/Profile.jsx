// src/components/Profile.jsx

import React, { useEffect, useContext, useState, useMemo, useCallback } from "react";
import styled from "styled-components";
import { FiGrid } from "react-icons/fi";
import { BiMoviePlay } from "react-icons/bi";
import Leftbar from "../LeftBar";
import axios from "axios";
import { useParams, useNavigate } from "react-router-dom";
import Modal from "../UI/Modal";
import ShowPost from "../ShowPost";
import ShowReel from "../ShowReel";
import EditProfile from "../EditProfile";
import Share from "../Share";
import { AuthContext } from "../../contexts/AuthContext/AuthContext";
import Intercept from "../../Tools/refrech";
// ✅ FollowListModal komponentini import qiling
import FollowListModal from "../FollowListModal";


const isVideo = (url) => {
    if (!url) return false;
    const lowerUrl = url.toLowerCase();
    return lowerUrl.endsWith(".mp4") || lowerUrl.endsWith(".mov") || lowerUrl.endsWith(".webm") || lowerUrl.endsWith(".ogg");
};

function Profile(props) {
    const { user: currentUser, dispatch } = useContext(AuthContext);
    const { username } = useParams();
    const navigate = useNavigate();

    const [posts, setPosts] = useState([]);
    const [reels, setReels] = useState([]);
    const [selectedTab, setSelectedTab] = useState('posts');

    const [followed, setFollowed] = useState(false);
    const [showEditProfile, setshowEditProfile] = useState(false);
    const [showPost, setShowPost] = useState(false);
    const [selectedContent, setSelectedContent] = useState(null);
    const [contentType, setContentType] = useState(null);
    const [showCreateModal, setShowCreateModal] = useState(false);

    // ✅ YANGI STATE'LAR
    const [showFollowers, setShowFollowers] = useState(false);
    const [showFollowings, setShowFollowings] = useState(false);

    const [profileUser, setProfileUser] = useState({
        id: null,
        username: "",
        profile_picture: "",
        bio: "",
        following: [],
        followers_count: 0,
        following_count: 0,
    });

    const axiosJWT = useMemo(() => {
        const instance = axios.create();
        Intercept(instance, currentUser, dispatch);
        return instance;
    }, [currentUser, dispatch]);

    const hideEditProfileHandler = () => {
        setshowEditProfile(false);
    };

    const showEditProfileHandler = (e) => {
        e.preventDefault();
        setshowEditProfile(true);
    };

    const hidePostHandler = () => {
        setShowPost(false);
        fetchUserPostsAndReels();
    };

    const fetchUserPostsAndReels = useCallback(async () => {
        try {
            const userRes = await axios.get(
                `https://instagram-backend-e175.onrender.com/api/users/u/${username}/`
            );
            setProfileUser(userRes.data);

            const postsRes = await axiosJWT.get(
                `https://instagram-backend-e175.onrender.com/api/posts/u/${username}/`
            );
            const postsData = postsRes.data.results || postsRes.data.data || postsRes.data || [];
            setPosts(Array.isArray(postsData) ? postsData.sort((p1, p2) => new Date(p2.created_at) - new Date(p1.created_at)) : []);

            const reelsRes = await axiosJWT.get(
                `https://instagram-backend-e175.onrender.com/api/reels/u/${username}/`
            );
            const reelsData = reelsRes.data.results || reelsRes.data.data || [];
            setReels(Array.isArray(reelsData) ? reelsData : []);

        } catch (error) {
            console.error("Error fetching data:", error);
            if (error.response && error.response.status === 404) {
                navigate("/not-found");
            }
        }
    }, [username, navigate, axiosJWT]);

    useEffect(() => {
        if (username) {
            fetchUserPostsAndReels();
        }
    }, [username, fetchUserPostsAndReels]);

    useEffect(() => {
        if (currentUser.following && profileUser.id) {
            const followings = currentUser.following || [];
            setFollowed(followings.includes(profileUser.id));
        }
    }, [currentUser, profileUser]);

    const followHandler = async () => {
        try {
            const isCurrentlyFollowing = followed;
            const endpoint = isCurrentlyFollowing
                ? `https://instagram-backend-e175.onrender.com/api/users/${profileUser.username}/unfollow/`
                : `https://instagram-backend-e175.onrender.com/api/users/${profileUser.username}/follow/`;

            setFollowed(!isCurrentlyFollowing);
            setProfileUser(prev => ({
                ...prev,
                followers_count: prev.followers_count + (isCurrentlyFollowing ? -1 : 1),
            }));

            await axiosJWT.put(
                endpoint,
                {},
                {
                    headers: { Authorization: "Bearer " + currentUser.accessToken },
                }
            );

            if (isCurrentlyFollowing) {
                dispatch({ type: "UNFOLLOW", payload: profileUser.id });
            } else {
                dispatch({ type: "FOLLOW", payload: profileUser.id });
            }

        } catch (e) {
            console.error("Error following/unfollowing:", e);
            setFollowed(prev => !prev);
            setProfileUser(prev => ({
                ...prev,
                followers_count: prev.followers_count + (followed ? 1 : -1),
            }));
        }
    };

    const handleMessage = () => {
        navigate(`/chat/${profileUser.username}/`);
    };

    const handleContentClick = (item, type) => {
        setSelectedContent(item);
        setContentType(type);
        setShowPost(true);
    };

    const handleCreateSuccess = () => {
        setShowCreateModal(false);
        fetchUserPostsAndReels();
    };

    const isOwnProfile = currentUser.username === profileUser.username;
    const currentContent = selectedTab === 'posts' ? posts : reels;

    return (
        <PageLayout>
            <Leftbar setShowAddPost={() => setShowCreateModal(true)} />

            <MainContent>
                {showEditProfile && (
                    <Modal onClose={hideEditProfileHandler}>
                        <EditProfile onClose={hideEditProfileHandler} />
                    </Modal>
                )}

                {showCreateModal && (
                    <Modal onClose={() => setShowCreateModal(false)}>
                        <Share
                            hideAddPostHandler={handleCreateSuccess}
                            onChange={handleCreateSuccess}
                        />
                    </Modal>
                )}

                {showPost && selectedContent && (
                    <Modal onClose={hidePostHandler}>
                        {contentType === 'reel' ? (
                            <ShowReel
                                reel={selectedContent}
                                onReelUpdate={fetchUserPostsAndReels}
                            />
                        ) : (
                            <ShowPost
                                post={selectedContent}
                                onPostUpdated={fetchUserPostsAndReels}
                            />
                        )}
                    </Modal>
                )}

                {/* ✅ FOLLOWERS MODALI */}
                {showFollowers && (
                    <Modal onClose={() => setShowFollowers(false)}>
                        <FollowListModal
                            listType="followers"
                            username={profileUser.username}
                            onClose={() => setShowFollowers(false)}
                            axiosJWT={axiosJWT}
                            currentUser={currentUser}
                        />
                    </Modal>
                )}

                {/* ✅ FOLLOWINGS MODALI */}
                {showFollowings && (
                    <Modal onClose={() => setShowFollowings(false)}>
                        <FollowListModal
                            listType="followings"
                            username={profileUser.username}
                            onClose={() => setShowFollowings(false)}
                            axiosJWT={axiosJWT}
                            currentUser={currentUser}
                        />
                    </Modal>
                )}

                <ProfileContainer>
                    <div className="profileHeader">
                        <div className="profilePictureWrapper">
                            <img
                                src={profileUser.profile_picture || "https://cdn-icons-png.flaticon.com/512/149/149071.png"}
                                alt={profileUser.username}
                                className="profilePicture"
                            />
                        </div>

                        <div className="profileInfo">
                            <div className="profileTopSection">
                                <h1 className="username">{profileUser.username}</h1>

                                {isOwnProfile && (
                                    <button
                                        className="editButton"
                                        onClick={showEditProfileHandler}
                                    >
                                        Edit profile
                                    </button>
                                )}
                            </div>

                            <div className="statsSection">
                                <div className="stat">
                                    <span className="statNumber">{posts.length}</span>
                                    <span className="statLabel">posts</span>
                                </div>
                                {/* ✅ FOLLOWERS CLICK HANDLER */}
                                <FollowStat
                                    onClick={() => setShowFollowers(true)}
                                    role="button"
                                    tabIndex="0"
                                >
                                    <span className="statNumber">{profileUser.followers_count || 0}</span>
                                    <span className="statLabel">followers</span>
                                </FollowStat>
                                {/* ✅ FOLLOWING CLICK HANDLER */}
                                <FollowStat
                                    onClick={() => setShowFollowings(true)}
                                    role="button"
                                    tabIndex="0"
                                >
                                    <span className="statNumber">{profileUser.following_count || 0}</span>
                                    <span className="statLabel">following</span>
                                </FollowStat>
                            </div>

                            <div className="bioSection">
                                <p className="bioText">{profileUser.bio}</p>
                            </div>

                            {!isOwnProfile && (
                                <div className="actionButtonsSection">
                                    <button
                                        className={followed ? "followButton followed" : "followButton"}
                                        onClick={followHandler}
                                    >
                                        {followed ? "Following" : "Follow"}
                                    </button>
                                    <button className="messageButton" onClick={handleMessage}>
                                        Message
                                    </button>
                                </div>
                            )}
                        </div>
                    </div>

                    <div className="tabsContainer">
                        <button
                            className={`tab ${selectedTab === 'posts' ? 'active' : ''}`}
                            onClick={() => setSelectedTab('posts')}
                        >
                            <FiGrid />
                            <span>POSTS</span>
                        </button>
                        <button
                            className={`tab ${selectedTab === 'reels' ? 'active' : ''}`}
                            onClick={() => setSelectedTab('reels')}
                        >
                            <BiMoviePlay />
                            <span>REELS</span>
                        </button>
                    </div>
                </ProfileContainer>

                <ProfilePosts>
                    <div className="postsGrid">
                        {currentContent.length > 0 ? (
                            currentContent.map((item) => (
                                <div
                                    key={item.id}
                                    className="postItem"
                                    onClick={() => handleContentClick(item, selectedTab === 'posts' ? 'post' : 'reel')}
                                >
                                    <div className="postOverlay">
                                        <div className="postStats">
                                            <span>❤️ {item.likes_count || 0}</span>
                                            <span>💬 {item.comments_count || 0}</span>
                                        </div>
                                    </div>

                                    {isVideo(item.file || item.image) ? (
                                        <video
                                            src={item.file || item.image}
                                            className="postImage"
                                            alt={`Video by ${profileUser.username}`}
                                            preload="metadata"
                                        />
                                    ) : (
                                        <img
                                            src={item.image || item.file || "http://localhost:3000/images/defaultpost.jpg"}
                                            alt={`Photo by ${profileUser.username}`}
                                            className="postImage"
                                        />
                                    )}
                                </div>
                            ))
                        ) : (
                            <div className="emptyState">
                                <div className="emptyIcon">{selectedTab === 'posts' ? '📷' : '🎬'}</div>
                                <h3>{selectedTab === 'posts' ? 'No Posts Yet' : 'No Reels Yet'}</h3>
                                {isOwnProfile ? (
                                    <p>Share your first {selectedTab === 'posts' ? 'photo or video' : 'reel'}</p>
                                ) : (
                                    <p>When {profileUser.username} shares {selectedTab === 'posts' ? 'photos or videos' : 'reels'}, they'll appear here.</p>
                                )}
                            </div>
                        )}
                    </div>
                </ProfilePosts>
            </MainContent>
        </PageLayout>
    );
}

// =========================================================================
// STYLED COMPONENTS
// =========================================================================

const PageLayout = styled.div`
    display: flex;
    flex-direction: column;
    min-height: 100vh;
`;

const MainContent = styled.div`
    padding-top: 0;
    margin-left: 70px;
    flex-grow: 1;

    @media (max-width: 655px) {
        margin-left: 0;
    }
`;

const ProfileContainer = styled.div`
    max-width: 935px;
    margin: 0 auto;
    padding: 30px 20px 0;

    @media (max-width: 735px) {
        padding: 16px;
    }

    .profileHeader {
        display: flex;
        margin-bottom: 44px;

        @media (max-width: 735px) {
            margin-bottom: 24px;
        }
    }

    .profilePictureWrapper {
        margin-right: 30px;
        flex-shrink: 0;

        @media (max-width: 735px) {
            margin-right: 20px;
        }
    }

    .profilePicture {
        width: 150px;
        height: 150px;
        border-radius: 50%;
        object-fit: cover;
        cursor: pointer;

        @media (max-width: 735px) {
            width: 77px;
            height: 77px;
        }
    }

    .profileInfo {
        flex: 1;
        min-width: 0;
    }

    .profileTopSection {
        display: flex;
        align-items: center;
        margin-bottom: 20px;
        gap: 20px;

        @media (max-width: 735px) {
            flex-wrap: wrap;
            gap: 12px;
            margin-bottom: 16px;
        }
    }

    .username {
        font-size: 20px;
        font-weight: 300;
        margin: 0;
        line-height: 1;
        color: #262626;

        @media (max-width: 735px) {
            font-size: 18px;
            width: 100%;
        }
    }

    .editButton, .followButton, .messageButton {
        padding: 7px 16px;
        font-size: 14px;
        font-weight: 600;
        border-radius: 8px;
        cursor: pointer;
        transition: all 0.2s ease;
        border: none;
        white-space: nowrap;

        @media (max-width: 735px) {
            flex: 1;
        }
    }

    .editButton {
        background: #efefef;
        color: #000;

        &:hover {
            background: #dbdbdb;
        }
    }

    .followButton {
        background: #0095f6;
        color: white;

        &:hover {
            background: #1877f2;
        }

        &.followed {
            background: #efefef;
            color: #000;

            &:hover {
                background: #dbdbdb;
            }
        }
    }

    .messageButton {
        background: #efefef;
        color: #000;

        &:hover {
            background: #dbdbdb;
        }
    }

    .statsSection {
        display: flex;
        gap: 40px;
        margin-bottom: 20px;

        @media (max-width: 735px) {
            gap: 20px;
            padding: 12px 0;
            border-top: 1px solid #dbdbdb;
            border-bottom: 1px solid #dbdbdb;
            justify-content: space-around;
        }
    }

    .stat {
        display: flex;
        gap: 5px;
        align-items: baseline;

        @media (max-width: 735px) {
            flex-direction: column;
            align-items: center;
            gap: 2px;
        }
    }

    .statNumber {
        font-size: 16px;
        font-weight: 600;
        color: #262626;
    }

    .statLabel {
        font-size: 16px;
        color: #262626;

        @media (max-width: 735px) {
            font-size: 14px;
            color: #8e8e8e;
        }
    }

    .bioSection {
        max-width: 100%;
    }

    .bioText {
        font-size: 14px;
        line-height: 1.5;
        color: #262626;
        white-space: pre-wrap;
        word-wrap: break-word;
        margin: 0;
    }

    .actionButtonsSection {
        display: flex;
        gap: 8px;
        margin-top: 16px;

        @media (max-width: 735px) {
            margin-top: 12px;
        }
    }

    .tabsContainer {
        border-top: 1px solid #dbdbdb;
        display: flex;
        justify-content: center;
        gap: 60px;
    }

    .tab {
        display: flex;
        align-items: center;
        gap: 6px;
        padding: 16px 0;
        border: none;
        background: transparent;
        cursor: pointer;
        font-size: 12px;
        font-weight: 600;
        letter-spacing: 1px;
        color: #8e8e8e;
        border-top: 1px solid transparent;
        margin-top: -1px;
        transition: all 0.2s ease;

        svg {
            font-size: 14px;
        }

        &.active {
            color: #262626;
            border-top-color: #262626;
        }

        span {
            @media (max-width: 735px) {
                display: none;
            }
        }
    }
`;

const FollowStat = styled.div.attrs({ className: 'stat' })`
    cursor: pointer;

    &:hover .statNumber, &:hover .statLabel {
        color: #0095f6; /* Hover effektini qo'shish */
    }
`;


const ProfilePosts = styled.div`
    max-width: 935px;
    margin: 0 auto;
    padding: 0 20px 20px;

    @media (max-width: 735px) {
        padding: 0;
    }

    .postsGrid {
        display: grid;
        grid-template-columns: repeat(3, 1fr);
        gap: 4px;

        @media (min-width: 736px) {
            gap: 28px;
        }
    }

    .postItem {
        position: relative;
        padding-top: 100%;
        overflow: hidden;
        background: #000;
        cursor: pointer;

        &:hover .postOverlay {
            opacity: 1;
        }
    }

    .postImage {
        position: absolute;
        top: 0;
        left: 0;
        width: 100%;
        height: 100%;
        object-fit: cover;
        display: block;
    }

    .postOverlay {
        position: absolute;
        top: 0;
        left: 0;
        right: 0;
        bottom: 0;
        background: rgba(0, 0, 0, 0.3);
        display: flex;
        align-items: center;
        justify-content: center;
        opacity: 0;
        transition: opacity 0.2s ease;
        z-index: 1;
    }

    .postStats {
        display: flex;
        gap: 30px;
        color: white;
        font-weight: 600;
        font-size: 16px;

        span {
            display: flex;
            align-items: center;
            gap: 8px;
        }
    }

    .emptyState {
        grid-column: 1 / -1;
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        padding: 60px 20px;
        text-align: center;

        .emptyIcon {
            font-size: 62px;
            margin-bottom: 16px;
        }

        h3 {
            font-size: 28px;
            font-weight: 300;
            color: #262626;
            margin: 0 0 10px 0;
        }

        p {
            font-size: 14px;
            color: #8e8e8e;
            margin: 0;
        }
    }
`;

export default Profile;