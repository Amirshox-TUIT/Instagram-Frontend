import React, { useContext, useState, useMemo } from "react";
import styled from "styled-components";
import { Link, useNavigate } from "react-router-dom";
import { AiOutlineHome, AiOutlineMessage } from "react-icons/ai";
import { BiMoviePlay } from "react-icons/bi";
import { BsPlusSquare } from "react-icons/bs";
import { FaRegUserCircle } from "react-icons/fa";
import { MdOutlinePhotoLibrary } from "react-icons/md";
import { RiLogoutBoxRLine } from "react-icons/ri";

import axios from "axios";
import Intercept from "../Tools/refrech";

import { AuthContext } from "../contexts/AuthContext/AuthContext";

function Leftbar({ onChange, setShowAddPost }) {
    const navigate = useNavigate();
    const { user, dispatch } = useContext(AuthContext);
    const [isExpanded, setIsExpanded] = useState(false);
    const username = user?.username;
    const refreshToken = user?.refresh || user?.refreshToken;

    const axiosJWT = useMemo(() => {
        const instance = axios.create();
        Intercept(instance, user, dispatch);
        return instance;
    }, [user, dispatch]);

    const logoutHandler = async () => {
        try {
            await axios.post("https://instagram-backend-e175.onrender.com/api/users/logout/", {
                refresh: refreshToken,
            });
        } catch (error) {
            console.error("Logout error:", error);
        } finally {
            localStorage.removeItem("user");
            window.location.href = "/login";
        }
    };

    // Asosiy menyu elementlari
    const menuItems = [
        { icon: <AiOutlineHome />, label: "Home", path: "/" },
        { icon: <BiMoviePlay />, label: "Reels", path: "/reels" },
        { icon: <AiOutlineMessage />, label: "Messages", path: "/messages" },
        { icon: <BsPlusSquare />, label: "Create", action: () => setShowAddPost(true) },
        { icon: <MdOutlinePhotoLibrary />, label: "My Contents", path: "/mycontents" },
        { icon: <FaRegUserCircle />, label: "Profile", path: `/profile/${username}` },
    ];

    // Logout elementi
    const bottomMenuItems = [
        { icon: <RiLogoutBoxRLine />, label: "Logout", action: logoutHandler },
    ];

    return (
        <LeftbarWrapper
            isExpanded={isExpanded}
            onMouseEnter={() => setIsExpanded(true)}
            onMouseLeave={() => setIsExpanded(false)}
        >
            <div className="LogoWrapper">
                <Link to="/" style={{ textDecoration: "none" }}>
                    <span className="Logo">instagram</span>
                </Link>
            </div>

            <Menu>
                {menuItems.map((item, index) => (
                    item.action ? (
                        <MenuItem key={index} onClick={item.action} isExpanded={isExpanded}>
                            <IconWrapper>{item.icon}</IconWrapper>
                            <Label isExpanded={isExpanded}>{item.label}</Label>
                        </MenuItem>
                    ) : (
                        <Link to={item.path} key={index} style={{ textDecoration: 'none', color: 'inherit' }}>
                            <MenuItem isExpanded={isExpanded}>
                                <IconWrapper>{item.icon}</IconWrapper>
                                <Label isExpanded={isExpanded}>{item.label}</Label>
                            </MenuItem>
                        </Link>
                    )
                ))}
            </Menu>

            {/* ✅ Logout qismi */}
            <BottomMenu isExpanded={isExpanded}>
                {bottomMenuItems.map((item, index) => (
                    <MenuItem key={index} onClick={item.action} isExpanded={isExpanded}>
                        <IconWrapper>{item.icon}</IconWrapper>
                        <Label isExpanded={isExpanded}>{item.label}</Label>
                    </MenuItem>
                ))}
            </BottomMenu>
        </LeftbarWrapper>
    );
}

export default Leftbar;

// =========================================================================
// STYLED COMPONENTS (O'zgartirishlar faqat LeftbarWrapper va BottomMenu'da)
// =========================================================================

const LeftbarWrapper = styled.div`
    position: fixed;
    top: 50px;
    left: 0;
    width: ${props => props.isExpanded ? '250px' : '70px'};
    height: calc(100vh - 50px);
    border-right: 1px solid #dbdbdb;
    background-color: white;
    padding: 15px 10px 20px 10px;
    z-index: 999;
    transition: width 0.3s cubic-bezier(0.4, 0.0, 0.2, 1);
    overflow-y: auto;

    /* ✅ Oddiy joylashuv (elementlar birin-ketin tushadi) */
    display: block;

    @media (max-width: 655px) {
        display: none;
    }

    .LogoWrapper {
        padding: 25px 0 30px ${props => props.isExpanded ? '15px' : '0'};
        transition: padding 0.3s ease;
        white-space: nowrap;
    }

    .Logo {
        font-size: 30px;
        font-weight: bold;
        color: black;
        cursor: pointer;
        font-family: "Dancing Script", cursive;
        opacity: ${props => props.isExpanded ? 1 : 0};
        transition: opacity 0.3s ease;
    }
`;

const Menu = styled.div`
    display: flex;
    flex-direction: column;
    gap: 5px;
    /* ✅ Endi Menu ortiqcha joy egallamaydi */
`;

const BottomMenu = styled.div`
    display: flex;
    flex-direction: column;
    gap: 5px;

    /* ✅ Elementlarni ajratuvchi chiziq ustidagi bo'shliqni oshirdik */
    margin-top: 30px;
    padding-top: 10px;
    border-top: 1px solid #f0f0f0;
`;


const MenuItem = styled.div`
    display: flex;
    align-items: center;
    padding: ${props => props.isExpanded ? '12px 15px' : '12px'};
    cursor: pointer;
    border-radius: 8px;
    transition: all 0.3s ease;
    white-space: nowrap;
    justify-content: ${props => props.isExpanded ? 'flex-start' : 'center'};

    &:hover {
        background-color: #f2f2f2;
    }
`;

const IconWrapper = styled.div`
    font-size: 26px;
    margin-right: 15px;
    display: flex;
    align-items: center;
    justify-content: center;
    min-width: 26px;
`;

const Label = styled.span`
    font-size: 16px;
    font-weight: 500;
    color: black;
    opacity: ${props => props.isExpanded ? 1 : 0};
    max-width: ${props => props.isExpanded ? '200px' : '0'};
    overflow: hidden;
    transition: opacity 0.3s ease, max-width 0.3s ease;
`;