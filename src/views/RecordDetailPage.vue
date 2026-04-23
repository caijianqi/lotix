<template>
  <div class="page">
    <van-nav-bar
      title="投注单详情"
      left-arrow
      @click-left="router.back()"
      fixed
      safe-area-inset-top
    >
      <template #right>
        <van-icon name="delete-o" @click="onDelete" class="nav-delete" />
      </template>
    </van-nav-bar>

    <div class="main" v-if="record">
      <!-- 核心信息卡片 -->
      <div class="detail-hero">
        <div class="hero-card">
          <div class="hero-header">
            <div class="h-user">
              <van-icon name="user-circle-o" />
              <span>{{ userName }}</span>
            </div>
            <div class="h-date">{{ formatDateTime(record.bet_date) }}</div>
          </div>
          <div class="hero-body">
            <div class="h-stat-group">
              <div class="h-stat-item">
                <span class="h-label">投注总额</span>
                <span class="h-amount">¥{{ record.total_amount }}</span>
              </div>
              <div class="h-stat-divider" v-if="winStats.isDrawn"></div>
              <div class="h-stat-item" v-if="winStats.isDrawn">
                <span class="h-label">中奖金额</span>
                <span class="h-amount win" v-if="winStats.totalPrize > 0">¥{{ winStats.totalPrize }}</span>
                <span class="h-amount lose" v-else>未中奖</span>
              </div>
            </div>
          </div>
          <div class="hero-footer" v-if="record.remark">
            <div class="remark-box">
              <van-icon name="notes-o" />
              <div class="remark-text">{{ record.remark }}</div>
            </div>
          </div>
        </div>
      </div>

      <!-- 投注明细 -->
      <div class="detail-card">
        <div class="card-header">
          <div class="h-line"></div>
          <div class="h-texts">
            <span class="h-title">投注明细清单</span>
          </div>
        </div>

        <div class="preview-content">
          <!-- 生肖组合 -->
          <div v-if="displayGroups.zodiacs.length > 0" class="preview-section">
            <div class="section-label">
              <span>生肖组合</span>
              <span class="sub-total">小计: ¥{{ displayGroups.zodiacTotal }}</span>
            </div>
            <div class="pill-flow vertical">
              <div 
                v-for="(item, index) in displayGroups.zodiacs" 
                :key="index" 
                class="pill-item blue"
                :class="{ 'win-border': item.numbers.some(n => winStats.winNumbers.includes(n)) }"
              >
                <div class="pill-ball blue">{{ item.zodiac }}</div>
                <div class="pill-nums blue">
                  <span 
                    v-for="n in item.numbers" 
                    :key="n"
                    :class="{ 'num-win-text': winStats.winNumbers.includes(n) }"
                  >{{ n }} </span>
                </div>
                <span class="pill-val blue">¥{{ item.amount }}</span>
              </div>
            </div>
          </div>

          <!-- 单号明细 -->
          <div v-if="displayGroups.numbers.length > 0" class="preview-section">
            <div class="section-label">
              <span>单号明细</span>
              <span class="sub-total">小计: ¥{{ displayGroups.numbersTotal }}</span>
            </div>
            <div class="pill-flow">
              <div
                v-for="(item, index) in displayGroups.numbers"
                :key="index"
                class="pill-item"
                :style="{ backgroundColor: getLightColor(item.number) }"
                :class="{ 'win-pill': winStats.winNumbers.includes(item.number) }"
              >
                <div 
                  class="pill-ball" 
                  :class="{ 'is-win': winStats.winNumbers.includes(item.number) }"
                  :style="{ backgroundColor: getWaveColor(item.number) }"
                >
                  {{ item.number }}
                </div>
                <span class="pill-val" :style="{ color: getWaveColor(item.number) }">¥{{ item.amount }}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- 中奖明细结算 (仅中奖时显示) -->
      <div class="detail-card win-summary-card" v-if="winStats.totalPrize > 0">
        <div class="card-header">
          <div class="h-line gold"></div>
          <div class="h-texts">
            <span class="h-title gold-text">中奖明细结算</span>
          </div>
          <div class="h-actions">
            <span class="sub-total gold-text">合计中奖: ¥{{ winStats.totalPrize }}</span>
          </div>
        </div>

        <div class="pill-flow">
          <div v-for="(item, idx) in winningList" :key="idx" class="pill-item" :style="{ backgroundColor: getLightColor(item.number) }">
            <div class="pill-ball" :style="{ backgroundColor: getWaveColor(item.number) }">
              {{ item.number }}
            </div>
            <span class="pill-nums" :style="{ color: getWaveColor(item.number) }">{{ getZodiac(item.number) }}</span>
            <span class="pill-val" :style="{ color: '#ee0a24' }">¥{{ item.prize }}</span>
          </div>
        </div>
      </div>
    </div>

    <van-loading v-else class="center-loading" vertical>载入详情中...</van-loading>

    <!-- 删除确认 -->
    <van-dialog
      v-model:show="showDeleteConfirm"
      title="安全提醒"
      message="确定要撤销并删除这笔投注记录吗？"
      show-cancel-button
      @confirm="onDeleteConfirm"
    />
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useAppStore } from '@/stores/app';
import database from '@/services/database';
import { LunarMagicUtil } from '@/utils/LunarMagicUtil';
import type { Record as RecordType, RecordDetail } from '@/types/entities';

