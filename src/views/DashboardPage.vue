<template>
  <div class="page">
    <van-nav-bar title="数据分析" left-arrow @click-left="router.back()" fixed safe-area-inset-top />

    <div class="main">
      <!-- 筛选看板 -->
      <div class="control-board">
        <div class="date-trigger" @click="showDatePicker = true">
          <van-icon name="calendar-o" />
          <span>{{ dateRangeText }}</span>
          <van-icon name="arrow-down" class="arrow" />
        </div>
        <div class="board-btns">
          <van-button size="small" icon="filter-o" round @click="showFilter = true">
            过滤
          </van-button>
          <van-button size="small" type="primary" :loading="loading" icon="replay" round @click="loadData">
            同步
          </van-button>
        </div>
      </div>

      <van-loading v-if="loading" class="center-loading" vertical>正在挖掘数据...</van-loading>
      <van-empty v-else-if="error" :description="error" />

      <div v-else class="content">
        <!-- 核心指标卡 -->
        <div class="hero-stats">
          <div class="h-stat-card total">
            <div class="h-stat-info">
              <span class="h-label">周期总投入</span>
              <span class="h-value">¥{{ totalStats.totalAmount.toLocaleString() }}</span>
            </div>
            <van-icon name="balance-o" class="h-icon" />
          </div>
          <div class="h-stat-card users">
            <div class="h-stat-info">
              <span class="h-label">参与人数</span>
              <span class="h-value">{{ totalStats.userCount }}<small>人</small></span>
            </div>
            <van-icon name="friends-o" class="h-icon" />
          </div>
        </div>

        <!-- 投资热力矩阵 -->
        <div class="matrix-card">
          <div class="card-header">
            <div class="h-line"></div>
            <div class="h-texts">
              <span class="h-title">投资热力分布</span>
            </div>
            <div class="h-actions" v-if="hasActiveStats">
              <van-button size="mini" type="primary" plain round icon="share-o" @click="copyAsText">
                复制文本
              </van-button>
            </div>
          </div>
          
          <div class="number-matrix">
            <div 
              v-for="item in displayStats" 
              :key="item.number" 
              class="matrix-item"
              :class="[getWaveClass(item.number), { 'active': item.amount > 0, 'filtered': item.isFiltered }]"
            >
              <div class="m-num">{{ formatNum(item.number) }}</div>
              <div class="m-zodiac">{{ getZodiac(item.number) }}</div>
              <div class="m-amt" v-if="item.amount > 0">{{ Math.floor(item.amount) }}</div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- 极简日期选择 -->
    <van-popup v-model:show="showDatePicker" position="bottom" round>
      <van-date-picker
        v-model="pickerValue"
        title="选择分析时段"
        @confirm="onDateConfirm"
        @cancel="showDatePicker = false"
      />
    </van-popup>

    <!-- 过滤器弹窗 -->
    <van-popup v-model:show="showFilter" position="bottom" round closeable title="高级过滤">
      <div class="filter-panel">
        <van-cell-group inset title="号码过滤">
          <van-field
            v-model="filters.excludeNumbers"
            label="排除号码"
            placeholder="例如: 1, 5, 10"
            clearable
          />
        </van-cell-group>
        <van-cell-group inset title="金额过滤">
          <van-field label="金额限制">
            <template #input>
              <van-radio-group v-model="filters.amountOp" direction="horizontal" class="op-group">
                <van-radio name="gt">大于</van-radio>
                <van-radio name="lt">小于</van-radio>
              </van-radio-group>
            </template>
          </van-field>
          <van-field
            v-model="filters.amountValue"
            type="number"
            label="限制数值"
            placeholder="0.00"
            clearable
          />
        </van-cell-group>
        <div class="filter-footer">
          <van-button block round @click="resetFilters">重置过滤器</van-button>
          <van-button block type="primary" round @click="showFilter = false">确认应用</van-button>
        </div>
      </div>
    </van-popup>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue';
import { useRouter } from 'vue-router';
import { useAppStore } from '@/stores/app';
import { LunarMagicUtil } from '@/utils/LunarMagicUtil';

const router = useRouter();
const store = useAppStore();
const currentYear = new Date().getFullYear().toString();

