import React, { useState, useEffect, useCallback } from "react";
import styled from "styled-components";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import { FiX } from "react-icons/fi";

function FollowListModal({ listType, username, onClose, axiosJWT, currentUser }) {
    const [users, setUsers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const navigate = useNavigate();
    const isFollowersList = listType === 'followers';

    const fetchUsers = useCallback(async () => {
        setLoading(true);
        setError(null);
        try {
            const endpoint = isFollowersList
                ? `https://instagram-backend-e175.onrender.com/api/users/followers/${username}/`
                : `https://instagram-backend-e175.onrender.com/api/users/followings/${username}/`;

            const res = await axiosJWT.get(endpoint, {
                headers: { Authorization: "Bearer " + currentUser.accessToken }
            });

            // API formatiga mos ravishda ma'lumotlarni olish
            let usersData = [];

            if (res.data && res.data.data) {
                // data ichida followers yoki followings
                if (isFollowersList && res.data.data.followers) {
                    usersData = res.data.data.followers;
                } else if (!isFollowersList && res.data.data.followings) {
                    usersData = res.data.data.followings;
                } else {
                    usersData = [];
                }
            }

            setUsers(Array.isArray(usersData) ? usersData : []);

        } catch (err) {
            console.error(`Error fetching ${listType}:`, err);
            setError(`Failed to load ${listType}.`);
            setUsers([]);
        } finally {
            setLoading(false);
        }
    }, [listType, username, axiosJWT, currentUser.accessToken, isFollowersList]);

    useEffect(() => {
        fetchUsers();
    }, [fetchUsers]);

    const handleUserClick = (targetUsername) => {
        onClose();
        navigate(`/profile/${targetUsername}`);
    };

    const handleBackdropClick = (e) => {
        if (e.target === e.currentTarget) {
            onClose();
        }
    };

    return (
        <ModalBackdrop onClick={handleBackdropClick}>
            <ModalContainer onClick={(e) => e.stopPropagation()}>
                <ModalHeader>
                    <HeaderTitle>{isFollowersList ? "Followers" : "Following"}</HeaderTitle>
                    <CloseButton onClick={onClose}>
                        <FiX size={24} />
                    </CloseButton>
                </ModalHeader>

                <ModalContent>
                    {loading ? (
                        <LoadingContainer>
                            <LoadingSpinner />
                            <LoadingText>Loading {listType}...</LoadingText>
                        </LoadingContainer>
                    ) : error ? (
                        <EmptyContainer>
                            <ErrorIcon>⚠️</ErrorIcon>
                            <ErrorTitle>Error</ErrorTitle>
                            <ErrorText>{error}</ErrorText>
                            <RetryButton onClick={fetchUsers}>Try Again</RetryButton>
                        </EmptyContainer>
                    ) : users.length === 0 ? (
                        <EmptyContainer>
                            <EmptyIcon>👥</EmptyIcon>
                            <EmptyTitle>
                                {isFollowersList ? "No followers yet" : "Not following anyone"}
                            </EmptyTitle>
                            <EmptyText>
                                {isFollowersList
                                    ? `${username} doesn't have any followers yet.`
                                    : `${username} isn't following anyone yet.`}
                            </EmptyText>
                        </EmptyContainer>
                    ) : (
                        <UsersList>
                            {users.map((userItem) => (
                                <UserCard
                                    key={userItem.id}
                                    onClick={() => handleUserClick(userItem.username)}
                                >
                                    <UserAvatar
                                        src={userItem.profile_picture
                                            ? `https://instagram-backend-e175.onrender.com${userItem.profile_picture}`
                                            : "https://cdn-icons-png.flaticon.com/512/149/149071.png"
                                        }
                                        alt={userItem.username}
                                    />
                                    <UserDetails>
                                        <Username>{userItem.username}</Username>
                                        {userItem.bio && (
                                            <Bio>{userItem.bio.split('\r\n')[0]}</Bio>
                                        )}
                                        <UserStats>
                                            <StatItem>{userItem.followers_count} followers</StatItem>
                                            <StatDot>•</StatDot>
                                            <StatItem>{userItem.following_count} following</StatItem>
                                        </UserStats>
                                    </UserDetails>
                                </UserCard>
                            ))}
                        </UsersList>
                    )}
                </ModalContent>
            </ModalContainer>
        </ModalBackdrop>
    );
}

// =========================================================================
// STYLED COMPONENTS
// =========================================================================

const ModalBackdrop = styled.div`
    position: fixed;
    top: 0;
    left: 0;
    right: 0;
    bottom: 0;
    background: rgba(0, 0, 0, 0.65);
    display: flex;
    align-items: center;
    justify-content: center;
    z-index: 10000;
    padding: 20px;
    animation: fadeIn 0.2s ease-out;

    @keyframes fadeIn {
        from {
            opacity: 0;
        }
        to {
            opacity: 1;
        }
    }

    @media (max-width: 500px) {
        padding: 0;
    }
`;

const ModalContainer = styled.div`
    width: 100%;
    max-width: 400px;
    max-height: 90vh;
    background: white;
    border-radius: 16px;
    box-shadow: 0 8px 32px rgba(0, 0, 0, 0.3);
    display: flex;
    flex-direction: column;
    overflow: hidden;
    animation: slideUp 0.3s ease-out;

    @keyframes slideUp {
        from {
            transform: translateY(20px);
            opacity: 0;
        }
        to {
            transform: translateY(0);
            opacity: 1;
        }
    }

    @media (max-width: 500px) {
        max-width: 100%;
        max-height: 100vh;
        height: 100vh;
        border-radius: 0;
    }
`;

const ModalHeader = styled.div`
    position: relative;
    padding: 20px;
    border-bottom: 1px solid #dbdbdb;
    display: flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
    background: white;
`;

const HeaderTitle = styled.h2`
    font-size: 18px;
    font-weight: 600;
    color: #262626;
    margin: 0;
`;

const CloseButton = styled.button`
    position: absolute;
    right: 16px;
    top: 50%;
    transform: translateY(-50%);
    background: none;
    border: none;
    cursor: pointer;
    color: #8e8e8e;
    padding: 4px;
    display: flex;
    align-items: center;
    justify-content: center;
    border-radius: 50%;
    transition: all 0.2s;

    &:hover {
        color: #262626;
        background: #f5f5f5;
    }
`;

const ModalContent = styled.div`
    flex: 1;
    overflow-y: auto;
    overflow-x: hidden;

    &::-webkit-scrollbar {
        width: 8px;
    }

    &::-webkit-scrollbar-thumb {
        background: #dbdbdb;
        border-radius: 4px;
    }

    &::-webkit-scrollbar-track {
        background: transparent;
    }
`;

const LoadingContainer = styled.div`
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    padding: 60px 20px;
    min-height: 300px;
`;

const LoadingSpinner = styled.div`
    width: 48px;
    height: 48px;
    border: 4px solid #f3f3f3;
    border-top: 4px solid #0095f6;
    border-radius: 50%;
    animation: spin 0.8s linear infinite;

    @keyframes spin {
        0% { transform: rotate(0deg); }
        100% { transform: rotate(360deg); }
    }
`;

const LoadingText = styled.p`
    margin-top: 20px;
    color: #8e8e8e;
    font-size: 15px;
`;

const EmptyContainer = styled.div`
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    padding: 60px 20px;
    text-align: center;
    min-height: 300px;
`;

const EmptyIcon = styled.div`
    font-size: 64px;
    margin-bottom: 16px;
    opacity: 0.5;
`;

const ErrorIcon = styled.div`
    font-size: 64px;
    margin-bottom: 16px;
`;

const EmptyTitle = styled.h3`
    font-size: 20px;
    font-weight: 600;
    color: #262626;
    margin: 0 0 8px 0;
`;

const ErrorTitle = styled.h3`
    font-size: 20px;
    font-weight: 600;
    color: #ed4956;
    margin: 0 0 8px 0;
`;

const EmptyText = styled.p`
    font-size: 14px;
    color: #8e8e8e;
    margin: 0;
    line-height: 1.5;
`;

const ErrorText = styled.p`
    font-size: 14px;
    color: #8e8e8e;
    margin: 0 0 20px 0;
    line-height: 1.5;
`;

const RetryButton = styled.button`
    padding: 10px 24px;
    background: #0095f6;
    color: white;
    border: none;
    border-radius: 8px;
    font-size: 14px;
    font-weight: 600;
    cursor: pointer;
    transition: all 0.2s;

    &:hover {
        background: #1877f2;
    }
`;

const UsersList = styled.div`
    padding: 8px 0;
`;

const UserCard = styled.div`
    display: flex;
    align-items: center;
    padding: 12px 20px;
    cursor: pointer;
    transition: background 0.2s;

    &:hover {
        background: #fafafa;
    }

    &:active {
        background: #f0f0f0;
    }
`;

const UserAvatar = styled.img`
    width: 44px;
    height: 44px;
    border-radius: 50%;
    object-fit: cover;
    flex-shrink: 0;
    border: 1px solid #dbdbdb;
`;

const UserDetails = styled.div`
    margin-left: 14px;
    display: flex;
    flex-direction: column;
    gap: 2px;
    flex: 1;
    min-width: 0;
`;

const Username = styled.span`
    font-size: 14px;
    font-weight: 600;
    color: #262626;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
`;

const FullName = styled.span`
    font-size: 13px;
    color: #8e8e8e;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
`;

const Bio = styled.span`
    font-size: 13px;
    color: #8e8e8e;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
`;

const UserStats = styled.div`
    display: flex;
    align-items: center;
    gap: 6px;
    margin-top: 4px;
`;

const StatItem = styled.span`
    font-size: 12px;
    color: #8e8e8e;
`;

const StatDot = styled.span`
    font-size: 12px;
    color: #8e8e8e;
`;

export default FollowListModal;