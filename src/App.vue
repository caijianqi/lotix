<template>
  <div class="app-container">
    <router-view />

    <!-- 底部导航栏 -->
    <van-tabbar v-model="activeTab" @change="onTabChange" v-if="showTabbar" safe-area-inset-bottom>
      <van-tabbar-item icon="home-o" to="/">首页</van-tabbar-item>
      <van-tabbar-item icon="user-o" to="/users">用户</van-tabbar-item>
      <van-tabbar-item icon="orders-o" to="/records">投注</van-tabbar-item>
      <van-tabbar-item icon="chart-trending-o" to="/dashboard">分析</van-tabbar-item>
    </van-tabbar>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue';
import { useRoute } from 'vue-router';
import { useAppStore } from '@/stores/app';
import { showLoadingToast, showFailToast, closeToast } from 'vant';

const route = useRoute();
const store = useAppStore();
const activeTab = ref(0);

const showTabbar = computed(() => {
  return ['home', 'users', 'records', 'dashboard', 'open-result'].includes(route.name as string);
});

function onTabChange(index: number) {
  activeTab.value = index;
}

onMounted(async () => {
  const initTimeout = setTimeout(() => {
    if (!store.isInitialized) {
      console.warn('[App] 初始化超时，可能是数据库连接阻塞');
      showFailToast('初始化响应缓慢，请检查系统权限');
    }
  }, 5000);

  try {
    showLoadingToast({ message: '初始化中...', forbidClick: true, duration: 0 });
    console.log('[App] 开始初始化...');
    
    await store.initialize();
    console.log('[App] 数据库初始化完成');
    
    await Promise.all([
      store.loadUsers(),
      store.loadRecords()
    ]);
    console.log('[App] 业务数据加载完成');
    
  } catch (error: any) {
    console.error('[App] 初始化过程中发生严重错误:', error);
    showFailToast({
      message: '初始化失败: ' + (error.message || '未知错误'),
      duration: 5000
    });
  } finally {
    clearTimeout(initTimeout);
    closeToast();
  }
});
</script>

<style>
* {
  margin: 0;
  padding: 0;
  box-sizing: border-box;
}

html, body, #app {
  height: 100%;
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
  background-color: #f7f8fa;
}

.app-container {
  height: 100%;
  display: flex;
  flex-direction: column;
  /* 适配 Android/iOS 状态栏和底部安全区 */
  padding-top: env(safe-area-inset-top);
  padding-bottom: env(safe-area-inset-bottom);
}
</style>