import React, { useState, useEffect, useRef, useContext } from "react";
import styled from "styled-components";
import { useNavigate } from "react-router-dom";
import { AiFillHeart, AiOutlineHeart } from "react-icons/ai";
import { FiMessageCircle, FiSend } from "react-icons/fi";
import axios from "axios";
import { AuthContext } from "../contexts/AuthContext/AuthContext";
import Intercept from "../Tools/refrech";
import { NotificationManager } from "react-notifications";
import { format } from "timeago.js";
import Leftbar from "./LeftBar";

function Reels() {
    const navigate = useNavigate();
    const { user, dispatch } = useContext(AuthContext);
    const [reels, setReels] = useState([]);
    const [loading, setLoading] = useState(true);
    const [currentIndex, setCurrentIndex] = useState(0);
    const containerRef = useRef(null);
    const videoRefs = useRef([]);

    const axiosJWT = axios.create();
    Intercept(axiosJWT, user, dispatch);

    useEffect(() => {
        fetchReels();
    }, []);

    useEffect(() => {
        // Auto-play current video
        videoRefs.current.forEach((video, index) => {
            if (video) {
                if (index === currentIndex) {
                    video.play();
                } else {
                    video.pause();
                }
            }
        });
    }, [currentIndex]);

    const fetchReels = async () => {
        try {
            const res = await axiosJWT.get(
                "http://localhost:8000/api/reels/",
                {
                    headers: { Authorization: "Bearer " + user?.accessToken },
                }
            );

            const reelsData = res.data.results || res.data.data || res.data || [];
            setReels(reelsData);
            setLoading(false);
        } catch (error) {
            console.error("Error fetching reels:", error);
            setLoading(false);
        }
    };

    const likeHandler = async (reelId, index) => {
        const reel = reels[index];
        const prevIsLiked = reel.is_liked;
        const prevLikes = reel.likes_count;

        // Optimistic update
        const updatedReels = [...reels];
        updatedReels[index] = {
            ...reel,
            is_liked: !prevIsLiked,
            likes_count: prevIsLiked ? prevLikes - 1 : prevLikes + 1
        };
        setReels(updatedReels);

        try {
            await axiosJWT.post(
                `http://localhost:8000/api/reels/${reelId}/like/`,
                null,
                {
                    headers: { Authorization: "Bearer " + user?.accessToken },
                }
            );
        } catch (error) {
            // Revert on error
            const revertedReels = [...reels];
            revertedReels[index] = reel;
            setReels(revertedReels);
            NotificationManager.error("Failed to like reel", "Error", 3000);
        }
    };

    const handleScroll = (e) => {
        const container = e.target;
        // Scroll pozitsiyasiga qarab hozirgi videoni aniqlash
        const scrollPosition = container.scrollTop;
        const viewportHeight = container.clientHeight;

        // Har bir ReelItem balandligi (100vh ga yaqin) + vertikal margin hisobga olindi
        const itemFullHeight = viewportHeight; // ReelItem balandligi 100% dan keladi

        // Hozirgi indeksni aniqlash
        // 40px - bu ReelItem ichidagi tepa va pastki padding (20px + 20px)
        const newIndex = Math.round(scrollPosition / itemFullHeight);

        if (newIndex !== currentIndex && newIndex < reels.length) {
            setCurrentIndex(newIndex);
        }
    };

    const shareHandler = (reelId) => {
        const reelUrl = `${window.location.origin}/reel/${reelId}`;
        navigator.clipboard.writeText(reelUrl);
        NotificationManager.success("Link copied to clipboard!", "Success", 2000);
    };

    // Leftbar uchun dummy funksiyalar
    const dummyOnChange = () => {};
    const dummySetShowAddPost = () => {};

    if (loading) {
        return (
            <PageWrapper>
                <Leftbar setShowAddPost={dummySetShowAddPost} onChange={dummyOnChange} />
                <MainContent>
                    <LoadingSpinner>
                        <div className="spinner"></div>
                        <p>Loading reels...</p>
                    </LoadingSpinner>
                </MainContent>
            </PageWrapper>
        );
    }

    return (
        <PageWrapper>
            <Leftbar setShowAddPost={dummySetShowAddPost} onChange={dummyOnChange} />

            <MainContent>
                <ReelsContainer ref={containerRef} onScroll={handleScroll}>
                    {reels.length === 0 ? (
                        <EmptyState>
                            <h2>No Reels Yet</h2>
                            <p>Start creating your first reel!</p>
                        </EmptyState>
                    ) : (
                        reels.map((reel, index) => (
                            // ✅ Har bir video uchun to'liq viewport balandligini oladigan alohida konteyner
                            <ReelItem key={reel.id}>
                                <ReelAndActionWrapper>
                                    <ReelContentBox>
                                        <VideoWrapper>
                                            <video
                                                ref={(el) => (videoRefs.current[index] = el)}
                                                src={reel.file}
                                                loop
                                                muted
                                                autoPlay
                                                playsInline
                                                onClick={(e) => {
                                                    if (e.target.paused) {
                                                        e.target.play();
                                                    } else {
                                                        e.target.pause();
                                                    }
                                                }}
                                            />
                                        </VideoWrapper>

                                        <ReelOverlay>
                                            <ContentWrapperInReel>
                                                <UserInfoBottom onClick={() => navigate(`/profile/${reel.author?.username}`)}>
                                                    <img
                                                        src={reel.author?.profile_picture || "https://cdn-icons-png.flaticon.com/512/149/149071.png"}
                                                        alt={reel.author?.username}
                                                    />
                                                    <span>{reel.author?.username}</span>
                                                </UserInfoBottom>

                                                <ContentSection>
                                                    <p className="content">{reel.content}</p>
                                                    <span className="time">{format(reel.created_at)}</span>
                                                </ContentSection>
                                            </ContentWrapperInReel>
                                        </ReelOverlay>
                                    </ReelContentBox>

                                    {/* O'ng tomon vertikal tugmalar: Video doirasidan tashqarida */}
                                    <ActionsSectionVertical>
                                        <ActionButton onClick={() => likeHandler(reel.id, index)}>
                                            {reel.is_liked ? (<AiFillHeart size={32} color="#ff4458" />) : (<AiOutlineHeart size={32} />)}
                                            <span>{reel.likes_count}</span>
                                        </ActionButton>

                                        <ActionButton>
                                            <FiMessageCircle size={28} />
                                            <span>{reel.comments_count}</span>
                                        </ActionButton>

                                        <ActionButton onClick={() => shareHandler(reel.id)}>
                                            <FiSend size={28} />
                                        </ActionButton>
                                    </ActionsSectionVertical>
                                </ReelAndActionWrapper>
                            </ReelItem>
                        ))
                    )}
                </ReelsContainer>
            </MainContent>
        </PageWrapper>
    );
}

