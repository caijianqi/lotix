<template>
  <div class="page">
    <van-nav-bar
      title="快捷录入"
      left-arrow
      @click-left="router.back()"
      fixed
      safe-area-inset-top
    />

    <div class="main">
      <!-- 文本输入区卡片 -->
      <div class="input-card">
        <div class="card-header">
          <div class="h-line"></div>
          <span class="h-title">输入指令</span>
        </div>
        <van-field
          v-model="inputText"
          type="textarea"
          placeholder="例如：&#10;鼠 牛 龙 50&#10;1 5 12 18 100&#10;马 30，10 11 50"
          rows="4"
          :autosize="{ minHeight: 120 }"
          class="custom-textarea"
        />
        <div class="input-footer">
          <van-button size="small" icon="delete-o" @click="clearInput">清空</van-button>
          <van-button size="small" type="primary" icon="description" round @click="parseInput">立即解析</van-button>
        </div>
      </div>

      <!-- 解析预览卡片 -->
      <div v-if="parseResult.items.length > 0" class="preview-card">
        <div class="card-header">
          <div class="h-line green"></div>
          <div class="h-texts">
            <span class="h-title">解析预览</span>
            <span class="h-desc">请确认识别内容是否正确</span>
          </div>
        </div>
        
        <div class="preview-body">
          <!-- 生肖预览 -->
          <div v-if="zodiacItems.length > 0" class="p-section">
            <div class="p-label">生肖组合</div>
            <div class="pill-flow vertical">
              <div v-for="(item, index) in zodiacItems" :key="index" class="pill-item blue">
                <div class="pill-ball blue">{{ item.target }}</div>
                <span class="pill-nums blue">{{ getZodiacNumbers(item.target as string, new Date().getFullYear().toString()).join(' ') }}</span>
                <span class="pill-val blue">¥{{ item.totalAmount }}</span>
              </div>
            </div>
          </div>

          <!-- 单号预览 -->
          <div v-if="numberItems.length > 0" class="p-section">
            <div class="p-label">单号明细</div>
            <div class="pill-flow">
              <div
                v-for="(item, index) in numberItems"
                :key="index"
                class="pill-item"
                :style="{ backgroundColor: getLightColor(item.target as number) }"
              >
                <div class="pill-ball" :style="{ backgroundColor: getWaveColor(item.target as number) }">
                  {{ item.target }}
                </div>
                <span class="pill-val" :style="{ color: getWaveColor(item.target as number) }">¥{{ item.totalAmount }}</span>
              </div>
            </div>
          </div>

          <div class="p-total">
            <span class="t-label">合计预估</span>
            <span class="t-value">¥{{ parseResult.totalAmount }}</span>
          </div>
        </div>
      </div>

      <!-- 提交表单 -->
      <div v-if="parseResult.items.length > 0" class="form-card">
        <van-cell-group :border="false">
          <van-field
            is-link
            readonly
            label="投注人"
            :model-value="selectedUserName"
            placeholder="请选择"
            @click="showUserPicker = true"
          />
          <van-field
            is-link
            readonly
            label="投注日期"
            :model-value="form.betDate"
            @click="showDatePicker = true"
          />
          <van-field
            v-model="form.totalAmount"
            type="number"
            label="实收金额"
            placeholder="0.00"
            class="amount-field"
          />
        </van-cell-group>
      </div>

      <div class="submit-wrap" v-if="parseResult.items.length > 0">
        <van-button
          round
          block
          type="primary"
          size="large"
          class="premium-btn"
          :loading="submitting"
          :disabled="!canSubmit"
          @click="onSubmit"
        >
          确认并录入
        </van-button>
      </div>

      <van-empty v-else-if="inputText && !isParsing" description="等待指令解析..." />
    </div>

    <!-- 弹窗 -->
    <van-popup v-model:show="showUserPicker" position="bottom" round>
      <van-picker title="选择投注人" :columns="userColumns" @confirm="onUserConfirm" @cancel="showUserPicker = false" />
    </van-popup>
    <van-popup v-model:show="showDatePicker" position="bottom" round>
      <van-date-picker title="选择日期" v-model="datePickerValue" @confirm="onDateConfirm" @cancel="showDatePicker = false" />
    </van-popup>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue';
import { useRouter } from 'vue-router';
import { showSuccessToast, showFailToast } from 'vant';
import { useAppStore } from '@/stores/app';
import { QuickInputParser, ParseResult } from '@/utils/QuickInputParser';
import { LunarMagicUtil } from '@/utils/LunarMagicUtil';

const router = useRouter();
const store = useAppStore();

const inputText = ref('');
const isParsing = ref(false);
const parseResult = ref<ParseResult>({ items: [], totalAmount: 0, originalText: '' });
const form = ref({ betDate: new Date().toISOString().slice(0, 10), totalAmount: '', remark: '' });
const selectedUserId = ref(0);
const showUserPicker = ref(false);
const showDatePicker = ref(false);
const datePickerValue = ref<string[]>([]);
const submitting = ref(false);

const selectedUserName = computed(() => {
  const user = store.users.find(u => u.id === selectedUserId.value);
  return user?.name || '';
});

