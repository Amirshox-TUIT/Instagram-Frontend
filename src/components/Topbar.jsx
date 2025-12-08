import { useContext, useEffect, useState } from "react";
import styled from "styled-components";
import { AiOutlineSearch } from "react-icons/ai";
import { FiSearch } from "react-icons/fi";
import { BsPlusSquare } from "react-icons/bs";
import { AuthContext } from "../contexts/AuthContext/AuthContext";
import { Link } from "react-router-dom";
import { useNavigate } from "react-router-dom";
import Modal from "../components/UI/Modal";
import Share from "./Share";
import Search from "./Search";
import axios from "axios";
import Backdrop from "./UI/Backdrop";
import SearchBarMobile from "./SearchBarMobile";
import Intercept from "../Tools/refrech";

function Topbar(props) {
    const navigate = useNavigate();
    const { user, dispatch } = useContext(AuthContext);
    const [showAddPost, setShowAddPost] = useState(false);
    const [showSearch, setshowSearch] = useState(false);
    const [usersSearch, setusersSearch] = useState([]);
    const [searchquery, setSearchquery] = useState("");
    const [showBarSearchMobile, setShowBarSearchMobile] = useState(false);

    const username = user?.username;
    const profilePicture = user?.profile_picture || "https://cdn-icons-png.flaticon.com/512/149/149071.png";

    const showBarSearchMobileHandler = () => {
        setShowBarSearchMobile(true);
    };

    const hideAddPostHandler = () => {
        setShowAddPost(false);
        props.onChange(1);
    };

    const hideAddPostWithBackdropHandler = () => {
        setShowAddPost(false);
    };

    const hideBarSearchMobileHandler = () => {
        setShowBarSearchMobile(false);
        setshowSearch(false);
    };

    const searchHandler = (e) => {
        const value = e.target.value;
        setSearchquery(value);

        if (value.length < 1) {
            setshowSearch(false);
        } else {
            setshowSearch(true);
        }
    };

    useEffect(() => {
        const getSearch = async () => {
            try {
                if (searchquery.length >= 1) {
                    const axiosJWT = axios.create();
                    Intercept(axiosJWT, user, dispatch);

                    const searchresult = await axiosJWT.get(
                        "https://instagram-backend-e175.onrender.com/api/users/search/",
                        {
                            params: { search: searchquery },
                        }
                    );

                    const users = searchresult.data?.data?.users || [];
                    setusersSearch(users);
                }
            } catch (error) {
                console.error("Search error:", error);
            }
        };

        const timer = setTimeout(() => {
            getSearch();
        }, 700);

        return () => clearTimeout(timer);
    }, [searchquery, user, dispatch]);

    const handleProfileClick = () => {
        navigate(`/profile/${username}/`);
    };

    return (
        <>
            {showBarSearchMobile && (
                <SearchBarMobile
                    searchHandler={searchHandler}
                    hidebar={hideBarSearchMobileHandler}
                />
            )}
            {showSearch && <Backdrop onClose={hideBarSearchMobileHandler} />}
            {showAddPost && (
                <Modal onClose={hideAddPostWithBackdropHandler}>
                    <Share hideAddPostHandler={hideAddPostHandler}></Share>
                </Modal>
            )}
            <TopbarContainer>
                <div className="TopbarLeft">
                    <Link to="/" style={{ textDecoration: "none" }}>
                        <span className="Logo">instagram</span>
                    </Link>
                </div>
                <div className="TopbarCenter">
                    <div className="Searchbar">
                        <AiOutlineSearchStyled />
                        <input
                            onChange={searchHandler}
                            type="text"
                            className="SearchInput"
                            placeholder="Search"
                            value={searchquery}
                        />
                    </div>
                    {showSearch && (
                        <Search
                            data={usersSearch}
                            hideSearch={() => {
                                setshowSearch(false);
                                setSearchquery("");
                            }}
                        />
                    )}
                </div>
                <div className="TopbarRight">
                    <div className="TopbarIcons">
                        <div className="TopbarIconItem">
                            <FiSearchStyled
                                onClick={showBarSearchMobileHandler}
                            ></FiSearchStyled>
                        </div>
                        <div className="TopbarIconItem">
                            <BsPlusSquareStyled
                                onClick={() => {
                                    setShowAddPost(true);
                                }}
                            />
                        </div>
                        <ProfileLink onClick={handleProfileClick}>
                            <img
                                className="TopbarImg"
                                alt={`${username}'s profile`}
                                src={profilePicture}
                            />
                            {/* ✅ Username avatar yonida chiqadi */}
                            <UsernameDisplay>{username}</UsernameDisplay>
                        </ProfileLink>
                    </div>
                </div>
            </TopbarContainer>
        </>
    );
}

