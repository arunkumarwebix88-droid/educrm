/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { AuthProvider, AuthGuard } from './components/AuthGuard';
import { Layout } from './components/Layout';
import { Dashboard } from './pages/Dashboard';
import { Reception } from './pages/Reception';
import { Counselling } from './pages/Counselling';
import { Admission } from './pages/Admission';
import { Marksheet } from './pages/Marksheet';
import { SocialMedia } from './pages/SocialMedia';
import { Branches } from './pages/Branches';
import { Settings } from './pages/Settings';
import { StudentDetails } from './pages/StudentDetails';
import { Reports } from './pages/Reports';

import { ErrorBoundary } from './components/ErrorBoundary';

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <Router>
          <Routes>
          <Route path="/" element={
            <AuthGuard>
              <Layout>
                <Dashboard />
              </Layout>
            </AuthGuard>
          } />
          <Route path="/student/:id" element={
            <AuthGuard>
              <Layout>
                <StudentDetails />
              </Layout>
            </AuthGuard>
          } />
          <Route path="/reception" element={
            <AuthGuard allowedRoles={['super_admin', 'branch_admin', 'receptionist']}>
              <Layout>
                <Reception />
              </Layout>
            </AuthGuard>
          } />
          <Route path="/counselling" element={
            <AuthGuard allowedRoles={['super_admin', 'branch_admin', 'counsellor']}>
              <Layout>
                <Counselling />
              </Layout>
            </AuthGuard>
          } />
          <Route path="/admission" element={
            <AuthGuard allowedRoles={['super_admin', 'branch_admin', 'admission_manager']}>
              <Layout>
                <Admission />
              </Layout>
            </AuthGuard>
          } />
          <Route path="/marksheet" element={
            <AuthGuard allowedRoles={['super_admin', 'branch_admin', 'marksheet_dept']}>
              <Layout>
                <Marksheet />
              </Layout>
            </AuthGuard>
          } />
          <Route path="/social-media" element={
            <AuthGuard allowedRoles={['super_admin', 'branch_admin', 'social_media']}>
              <Layout>
                <SocialMedia />
              </Layout>
            </AuthGuard>
          } />
          <Route path="/branches" element={
            <AuthGuard allowedRoles={['super_admin']}>
              <Layout>
                <Branches />
              </Layout>
            </AuthGuard>
          } />
          <Route path="/settings" element={
            <AuthGuard allowedRoles={['super_admin', 'branch_admin']}>
              <Layout>
                <Settings />
              </Layout>
            </AuthGuard>
          } />
          <Route path="/reports" element={
            <AuthGuard allowedRoles={['super_admin', 'branch_admin']}>
              <Layout>
                <Reports />
              </Layout>
            </AuthGuard>
          } />
        </Routes>
      </Router>
    </AuthProvider>
    </ErrorBoundary>
  );
}



