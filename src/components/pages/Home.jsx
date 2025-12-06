import React, { useState } from "react";
import styled from "styled-components";
import Leftbar from "../LeftBar"; // Leftbar komponenti
import Feed from "../Feed";
import Rightbar from "../Rightbar";
import Topbar from "../Topbar";

import "react-notifications/lib/notifications.css";
import Modal from "../../components/UI/Modal";
import Share from "../Share";

function Home(props) {
    const [showAddPost, setShowAddPost] = useState(false);

    // Modalni yopish va agar kerak bo'lsa Feedni yangilash
    const hideAddPostHandler = () => {
        setShowAddPost(false);
        // Agar props.onChange(1) feedni yangilasa, uni saqlab qolamiz.
        if (props.onChange) {
            props.onChange(1);
        }
    };

    const handleCreatePost = () => {
        setShowAddPost(true);
    };

    return (
        <>
            {/* Topbar har doim ko'rinadi */}
            <Topbar
                rerenderFeed={props.rerenderFeed}
                onChange={props.onChange}
            ></Topbar>

            {/* ✅ MODALNI GLOBAL/HAR QANDAY JOYDA OCHISH UCHUN TAYYORLASH */}
            {/* Modal har doim Topbar ostida va boshqa kontent ustida turadi */}
            {showAddPost && (
                <Modal onClose={() => setShowAddPost(false)}>
                    <Share hideAddPostHandler={hideAddPostHandler}></Share>
                </Modal>
            )}

            {/* Asosiy Layout: Leftbar + Kontent */}
            <MainLayout>
                {/* ✅ Leftbar'ga modalni ochish funksiyasini uzatish */}
                <Leftbar
                    onChange={props.onChange}
                    setShowAddPost={handleCreatePost}
                />

                {/* Feed va Rightbar uchun konteyner */}
                <HomeContainer>
                    <Feed rerenderFeed={props.rerenderFeed} onChange={props.onChange} />
                    <Rightbar />
                </HomeContainer>
            </MainLayout>
        </>
    );
}

export default Home;

// =========================================================================
// STYLED COMPONENTS (O'zgarishsiz qoldi)
// =========================================================================

const MainLayout = styled.div`
    display: flex;
    padding-top: 0px;
    padding-left: 250px;

    @media (max-width: 1000px) {
        padding-left: 70px;
    }

    @media (max-width: 655px) {
        padding-left: 0;
    }
`;

const HomeContainer = styled.div`
    display: flex;
    width: 100%;
    justify-content: center;
`;