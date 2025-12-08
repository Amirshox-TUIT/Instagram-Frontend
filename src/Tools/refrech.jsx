// refrech.js
import axios from "axios";

const Intercept = (instance, user, dispatch) => {
    const refreshToken = async () => {
        try {
            const res = await axios.post("https://instagram-backend-e175.onrender.com/api/refresh/", {
                refresh: user?.refresh || user?.refreshToken,
            });

            dispatch({
                type: "REFRESH_TOKEN",
                payload: {
                    access: res.data.access,
                    refresh: res.data.refresh || user?.refresh,
                }
            });

            return res.data;
        } catch (err) {
            console.error("Token refresh failed:", err);
            dispatch({ type: "LOGOUT" });
            localStorage.removeItem("user");
            window.location.href = "/login";
            throw err;
        }
    };

    instance.interceptors.request.use(async (config) => {
        if (!user) return config;

        const accessToken = user?.access || user?.accessToken;

        if (!accessToken) return config;

        try {
            const tokenParts = JSON.parse(atob(accessToken.split('.')[1]));
            const now = Math.ceil(Date.now() / 1000);

            if (tokenParts.exp < now) {
                const data = await refreshToken();
                config.headers["Authorization"] = "Bearer " + data.access;
            } else {
                config.headers["Authorization"] = "Bearer " + accessToken;
            }
        } catch {
            config.headers["Authorization"] = "Bearer " + accessToken;
        }

        return config;
    });

    instance.interceptors.response.use(
        (response) => response,
        async (error) => {
            const originalRequest = error.config;
            if (error.response?.status === 401 && !originalRequest._retry) {
                originalRequest._retry = true;
                try {
                    const data = await refreshToken();
                    originalRequest.headers["Authorization"] = "Bearer " + data.access;
                    return instance(originalRequest);
                } catch (err) {
                    return Promise.reject(err);
                }
            }
            return Promise.reject(error);
        }
    );

    return instance;
};

export default Intercept;
