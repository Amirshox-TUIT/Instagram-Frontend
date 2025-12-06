import { useContext, useState, useRef, useMemo } from "react";
import styled from "styled-components";
import { MdPermMedia, MdClose } from "react-icons/md";
import { BiMoviePlay } from "react-icons/bi";
import { BsImage } from "react-icons/bs";
import Intercept from "../Tools/refrech";
import axios from "axios";
import { AuthContext } from "../contexts/AuthContext/AuthContext";
import { NotificationManager } from "react-notifications";

function Share(props) {
    const desc = useRef();
    const { user, dispatch } = useContext(AuthContext);
    const [file, setFile] = useState(null);
    const [fileType, setFileType] = useState(null);
    const [loading, setLoading] = useState(false);
    const [contentType, setContentType] = useState("post");

    const axiosJWT = useMemo(() => {
        const instance = axios.create();
        Intercept(instance, user, dispatch);
        return instance;
    }, [user, dispatch]);

    const handleFileChange = (e) => {
        const selectedFile = e.target.files[0];

        if (!selectedFile) return;

        if (selectedFile.type.startsWith('image/')) {
            setFileType('image');
            setFile(selectedFile);
        } else if (selectedFile.type.startsWith('video/')) {
            setFileType('video');
            setFile(selectedFile);
        } else {
            NotificationManager.warning("Warning", "Please select an image or video file", 3000);
            return;
        }
    };

    const submitHandler = async (e) => {
        e.preventDefault();

        if (!file) {
            NotificationManager.warning("Warning", "Photo or video is required", 3000);
            return;
        }

        if (contentType === 'reels' && fileType === 'image') {
            NotificationManager.error("Error", "Reels content must be a video.", 3000);
            return;
        }

        if (loading) return;

        setLoading(true);

        try {
            const endpoint = contentType === "post"
                ? "http://localhost:8000/api/posts/create/"
                : "http://localhost:8000/api/reels/";

            const formData = new FormData();
            contentType === "post" ? formData.append('image', file) : formData.append('file', file);
            contentType === "post" ? formData.append('caption', desc.current.value || '') :
                formData.append('content', desc.current.value || '');

            const response = await axiosJWT.post(
                endpoint,
                formData,
                {
                    headers: {
                        'Content-Type': 'multipart/form-data',
                        Authorization: "Bearer " + user?.accessToken
                    }
                }
            );

            console.log(`✅ ${contentType} created:`, response.data);

            NotificationManager.success(
                "Success",
                `${contentType === 'post' ? 'Post' : 'Reels'} has been created`,
                3000
            );

            props.hideAddPostHandler();

            if (props.onChange) {
                props.onChange(1);
            }

        } catch (error) {
            console.error(`❌ Create ${contentType} error:`, error);
            console.error("❌ Error response:", error.response?.data);

            const errorMessage = error.response?.data?.message || `Failed to create ${contentType}`;
            NotificationManager.error("Error", errorMessage, 3000);
        } finally {
            setLoading(false);
        }
    };

    const handleRemoveFile = () => {
        setFile(null);
        setFileType(null);
    };

    const fileAccepts = contentType === "reels" ? "video/*" : "image/*,video/*";

    return (
        <>
            <Backdrop onClick={props.hideAddPostHandler} />
            <ModalContainer>
                <ShareContainer>
                    <ShareHeader>
                        <CloseButton onClick={props.hideAddPostHandler}>
                            <MdClose size={28} />
                        </CloseButton>
                        <h2>Create New Content</h2>
                        <ShareButton
                            onClick={submitHandler}
                            disabled={loading || !file || (contentType === 'reels' && fileType === 'image')}
                        >
                            {loading ? "Posting..." : "Share"}
                        </ShareButton>
                    </ShareHeader>

                    <ContentArea>
                        <LeftPanel>
                            <ToggleContainer>
                                <ToggleButton
                                    active={contentType === "post"}
                                    onClick={() => {
                                        setContentType("post");
                                        setFile(null);
                                        setFileType(null);
                                    }}
                                >
                                    <BsImage size={20} /> Post
                                </ToggleButton>
                                <ToggleButton
                                    active={contentType === "reels"}
                                    onClick={() => {
                                        setContentType("reels");
                                        setFile(null);
                                        setFileType(null);
                                    }}
                                >
                                    <BiMoviePlay size={22} /> Reels
                                </ToggleButton>
                            </ToggleContainer>

                            <PostDetails>
                                <UserSection>
                                    <UserAvatar
                                        src={user?.profile_picture || "https://cdn-icons-png.flaticon.com/512/149/149071.png"}
                                        alt={user?.username || "User"}
                                    />
                                    <TextArea
                                        placeholder={
                                            contentType === "post"
                                                ? "What's on your mind? (Caption)"
                                                : "Describe your reels... (Content)"
                                        }
                                        ref={desc}
                                        rows="4"
                                    />
                                </UserSection>

                                <Divider />

                                <FileSelector htmlFor="file">
                                    <MdPermMedia size={24} color="#45bd62" />
                                    <FileSelectorText>
                                        {file ? (
                                            <strong>{fileType === 'image' ? 'Image' : 'Video'} selected</strong>
                                        ) : (
                                            contentType === "post"
                                                ? "Select Photo or Video"
                                                : "Select Video for Reels"
                                        )}
                                    </FileSelectorText>
                                    <HiddenInput
                                        type="file"
                                        id="file"
                                        accept={fileAccepts}
                                        onChange={handleFileChange}
                                    />
                                </FileSelector>
                            </PostDetails>
                        </LeftPanel>

                        <RightPanel>
                            {file ? (
                                <PreviewContainer>
                                    {fileType === 'image' ? (
                                        <PreviewImage
                                            src={URL.createObjectURL(file)}
                                            alt="Selected"
                                        />
                                    ) : (
                                        <PreviewVideo
                                            controls
                                            autoPlay
                                            muted
                                            src={URL.createObjectURL(file)}
                                        >
                                            Your browser does not support the video tag.
                                        </PreviewVideo>
                                    )}
                                    <RemoveButton onClick={handleRemoveFile}>
                                        <MdClose size={20} />
                                    </RemoveButton>
                                </PreviewContainer>
                            ) : (
                                <EmptyState>
                                    <BsImage size={80} color="#c7c7c7" />
                                    <EmptyText>Select a file to preview your content.</EmptyText>
                                </EmptyState>
                            )}
                        </RightPanel>
                    </ContentArea>
                </ShareContainer>
            </ModalContainer>
        </>
    );
}

