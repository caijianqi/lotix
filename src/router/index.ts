import { createRouter, createWebHashHistory } from 'vue-router';

const router = createRouter({
  history: createWebHashHistory(),
  routes: [
    { path: '/', name: 'home', component: () => import('@/views/HomePage.vue') },
    { path: '/users', name: 'users', component: () => import('@/views/UsersPage.vue') },
    { path: '/records', name: 'records', component: () => import('@/views/RecordsPage.vue') },
    { path: '/records/:id', name: 'record-detail', component: () => import('@/views/RecordDetailPage.vue') },
    { path: '/dashboard', name: 'dashboard', component: () => import('@/views/DashboardPage.vue') },
    { path: '/quick-input', name: 'quick-input', component: () => import('@/views/QuickInputPage.vue') },
    { path: '/open-result', name: 'open-result', component: () => import('@/views/OpenResultPage.vue') },
  ],
});

export default router;