const route = useRoute();
const router = useRouter();
const store = useAppStore();

const record = ref<RecordType | null>(null);
const details = ref<RecordDetail[]>([]);
const openResult = ref<string[]>([]);
const defaultOdds = ref(47);
const showDeleteConfirm = ref(false);

const currentYear = new Date().getFullYear().toString();

const userName = computed(() => {
  if (!record.value) return '';
  const user = store.users.find(u => u.id === record.value?.user_id);
  return user?.name || '匿名用户';
});

const displayGroups = computed(() => {
  const zodiacs: {zodiac: string; numbers: number[]; amount: number}[] = [];
  const singles: {number: number; amount: number; color: string}[] = [];

  const amountGroups: Record<number, Record<number, number>> = {};
  details.value.forEach(d => {
    const amt = Number(d.amount);
    if (!amountGroups[amt]) amountGroups[amt] = {};
    amountGroups[amt][d.number] = (amountGroups[amt][d.number] || 0) + 1;
  });

  const zodiacOrder = ['鼠', '牛', '虎', '兔', '龙', '蛇', '马', '羊', '猴', '鸡', '狗', '猪'];
  
  Object.entries(amountGroups).forEach(([amtStr, freqMap]) => {
    const amt = Number(amtStr);
    zodiacOrder.forEach(z => {
      const zNums = LunarMagicUtil.getNumbersByZodiac(z, currentYear);
      while (true) {
        const canExtract = zNums.every(n => freqMap[n] > 0);
        if (!canExtract) break;
        zodiacs.push({
          zodiac: z,
          numbers: [...zNums].sort((a,b) => a-b),
          amount: amt * zNums.length
        });
        zNums.forEach(n => freqMap[n]--);
      }
    });

    Object.entries(freqMap).forEach(([numStr, count]) => {
      const num = Number(numStr);
      for (let i = 0; i < count; i++) {
        singles.push({
          number: num,
          amount: amt,
          color: getWaveColor(num)
        });
      }
    });
  });

  return { 
    zodiacs, 
    numbers: singles.sort((a,b) => a.number - b.number),
    zodiacTotal: zodiacs.reduce((sum, z) => sum + z.amount, 0),
    numbersTotal: singles.reduce((sum, s) => sum + s.amount, 0)
  };
});

const winStats = computed(() => {
  if (openResult.value.length === 0) return { isDrawn: false, totalPrize: 0, winNumbers: [] };
  
  const winNums = openResult.value.map(n => parseInt(n, 10));
  let totalPrize = 0;
  const matchDetails: number[] = [];

  details.value.forEach(d => {
    if (winNums.includes(d.number)) {
      totalPrize += Number(d.amount) * defaultOdds.value;
      matchDetails.push(d.number);
    }
  });

  return { isDrawn: true, totalPrize, winNumbers: matchDetails };
});

