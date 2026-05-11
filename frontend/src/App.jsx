import { Routes, Route, Navigate } from 'react-router-dom';
import Landing from './pages/Landing.jsx';
import Login from './pages/Login.jsx';
import Submit from './pages/Submit.jsx';
import Placeholder from './pages/Placeholder.jsx';
import AdminLayout from './pages/admin/AdminLayout.jsx';
import Dashboard from './pages/admin/Dashboard.jsx';
import Pending from './pages/admin/Pending.jsx';
import Upload from './pages/admin/Upload.jsx';
import FormBuilder from './pages/admin/FormBuilder.jsx';
import Audit from './pages/admin/Audit.jsx';
import Users from './pages/admin/Users.jsx';

export default function App() {
  return (
    <Routes>
      <Route path="/"       element={<Landing />} />
      <Route path="/submit" element={<Submit />} />
      <Route path="/login"  element={<Login />} />

      <Route path="/admin" element={<AdminLayout />}>
        <Route index element={<Navigate to="dashboard" replace />} />
        <Route path="dashboard"    element={<Dashboard />} />
        <Route path="pending"      element={<Pending />} />
        <Route path="upload"       element={<Upload />} />
        <Route path="form-builder" element={<FormBuilder />} />
        <Route path="audit"        element={<Audit />} />
        <Route path="users"        element={<Users />} />
      </Route>

      <Route path="*" element={<Placeholder title="Page not found" />} />
    </Routes>
  );
}