// =================================================================================
// YANGILANGAN STYLED COMPONENTS
// =================================================================================

const PageWrapper = styled.div`
    display: flex;
    flex-direction: column;
    height: 100vh;
    background: #fff;
`;

const MainContent = styled.div`
    margin-left: 70px;
    margin-top: 0;
    height: 100vh;
    display: flex;
    justify-content: center;
    align-items: center;

    @media (max-width: 1000px) {
        margin-left: 70px;
    }

    @media (max-width: 655px) {
        margin-left: 0;
    }
`;

const ReelsContainer = styled.div`
    height: 100vh; /* ✅ To'liq viewport balandligi */
    width: 100%;
    overflow-y: scroll;
    scroll-snap-type: y mandatory; /* Scrollni keyingi elementga mahkamlaydi */
    -webkit-overflow-scrolling: touch;
    padding: 0;
    background-color: white; /* Har bir video orasidagi fonni ta'minlaydi */

    &::-webkit-scrollbar {
        display: none;
    }
`;

const ReelItem = styled.div`
    /* ✅ To'liq viewport balandligi, shunda har bir video bitta ekranni egallaydi */
    height: 100vh;
    scroll-snap-align: start; /* Scrollni aniq boshlang'ich nuqtaga to'xtatadi */
    position: relative;
    display: flex;
    align-items: center;
    justify-content: center;

    /* Har bir videoning yuqori va pastida oq joy hosil qilish uchun margin */
    /* Biz ReelAndActionWrapper'ni ReelsContainer ichida markazga joylashtirish orqali
       tepa va pastda oq joyni ta'minlaymiz, faqat ReelsContainer fonini oq qilamiz. */
`;