const loading = ref(false);
const error = ref('');
const showDatePicker = ref(false);
const startDate = ref('');
const endDate = ref('');
const pickerValue = ref<string[]>([]);
const totalStats = ref({ totalAmount: 0, recordCount: 0, userCount: 0, avgAmount: 0 });
const detailsData = ref<{number: number; amount: number}[]>([]);

const showFilter = ref(false);
const filters = ref({
  excludeNumbers: '',
  amountOp: 'gt', // gt or lt
  amountValue: ''
});

const dateRangeText = computed(() => {
  if (!startDate.value) return '日期筛选';
  return startDate.value === endDate.value ? startDate.value : `${startDate.value.slice(5)}~${endDate.value.slice(5)}`;
});

const numberStats = computed(() => {
  const stats: Record<number, number> = {};
  for (let i = 1; i <= 49; i++) stats[i] = 0;
  detailsData.value.forEach(d => {
    if (d.number >= 1 && d.number <= 49) {
      stats[d.number] += Number(d.amount);
    }
  });
  return Object.entries(stats).map(([n, a]) => ({ 
    number: parseInt(n, 10), 
    amount: a 
  }));
});

const displayStats = computed(() => {
  const excludes = filters.value.excludeNumbers.split(/[ ,，]+/).filter(Boolean).map(n => parseInt(n, 10));
  const threshold = parseFloat(filters.value.amountValue) || 0;
  const op = filters.value.amountOp;

  return numberStats.value.map(item => {
    let isFiltered = false;
    
    // 排除特定号码
    if (excludes.includes(item.number)) isFiltered = true;
    
    // 金额过滤 (仅对有金额的项生效)
    if (item.amount > 0) {
      if (op === 'gt' && item.amount <= threshold) isFiltered = true;
      if (op === 'lt' && item.amount >= threshold) isFiltered = true;
    }

    return { ...item, isFiltered };
  });
});

const hasActiveStats = computed(() => {
  return displayStats.value.some(s => s.amount > 0 && !s.isFiltered);
});

async function loadData() {
  loading.value = true;
  error.value = '';
  try {
    const [total, details] = await Promise.all([
      store.getTotalStats(startDate.value || undefined, endDate.value || undefined),
      store.getAllDetailsWithAttributes(startDate.value || undefined, endDate.value || undefined),
    ]);
    totalStats.value = total;
    detailsData.value = details;
  } catch (e) {
    console.error(e);
    error.value = '数据挖掘失败';
  } finally {
    loading.value = false;
  }
}

function onDateConfirm({ selectedValues }: any) {
  const dateStr = selectedValues.join('-');
  startDate.value = dateStr;
  endDate.value = dateStr;
  showDatePicker.value = false;
  loadData();
}

function resetFilters() {
  filters.value = { excludeNumbers: '', amountOp: 'gt', amountValue: '' };
}

async function copyAsText() {
  const activeItems = displayStats.value
    .filter(s => s.amount > 0 && !s.isFiltered)
    .sort((a, b) => a.number - b.number);

  if (activeItems.length === 0) {
    import('vant').then(v => v.showFailToast('没有可复制的数据'));
    return;
  }

  const text = activeItems
    .map(s => `${formatNum(s.number)} ${Math.floor(s.amount)}块`)
    .join('  ');

  try {
    await navigator.clipboard.writeText(text);
    import('vant').then(v => v.showSuccessToast('已复制到剪贴板'));
  } catch (err) {
    import('vant').then(v => v.showFailToast('复制失败'));
  }
}

function formatNum(n: number) {
  return n < 10 ? '0' + n : n;
}

function getZodiac(n: number) {
  return LunarMagicUtil.getZodiacByNumber(n, currentYear);
}

function getWaveClass(num: number) {
  const color = LunarMagicUtil.getWaveColorByNumber(num);
  if (color === '红') return 'm-red';
  if (color === '蓝') return 'm-blue';
  return 'm-green';
}

onMounted(async () => {
  const now = new Date();
  const dateStr = now.toISOString().split('T')[0];
  startDate.value = dateStr;
  endDate.value = dateStr;
  pickerValue.value = dateStr.split('-');
  await loadData();
});
</script>

