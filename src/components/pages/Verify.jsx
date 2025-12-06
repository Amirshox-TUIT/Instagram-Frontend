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
    const [resending, setResending] = useState(false);
    const inputRefs = useRef([]);

    const email = location.state?.email || "";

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

        // Auto focus next input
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

        // Focus last filled input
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
            const response = await axios.post(
                "http://localhost:8000/api/users/verify-email/",
                {
                    email: email,
                    code: verificationCode
                }
            );

            NotificationManager.success("Email verified successfully!", "Success", 3000);

            setTimeout(() => {
                navigate("/login");
            }, 1500);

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

    const handleResendCode = async () => {
        setResending(true);

        try {
            await axios.post(
                "http://localhost:8000/api/users/resend-verification/",
                { email: email }
            );

            NotificationManager.success("Verification code resent", "Success", 3000);
            setCode(["", "", "", "", "", ""]);
            inputRefs.current[0]?.focus();

        } catch (error) {
            console.error("Resend error:", error);
            const errorMessage = error.response?.data?.message || "Failed to resend code";
            NotificationManager.error(errorMessage, "Error", 3000);
        } finally {
            setResending(false);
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

                <ResendSection>
                    <p>Didn't receive the code?</p>
                    <ResendButton
                        onClick={handleResendCode}
                        disabled={resending}
                    >
                        {resending ? "Resending..." : "Resend Code"}
                    </ResendButton>
                </ResendSection>

                <BackToLogin onClick={() => navigate("/login")}>
                    Back to Login
                </BackToLogin>
            </VerifyCard>
        </VerifyContainer>
    );
}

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

    @media (max-width: 480px) {
        padding: 32px 24px;
    }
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

const CodeInputWrapper = styled.div`
    display: flex;
    gap: 12px;
    justify-content: center;
    margin-bottom: 32px;

    @media (max-width: 480px) {
        gap: 8px;
    }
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

    @media (max-width: 480px) {
        width: 40px;
        height: 50px;
        font-size: 20px;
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
    transition: all 0.3s;
    margin-bottom: 24px;

    &:hover:not(:disabled) {
        transform: translateY(-2px);
        box-shadow: 0 8px 20px rgba(102, 126, 234, 0.4);
    }

    &:disabled {
        opacity: 0.6;
        cursor: not-allowed;
    }
`;

const ResendSection = styled.div`
    margin-bottom: 24px;

    p {
        font-size: 14px;
        color: #8e8e8e;
        margin: 0 0 8px 0;
    }
`;

const ResendButton = styled.button`
    background: none;
    border: none;
    color: #667eea;
    font-size: 14px;
    font-weight: 600;
    cursor: pointer;
    transition: opacity 0.2s;

    &:hover:not(:disabled) {
        opacity: 0.7;
        text-decoration: underline;
    }

    &:disabled {
        opacity: 0.5;
        cursor: not-allowed;
    }
`;

const BackToLogin = styled.button`
    background: none;
    border: none;
    color: #8e8e8e;
    font-size: 14px;
    cursor: pointer;
    transition: color 0.2s;

    &:hover {
        color: #262626;
        text-decoration: underline;
    }
`;

export default VerifyEmail;