// ❌ AiOutlineHomeStyled olib tashlandi

const FiSearchStyled = styled(FiSearch)`
    font-size: 20px;
    margin-right: 10px;
    display: none;
    @media (max-width: 655px) {
        display: block;
    }
`;

const BsPlusSquareStyled = styled(BsPlusSquare)`
    font-size: 20px;
    margin-right: 10px;
`;

const AiOutlineSearchStyled = styled(AiOutlineSearch)`
    font-size: 20px !important;
    margin-left: 10px;
`;

// =========================================================================
// YANGI STYLING ELEMENTLARI
// =========================================================================

const ProfileLink = styled.div`
    display: flex;
    align-items: center;
    cursor: pointer;
    margin-left: 10px; /* Icons va profile/username orasidagi bo'shliq */
`;

const UsernameDisplay = styled.span`
    margin-left: 10px;
    font-weight: 500;
    font-size: 16px;
    color: black;

    @media (max-width: 655px) {
        display: none; /* Mobilda username ko'rsatilmasligi mumkin */
    }
`;

// =========================================================================
// ASOSIY STYLES (o'zgartirishlar bilan)
// =========================================================================

const TopbarContainer = styled.div`
    height: 50px;
    width: 100%;
    display: flex;
    align-items: center;
    position: sticky;
    top: 0;
    z-index: 2;
    background-color: rgb(255, 255, 255);
    justify-content: center;
    border-bottom: 1px solid gray;
    box-shadow: -2px 10px 9px -7px rgba(0, 0, 0, 0.34);
    -webkit-box-shadow: -2px 10px 9px -7px rgba(0, 0, 0, 0.34);
    -moz-box-shadow: -2px 10px 9px -7px rgba(0, 0, 0, 0.34);

    @media (max-width: 655px) {
        justify-content: space-between;
    }

    .TopbarLeft {
        padding-right: 130px;
        display: flex;
        @media (max-width: 655px) {
            padding-right: 0px;
        }
    }
    .Logo {
        font-size: 32px;
        padding-right: 20px;
        padding-left: 20px;
        font-weight: bold;
        color: black;
        cursor: pointer;
        font-family: "Dancing Script", cursive;
    }
    .Searchbar {
        width: 100%;
        height: 30px;
        background-color: rgb(218, 218, 218);
        border-radius: 10px;
        display: flex;
        align-items: center;
        @media (max-width: 655px) {
            display: none;
        }
    }
    .TopbarCenter {
        display: flex;
        width: 400px;
        justify-content: center;
        margin: 0 20px;
        z-index: 2;
    }
    .SearchInput {
        border: none;
        width: 70%;
        background-color: rgb(218, 218, 218);

        &:focus {
            outline: none;
        }
    }
    .TopbarRight {
        margin-right: 10px;
        padding-left: 130px;
        display: flex;
        align-items: center;
        justify-content: center;
        @media (max-width: 655px) {
            padding-left: 0px;
        }
    }
    .TopbarIcons {
        display: flex;
        position: relative;
        align-items: center; /* Ikonlar va profilni bir chiziqda turishini ta'minlash */
    }

    /* ❌ TopbarMenu va menuItems olib tashlandi */

    .TopbarIconItem {
        cursor: pointer;
        display: flex;
        justify-content: center;
        align-items: center;
    }
    .TopbarImg {
        width: 32px;
        height: 32px;
        border-radius: 50%;
        object-fit: cover;
        cursor: pointer;
    }
`;

export default Topbar;