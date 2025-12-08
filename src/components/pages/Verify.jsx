import React, { useState, useRef, useEffect } from "react";
import styled from "styled-components";
import { useNavigate, useLocation } from "react-router-dom";
import axios from "axios";
import { NotificationManager } from "react-notifications";
import { MdEmail } from "react-icons/md";

function VerifyEmail() {
    const navigate = useNavigate();
    const location = useLocation();
    const [code, setCode] = useState(["", "", "", "", "", ""]);
    const [loading, setLoading] = useState(false);
    const inputRefs = useRef([]);

    const email = location.state?.email || "";
    const backendCode = location.state?.code || ""; // backenddan kelgan code

    useEffect(() => {
        if (!email) {
            NotificationManager.error("Please register first", "Error", 3000);
            navigate("/register");
        }
    }, [email, navigate]);

    const handleChange = (index, value) => {
        if (!/^\d*$/.test(value)) return;

        const newCode = [...code];
        newCode[index] = value;
        setCode(newCode);

        if (value && index < 5) {
            inputRefs.current[index + 1]?.focus();
        }
    };

    const handleKeyDown = (index, e) => {
        if (e.key === "Backspace" && !code[index] && index > 0) {
            inputRefs.current[index - 1]?.focus();
        }
    };

    const handlePaste = (e) => {
        e.preventDefault();
        const pastedData = e.clipboardData.getData("text").slice(0, 6);
        if (!/^\d+$/.test(pastedData)) return;

        const newCode = pastedData.split("");
        while (newCode.length < 6) newCode.push("");
        setCode(newCode);

        const lastIndex = Math.min(pastedData.length, 5);
        inputRefs.current[lastIndex]?.focus();
    };

    const handleVerify = async () => {
        const verificationCode = code.join("");

        if (verificationCode.length !== 6) {
            NotificationManager.warning("Please enter all 6 digits", "Warning", 3000);
            return;
        }

        setLoading(true);

        try {
            await axios.post(
                "https://instagram-backend-e175.onrender.com/api/users/verify/",
                { email: email, code: verificationCode }
            );

            NotificationManager.success("Email verified successfully!", "Success", 3000);

            setTimeout(() => {
                navigate("/login");
            }, 1000);

        } catch (error) {
            console.error("Verification error:", error);
            const errorMessage = error.response?.data?.message || "Invalid verification code";
            NotificationManager.error(errorMessage, "Error", 3000);
            setCode(["", "", "", "", "", ""]);
            inputRefs.current[0]?.focus();
        } finally {
            setLoading(false);
        }
    };

    return (
        <VerifyContainer>
            <VerifyCard>
                <IconWrapper>
                    <MdEmail size={64} />
                </IconWrapper>

                <Title>Verify Your Email</Title>
                <Subtitle>
                    We've sent a 6-digit verification code to
                    <br />
                    <strong>{email}</strong>
                </Subtitle>

                {/* Dev/testing uchun backend code ko‘rsatish */}
                {backendCode && (
                    <DevCodeDisplay>
                        <strong>Dev Code: </strong>{backendCode}
                    </DevCodeDisplay>
                )}

                <CodeInputWrapper>
                    {code.map((digit, index) => (
                        <CodeInput
                            key={index}
                            ref={(el) => (inputRefs.current[index] = el)}
                            type="text"
                            maxLength={1}
                            value={digit}
                            onChange={(e) => handleChange(index, e.target.value)}
                            onKeyDown={(e) => handleKeyDown(index, e)}
                            onPaste={handlePaste}
                            autoFocus={index === 0}
                        />
                    ))}
                </CodeInputWrapper>

                <VerifyButton
                    onClick={handleVerify}
                    disabled={loading || code.some(d => !d)}
                >
                    {loading ? "Verifying..." : "Verify Email"}
                </VerifyButton>

                <BackToLogin onClick={() => navigate("/login")}>
                    Back to Login
                </BackToLogin>
            </VerifyCard>
        </VerifyContainer>
    );
}

// ==== STYLED COMPONENTS ====

const VerifyContainer = styled.div`
    display: flex;
    align-items: center;
    justify-content: center;
    min-height: 100vh;
    background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
    padding: 20px;
`;

const VerifyCard = styled.div`
    background: white;
    border-radius: 16px;
    padding: 48px 40px;
    box-shadow: 0 20px 60px rgba(0, 0, 0, 0.3);
    max-width: 450px;
    width: 100%;
    text-align: center;
`;

const IconWrapper = styled.div`
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 100px;
    height: 100px;
    background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
    border-radius: 50%;
    margin-bottom: 24px;
    color: white;
`;

const Title = styled.h1`
    font-size: 28px;
    font-weight: 700;
    color: #262626;
    margin: 0 0 12px 0;
`;

const Subtitle = styled.p`
    font-size: 14px;
    color: #8e8e8e;
    margin: 0 0 32px 0;
    line-height: 1.6;

    strong {
        color: #262626;
        font-weight: 600;
    }
`;

const DevCodeDisplay = styled.p`
    font-size: 16px;
    color: red;
    margin-bottom: 16px;
`;

const CodeInputWrapper = styled.div`
    display: flex;
    gap: 12px;
    justify-content: center;
    margin-bottom: 32px;
`;

const CodeInput = styled.input`
    width: 50px;
    height: 60px;
    border: 2px solid #dbdbdb;
    border-radius: 12px;
    text-align: center;
    font-size: 24px;
    font-weight: 700;
    color: #262626;
    outline: none;
    transition: all 0.2s;

    &:focus {
        border-color: #667eea;
        box-shadow: 0 0 0 4px rgba(102, 126, 234, 0.1);
    }
`;

const VerifyButton = styled.button`
    width: 100%;
    padding: 14px;
    background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
    color: white;
    border: none;
    border-radius: 10px;
    font-size: 16px;
    font-weight: 600;
    cursor: pointer;
    margin-bottom: 24px;

    &:disabled {
        opacity: 0.6;
        cursor: not-allowed;
    }
`;

const BackToLogin = styled.button`
    background: none;
    border: none;
    color: #8e8e8e;
    font-size: 14px;
    cursor: pointer;

    &:hover {
        color: #262626;
        text-decoration: underline;
    }
`;

export default VerifyEmail;
