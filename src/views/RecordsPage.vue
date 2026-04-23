<template>
  <div class="page">
    <van-nav-bar title="投注记录" left-arrow @click-left="router.back()" fixed safe-area-inset-top />

    <div class="main">
      <!-- 高级筛选栏 -->
      <div class="control-board">
        <div class="date-trigger" @click="showDatePicker = true">
          <van-icon name="calendar-o" />
          <span>{{ dateRangeText }}</span>
          <van-icon name="arrow-down" class="arrow" />
        </div>
        <van-button size="small" icon="setting-o" round class="setting-btn" @click="showOddsEditor = true" />
      </div>

      <!-- 记录列表 - 卡片流风格 -->
      <van-pull-refresh v-model="refreshing" @refresh="onRefresh">
        <van-list
          v-model:loading="loading"
          :finished="finished"
          finished-text="没有更多了"
          @load="onLoad"
          class="record-list"
        >
          <div 
            v-for="record in filteredRecords" 
            :key="record.id" 
            class="record-card"
            @click="router.push(`/records/${record.id}`)"
          >
            <div class="card-left">
              <div class="status-bar"></div>
              <div class="info-meta">
                <span class="user-name">{{ getUserName(record.user_id) }}</span>
                <span class="bet-time">{{ formatDateTime(record.bet_date) }}</span>
              </div>
            </div>
            <div class="card-right">
              <span class="amount-label">投注额</span>
              <span class="amount-value">¥{{ record.total_amount }}</span>
            </div>
          </div>
          
          <van-empty v-if="!loading && filteredRecords.length === 0" description="暂无历史记录" />
        </van-list>
      </van-pull-refresh>
    </div>

    <!-- 悬浮新增按钮 (FAB) -->
    <div class="fab" @click="router.push('/quick-input')">
      <van-icon name="plus" size="24" color="white" />
    </div>

    <!-- 日期选择 -->
    <van-popup v-model:show="showDatePicker" position="bottom" round>
      <van-date-picker
        v-model="pickerValue"
        title="筛选日期"
        @confirm="onDateConfirm"
        @cancel="showDatePicker = false"
      />
    </van-popup>

    <!-- 倍率设置 -->
    <van-popup v-model:show="showOddsEditor" position="bottom" round>
      <van-cell-group inset title="全局默认倍率">
        <van-field
          v-model.number="defaultOdds"
          type="number"
          label="当前倍率"
          placeholder="请输入赔率"
        />
        <div class="odds-actions">
          <van-button size="small" @click="showOddsEditor = false">取消</van-button>
          <van-button size="small" type="primary" @click="saveOdds">更新设置</van-button>
        </div>
      </van-cell-group>
    </van-popup>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue';
import { useRouter } from 'vue-router';
import { useAppStore } from '@/stores/app';
import database from '@/services/database';

const router = useRouter();
const store = useAppStore();

const loading = ref(false);
const finished = ref(false);
const refreshing = ref(false);
const showDatePicker = ref(false);
const showOddsEditor = ref(false);
const defaultOdds = ref(47.0);

const startDate = ref('');
const endDate = ref('');
const pickerValue = ref<string[]>([]);

onMounted(async () => {
  defaultOdds.value = await database.getDefaultOdds();
});

async function saveOdds() {
  await database.saveDefaultOdds(defaultOdds.value);
  showOddsEditor.value = false;
}

const dateRangeText = computed(() => {
  if (startDate.value) {
    return startDate.value === endDate.value ? startDate.value : `${startDate.value.slice(5)}~${endDate.value.slice(5)}`;
  }
  return '全部时段';
});

const filteredRecords = computed(() => {
  let result = store.records;
  if (startDate.value && endDate.value) {
    result = result.filter(r => {
      const recordDate = r.bet_date ? r.bet_date.split(' ')[0] : '';
      return recordDate >= startDate.value && recordDate <= endDate.value;
    });
  }
  return result;
});

function formatDateTime(dateStr: string) {
  if (!dateStr) return '';
  const date = new Date(dateStr);
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  const hour = String(date.getHours()).padStart(2, '0');
  const minute = String(date.getMinutes()).padStart(2, '0');
  return `${month}-${day} ${hour}:${minute}`;
}

function getUserName(userId: number) {
  const user = store.users.find(u => u.id === userId);
  return user?.name || '匿名用户';
}

function onDateConfirm({ selectedValues }: any) {
  const dateStr = selectedValues.join('-');
  startDate.value = dateStr;
  endDate.value = dateStr;
  showDatePicker.value = false;
}

async function onLoad() {
  await store.loadRecords();
  loading.value = false;
  finished.value = true;
}

async function onRefresh() {
  await store.loadRecords();
  refreshing.value = false;
}

onMounted(async () => {
  const now = new Date();
  const dateStr = now.toISOString().split('T')[0];
  startDate.value = dateStr;
  endDate.value = dateStr;
  pickerValue.value = dateStr.split('-');

  if (store.records.length === 0) await store.loadRecords();
  if (store.users.length === 0) await store.loadUsers();
});
</script>

<style scoped>
.page { min-height: 100vh; background: #f4f6f8; }
.main { padding: 46px 0 80px; }

/* 筛选面板 */
.control-board {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 12px 16px;
  background: #fff;
  margin-bottom: 12px;
  box-shadow: 0 1px 10px rgba(0,0,0,0.03);
}
.date-trigger {
  display: flex;
  align-items: center;
  gap: 6px;
  background: #f7f8fa;
  padding: 6px 14px;
  border-radius: 20px;
  font-size: 13px;
  color: #323233;
  font-weight: 500;
}
.setting-btn { background: #f7f8fa; border: none; }

/* 记录卡片列表 */
.record-list { padding: 4px 16px; }
.record-card {
  display: flex;
  justify-content: space-between;
  align-items: center;
  background: #fff;
  border-radius: 16px;
  padding: 16px;
  margin-bottom: 12px;
  box-shadow: 0 4px 15px rgba(0,0,0,0.04);
  transition: transform 0.2s, background 0.2s;
}
.record-card:active { transform: scale(0.98); background: #fafafa; }

.card-left { display: flex; align-items: center; gap: 12px; }
.status-bar { width: 4px; height: 32px; background: linear-gradient(to bottom, #667eea, #764ba2); border-radius: 2px; }

.info-meta { display: flex; flex-direction: column; gap: 4px; }
.user-name { font-size: 15px; font-weight: bold; color: #323233; }
.bet-time { font-size: 11px; color: #969799; font-family: monospace; }

.card-right { text-align: right; }
.amount-label { display: block; font-size: 9px; color: #969799; text-transform: uppercase; margin-bottom: 2px; }
.amount-value { font-size: 18px; font-weight: 800; color: #ee0a24; font-family: monospace; }

/* FAB */
.fab {
  position: fixed;
  right: 16px;
  bottom: 80px;
  width: 56px;
  height: 56px;
  border-radius: 28px;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 6px 16px rgba(102, 126, 234, 0.4);
  z-index: 99;
}

.odds-actions { display: flex; justify-content: flex-end; gap: 12px; padding: 16px; }
</style>