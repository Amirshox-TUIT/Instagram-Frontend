import { useContext, useEffect, useRef, useState, useCallback } from "react";
import styled from "styled-components";
import Post from "./Post";
import axios from "axios";
import { SpinnerDotted } from "spinners-react";
import Intercept from "../Tools/refrech";
import { AuthContext } from "../contexts/AuthContext/AuthContext";

function Feed(props) {
    const { user, dispatch } = useContext(AuthContext);
    const [loadingNewPosts, setLoadingNewPosts] = useState(true);
    const [currPage, setCurrPage] = useState(1);
    const [prevPage, setPrevPage] = useState(0);
    const [posts, setPosts] = useState([]);
    const listInnerRef = useRef();
    const [wasLastList, setWasLastList] = useState(false);

    // ✅ Props destructure
    const { rerenderFeed, onChange } = props;
    const accessToken = user?.access || user?.accessToken;

    useEffect(() => {
        if (rerenderFeed === 1) {
            setCurrPage(1);
            setPrevPage(0);
            setPosts([]);
            setWasLastList(false);
            setLoadingNewPosts(true);
        }
        onChange(0);
    }, [rerenderFeed, onChange]);

    // ✅ Fetch posts
    useEffect(() => {
        const fetchPosts = async () => {
            try {
                setLoadingNewPosts(true);
                const axiosJWT = axios.create();
                Intercept(axiosJWT, user, dispatch);

                const res = await axiosJWT.get(
                    `https://instagram-backend-e175.onrender.com/api/posts/timeline/?page=${currPage}`
                );

                // ✅ To'g'ri response parsing
                const articles = res.data?.results || [];

                if (articles.length === 0) {
                    setWasLastList(true);
                    setLoadingNewPosts(false);
                    return;
                }

                if (articles.length < 10) {
                    setWasLastList(true);
                }

                setPrevPage(currPage);

                // ✅ Functional update
                setPosts((prevPosts) => {
                    const newPosts = [...prevPosts, ...articles];
                    return newPosts.sort((p1, p2) => {
                        return new Date(p2.created_at) - new Date(p1.created_at);
                    });
                });

                setLoadingNewPosts(false);
            } catch (error) {
                console.error("Fetch posts error:", error);
                setLoadingNewPosts(false);
            }
        };

        if (!wasLastList && prevPage !== currPage && accessToken) {
            fetchPosts();
        }
    }, [currPage, wasLastList, prevPage, accessToken, user, dispatch]);

    const onScroll = useCallback(() => {
        if (listInnerRef.current) {
            const { scrollTop, scrollHeight, clientHeight } = listInnerRef.current;
            if (scrollTop + clientHeight >= scrollHeight - 10) {
                setCurrPage((prev) => prev + 1);
            }
        }
    }, []);

    return (
        <>
            <FeedContainer>
                <div onScroll={onScroll} ref={listInnerRef} className="FeedWrapper">
                    {posts.length === 0 && !loadingNewPosts ? (
                        <center>
                            <p>No posts yet</p>
                        </center>
                    ) : (
                        posts.map((p) => (
                            <Post
                                key={p.id}
                                post={p}
                                rerenderFeed={rerenderFeed}
                                onChange={onChange}
                            />
                        ))
                    )}
                    {loadingNewPosts && (
                        <center>
                            <SpinnerDotted color="rgb(0,149,246)" />
                        </center>
                    )}
                </div>
            </FeedContainer>
        </>
    );
}

const FeedContainer = styled.div`
    width: 500px;
    .FeedWrapper {
        height: calc(100vh - 63px);
        overflow-y: auto;
        padding: 5px;
        ::-webkit-scrollbar {
            width: 0px;
        }
        ::-webkit-scrollbar-track {
            background-color: #f1f1f1;
        }
        ::-webkit-scrollbar-thumb {
            background-color: rgb(192, 192, 192);
        }
    }
`;

export default Feed;