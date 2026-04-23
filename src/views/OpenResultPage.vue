<template>
  <div class="page">
    <van-nav-bar
      title="开奖结果历史"
      left-arrow
      @click-left="router.back()"
      fixed
      safe-area-inset-top
    />

    <div class="main">
      <!-- 历史记录 - 卡片流 -->
      <div class="history-list">
        <div
          v-for="(item, index) in historyList"
          :key="index"
          class="result-card"
          @click="editHistory(index)"
        >
          <div class="res-left">
            <div class="res-date">{{ item.date }}</div>
          </div>
          <div class="res-right">
            <div 
              v-for="num in item.numbers.split(',')" 
              :key="num"
              class="res-ball"
              :class="getBallClass(num)"
            >
              {{ formatBall(num) }}
            </div>
          </div>
        </div>
        <van-empty v-if="historyList.length === 0" description="暂无历史数据" />
      </div>
    </div>
 
    <!-- 悬浮新增按钮 -->
    <div class="fab" @click="addNewResult">
      <van-icon name="plus" size="24" color="white" />
    </div>

    <!-- 编辑/新增弹窗 -->
    <van-popup v-model:show="showEditor" position="bottom" round>
      <div class="editor-body">
        <div class="editor-title">{{ editingIndex >= 0 ? '修正开奖信息' : '录入新开奖' }}</div>
        
        <van-cell-group inset :border="false">
          <van-field
            is-link
            readonly
            label="开奖日期"
            :model-value="currentDate || '请选择日期'"
            @click="showDatePicker = true"
          />
          <div class="ball-selector">
            <div class="sel-label">选择开奖号码 (1-49)</div>
            <div class="ball-grid">
              <div
                v-for="n in 49"
                :key="n"
                class="ball-item"
                :class="selectedNumbers.includes(n) ? ['selected', getBallClass(n), getLightBallClass(n)] : []"
                @click="toggleNumber(n)"
              >
                {{ n < 10 ? '0'+n : n }}
              </div>
            </div>
            <div class="sel-actions">
              <van-button size="small" icon="shuffle" round @click="randomNumbers">随机</van-button>
              <van-button size="small" icon="delete-o" round @click="clearNumbers">清空</van-button>
            </div>
          </div>
        </van-cell-group>

        <div class="editor-footer">
          <van-button block round class="save-btn" @click="saveHistory">确认保存</van-button>
          <van-button block round plain type="danger" v-if="editingIndex >= 0" @click="deleteHistory" class="del-btn">删除此记录</van-button>
          <van-button block round plain @click="cancelEdit">取消返回</van-button>
        </div>
      </div>
    </van-popup>

    <!-- 日期选择 -->
    <van-popup v-model:show="showDatePicker" position="bottom" round>
      <van-date-picker title="选择开奖日期" v-model="datePickerValue" @confirm="onDateConfirm" @cancel="showDatePicker = false" />
    </van-popup>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue';
import { useRouter } from 'vue-router';
import { showSuccessToast, showFailToast, showConfirmDialog } from 'vant';
import database from '@/services/database';
import { LunarMagicUtil } from '@/utils/LunarMagicUtil';

interface OpenResult {
  date: string;
  numbers: string;
}

const router = useRouter();
const historyList = ref<OpenResult[]>([]);
const showEditor = ref(false);
const showDatePicker = ref(false);
const editingIndex = ref(-1);
const currentDate = ref('');
const currentNumbers = ref('');
const selectedNumbers = ref<number[]>([]);
const datePickerValue = ref<string[]>([]);

onMounted(async () => {
  await loadHistory();
});

async function loadHistory() {
  try {
    const history = await database.getOpenResultHistory();
    if (history && history.length > 0) {
      historyList.value = history;
    }
  } catch (e) {
    console.error(e);
  }
}

async function saveToDb() {
  await database.saveOpenResultHistory(historyList.value);
  if (historyList.value.length > 0) {
    const latest = historyList.value[0];
    await database.saveCurrentOpenNumbers(latest.numbers, latest.date);
  }
}

function getBallClass(num: any) {
  const n = parseInt(num, 10);
  const color = LunarMagicUtil.getWaveColorByNumber(n);
  if (color === '红') return 'ball-red';
  if (color === '蓝') return 'ball-blue';
  return 'ball-green';
}

function getLightBallClass(num: any) {
  const n = parseInt(num, 10);
  const color = LunarMagicUtil.getWaveColorByNumber(n);
  if (color === '红') return 'ball-red-light';
  if (color === '蓝') return 'ball-blue-light';
  return 'ball-green-light';
}

function formatBall(num: any) {
  const n = parseInt(num, 10);
  return n < 10 ? '0' + n : n;
}

function editHistory(index: number) {
  editingIndex.value = index;
  const item = historyList.value[index];
  currentDate.value = item.date;
  currentNumbers.value = item.numbers;
  selectedNumbers.value = item.numbers.split(',').map(n => parseInt(n, 10)).filter(n => !isNaN(n));
  datePickerValue.value = item.date.split('-');
  showEditor.value = true;
}

