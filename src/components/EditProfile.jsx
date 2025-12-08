import { useContext, useState, useEffect } from "react";
import styled from "styled-components";
import Intercept from "../Tools/refrech";
import { AuthContext } from "../contexts/AuthContext/AuthContext";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import { NotificationManager } from "react-notifications";
import { FiCamera, FiUser, FiMail, FiFileText } from "react-icons/fi";

function EditProfile(props) {
    const navigate = useNavigate();
    const { user, dispatch } = useContext(AuthContext);
    const [description, setDescription] = useState("");
    const [file, setFile] = useState(null);
    const [picture, setPicture] = useState("");
    const [username, setUsername] = useState("");
    const [email, setEmail] = useState("");
    const [isLoading, setIsLoading] = useState(false);
    const axiosJWT = axios.create();
    Intercept(axiosJWT, user, dispatch);

    // User ma'lumotlarini yuklash
    useEffect(() => {
        if (user) {
            setDescription(user.bio || "");
            setPicture(user.profile_picture || "");
            setUsername(user.username || "");
            setEmail(user.email || "");
        }
    }, [user]);

    const EditHandler = async (e) => {
        e.preventDefault();
        setIsLoading(true);

        try {
            const serverFormData = new FormData();
            serverFormData.append('username', username);
            serverFormData.append('email', email);
            serverFormData.append('bio', description);

            if (file) {
                serverFormData.append('profile_picture', file);
            }

            const res = await axiosJWT.put(
                `https://instagram-backend-e175.onrender.com/api/users/${user.id}/`,
                serverFormData,
                {
                    headers: {
                        Authorization: "Bearer " + user.accessToken,
                        'Content-Type': 'multipart/form-data'
                    },
                }
            );

            // Redux state ni yangilash
            dispatch({
                type: "LOGIN_SUCCESS",
                payload: {
                    ...user,
                    ...res.data,
                    accessToken: user.accessToken
                }
            });

            NotificationManager.success("Profile updated successfully!", "Success", 3000);

            // Modal ni yopish
            props.onClose();

            // Agar username o'zgardi bo'lsa, yangi profile ga o'tish
            if (username !== user.username) {
                navigate(`/profile/${username}`);
            } else {
                // Ma'lumotlarni yangilash uchun sahifani refresh qilish
                window.location.reload();
            }
        } catch (error) {
            console.error("Update error:", error);
            NotificationManager.error(
                error.response?.data?.message || error.response?.data?.error || "Failed to update profile",
                "Error",
                3000
            );
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <EditProfileContainer>
            <Header>
                <h2>Edit Profile</h2>
                <button className="closeBtn" onClick={props.onClose} type="button">×</button>
            </Header>

            <Content>
                <ProfileImageSection>
                    <div className="imageWrapper">
                        <img
                            src={picture || "https://cdn-icons-png.flaticon.com/512/149/149071.png"}
                            alt="Profile"
                            className="profileImage"
                        />
                        <label htmlFor="file" className="changePhotoBtn">
                            <FiCamera size={20} />
                            <span>Change Photo</span>
                        </label>
                        <input
                            style={{ display: "none" }}
                            type="file"
                            id="file"
                            accept="image/*"
                            onChange={(e) => {
                                const selectedFile = e.target.files[0];
                                if (selectedFile) {
                                    // File hajmini tekshirish (masalan, 5MB)
                                    if (selectedFile.size > 5 * 1024 * 1024) {
                                        NotificationManager.error("File size should be less than 5MB", "Error", 3000);
                                        return;
                                    }
                                    setFile(selectedFile);
                                    setPicture(URL.createObjectURL(selectedFile));
                                }
                            }}
                        />
                    </div>
                    <p className="username">@{username}</p>
                </ProfileImageSection>

                <FormSection onSubmit={EditHandler}>
                    <InputGroup>
                        <label>Username</label>
                        <div className="inputWrapper">
                            <FiUser className="inputIcon" />
                            <input
                                type="text"
                                placeholder="Enter username"
                                value={username}
                                onChange={(e) => setUsername(e.target.value)}
                                required
                                minLength="3"
                            />
                        </div>
                    </InputGroup>

                    <InputGroup>
                        <label>Email</label>
                        <div className="inputWrapper">
                            <FiMail className="inputIcon" />
                            <input
                                type="email"
                                placeholder="Enter email"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                required
                            />
                        </div>
                    </InputGroup>

                    <InputGroup>
                        <label>Bio</label>
                        <div className="inputWrapper">
                            <FiFileText className="inputIcon" />
                            <textarea
                                placeholder="Tell us about yourself"
                                value={description}
                                onChange={(e) => setDescription(e.target.value)}
                                rows="4"
                                maxLength="150"
                            />
                        </div>
                        <span className="charCount">{description.length}/150</span>
                    </InputGroup>
                </FormSection>
            </Content>

            <Footer>
                <button
                    type="button"
                    className="cancelBtn"
                    onClick={props.onClose}
                    disabled={isLoading}
                >
                    Cancel
                </button>
                <button
                    type="submit"
                    className="saveBtn"
                    onClick={EditHandler}
                    disabled={isLoading}
                >
                    {isLoading ? "Saving..." : "Save Changes"}
                </button>
            </Footer>
        </EditProfileContainer>
    );
}

const EditProfileContainer = styled.div`
    background: white;
    border-radius: 12px;
    width: 100%;
    max-width: 600px;
    max-height: 90vh;
    overflow: hidden;
    display: flex;
    flex-direction: column;
    box-shadow: 0 4px 20px rgba(0, 0, 0, 0.15);

    @media (max-width: 768px) {
        max-width: 95vw;
        max-height: 95vh;
        border-radius: 0;
    }
`;

const Header = styled.div`
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 20px 24px;
    border-bottom: 1px solid #dbdbdb;

    h2 {
        margin: 0;
        font-size: 20px;
        font-weight: 600;
        color: #262626;
    }

    .closeBtn {
        width: 32px;
        height: 32px;
        border: none;
        background: transparent;
        font-size: 32px;
        color: #262626;
        cursor: pointer;
        display: flex;
        align-items: center;
        justify-content: center;
        border-radius: 50%;
        transition: background 0.2s;

        &:hover {
            background: #f0f0f0;
        }
    }
`;

const Content = styled.div`
    flex: 1;
    overflow-y: auto;
    padding: 24px;

    &::-webkit-scrollbar {
        width: 8px;
    }

    &::-webkit-scrollbar-track {
        background: transparent;
    }

    &::-webkit-scrollbar-thumb {
        background: #dbdbdb;
        border-radius: 4px;

        &:hover {
            background: #c7c7c7;
        }
    }
`;

const ProfileImageSection = styled.div`
    display: flex;
    flex-direction: column;
    align-items: center;
    margin-bottom: 32px;

    .imageWrapper {
        position: relative;
        margin-bottom: 16px;
    }

    .profileImage {
        width: 120px;
        height: 120px;
        border-radius: 50%;
        object-fit: cover;
        border: 3px solid #dbdbdb;
    }

    .changePhotoBtn {
        position: absolute;
        bottom: 0;
        right: 0;
        background: #0095f6;
        color: white;
        border: none;
        border-radius: 20px;
        padding: 8px 16px;
        display: flex;
        align-items: center;
        gap: 6px;
        font-size: 14px;
        font-weight: 600;
        cursor: pointer;
        transition: background 0.2s;
        box-shadow: 0 2px 8px rgba(0, 149, 246, 0.3);

        &:hover {
            background: #0081d5;
        }

        span {
            @media (max-width: 480px) {
                display: none;
            }
        }
    }

    .username {
        font-size: 16px;
        font-weight: 600;
        color: #262626;
        margin: 0;
    }
`;

const FormSection = styled.form`
    display: flex;
    flex-direction: column;
    gap: 20px;
`;

const InputGroup = styled.div`
    display: flex;
    flex-direction: column;
    gap: 8px;
    position: relative;

    label {
        font-size: 14px;
        font-weight: 600;
        color: #262626;
    }

    .inputWrapper {
        position: relative;
        display: flex;
        align-items: center;

        .inputIcon {
            position: absolute;
            left: 12px;
            color: #8e8e8e;
            font-size: 18px;
            pointer-events: none;
            z-index: 1;
        }

        input,
        textarea {
            width: 100%;
            padding: 12px 12px 12px 42px;
            border: 1px solid #dbdbdb;
            border-radius: 8px;
            font-size: 14px;
            font-family: inherit;
            outline: none;
            transition: all 0.2s;
            background: #fafafa;

            &:focus {
                background: white;
                border-color: #0095f6;
            }

            &::placeholder {
                color: #8e8e8e;
            }
        }

        textarea {
            resize: vertical;
            min-height: 80px;
            line-height: 1.5;
        }
    }

    .charCount {
        font-size: 12px;
        color: #8e8e8e;
        text-align: right;
    }
`;

const Footer = styled.div`
    display: flex;
    justify-content: flex-end;
    gap: 12px;
    padding: 20px 24px;
    border-top: 1px solid #dbdbdb;
    background: #fafafa;

    button {
        padding: 10px 24px;
        border-radius: 8px;
        font-size: 14px;
        font-weight: 600;
        cursor: pointer;
        transition: all 0.2s;
        border: none;

        &:disabled {
            opacity: 0.5;
            cursor: not-allowed;
        }
    }

    .cancelBtn {
        background: transparent;
        color: #262626;

        &:hover:not(:disabled) {
            background: #efefef;
        }
    }

    .saveBtn {
        background: #0095f6;
        color: white;

        &:hover:not(:disabled) {
            background: #0081d5;
        }
    }
`;

export default EditProfile;