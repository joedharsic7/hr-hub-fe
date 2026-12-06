import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppLayout } from '@/components/layout/AppLayout';
import { ProtectedRoute, RoleHomeRedirect } from './ProtectedRoute';
import { LoginPage } from '@/pages/auth/LoginPage';
import { RegisterOrgPage } from '@/pages/auth/RegisterOrgPage';
import { OwnerDashboardPage } from '@/pages/owner/OwnerDashboardPage';
import { OrgDetailPage } from '@/pages/owner/OrgDetailPage';
import { AdminDashboardPage } from '@/pages/admin/AdminDashboardPage';
import { AdminProjectsPage } from '@/pages/admin/AdminProjectsPage';
import { AdminProjectDetailPage } from '@/pages/admin/AdminProjectDetailPage';
import { AdminUsersPage } from '@/pages/admin/AdminUsersPage';
import { AdminUserDetailPage } from '@/pages/admin/AdminUserDetailPage';
import { AdminLeavesPage } from '@/pages/admin/AdminLeavesPage';
import { EmployeeDashboardPage } from '@/pages/employee/EmployeeDashboardPage';
import { AttendanceCalendarPage } from '@/pages/employee/AttendanceCalendarPage';
import { LeavesPage } from '@/pages/employee/LeavesPage';
import { ProjectsPage } from '@/pages/employee/ProjectsPage';
import { TimesheetsPage } from '@/pages/employee/TimesheetsPage';
import { ProfilePage } from '@/pages/shared/ProfilePage';

export const AppRouter: React.FC = () => {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterOrgPage />} />
        <Route path="/" element={<RoleHomeRedirect />} />

        <Route
          element={
            <ProtectedRoute>
              <AppLayout />
            </ProtectedRoute>
          }
        >
          {/* Application Owner Routes */}
          <Route
            path="/owner"
            element={
              <ProtectedRoute allowed={['owner']}>
                <OwnerDashboardPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/owner/companies/:companyId"
            element={
              <ProtectedRoute allowed={['owner']}>
                <OrgDetailPage />
              </ProtectedRoute>
            }
          />

          {/* Org Super Admin / Admin Routes */}
          <Route
            path="/admin"
            element={
              <ProtectedRoute allowed={['admin']}>
                <AdminDashboardPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/projects"
            element={
              <ProtectedRoute allowed={['admin']}>
                <AdminProjectsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/projects/:projectId"
            element={
              <ProtectedRoute allowed={['admin']}>
                <AdminProjectDetailPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/users"
            element={
              <ProtectedRoute allowed={['admin']}>
                <AdminUsersPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/users/:userId"
            element={
              <ProtectedRoute allowed={['admin']}>
                <AdminUserDetailPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/leaves"
            element={
              <ProtectedRoute allowed={['admin']}>
                <AdminLeavesPage />
              </ProtectedRoute>
            }
          />

          {/* Standard Employee Routes */}
          <Route
            path="/dashboard"
            element={
              <ProtectedRoute allowed={['user']}>
                <EmployeeDashboardPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/attendance"
            element={
              <ProtectedRoute allowed={['user']}>
                <AttendanceCalendarPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/leaves"
            element={
              <ProtectedRoute allowed={['user']}>
                <LeavesPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/projects"
            element={
              <ProtectedRoute allowed={['user']}>
                <ProjectsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/timesheets"
            element={
              <ProtectedRoute allowed={['user']}>
                <TimesheetsPage />
              </ProtectedRoute>
            }
          />

          {/* Shared Profile Route */}
          <Route path="/profile" element={<ProfilePage />} />
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
};