function addNewResult() {
  editingIndex.value = -1;
  const now = new Date();
  const d = now.toISOString().split('T')[0];
  currentDate.value = d;
  datePickerValue.value = d.split('-');
  currentNumbers.value = '';
  selectedNumbers.value = [];
  showEditor.value = true;
}

function cancelEdit() {
  showEditor.value = false;
  editingIndex.value = -1;
}

function onDateConfirm({ selectedValues }: any) {
  currentDate.value = selectedValues.join('-');
  showDatePicker.value = false;
}

function toggleNumber(num: number) {
  selectedNumbers.value = [num];
}

function clearNumbers() { selectedNumbers.value = []; }
function randomNumbers() {
  const nums = Array.from({ length: 49 }, (_, i) => i + 1);
  selectedNumbers.value = [nums[Math.floor(Math.random() * 49)]];
}

async function saveHistory() {
  if (!currentDate.value) return showFailToast('日期必选');
  const isDuplicate = historyList.value.some((item, index) => item.date === currentDate.value && index !== editingIndex.value);
  if (isDuplicate) return showFailToast('日期重复');

  if (selectedNumbers.value.length > 0) currentNumbers.value = selectedNumbers.value.join(',');
  if (!currentNumbers.value) return showFailToast('号码必选');

  const newItem = { date: currentDate.value, numbers: currentNumbers.value };
  if (editingIndex.value >= 0) historyList.value[editingIndex.value] = newItem;
  else historyList.value.unshift(newItem);

  await saveToDb();
  showEditor.value = false;
  showSuccessToast('已保存');
}

async function deleteHistory() {
  await showConfirmDialog({ title: '确认删除', message: '确定要移除这条记录吗？' });
  historyList.value.splice(editingIndex.value, 1);
  await saveToDb();
  showEditor.value = false;
}
</script>

<style scoped>
.page { min-height: 100vh; background: #f4f6f8; }
.main { padding: 46px 0 30px; }

/* 历史卡片 */
.history-list { padding: 16px; }
.result-card {
  background: #fff;
  border-radius: 20px;
  padding: 16px;
  margin-bottom: 16px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  box-shadow: 0 4px 15px rgba(0,0,0,0.04);
}
.result-card:active { background: #fafafa; }

.res-left { display: flex; flex-direction: column; gap: 4px; }
.res-date { font-size: 15px; font-weight: bold; color: #323233; font-family: monospace; }
.res-tag { font-size: 9px; color: #1989fa; background: #eef5ff; padding: 1px 6px; border-radius: 4px; width: fit-content; }

.res-right { display: flex; gap: 6px; }
.res-ball {
  width: 32px; height: 32px; border-radius: 50%;
  display: flex; align-items: center; justify-content: center;
  color: #fff; font-size: 14px; font-weight: bold;
  box-shadow: 0 3px 6px rgba(0,0,0,0.1);
}

/* 波色球 */
.ball-red { background: linear-gradient(135deg, #ff4d4f, #cf1322); }
.ball-blue { background: linear-gradient(135deg, #40a9ff, #096dd9); }
.ball-green { background: linear-gradient(135deg, #73d13d, #389e0d); }

/* 浅色选中状态 */
.ball-item.selected.ball-red-light { background: #fff1f0; color: #cf1322; border: 1px solid #ffa39e; }
.ball-item.selected.ball-blue-light { background: #e6f7ff; color: #096dd9; border: 1px solid #91d5ff; }
.ball-item.selected.ball-green-light { background: #f6ffed; color: #389e0d; border: 1px solid #b7eb8f; }

/* 编辑器 */
.editor-body { padding: 20px 0; }
.editor-title { text-align: center; font-size: 17px; font-weight: bold; margin-bottom: 20px; }

.ball-selector { padding: 12px 16px; }
.sel-label { font-size: 12px; color: #969799; margin-bottom: 12px; text-align: center; }

.ball-grid { display: grid; grid-template-columns: repeat(7, 1fr); gap: 6px; margin-bottom: 16px; }
.ball-item {
  aspect-ratio: 1; border-radius: 50%;
  display: flex; align-items: center; justify-content: center;
  font-size: 13px; color: #646566; background: #f7f8fa;
  border: 1px solid #ebedf0; transition: all 0.2s;
}
.ball-item.selected { 
  transform: scale(1.15); 
  box-shadow: 0 4px 12px rgba(0,0,0,0.08); font-weight: 800;
}

.sel-actions { display: flex; justify-content: center; gap: 12px; }

.editor-footer { padding: 20px; display: flex; flex-direction: column; gap: 12px; }
.save-btn {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  border: none; color: #fff; height: 48px;
  box-shadow: 0 4px 12px rgba(102, 126, 234, 0.3);
}

/* FAB */
.fab {
  position: fixed;
  right: 16px;
  bottom: 80px;
  width: 56px;
  height: 56px;
  border-radius: 28px;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  display: flex; align-items: center; justify-content: center;
  box-shadow: 0 6px 16px rgba(102, 126, 234, 0.4);
  z-index: 10;
}
</style>