import Home from "./components/pages/Home";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import GlobalStyles from "./components/GlobalStyle";
import Login from "./components/pages/Login";
import Signup from "./components/pages/Signup";
import Profile from "./components/pages/Profile";
import { useContext, useState, useCallback } from "react";
import { AuthContext } from "./contexts/AuthContext/AuthContext";
import { NotificationContainer } from "react-notifications";
import Chat from './components/Chat';
import MyChats from "./components/MyChats";
import Reels from "./components/Reels";
import MyContents from "./components/MyContents";
import Verify from "./components/pages/Verify";


function App() {
  const { user } = useContext(AuthContext);
  const [rerenderFeed, setRerenderFeed] = useState(0);
  const handleChange = useCallback((newValue) => {
    setRerenderFeed(newValue);
  }, []);
  return (
    <>
      <GlobalStyles />
      <NotificationContainer />
      <BrowserRouter>
        <Routes>
          <Route
            path="/"
            element={
              user ? (
                <Home rerenderFeed={rerenderFeed} onChange={handleChange} />
              ) : (
                <Navigate to="/login" />
              )
            }
          />
          <Route
            path="/login"
            element={user ? <Navigate to="/" /> : <Login />}
          />
            <Route
                path="/verify"
                element={user ? <Navigate to="/" /> : <Verify />}
            />
           <Route
            path="/signup"
            element={user ? <Navigate to="/" /> : <Signup />}
          />
          <Route
            path="/profile/:username"
            element={
              user ? (
                <Profile rerenderFeed={rerenderFeed} onChange={handleChange} />
              ) : (
                <Navigate to="/login" />
              )
            }
          />
          <Route path="*" element={<Navigate to="/" />} />
            <Route path="/chat/:username" element={<Chat />} />
            <Route path="/messages" element={<MyChats />} />
            <Route path="/reels" element={<Reels />} />
            <Route path="/mycontents" element={<MyContents />} />
        </Routes>
      </BrowserRouter>
    </>
  );
}

export default App;
