import { defineStore } from 'pinia';
import { ref, computed } from 'vue';
import type { User, Record as RecordType, SummaryByDate, SummaryByUser } from '@/types/entities';
import database from '@/services/database';

export const useAppStore = defineStore('app', () => {
  // State
  const users = ref<User[]>([]);
  const records = ref<RecordType[]>([]);
  const currentUser = ref<User | null>(null);
  const isLoading = ref(false);
  const isInitialized = ref(false);

  // Getters
  const userCount = computed(() => users.value.length);
  const recordCount = computed(() => records.value.length);
  const todayRecords = computed(() => {
    const today = new Date().toISOString().split('T')[0];
    return records.value.filter(r => r.bet_date && r.bet_date.startsWith(today));
  });

  // Actions
  async function initialize() {
    if (isInitialized.value) return;
    isLoading.value = true;
    try {
      await database.initialize();
      isInitialized.value = true;
    } catch (error) {
      console.error('初始化失败:', error);
      throw error;
    } finally {
      isLoading.value = false;
    }
  }

  async function clearAllData() {
    await database.clearAllData();
    users.value = [];
    records.value = [];
    isInitialized.value = false;
  }

  async function loadUsers() {
    users.value = await database.getUsers();
  }

  async function loadRecords() {
    records.value = await database.getRecords();
  }

  async function createUser(name: string, phone?: string, remark?: string) {
    const id = await database.createUser({ name, phone, remark });
    await loadUsers();
    return id;
  }

  async function deleteUser(id: number) {
    await database.deleteUser(id);
    await loadUsers();
  }

  async function updateUser(id: number, data: { name?: string; phone?: string; remark?: string }) {
    await database.updateUser(id, data);
    await loadUsers();
  }

  async function createRecord(data: {
    bet_date: string;
    user_id: number;
    total_amount: number;
    remark?: string;
  }, details: Array<{ number: number; amount: number }>) {
    const id = await database.createRecord(data, details);
    await loadRecords();
    return id;
  }

  async function deleteRecord(id: number) {
    await database.deleteRecord(id);
    await loadRecords();
  }

  async function getRecordsByDateRange(startDate: string, endDate: string) {
    return await database.getRecordsByDateRange(startDate, endDate);
  }

  async function getRecordsByUserId(userId: number) {
    return await database.getRecordsByUserId(userId);
  }

  async function getSummaryByDate(startDate?: string, endDate?: string): Promise<SummaryByDate[]> {
    return await database.getSummaryByDate(startDate, endDate);
  }

  async function getSummaryByUser(startDate?: string, endDate?: string): Promise<SummaryByUser[]> {
    return await database.getSummaryByUser(startDate, endDate);
  }

  // 图表统计
  async function getDailyStats(startDate?: string, endDate?: string) {
    return await database.getDailyStats(startDate, endDate);
  }

  async function getUserStats(startDate?: string, endDate?: string) {
    return await database.getUserStats(startDate, endDate);
  }

  async function getAllDetailsWithAttributes(startDate?: string, endDate?: string) {
    return await database.getAllDetailsWithAttributes(startDate, endDate);
  }

  async function getTotalStats(startDate?: string, endDate?: string) {
    return await database.getTotalStats(startDate, endDate);
  }

  return {
    // State
    users,
    records,
    currentUser,
    isLoading,
    isInitialized,
    // Getters
    userCount,
    recordCount,
    todayRecords,
    // Actions
    initialize,
    clearAllData,
    loadUsers,
    loadRecords,
    createUser,
    deleteUser,
    updateUser,
    createRecord,
    deleteRecord,
    getRecordsByDateRange,
    getRecordsByUserId,
    getSummaryByDate,
    getSummaryByUser,
    getDailyStats,
    getUserStats,
    getAllDetailsWithAttributes,
    getTotalStats,
  };
});