// ========================================
// STYLED COMPONENTS
// ========================================

const Backdrop = styled.div`
    position: fixed;
    top: 0;
    left: 0;
    width: 100%;
    height: 100vh;
    z-index: 2999;
    background-color: rgba(0, 0, 0, 0.65);
    backdrop-filter: blur(4px);
`;

const ModalContainer = styled.div`
    position: fixed;
    top: 50%;
    left: 50%;
    transform: translate(-50%, -50%);
    width: 90vw;
    max-width: 1200px;
    height: 85vh;
    max-height: 800px;
    z-index: 3000;
    animation: slideIn 0.3s ease-out forwards;

    @keyframes slideIn {
        from {
            opacity: 0;
            transform: translate(-50%, -55%);
        }
        to {
            opacity: 1;
            transform: translate(-50%, -50%);
        }
    }

    @media (max-width: 768px) {
        width: 100vw;
        height: 100vh;
        max-width: 100%;
        max-height: 100%;
        top: 0;
        left: 0;
        transform: none;
        border-radius: 0;
    }
`;

const ShareContainer = styled.div`
    width: 100%;
    height: 100%;
    background-color: #ffffff;
    border-radius: 16px;
    box-shadow: 0 8px 32px rgba(0, 0, 0, 0.3);
    display: flex;
    flex-direction: column;
    overflow: hidden;

    @media (max-width: 768px) {
        border-radius: 0;
    }
`;

const ShareHeader = styled.div`
    padding: 16px 20px;
    border-bottom: 1px solid #dbdbdb;
    display: flex;
    justify-content: space-between;
    align-items: center;
    flex-shrink: 0;
    background-color: #fafafa;

    h2 {
        margin: 0;
        font-size: 18px;
        font-weight: 600;
        color: #262626;
        flex: 1;
        text-align: center;
    }
`;

const CloseButton = styled.button`
    background: none;
    border: none;
    cursor: pointer;
    color: #262626;
    padding: 4px;
    display: flex;
    align-items: center;
    justify-content: center;
    transition: opacity 0.2s;

    &:hover {
        opacity: 0.7;
    }
`;