const winningList = computed(() => {
  if (openResult.value.length === 0) return [];
  const winNums = openResult.value.map(n => parseInt(n, 10));
  
  return details.value
    .filter(d => winNums.includes(d.number))
    .map(d => ({
      number: d.number,
      amount: d.amount,
      prize: Number(d.amount) * defaultOdds.value
    }));
});

function getWaveColor(num: number): string {
  const color = LunarMagicUtil.getWaveColorByNumber(num);
  if (color === '红') return '#ee0a24';
  if (color === '蓝') return '#1989fa';
  return '#07c160';
}

function getZodiac(n: number) {
  return LunarMagicUtil.getZodiacByNumber(n, currentYear);
}

function getLightColor(num: number): string {
  const color = LunarMagicUtil.getWaveColorByNumber(num);
  if (color === '红') return '#fff1f0';
  if (color === '蓝') return '#e6f7ff';
  return '#f6ffed';
}

function formatDateTime(dateStr: string) {
  if (!dateStr) return '';
  return dateStr.split(' ')[0];
}

function onDelete() {
  showDeleteConfirm.value = true;
}

async function onDeleteConfirm() {
  if (record.value) {
    await store.deleteRecord(record.value.id);
    router.back();
  }
}

onMounted(async () => {
  const id = Number(route.params.id);
  if (id) {
    if (!database.isReady()) await database.initialize();
    record.value = await database.getRecordById(id);
    details.value = await database.getDetailsByRecordId(id);
    defaultOdds.value = await database.getDefaultOdds();

    // 尝试匹配开奖结果 (根据日期)
    const history = await database.getOpenResultHistory();
    if (record.value && history.length > 0) {
      const recordDate = record.value.bet_date.split(' ')[0];
      const matched = history.find((h: any) => h.date === recordDate);
      if (matched) {
        openResult.value = matched.numbers.split(/[ ,，]+/);
      }
    }
  }
});
</script>