<style scoped>
.page { min-height: 100vh; background: #f4f6f8; }
.main { padding: 46px 0 20px; }

/* 控制面板 */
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
  padding: 6px 12px;
  border-radius: 20px;
  font-size: 13px;
  color: #323233;
  font-weight: 500;
}
.date-trigger .arrow { font-size: 10px; color: #969799; }
.board-btns { display: flex; gap: 8px; }

.center-loading { padding: 80px 0; }

/* 核心指标 */
.hero-stats {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
  padding: 0 16px 16px;
}
.h-stat-card {
  position: relative;
  border-radius: 16px;
  padding: 16px;
  color: #fff;
  overflow: hidden;
  box-shadow: 0 4px 12px rgba(0,0,0,0.1);
}
.h-stat-card.total { background: linear-gradient(135deg, #4b6cb7 0%, #182848 100%); }
.h-stat-card.users { background: linear-gradient(135deg, #11998e 0%, #38ef7d 100%); }

.h-stat-info { position: relative; z-index: 2; }
.h-label { display: block; font-size: 10px; opacity: 0.8; margin-bottom: 2px; }
.h-value { font-size: 18px; font-weight: 800; font-family: monospace; }
.h-value small { font-size: 10px; font-weight: normal; margin-left: 2px; }

.h-icon {
  position: absolute;
  right: -10px;
  bottom: -10px;
  font-size: 56px;
  opacity: 0.12;
  transform: rotate(-15deg);
}

/* 矩阵卡片 - 移动端优化：减少外边距以换取内部空间 */
.matrix-card {
  background: #fff;
  margin: 0 6px 20px;
  border-radius: 12px;
  padding: 12px 6px;
  box-shadow: 0 4px 20px rgba(0,0,0,0.05);
}
.card-header { display: flex; align-items: center; gap: 8px; margin-bottom: 12px; padding-left: 4px; }
.h-line { width: 3px; height: 20px; background: #1989fa; border-radius: 2px; }
.h-texts .h-title { display: block; font-size: 14px; font-weight: bold; color: #323233; }
.h-actions { margin-left: auto; }
.h-texts .h-desc { font-size: 9px; color: #969799; }

/* 7x7 矩阵 - 极致紧凑 */
.number-matrix {
  display: grid;
  grid-template-columns: repeat(7, 1fr);
  gap: 3px;
}
.matrix-item {
  min-height: 48px;
  border-radius: 4px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  background: #f8f9fa;
  border: 1px solid transparent;
  transition: all 0.2s;
  padding: 1px;
}
.matrix-item.filtered { opacity: 0.2; filter: grayscale(1); pointer-events: none; }

.matrix-item .m-num { 
  font-size: 12px; 
  font-weight: 800; 
  line-height: 1; 
  font-family: 'Helvetica Neue', Arial, sans-serif;
}
.matrix-item .m-zodiac { 
  font-size: 8px; 
  transform: scale(0.9);
  opacity: 0.6; 
  margin: 1px 0; 
}
.matrix-item .m-amt { 
  font-size: 10px; 
  font-weight: bold; 
  color: #ee0a24; 
  margin-top: 2px;
  line-height: 1;
}

.matrix-item.active {
  box-shadow: 0 2px 6px rgba(0,0,0,0.1);
  transform: scale(1.02);
  z-index: 1;
  border-color: rgba(0,0,0,0.05);
}

/* 波色矩阵样式 - 增强对比度 */
.m-red.active { background: #fff5f5; }
.m-red.active .m-num { color: #e53e3e; }
.m-blue.active { background: #ebf8ff; }
.m-blue.active .m-num { color: #3182ce; }
.m-green.active { background: #f0fff4; }
.m-green.active .m-num { color: #38a169; }

.matrix-item:not(.active) .m-num { color: #bbb; }
.matrix-item:not(.active) .m-zodiac { color: #ccc; }

/* 过滤器样式 */
.filter-panel { padding: 16px 0 30px; }
.op-group { margin: 10px 0; }
.filter-footer { padding: 20px 16px 0; display: flex; gap: 12px; }
</style>