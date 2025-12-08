    import { useContext, useState, useEffect } from "react";
    import styled from "styled-components";
    import { AuthContext } from "../contexts/AuthContext/AuthContext";
    import axios from "axios";
    import { Link } from "react-router-dom";
    import Intercept from "../Tools/refrech";
    
    function Rightbar() {
        const { user, dispatch } = useContext(AuthContext);
        const [Followings, setFollowings] = useState([]);
        const [loading, setLoading] = useState(true);
    
        const username = user?.username;
    
        useEffect(() => {
            if (!username) {
                setLoading(false);
                return;
            }
    
            const getFollowings = async () => {
                try {
                    setLoading(true);
    
                    const axiosJWT = axios.create();
                    Intercept(axiosJWT, user, dispatch);
    
                    const response = await axiosJWT.get(
                        `https://instagram-backend-e175.onrender.com/api/users/followings/${username}/`
                    );
    
                    // ✅ To'g'ri response parsing
                    const followingsData = response.data?.data?.followings || [];
                    setFollowings(followingsData);
    
                } catch (error) {
                    console.error("❌ Get followings error:", error);
                } finally {
                    setLoading(false);
                }
            };
    
            getFollowings();
        }, [username, user, dispatch]);
    
        const handleUnfollow = async (followUsername, userId) => {
            try {
                const axiosJWT = axios.create();
                Intercept(axiosJWT, user, dispatch);
    
                await axiosJWT.put(
                    `https://instagram-backend-e175.onrender.com/api/users/${followUsername}/unfollow/`
                );
    
                setFollowings((prev) => prev.filter((f) => f.id !== userId));
                dispatch({ type: "UNFOLLOW", payload: userId });
    
            } catch (error) {
                console.error("Unfollow error:", error);
            }
        };
    
        if (loading) {
            return (
                <RightbarContainer>
                    <div className="rightbarWrapper">
                        <span className="rightbarFollowingTitle">Loading...</span>
                    </div>
                </RightbarContainer>
            );
        }
    
        if (!username) {
            return (
                <RightbarContainer>
                    <div className="rightbarWrapper">
                        <span className="rightbarFollowingTitle">User not found</span>
                    </div>
                </RightbarContainer>
            );
        }
    
        return (
            <RightbarContainer>
                <div className="rightbarWrapper">
    
                    <span className="rightbarFollowingTitle">Followings</span>
    
                    <div className="rightbarFollowings">
    
                        {Followings.length === 0 ? (
                            <p className="noFollowingsText">
                                No followings yet
                            </p>
                        ) : (
                            Followings.map((f) => (
                                <div key={f.id} className="rightbarFollowing">
                                    <div className="rightbarfollowingLeft">
    
                                        {/* ✨ Rasm va ism uchun BITTTA link ishlatamiz */}
                                        <Link
                                            style={{ textDecoration: "none", color: "#000000" }}
                                            to={"/profile/" + f.username}
                                        >
                                            <img
                                                src={
                                                    f.profile_picture?.startsWith('http')
                                                        ? f.profile_picture
                                                        : f.profile_picture
                                                            ? `https://instagram-backend-e175.onrender.com${f.profile_picture}`
                                                            : "https://cdn-icons-png.flaticon.com/512/149/149071.png"
                                                }
                                                alt={f.username}
                                                className="rightbarFollowingImg"
                                                onError={(e) => {
                                                    e.target.src = "https://cdn-icons-png.flaticon.com/512/149/149071.png";
                                                }}
                                            />
                                            {/* ✨ Foydalanuvchi nomi ham endi havola ichida */}
                                            <span className="rightbarFollowingName">{f.username}</span>
                                        </Link>
                                    </div>
    
                                    <div className="rightbarfollowingRight">
                                        <button
                                            className="rightbarActionButton Unfollow"
                                            onClick={() => handleUnfollow(f.username, f.id)}
                                        >
                                            Followings
                                        </button>
                                    </div>
                                </div>
                            ))
                        )}
                    </div>
                </div>
            </RightbarContainer>
        );
    }
    
    const RightbarContainer = styled.div`
        /* 1. Kenglik va Joylashuvni o'zgartiramiz */
        width: 300px;
        height: calc(100vh - 63px);
        overflow-y: auto; /* scroll o'rniga overflow-y */
        position: sticky;
        top: 51px;
    
        /* Postlardan uzoqlashtirish uchun: HomeContainer'dagi justify-content: center yetarli,
           lekin qo'shimcha bo'shliq qo'shamiz (chapdan). */
        padding-left: 150px; /* Avval 10px edi, endi 20px */
    
        overflow-x: hidden;
    
        /* Scrollbar stillari o'zgarishsiz qoladi */
        ::-webkit-scrollbar {
            width: 3px;
        }
        ::-webkit-scrollbar-track {
            background-color: #f1f1f1;
        }
        ::-webkit-scrollbar-thumb {
            background-color: rgb(192, 192, 192);
        }
    
        .rightbarWrapper {
            padding: 15px 0; /* Paddingni o'zgartirdik */
        }

        .rightbarFollowingTitle {
            /* ✨ Endi "Рекомендации для вас" uslubida: chapga tortilgan, oddiy sarlavha */
            padding-left: 5px;
            font-size: 14px; /* Kichikroq sarlavha */
            font-weight: 500;
            color: #8e8e8e; /* Instagramga mos kulrang */
            margin-bottom: 20px;

            /* Agar "Рекомендации для вас" kabi katta sarlavha qilishni istasangiz, bu stilni qo'shing: */
            /* font-size: 16px; font-weight: 600; color: #262626; */

            display: flex; /* Sarlavhani chapga chiqarish */
            justify-content: space-between; /* Agar "See all" bo'lsa */
        }

        .rightbarFollowings {
            display: flex;
            flex-direction: column;
            gap: 12px;
            /* ✨ BU YERGA QO'SHILADI: Ro'yxat boshidan ham pastdan boshlash uchun */
            padding-top: 5px;
        }
    
        .rightbarFollowing {
            display: flex;
            align-items: center;
            justify-content: space-between;
            padding: 0 5px; /* Ichki padding */
        }
    
        .rightbarfollowingLeft {
            /* Bu qatorni o'zgartiramiz */
            display: flex;
            align-items: center;
            /* Gapni to'g'ridan-to'g'ri Link ichidagi elementlarga beramiz */
    
            /* Link stillari: Linkni Flex qilib, ichidagi elementlarni yonma-yon qo'yamiz */
            a {
                display: flex;
                align-items: center;
                gap: 12px; /* Rasm va ism orasidagi masofa */
            }
        }
    
        .rightbarFollowingImg {
            /* Profil rasmi stillari */
            width: 44px; /* Kichikroq va Instagramga mos o'lcham */
            height: 44px;
            border-radius: 50%;
            object-fit: cover;
            cursor: pointer;
            padding-left: 0; /* Olib tashlandi */
        }
    
        .rightbarFollowingName {
            /* Foydalanuvchi nomi stillari */
            padding-left: 0; /* Olib tashlandi */
            font-size: 14px;
            font-weight: 600; /* Qalinroq */
            color: #262626;
        }
    
        .rightbarfollowingRight {
            display: flex;
        }
    
        /* 2. Tugma stili (Unfollow/Following) */
        .rightbarActionButton {
            border: none;
            padding: 5px 9px;
            font-size: 12px;
            font-weight: 600;
            cursor: pointer;
            border-radius: 4px; /* Kichikroq radius */
            transition: background-color 0.2s, opacity 0.2s;
            min-width: 80px; /* Tugma kengligi */
        }

        .Unfollow {
            /* Rasmdagi kabi qora/to'q kulrang ramkali tugma stili */
            background-color: transparent;
            color: #262626; /* Qora yoki juda to'q kulrang matn */

            /* ✨ RAMKA RANGINI QORA QILAMIZ */
            border: 1px solid #000000;

            &:hover {
                /* Hover effekti: fon sal ochartiriladi */
                background-color: #f0f0f0;
                opacity: 1;
            }
        }
        
        
        @media (max-width: 780px) {
            display: none;
        }
    `;
    
    export default Rightbar;