<style scoped>
.page { min-height: 100vh; background: #f4f6f8; }
.main { padding: 40px 0 10px; }
.nav-delete { font-size: 20px; color: #ee0a24; }
.center-loading { padding: 100px 0; }

/* 核心信息卡片 */
.detail-hero { padding: 12px 16px 8px; }
.hero-card {
  background: linear-gradient(135deg, #4b6cb7 0%, #182848 100%);
  border-radius: 20px;
  padding: 12px 16px;
  color: #fff;
  box-shadow: 0 8px 25px rgba(24, 40, 72, 0.25);
}

.hero-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px; opacity: 0.9; font-size: 13px; }
.h-user { display: flex; align-items: center; gap: 6px; font-weight: 500; }
.h-date { font-family: monospace; }

.hero-body { text-align: center; padding: 4px 0; }
.h-stat-group { display: flex; align-items: center; justify-content: center; gap: 20px; }
.h-stat-divider { width: 1px; height: 30px; background: rgba(255,255,255,0.2); }
.h-stat-item { flex: 1; }
.hero-body .h-label { display: block; font-size: 11px; opacity: 0.7; margin-bottom: 4px; }
.hero-body .h-amount { font-size: 24px; font-weight: 800; font-family: monospace; }
.h-amount.win { color: #38ef7d; text-shadow: 0 0 10px rgba(56, 239, 125, 0.4); }
.h-amount.lose { opacity: 0.5; font-size: 18px; }

.hero-footer { margin-top: 10px; padding-top: 8px; border-top: 1px solid rgba(255,255,255,0.1); }
.remark-box {
  background: rgba(255,255,255,0.1);
  padding: 10px 12px;
  border-radius: 12px;
  display: flex;
  gap: 10px;
  font-size: 12px;
}
.remark-text { line-height: 1.5; opacity: 0.9; white-space: pre-wrap; word-break: break-all; }

/* 明细卡片 */
.detail-card {
  background: #fff;
  margin: 0 16px 20px;
  border-radius: 20px;
  padding: 12px 16px;
  box-shadow: 0 4px 20px rgba(0,0,0,0.05);
}

.card-header { display: flex; align-items: center; gap: 10px; margin-bottom: 20px; }
.h-line { width: 4px; height: 20px; background: #667eea; border-radius: 2px; }
.h-title { display: block; font-size: 16px; font-weight: bold; color: #323233; }
.h-desc { font-size: 10px; color: #969799; }

.preview-section { margin-bottom: 12px; }
.section-label {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 12px;
  color: #969799;
  margin-bottom: 8px;
  padding: 0 4px;
}
.sub-total { font-weight: bold; color: #323233; }

.pill-flow { display: flex; flex-wrap: wrap; gap: 8px; }
.pill-flow.vertical { flex-direction: column; align-items: stretch; gap: 6px; }
.pill-flow.vertical .pill-item { padding: 4px 12px 4px 4px; justify-content: flex-start; }
.pill-flow.vertical .pill-val { margin-left: auto; font-size: 14px; }
.pill-flow.vertical .pill-ball { width: 28px; height: 28px; font-size: 14px; }
.pill-item { 
  display: flex; align-items: center; gap: 6px; padding: 3px 10px 3px 3px; 
  border-radius: 20px; box-shadow: 0 1px 3px rgba(0,0,0,0.02);
}
.pill-ball {
  width: 24px; height: 24px; border-radius: 50%; color: #fff;
  display: flex; align-items: center; justify-content: center;
  font-size: 12px; font-weight: bold; flex-shrink: 0;
  transition: all 0.3s;
  position: relative;
}
.pill-ball.is-win { 
  transform: scale(1.2); 
  box-shadow: 0 0 15px currentColor;
  outline: 2px solid #fff;
  z-index: 2;
}
.pill-nums { font-size: 13px; opacity: 1.0; font-family: monospace; letter-spacing: 1px; font-weight: 500; margin-left: 4px; display: flex; gap: 4px; }
.num-win-text { color: #ee0a24; font-weight: 900; font-size: 15px; text-decoration: underline; text-underline-offset: 2px; }

.win-border { border: 2px solid #ffd700 !important; box-shadow: 0 0 10px rgba(255, 215, 0, 0.3) !important; }
.win-pill { border: 2px solid #ff4d4f !important; transform: scale(1.05); }

.pill-val { font-size: 13px; font-weight: bold; font-family: monospace; flex-shrink: 0; }

/* 蓝调生肖样式 */
.pill-item.blue { background: #f0f7ff; }
.pill-ball.blue { background: #1989fa; }
.pill-val.blue { color: #1989fa; }
/* 中奖清单卡片 - 精品化重构 */
.win-summary-card {
  background: #fff;
  border: 1px solid #faead1;
  box-shadow: 0 4px 15px rgba(212, 175, 55, 0.1);
}
.h-line.gold { background: linear-gradient(to bottom, #d4af37, #fcf6ba, #d4af37); }
.gold-text { color: #8a6d3b !important; }

.win-list { display: flex; flex-direction: column; gap: 10px; }
.win-item {
  padding: 12px;
  background: #fff;
  border-radius: 12px;
  border: 1px solid #fcf6ba;
  background: linear-gradient(135deg, #fffcf5 0%, #ffffff 100%);
}
.win-item-main { display: flex; justify-content: space-between; align-items: center; }
.win-ball-wrap { display: flex; align-items: center; gap: 10px; }

.win-item-info { display: flex; flex-direction: column; gap: 2px; }
.info-num-text { font-size: 13px; font-weight: bold; color: #323233; }
.info-calc { font-size: 11px; color: #969799; font-family: monospace; }

.win-item-prize { text-align: right; }
.prize-tag { font-size: 9px; color: #b8860b; font-weight: bold; margin-bottom: 2px; }
.prize-val { font-size: 18px; font-weight: 800; color: #ee0a24; font-family: monospace; }

.num-ball.small { width: 26px; height: 26px; font-size: 13px; }
</style>