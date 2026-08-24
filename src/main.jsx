import React from "react";
import ReactDOM from "react-dom/client";
import "./index.css";
import "./i18n/config"; // initialize react-i18next
import { createBrowserRouter, RouterProvider } from "react-router";
import Layout from "./Layout.jsx";
import { AuthProvider } from "./context/AuthContext.jsx";

// Pages
import { Home } from "./pages/Home.jsx";
import { SearchBrowse } from "./pages/SearchBrowse.jsx";
import { ItemDetail } from "./pages/ItemDetail.jsx";
import { ReportItem } from "./pages/ReportItem.jsx";
import { ProfilePage } from "./pages/ProfilePage.jsx";
import { Login, Register } from "./pages/AuthPages.jsx";
import { AdminDashboard } from "./pages/AdminDashboard.jsx";
import { StaffCustody } from "./pages/StaffCustody.jsx";
import { ModerationQueue } from "./pages/ModerationQueue.jsx";
import { QABoard } from "./pages/QABoard.jsx";
import { AskQuestion } from "./pages/AskQuestion.jsx";
import { QuestionDetail } from "./pages/QuestionDetail.jsx";
import { UserQADashboard } from "./pages/UserQADashboard.jsx";
import { AdminQAManagement } from "./pages/AdminQAManagement.jsx";
import NotFound from "./pages/NotFound.jsx";

const router = createBrowserRouter([
  {
    path: "/",
    element: <Layout />,
    children: [
      {
        path: "/",
        element: <Home />,
      },
      {
        path: "/search",
        element: <SearchBrowse />,
      },
      {
        path: "/items/:id",
        element: <ItemDetail />,
      },
      {
        path: "/report",
        element: <ReportItem />,
      },
      {
        path: "/qa",
        element: <QABoard />,
      },
      {
        path: "/qa/ask",
        element: <AskQuestion />,
      },
      {
        path: "/qa/:id",
        element: <QuestionDetail />,
      },
      {
        path: "/dashboard/qa",
        element: <UserQADashboard />,
      },
      {
        path: "/admin/qa",
        element: <AdminQAManagement />,
      },
      {
        path: "/profile",
        element: <ProfilePage />,
      },
      {
        path: "/auth/login",
        element: <Login />,
      },
      {
        path: "/auth/register",
        element: <Register />,
      },
      {
        path: "/admin",
        element: <AdminDashboard />,
      },
      {
        path: "/staff/custody",
        element: <StaffCustody />,
      },
      {
        path: "/moderation",
        element: <ModerationQueue />,
      },
      {
        path: "*",
        element: <NotFound />,
      },
    ],
  },
]);

const root = document.getElementById("root");

ReactDOM.createRoot(root).render(
  <React.StrictMode>
    <AuthProvider>
      <RouterProvider router={router} />
    </AuthProvider>
  </React.StrictMode>
);
