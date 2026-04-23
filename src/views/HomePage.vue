<template>
  <div class="page">
    <van-nav-bar title="数筹管理终端" fixed safe-area-inset-top />

    <div class="main">
      <!-- 核心统计看板 (与分析页风格一致) -->
      <div class="hero-stats">
        <div class="h-stat-card total">
          <div class="h-stat-info">
            <span class="h-label">用户总数</span>
            <span class="h-value">{{ store.users.length }}</span>
          </div>
          <van-icon name="manager-o" class="h-icon" />
        </div>
        <div class="h-stat-card active">
          <div class="h-stat-info">
            <span class="h-label">今日参与</span>
            <span class="h-value">{{ todayUserCount }}</span>
          </div>
          <van-icon name="fire-o" class="h-icon" />
        </div>
        <div class="h-stat-card today">
          <div class="h-stat-info">
            <span class="h-label">今日投注</span>
            <span class="h-value">¥{{ todayAmount }}</span>
          </div>
          <van-icon name="chart-trending-o" class="h-icon" />
        </div>
      </div>

      <!-- 功能操作矩阵 -->
      <div class="action-card">
        <div class="card-header">
          <div class="h-line"></div>
          <span class="h-title">核心业务管理</span>
        </div>
        
        <div class="action-grid">
          <div class="action-item" @click="router.push('/quick-input')">
            <div class="icon-wrap purple">
              <van-icon name="edit" />
            </div>
            <span>快捷录入</span>
          </div>

          <div class="action-item" @click="router.push('/records')">
            <div class="icon-wrap blue">
              <van-icon name="todo-list-o" />
            </div>
            <span>投注记录</span>
          </div>

          <div class="action-item" @click="router.push('/dashboard')">
            <div class="icon-wrap green">
              <van-icon name="bar-chart-o" />
            </div>
            <span>数据分析</span>
          </div>

          <div class="action-item" @click="router.push('/open-result')">
            <div class="icon-wrap orange">
              <van-icon name="award-o" />
            </div>
            <span>开奖结果</span>
          </div>

          <div class="action-item" @click="router.push('/users')">
            <div class="icon-wrap cyan">
              <van-icon name="user-circle-o" />
            </div>
            <span>用户管理</span>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { useRouter } from 'vue-router';
import { useAppStore } from '@/stores/app';

const router = useRouter();
const store = useAppStore();

const todayAmount = computed(() => {
  const today = new Date().toISOString().split('T')[0];
  const amt = store.records
    .filter(r => r.bet_date.startsWith(today))
    .reduce((sum, r) => sum + Number(r.total_amount), 0);
  return amt.toFixed(2);
});

const todayUserCount = computed(() => {
  const today = new Date().toISOString().split('T')[0];
  const uniqueUsers = new Set(
    store.records
      .filter(r => r.bet_date.startsWith(today))
      .map(r => r.user_id)
  );
  return uniqueUsers.size;
});
</script>

<style scoped>
.page { min-height: 100vh; background: #f4f6f8; }
.main { padding: 46px 0 20px; }

/* 核心统计卡片 (同步自分析页风格) */
.hero-stats {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 10px;
  padding: 16px;
}

.h-stat-card {
  position: relative;
  border-radius: 12px;
  padding: 12px 8px;
  color: #fff;
  overflow: hidden;
  box-shadow: 0 4px 12px rgba(0,0,0,0.1);
  min-height: 85px;
  display: flex;
  align-items: center;
}

.h-stat-card.total { background: linear-gradient(135deg, #4b6cb7 0%, #182848 100%); }
.h-stat-card.active { background: linear-gradient(135deg, #11998e 0%, #38ef7d 100%); }
.h-stat-card.today { background: linear-gradient(135deg, #f093fb 0%, #f5576c 100%); }

.h-stat-info { position: relative; z-index: 2; }
.h-label { display: block; font-size: 10px; opacity: 0.8; margin-bottom: 4px; }
.h-value { font-size: 15px; font-weight: 800; font-family: monospace; }

.h-icon {
  position: absolute;
  right: -5px;
  bottom: -5px;
  font-size: 44px;
  opacity: 0.15;
  transform: rotate(-15deg);
}

/* 功能矩阵卡片 */
.action-card {
  background: #fff;
  margin: 0 16px 20px;
  border-radius: 20px;
  padding: 20px 16px;
  box-shadow: 0 4px 20px rgba(0,0,0,0.05);
}

.card-header { display: flex; align-items: center; gap: 10px; margin-bottom: 24px; }
.h-line { width: 4px; height: 18px; background: #764ba2; border-radius: 2px; }
.h-title { font-size: 16px; font-weight: bold; color: #323233; }

.action-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 24px 12px;
}

.action-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  transition: transform 0.1s;
}
.action-item:active { transform: scale(0.95); }
.action-item span { font-size: 12px; color: #646566; font-weight: 500; }

.icon-wrap {
  width: 52px;
  height: 52px;
  border-radius: 16px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 26px;
  color: #fff;
  box-shadow: 0 4px 12px rgba(0,0,0,0.12);
}

/* 渐变图标背景 */
.icon-wrap.purple { background: linear-gradient(135deg, #667eea, #764ba2); }
.icon-wrap.blue { background: linear-gradient(135deg, #2193b0, #6dd5ed); }
.icon-wrap.green { background: linear-gradient(135deg, #11998e, #38ef7d); }
.icon-wrap.orange { background: linear-gradient(135deg, #ff9966, #ff5e62); }
.icon-wrap.cyan { background: linear-gradient(135deg, #00c6ff, #0072ff); }
</style>