const ShareButton = styled.button`
    border: none;
    padding: 6px 16px;
    border-radius: 8px;
    background-color: #0095f6;
    font-weight: 600;
    cursor: pointer;
    color: white;
    transition: all 0.2s;
    font-size: 14px;

    &:hover:not(:disabled) {
        background-color: #1877f2;
    }

    &:disabled {
        cursor: not-allowed;
        opacity: 0.3;
        background-color: #0095f6;
    }
`;

const ContentArea = styled.div`
    display: flex;
    flex: 1;
    min-height: 0;
    overflow: hidden;

    @media (max-width: 768px) {
        flex-direction: column;
    }
`;

const LeftPanel = styled.div`
    width: 40%;
    min-width: 300px;
    border-right: 1px solid #dbdbdb;
    padding: 24px;
    display: flex;
    flex-direction: column;
    overflow-y: auto;
    background-color: #ffffff;

    @media (max-width: 768px) {
        width: 100%;
        border-right: none;
        border-bottom: 1px solid #dbdbdb;
        min-width: auto;
    }
`;

const RightPanel = styled.div`
    flex: 1;
    display: flex;
    align-items: center;
    justify-content: center;
    overflow: hidden;
    background-color: #000000;
    position: relative;

    @media (max-width: 768px) {
        min-height: 300px;
    }
`;

const ToggleContainer = styled.div`
    display: flex;
    gap: 8px;
    background-color: #efefef;
    padding: 4px;
    border-radius: 10px;
    margin-bottom: 20px;
`;

const ToggleButton = styled.button`
    flex: 1;
    padding: 10px 12px;
    border: none;
    border-radius: 8px;
    background-color: ${props => props.active ? '#ffffff' : 'transparent'};
    color: ${props => props.active ? '#000000' : '#737373'};
    font-weight: ${props => props.active ? '600' : '400'};
    font-size: 14px;
    cursor: pointer;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 8px;
    transition: all 0.2s;
    box-shadow: ${props => props.active ? '0 2px 4px rgba(0, 0, 0, 0.1)' : 'none'};

    &:hover {
        color: #000000;
    }
`;

const PostDetails = styled.div`
    display: flex;
    flex-direction: column;
    gap: 16px;
`;

const UserSection = styled.div`
    display: flex;
    align-items: flex-start;
    gap: 12px;
`;

const UserAvatar = styled.img`
    width: 32px;
    height: 32px;
    border-radius: 50%;
    object-fit: cover;
    flex-shrink: 0;
`;

const TextArea = styled.textarea`
    border: none;
    width: 100%;
    padding: 0;
    font-size: 14px;
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
    background-color: transparent;
    resize: none;
    flex: 1;
    outline: none;
    color: #262626;
    line-height: 1.5;
    min-height: 80px;

    &::placeholder {
        color: #8e8e8e;
    }
`;

const Divider = styled.hr`
    margin: 0;
    border: none;
    border-top: 1px solid #dbdbdb;
`;

const FileSelector = styled.label`
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 12px;
    border-radius: 8px;
    cursor: pointer;
    transition: background-color 0.2s;

    &:hover {
        background-color: #fafafa;
    }
`;

const FileSelectorText = styled.span`
    font-size: 14px;
    color: #262626;
`;

const HiddenInput = styled.input`
    display: none;
`;

const PreviewContainer = styled.div`
    width: 100%;
    height: 100%;
    position: relative;
    display: flex;
    align-items: center;
    justify-content: center;
`;

const PreviewImage = styled.img`
    max-width: 100%;
    max-height: 100%;
    object-fit: contain;
`;

const PreviewVideo = styled.video`
    max-width: 100%;
    max-height: 100%;
    object-fit: contain;
`;

const RemoveButton = styled.button`
    position: absolute;
    top: 16px;
    right: 16px;
    width: 32px;
    height: 32px;
    border-radius: 50%;
    border: none;
    background-color: rgba(0, 0, 0, 0.7);
    color: white;
    cursor: pointer;
    display: flex;
    align-items: center;
    justify-content: center;
    transition: background-color 0.2s;

    &:hover {
        background-color: rgba(0, 0, 0, 0.9);
    }
`;

const EmptyState = styled.div`
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 16px;
    padding: 40px;
`;

const EmptyText = styled.p`
    margin: 0;
    font-size: 14px;
    color: #a8a8a8;
`;

export default Share;