const ReelAndActionWrapper = styled.div`
    /* ✅ Video o'zining maksimal vertikal o'lchamini oladi va teppa/pastda oq joy qoldiradi */
    display: flex;
    align-items: flex-end;
    gap: 15px;

    /* Reels videolari uchun standart o'lchamlar */
    height: 90vh; /* ReelsContainer (100vh) dan kichikroq, shunda tepa va pastda oq joy qoladi */
    max-height: 800px;

    @media (max-width: 600px) {
        height: 100%; /* Mobil uchun to'liq balandlik */
        max-height: 100%;
    }
`;

const ReelContentBox = styled.div`
    /* Reels videoning o'zi */
    width: 400px;
    height: 100%; /* ReelAndActionWrapper balandligiga teng */
    position: relative;
    background: #000;
    display: flex;
    align-items: center;
    justify-content: center;
    border-radius: 8px;
    overflow: hidden;
`;

const VideoWrapper = styled.div`
    width: 100%;
    height: 100%;
    display: flex;
    align-items: center;
    justify-content: center;
    background: #000;

    video {
        width: 100%;
        height: 100%;
        object-fit: cover;
        cursor: pointer;
    }
`;

const ReelOverlay = styled.div`
    position: absolute;
    top: 0;
    left: 0;
    right: 0;
    bottom: 0;
    display: flex;
    flex-direction: column;
    justify-content: flex-end;
    padding: 20px;
    background: linear-gradient(
            to bottom,
            transparent 0%,
            rgba(0, 0, 0, 0.7) 100%
    );
    pointer-events: none;

    > * {
        pointer-events: auto;
    }
`;

const ContentWrapperInReel = styled.div`
    display: flex;
    flex-direction: column;
    gap: 10px;
    width: 100%;
`;

const UserInfoBottom = styled.div`
    display: flex;
    align-items: center;
    gap: 12px;
    cursor: pointer;

    img {
        width: 32px;
        height: 32px;
        border-radius: 50%;
        object-fit: cover;
        border: 1px solid white;
    }

    span {
        color: white;
        font-weight: 600;
        font-size: 14px;
        text-shadow: 0 2px 4px rgba(0, 0, 0, 0.5);
    }
`;

const ContentSection = styled.div`
    display: flex;
    flex-direction: column;
    gap: 4px;

    .content {
        color: white;
        font-size: 14px;
        line-height: 1.4;
        margin: 0;
        text-shadow: 0 2px 4px rgba(0, 0, 0, 0.5);
    }

    .time {
        color: rgba(255, 255, 255, 0.8);
        font-size: 11px;
        text-shadow: 0 2px 4px rgba(0, 0, 0, 0.5);
    }
`;

const ActionsSectionVertical = styled.div`
    display: flex;
    flex-direction: column;
    gap: 24px;
    align-items: center;
    padding-bottom: 50px;
`;

const ActionButton = styled.button`
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 6px;
    background: none;
    border: none;
    color: #262626;
    cursor: pointer;
    transition: transform 0.2s;

    &:hover {
        transform: scale(1.1);
    }

    &:active {
        transform: scale(0.95);
    }

    span {
        font-size: 12px;
        font-weight: 600;
        text-shadow: none;
        color: #262626;
    }

    svg {
        color: #262626;
        filter: none;
    }

    ${({ onClick }) => onClick && onClick.toString().includes('likeHandler') && `
        svg {
             color: #262626; 
        }
    `}
`;

const LoadingSpinner = styled.div`
    /* ... */
    height: 100%;
`;

const EmptyState = styled.div`
    /* ... */
    height: 100%;
`;

export default Reels;