const userColumns = computed(() => store.users.map(u => ({ text: u.name, value: u.id })));
const zodiacItems = computed(() => parseResult.value.items.filter(i => i.type === 'zodiac'));
const numberItems = computed(() => parseResult.value.items.filter(i => i.type === 'number'));
const canSubmit = computed(() => selectedUserId.value > 0 && parseResult.value.items.length > 0 && Number(form.value.totalAmount) > 0);

function getZodiacNumbers(zodiac: string, year: string): number[] {
  const numbers: number[] = [];
  for (let i = 1; i <= 49; i++) {
    if (LunarMagicUtil.getZodiacByNumber(i, year) === zodiac) numbers.push(i);
  }
  return numbers.length > 0 ? numbers : [1];
}

function getWaveColor(num: number): string {
  const color = LunarMagicUtil.getWaveColorByNumber(num);
  if (color === '红') return '#ee0a24';
  if (color === '蓝') return '#1989fa';
  return '#07c160';
}

function getLightColor(num: number): string {
  const color = LunarMagicUtil.getWaveColorByNumber(num);
  if (color === '红') return '#fff1f0';
  if (color === '蓝') return '#e6f7ff';
  return '#f6ffed';
}

function clearInput() {
  inputText.value = '';
  parseResult.value = { items: [], totalAmount: 0, originalText: '' };
}

function parseInput() {
  if (!inputText.value.trim()) return showFailToast('请输入内容');
  isParsing.value = true;
  try {
    parseResult.value = QuickInputParser.parse(inputText.value);
    if (parseResult.value.items.length === 0) showFailToast('解析为空');
    else form.value.totalAmount = parseResult.value.totalAmount.toString();
  } catch (e) {
    showFailToast('格式有误');
  } finally {
    isParsing.value = false;
  }
}

function onUserConfirm({ selectedOptions }: any) {
  selectedUserId.value = selectedOptions[0]?.value || 0;
  showUserPicker.value = false;
}

function onDateConfirm({ selectedValues }: any) {
  form.value.betDate = selectedValues.join('-');
  showDatePicker.value = false;
}

async function onSubmit() {
  if (!canSubmit.value) return;
  submitting.value = true;
  try {
    const currentYear = new Date().getFullYear().toString();
    const details = parseResult.value.items.map(item => {
      if (item.type === 'zodiac') {
        const numbers = getZodiacNumbers(item.target as string, currentYear);
        return numbers.map(n => ({ number: n, amount: item.amount }));
      }
      return [{ number: item.target as number, amount: item.amount }];
    }).flat();

    await store.createRecord(
      { bet_date: form.value.betDate, user_id: selectedUserId.value, total_amount: Number(form.value.totalAmount), remark: inputText.value },
      details
    );
    showSuccessToast('录入成功');
    setTimeout(() => router.back(), 500);
  } catch (e) {
    showFailToast('提交失败');
  } finally {
    submitting.value = false;
  }
}

onMounted(async () => {
  if (store.users.length === 0) await store.loadUsers();
  datePickerValue.value = form.value.betDate.split('-');
});
</script>

<style scoped>
.page { min-height: 100vh; background: #f4f6f8; }
.main { padding: 46px 0 30px; }

/* 基础卡片 */
.input-card, .preview-card, .form-card {
  background: #fff;
  margin: 16px;
  border-radius: 20px;
  padding: 16px;
  box-shadow: 0 4px 20px rgba(0,0,0,0.05);
}

.card-header { display: flex; align-items: center; gap: 10px; margin-bottom: 16px; }
.h-line { width: 4px; height: 18px; background: #764ba2; border-radius: 2px; }
.h-line.green { background: #38ef7d; }
.h-title { font-size: 15px; font-weight: bold; color: #323233; }
.h-desc { font-size: 9px; color: #969799; margin-left: 4px; }

.custom-textarea { padding: 0; }
.input-footer { display: flex; justify-content: flex-end; gap: 12px; margin-top: 12px; }

/* 预览详情 */
.preview-body { padding: 4px 0; }
.p-section { margin-bottom: 12px; }
.p-label { font-size: 11px; color: #969799; margin-bottom: 8px; }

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
}
.pill-nums { font-size: 13px; opacity: 1.0; font-family: monospace; letter-spacing: 1px; font-weight: 500; margin-left: 4px; }
.pill-val { font-size: 13px; font-weight: bold; font-family: monospace; flex-shrink: 0; }

/* 蓝调生肖样式 */
.pill-item.blue { background: #f0f7ff; }
.pill-ball.blue { background: #1989fa; }
.pill-val.blue { color: #1989fa; }

.p-total { 
  display: flex; justify-content: space-between; align-items: center; 
  margin-top: 16px; padding-top: 12px; border-top: 1px dashed #ebedf0;
}
.t-label { font-size: 13px; color: #323233; }
.t-value { font-size: 20px; font-weight: 800; color: #ee0a24; font-family: monospace; }

.amount-field { color: #ee0a24; font-weight: bold; }

.submit-wrap { padding: 10px 16px; }
.premium-btn {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  border: none;
  height: 52px;
  box-shadow: 0 6px 16px rgba(102, 126, 234, 0.4);
}
</style>