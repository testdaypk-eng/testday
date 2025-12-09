import { Routes, Route, Navigate } from 'react-router-dom';
import LoginPage from './pages/Login';
import AdminLayout from './components/Admin/AdminLayout';
import Dashboard from './pages/Admin/Dashboard';
import SubjectChapterManager from './pages/Admin/SubjectChapterManager';
import QuestionBank from './pages/Admin/QuestionBank';
import TestSelection from './pages/TestSelection';
import TestTaker from './pages/TestTaker';
import NotFound from './pages/NotFound';
import AuthProvider from './contexts/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';
import GradingList from './pages/Admin/GradingList';
import GradingDetail from './pages/Admin/GradingDetail';
import ManageClasses from './pages/Admin/ManageClasses';
import Home from './pages/Home';

function App() {
  return (
    <AuthProvider>
      <Routes>
        {/* --- Public Routes --- */}
        <Route path="/" element={<Home />} /> 
        <Route path="/login" element={<LoginPage />} />
        
        {/* Public Exam Generator (Moved out of Admin) */}
        <Route path="/generator" element={
            // We wrap it in a Box or Layout if needed, but Dashboard is self-contained
            <div style={{ padding: '20px', maxWidth: '1200px', margin: '0 auto' }}>
                <Dashboard />
            </div>
        } />

        {/* Public Live Test Routes */}
        <Route path="/test" element={<TestSelection />} />
        <Route path="/exam/:sessionId" element={<TestTaker />} />
        
        {/* Redirect /admin to the first admin page */}
        <Route path="/admin" element={<Navigate to="/admin/questions" replace />} />

        {/* --- Admin Protected Routes (Only for Content Creation) --- */}
        <Route
          path="/admin"
          element={
            <ProtectedRoute>
              <AdminLayout />
            </ProtectedRoute>
          }
        >
          {/* Admin pages */}
          <Route path="questions" element={<QuestionBank />} />
          <Route path="manage-classes" element={<ManageClasses />} />
          <Route path="manage-subjects" element={<SubjectChapterManager />} />
          <Route path="grading" element={<GradingList />} />
          <Route path="grading/:sessionId" element={<GradingDetail />} />
        </Route>

        {/* --- Catch-all 404 Page --- */}
        <Route path="*" element={<NotFound />} />
      </Routes>
    </AuthProvider>
  )
}

export default App;