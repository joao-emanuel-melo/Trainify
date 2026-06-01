import {
  Routes,
  Route,
  Navigate,
  useLocation,
  useNavigate,
} from "react-router-dom";
import { motion, AnimatePresence } from "motion/react";
import Sidebar from "./components/Sidebar";
import TopBar from "./components/TopBar";
import AuthRouter from "./components/AuthRouter";
import Home from "./pages/Home";
import Courses from "./pages/Courses";
import CourseBuilder from "./pages/CourseBuilder";
import CourseDetail from "./pages/CourseDetail";
import Analytics from "./pages/Analytics";
import IAAssistant from "./pages/IAAssistant";
import Settings from "./pages/Settings";
import Profile from "./pages/Profile";
import Notifications from "./pages/Notifications";
import CourseContent from "./pages/CourseContent";
import CourseAssessment from "./pages/CourseAssessment";
import Certifications from "./pages/Certifications";
import Support from "./pages/Support";
import Users from "./pages/Users";
import LessonPlayer from "./pages/LessonPlayer";
import Forum from "./pages/Forum";
import { useAuthStore } from "./store/authStore";
import { useThemeStore } from "./store/themeStore";
import AIChatWidget from "./components/AIChatWidget";
import { useState } from "react";

function ProtectedRoute({
  children,
  allowedRoles,
}: {
  children: React.ReactNode;
  allowedRoles?: string[];
}) {
  const { isAuthenticated, user } = useAuthStore();
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  if (allowedRoles && user && !allowedRoles.includes(user.role))
    return <Navigate to="/unauthorized" replace />;
  return children;
}

export default function App() {
  const { isAuthenticated } = useAuthStore();
  const { isDarkMode, toggleDarkMode } = useThemeStore();
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  if (!isAuthenticated) {
    return <AuthRouter />;
  }

  const activeTab = location.pathname.split("/")[1] || "home";

  return (
    <div className="flex h-screen bg-surface-bright transition-colors duration-200 overflow-hidden">
      <Sidebar
        activeTab={activeTab}
        onTabChange={(tab) => navigate(`/${tab === "home" ? "" : tab}`)}
        isCollapsed={isSidebarCollapsed}
      />

      <div
        className="flex-1 flex flex-col transition-all duration-300 overflow-hidden"
        style={{ marginLeft: isSidebarCollapsed ? "80px" : "260px" }}
      >
        <TopBar
          onNotify={() => navigate("/notifications")}
          onSupport={() => navigate("/support")}
          onSettings={() => navigate("/settings")}
          onProfile={() => navigate("/profile")}
          isSidebarCollapsed={isSidebarCollapsed}
          toggleSidebar={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
          isDarkMode={isDarkMode}
          toggleDarkMode={toggleDarkMode}
        />

        <main className="flex-1 overflow-y-auto w-full">
          <div className="px-8 py-8 max-w-[1440px] mx-auto">
            <AnimatePresence mode="wait">
              <motion.div
                key={location.pathname}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.3 }}
              >
                <Routes location={location} key={location.pathname}>
                  <Route
                    path="/"
                    element={
                      <ProtectedRoute>
                        <Home />
                      </ProtectedRoute>
                    }
                  />
                  <Route path="/home" element={<Navigate to="/" replace />} />

                  <Route
                    path="/courses"
                    element={
                      <ProtectedRoute>
                        <Courses onSelectCourse={() => navigate("/content")} />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/courses/builder"
                    element={
                      <ProtectedRoute allowedRoles={['ADMIN', 'INSTRUCTOR']}>
                        <CourseBuilder />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/courses/:id"
                    element={
                      <ProtectedRoute>
                        <CourseDetail />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/content"
                    element={
                      <ProtectedRoute>
                        <CourseContent
                          onBack={() => navigate("/courses")}
                          onAssessment={() => navigate("/assessment")}
                        />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/courses/:id/learn"
                    element={
                      <ProtectedRoute>
                        <LessonPlayer />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/courses/:id/forum"
                    element={
                      <ProtectedRoute>
                        <Forum />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/assessment"
                    element={
                      <ProtectedRoute>
                        <CourseAssessment onBack={() => navigate("/content")} />
                      </ProtectedRoute>
                    }
                  />

                  <Route
                    path="/dashboards"
                    element={
                      <ProtectedRoute>
                        <Analytics />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/certifications"
                    element={
                      <ProtectedRoute>
                        <Certifications />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/assistant"
                    element={
                      <ProtectedRoute>
                        <IAAssistant />
                      </ProtectedRoute>
                    }
                  />

                  <Route
                    path="/users"
                    element={
                      <ProtectedRoute allowedRoles={['ADMIN', 'MANAGER']}>
                        <Users />
                      </ProtectedRoute>
                    }
                  />

                  <Route
                    path="/settings"
                    element={
                      <ProtectedRoute>
                        <Settings />
                      </ProtectedRoute>
                    }
                  />

                  <Route
                    path="/profile"
                    element={
                      <ProtectedRoute>
                        <Profile />
                      </ProtectedRoute>
                    }
                  />

                  <Route
                    path="/notifications"
                    element={
                      <ProtectedRoute>
                        <Notifications />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/support"
                    element={
                      <ProtectedRoute>
                        <Support />
                      </ProtectedRoute>
                    }
                  />

                  <Route
                    path="/unauthorized"
                    element={
                      <div className="flex items-center justify-center h-full">
                        <h1 className="text-2xl font-bold">
                          Acesso Negado (403)
                        </h1>
                      </div>
                    }
                  />
                  <Route path="*" element={<Navigate to="/" replace />} />
                </Routes>
              </motion.div>
            </AnimatePresence>
          </div>
        </main>
      </div>
      <AIChatWidget />
    </div>
  );
}
