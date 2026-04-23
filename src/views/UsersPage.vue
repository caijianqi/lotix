<template>
  <div class="page">
    <van-nav-bar title="投注人管理" left-arrow @click-left="router.back()" fixed safe-area-inset-top />

    <div class="main">
      <!-- 极简搜索 -->
      <div class="search-wrap">
        <van-search
          v-model="searchText"
          placeholder="搜索姓名或电话"
          shape="round"
          background="transparent"
          class="custom-search"
        />
      </div>

      <!-- 用户列表 - 卡片风格 -->
      <van-pull-refresh v-model="refreshing" @refresh="onRefresh">
        <van-list
          v-model:loading="loading"
          :finished="finished"
          finished-text="没有更多了"
          @load="onLoad"
          class="user-list"
        >
          <div 
            v-for="user in filteredUsers" 
            :key="user.id" 
            class="user-card"
            @click="onUserClick(user)"
          >
            <div class="u-left">
              <div class="u-avatar">
                <van-icon name="user-o" />
              </div>
              <div class="u-info">
                <span class="u-name">{{ user.name }}</span>
                <span class="u-phone">{{ user.phone || '未登记电话' }}</span>
              </div>
            </div>
            <div class="u-right">
              <van-tag v-if="user.remark" round type="primary" class="u-tag">有备注</van-tag>
              <van-icon name="arrow" class="u-arrow" />
            </div>
          </div>
        </van-list>
      </van-pull-refresh>

      <van-empty v-if="!loading && filteredUsers.length === 0" description="暂无相关用户" />
    </div>

    <!-- 悬浮新增按钮 -->
    <div class="fab" @click="onAddClick">
      <van-icon name="plus" size="24" color="white" />
    </div>

    <!-- 新增/编辑弹窗 -->
    <van-popup v-model:show="showAddDialog" position="bottom" round>
      <van-form @submit="onSubmit" class="form-body">
        <div class="form-header">{{ editingUser ? '修改用户信息' : '登记新用户' }}</div>
        <van-cell-group inset>
          <van-field
            v-model="form.name"
            name="name"
            label="姓名"
            placeholder="必填"
            :rules="[{ required: true, message: '请输入姓名' }]"
          />
          <van-field
            v-model="form.phone"
            name="phone"
            label="电话"
            placeholder="选填"
          />
          <van-field
            v-model="form.remark"
            name="remark"
            label="备注"
            type="textarea"
            rows="2"
            autosize
            placeholder="选填"
          />
        </van-cell-group>
        <div class="form-actions">
          <van-button round block type="primary" native-type="submit" class="submit-btn">
            {{ editingUser ? '保存修改' : '确认录入' }}
          </van-button>
        </div>
      </van-form>
    </van-popup>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue';
import { useRouter } from 'vue-router';
import { useAppStore } from '@/stores/app';
import type { User } from '@/types/entities';

const router = useRouter();
const store = useAppStore();

const searchText = ref('');
const loading = ref(false);
const finished = ref(false);
const refreshing = ref(false);
const showAddDialog = ref(false);
const editingUser = ref<User | null>(null);

const form = ref({
  name: '',
  phone: '',
  remark: '',
});

const filteredUsers = computed(() => {
  if (!searchText.value) return store.users;
  return store.users.filter(u =>
    u.name.includes(searchText.value) || u.phone?.includes(searchText.value)
  );
});

async function onLoad() {
  await store.loadUsers();
  loading.value = false;
  finished.value = true;
}

async function onRefresh() {
  await store.loadUsers();
  refreshing.value = false;
}

function onUserClick(user: User) {
  editingUser.value = user;
  form.value = { name: user.name, phone: user.phone || '', remark: user.remark || '' };
  showAddDialog.value = true;
}

function onAddClick() {
  resetForm();
  showAddDialog.value = true;
}

async function onSubmit() {
  try {
    if (editingUser.value) {
      await store.updateUser(editingUser.value.id, {
        name: form.value.name,
        phone: form.value.phone,
        remark: form.value.remark,
      });
    } else {
      await store.createUser(form.value.name, form.value.phone, form.value.remark);
    }
    showAddDialog.value = false;
    resetForm();
  } catch (error) {
    console.error('操作失败:', error);
  }
}

function resetForm() {
  form.value = { name: '', phone: '', remark: '' };
  editingUser.value = null;
}

onMounted(async () => {
  if (store.users.length === 0) await store.loadUsers();
});
</script>

<style scoped>
.page { min-height: 100vh; background: #f4f6f8; }
.main { padding: 46px 0 80px; }

/* 搜索框 */
.search-wrap { padding: 8px 16px; }
.custom-search { padding: 0; }

/* 用户卡片列表 */
.user-list { padding: 8px 16px; }
.user-card {
  display: flex;
  justify-content: space-between;
  align-items: center;
  background: #fff;
  border-radius: 16px;
  padding: 16px;
  margin-bottom: 12px;
  box-shadow: 0 4px 15px rgba(0,0,0,0.04);
}
.user-card:active { background: #fafafa; }

.u-left { display: flex; align-items: center; gap: 12px; }
.u-avatar {
  width: 44px;
  height: 44px;
  background: #f0f2f5;
  border-radius: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 20px;
  color: #4b6cb7;
}

.u-info { display: flex; flex-direction: column; gap: 2px; }
.u-name { font-size: 16px; font-weight: bold; color: #323233; }
.u-phone { font-size: 12px; color: #969799; }

.u-right { display: flex; align-items: center; gap: 8px; }
.u-tag { background: linear-gradient(135deg, #11998e, #38ef7d); border: none; }
.u-arrow { color: #ccc; font-size: 14px; }

/* 表单弹窗 */
.form-body { padding: 20px 0; }
.form-header { text-align: center; font-size: 17px; font-weight: bold; color: #323233; margin-bottom: 20px; }
.form-actions { padding: 24px 20px 10px; }
.submit-btn { 
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); 
  border: none; 
  height: 48px;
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
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 6px 16px rgba(102, 126, 234, 0.4);
  z-index: 99;
}
</style>