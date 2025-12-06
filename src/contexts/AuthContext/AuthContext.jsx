import { createContext, useEffect, useReducer } from "react";

const INITIAL_STATE = {
    user: JSON.parse(localStorage.getItem("user")) || null,
    error: false,
};

const AuthReducer = (state, action) => {
    switch (action.type) {
        case "LOGIN_SUCCESS":
            return {
                user: action.payload,
                error: false
            };

        case "LOGIN_FAILURE":
            return {
                user: null,
                error: action.payload
            };

        case "LOGOUT":
            return {
                user: null,
                error: false
            };

        case "REFRESH_TOKEN":
            return {
                ...state,
                user: {
                    ...state.user,
                    access: action.payload.access,
                    refresh: action.payload.refresh,
                    accessToken: action.payload.access,
                    refreshToken: action.payload.refresh,
                },
            };

        case "UPDATE_USER":
            return {
                ...state,
                user: {
                    ...state.user,
                    ...action.payload
                }
            };

        case "UNFOLLOW":
            // ✅ following array ichida ID bor deb hisoblaymiz
            return {
                ...state,
                user: {
                    ...state.user,
                    following: state.user?.following?.filter(
                        (followingId) => followingId !== action.payload
                    ) || [],
                },
            };

        case "FOLLOW":
            return {
                ...state,
                user: {
                    ...state.user,
                    following: [...(state.user?.following || []), action.payload],
                },
            };

        default:
            return state;
    }
};

export const AuthContext = createContext();

export const AuthContextProvider = ({ children }) => {
    const [state, dispatch] = useReducer(AuthReducer, INITIAL_STATE);

    useEffect(() => {
        if (state.user) {
            localStorage.setItem("user", JSON.stringify(state.user));
        } else {
            localStorage.removeItem("user");
        }
    }, [state.user]);

    return (
        <AuthContext.Provider
            value={{ user: state.user, error: state.error, dispatch }}
        >
            {children}
        </AuthContext.Provider>
    );
};