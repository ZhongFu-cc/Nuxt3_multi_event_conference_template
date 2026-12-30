<template>
    <main class="common-section">
        <Banner />
        <Breadcrumbs :first-route="t('common.memberCenter')" first-to="/member-center" :secound-route="t('common.payment')" />

        <ClientOnly>
            <section class="order-section" v-loading="isLoading">
                <!-- 無訂單 -->
                <div v-if="!isLoading && sortedOrders.length === 0" class="empty">
                    <p>{{ t('common.noOrders') }}</p>
                    <el-button class="primary-btn" type="primary" @click="router.push(localePath('/event-registration'))">
                        {{ t('common.eventRegistration') }}
                    </el-button>
                </div>

                <article v-for="order in sortedOrders" :key="order.ordersId" class="order-card">
                    <header class="order-head">
                        <div class="order-meta">
                            <span>{{ t('common.orderDate') }}：{{ formatDate(order.createDate) }}</span>
                            <span>{{ t('common.orderNo') }}：{{ shortOrderNo(order.ordersId) }}</span>
                        </div>
                        <span class="status-tag" :class="`status-${order.status}`">
                            {{ statusLabel[order.status] ?? order.status }}
                        </span>
                    </header>

                    <!-- 項目: 後端以 # 串接活動名稱 -->
                    <div class="order-items">
                        <p class="section-label">{{ t('common.item') }}</p>
                        <ul>
                            <li v-for="(name, index) in getItemNames(order)" :key="index">{{ name }}</li>
                        </ul>
                    </div>

                    <div class="order-amount">
                        <template v-if="Number(order.totalDiscountAmount) > 0">
                            <div class="amount-row">
                                <span>{{ t('common.originalTotal') }}</span>
                                <span>{{ formatMoney(order.originalTotalAmount) }}</span>
                            </div>
                            <div v-for="discount in order.appliedDiscounts || []" :key="discount.packageId"
                                class="amount-row is-discount">
                                <span>{{ t('common.discount') }}・{{ discount.packageName }}</span>
                                <span>- {{ formatMoney(discount.discount) }}</span>
                            </div>
                        </template>
                        <div class="amount-row is-total">
                            <span>{{ t('common.finalPrice') }}</span>
                            <span>{{ formatMoney(order.totalAmount) }}</span>
                        </div>
                    </div>

                    <p v-if="order.remark" class="order-remark">{{ t('common.orderRemark') }}：{{ order.remark }}</p>

                    <footer class="order-action">
                        <el-button v-if="isDeletable(order)" class="delete-btn" type="danger" plain
                            :loading="deletingId === order.ordersId" :disabled="deletingId !== null"
                            @click="deleteOrder(order)">
                            {{ t('common.deleteOrder') }}
                        </el-button>
                        <el-button v-if="isPayable(order)" class="pay-btn" type="primary"
                            :disabled="isPayDisabled(order)" @click="getOrders(order.ordersId, !isPayDisabled(order))">
                            {{ t('common.payNow') }}
                        </el-button>
                        <span v-else-if="order.status === 'payment-success'" class="completed">
                            <el-icon>
                                <ElIconCircleCheckFilled />
                            </el-icon>
                            {{ t('common.paymentCompleted') }}
                        </span>
                        <span v-else-if="order.status === 'pending-confirmation'" class="pending">
                            {{ t('common.pendingConfirmationNotice') }}
                        </span>
                    </footer>
                </article>
            </section>
        </ClientOnly>

        <div v-html="form" ref="formRef" style="display: none;"></div>
    </main>
</template>

<script lang="ts" setup>
definePageMeta({ middleware: 'require-auth' });

import Banner from '@/components/layout/Banner.vue';
import Breadcrumbs from '@/components/layout/Breadcrumbs.vue';
import { useSetting } from '@/composables/useSetting';

// ==========================================
// 1. Composables & Refs
// ==========================================
const { t } = useI18n();
const { setting } = useSetting();
const { fetchMyGroups } = useRegistrationGroup();
const router = useRouter();
const localePath = useLocalePath();

// DOM Refs
const formRef = ref<HTMLDivElement | null>(null);

// Page Data States
const memberInfo = ref<any>({});
const orderList = ref<OrdersVO[]>([]);
const form = ref<any>()
const isLoading = ref(true);
// 團體訂單的 ordersId; null 代表尚未載入
const groupOrderIds = ref<Set<string> | null>(null);
// 刪除中的訂單
const deletingId = ref<string | null>(null);

// Payment Modal States
const isOverDeadline = ref(false);

// ==========================================
// 2. Types & Interfaces
// ==========================================
type OrderStatus = 'unpaid' | 'pending-confirmation' | 'payment-success' | 'payment-failed';

// 對應 GET /orders/owner 回傳的 Orders (Long 為字串)
interface OrdersVO {
    ordersId: string,
    itemsSummary: string,
    originalTotalAmount: number,
    totalDiscountAmount: number,
    appliedDiscounts: { packageId: string, packageName: string, discount: number }[] | null,
    totalAmount: number,
    status: OrderStatus,
    remark: string | null,
    createDate: string,
}

// ==========================================
// 3. Constants & Enums
// ==========================================

// 後端 OrderStatusEnum 以字串輸出
const statusLabel = computed<Record<string, string>>(() => ({
    'unpaid': t('common.notPay'),
    'pending-confirmation': t('common.confirming'),
    'payment-success': t('common.paymentCompleted'),
    'payment-failed': t('common.paymentFailed'),
}));

// ==========================================
// 4. Watchers
// ==========================================
watch(() => setting.value, () => {
    if (setting.value) {
        isOverDeadline.value = !setting.value.isRegistrationOpen;
    }
}, { immediate: true });

// ==========================================
// 5. API & Business Logic Methods
// ==========================================
const getMemberInfo = async () => {
    const res = await CSRrequest.get('/member/owner');
    memberInfo.value = res.data;
};

const getOrderListForOwner = async () => {
    try {
        const res: any = await CSRrequest.get('/orders/owner');
        orderList.value = res.code === 200 ? res.data : [];
    } finally {
        isLoading.value = false;
    }
};

// 訂單本身沒有團體標記, 由我的團體 (負責人可見 ordersId) 比對
const getGroupOrderIds = async () => {
    const groups = await fetchMyGroups();
    groupOrderIds.value = new Set((groups ?? []).flatMap((group) => group.ordersId ? [group.ordersId] : []));
};

// 後端會一併取消報名並歸還優惠碼額度, 之後可重新報名
const deleteOrder = async (order: OrdersVO) => {
    try {
        await ElMessageBox.confirm(
            t('common.deleteOrderConfirm', { no: shortOrderNo(order.ordersId) }),
            t('common.deleteOrder'),
            {
                confirmButtonText: t('common.delete'),
                cancelButtonText: t('common.cancel'),
                type: 'warning',
            });
    } catch {
        return;
    }

    deletingId.value = order.ordersId;
    try {
        const res = await CSRrequest.delete(`/orders/owner/${order.ordersId}`);
        if (res.code === 200) {
            ElNotification.success(t('common.deletedSuccessfully'));
        } else {
            ElNotification.error({ title: t('common.deletedFailed'), message: res.msg });
        }
    } catch {
        // HTTP 錯誤由 CSRrequest 處理
    }
    // 失敗時也重新載入, 訂單可能剛完成付款
    try {
        await getOrderListForOwner();
    } finally {
        deletingId.value = null;
    }
};

const getOrders = async (ordersId: string, isPayable: boolean) => {
    if (isOverDeadline.value || !isPayable) {
        return;
    }

    await CSRrequest.get(`/orders/owner/${ordersId}`);
    const res = await CSRrequest.get(`/orders/payment`, {
        params: { id: ordersId }
    });

    form.value = res.data;

    await nextTick();
    if (formRef.value) {
        const formItem = formRef.value.querySelector("form");
        if (formItem) {
            formItem.submit();
        }
    }
};

// ==========================================
// 6. Helper / Template Methods
// ==========================================

// 新訂單在前
const sortedOrders = computed(() =>
    [...orderList.value].sort((a, b) => (b.createDate ?? '').localeCompare(a.createDate ?? '')));

const getItemNames = (order: OrdersVO) => (order.itemsSummary ?? '').split('#').filter(Boolean);

const isPayable = (order: OrdersVO) => order.status === 'unpaid' || order.status === 'payment-failed';

// 團體訂單涵蓋其他成員, 需由負責人在團體頁解除鎖定, 不可直接刪除
const isDeletable = (order: OrdersVO) =>
    isPayable(order) && groupOrderIds.value !== null && !groupOrderIds.value.has(order.ordersId);

const isPayDisabled = (order: OrdersVO) => {
    return (memberInfo.value.groupRole === 'slave' && order.itemsSummary === 'Group Registration Fee') || isOverDeadline.value;
};

// "2026-10-07 09:00:00" -> "2026-10-07 09:00"
const formatDate = (value: string) => value ? value.slice(0, 16) : '';

// 完整 ID 過長, 顯示後 8 碼
const shortOrderNo = (ordersId: string) => String(ordersId).slice(-8);

const formatMoney = (value: number) => `NT$ ${Number(value ?? 0).toLocaleString()}`;

// 7. Lifecycle Hooks
// ==========================================
onMounted(() => {
    getOrderListForOwner();
    getGroupOrderIds();
    getMemberInfo();
});
</script>

<style lang="scss" scoped>
$card-border: #e4ebe9;
$label-color: #363838;
$muted-color: #8a9496;

.common-section {
    font-family: $common-section-font-family;

    .order-section {
        display: flex;
        flex-direction: column;
        gap: 1.25rem;
        width: 100%;
        max-width: 860px;
        min-height: 16rem;
        margin: 1.5rem auto 3rem;
        padding: 0 1rem;
        box-sizing: border-box;
    }

    .empty {
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 1rem;
        padding: 3rem 1rem;
        border: 1px dashed $card-border;
        border-radius: 16px;
        background-color: white;
        color: $muted-color;

        p {
            margin: 0;
        }
    }

    .order-card {
        padding: 1.5rem 1.75rem;
        border: 1px solid $card-border;
        border-radius: 16px;
        background-color: white;
        box-shadow: 0 4px 18px rgba(112, 145, 148, 0.08);

        @media screen and (max-width: 640px) {
            padding: 1.25rem 1rem;
        }
    }

    .order-head {
        display: flex;
        justify-content: space-between;
        align-items: flex-start;
        gap: 1rem;
        padding-bottom: 1rem;
        border-bottom: 1px dashed $card-border;

        .order-meta {
            display: flex;
            flex-wrap: wrap;
            gap: 0.25rem 1.25rem;
            font-size: 0.9rem;
            color: $muted-color;
        }
    }

    .status-tag {
        flex-shrink: 0;
        padding: 0.25rem 0.75rem;
        border-radius: 999px;
        font-size: 0.85rem;
        font-weight: 700;
        white-space: nowrap;

        &.status-unpaid {
            background-color: #fdf0e1;
            color: #c46a00;
        }

        &.status-pending-confirmation {
            background-color: #e8eef7;
            color: #243f67;
        }

        &.status-payment-success {
            background-color: #e3f5e1;
            color: #26800f;
        }

        &.status-payment-failed {
            background-color: #fbe6e6;
            color: #c45656;
        }
    }

    .section-label {
        margin: 1rem 0 0.5rem;
        font-size: 0.85rem;
        font-weight: 600;
        color: $muted-color;
    }

    .order-items ul {
        margin: 0;
        padding-left: 1.25rem;

        li {
            padding: 0.2rem 0;
            font-weight: 600;
            color: $label-color;
            line-height: 1.5;
            overflow-wrap: anywhere;
        }
    }

    .order-amount {
        margin-top: 1rem;
        padding: 0.75rem 1rem;
        border-radius: 12px;
        background-color: #f7f9f9;

        .amount-row {
            display: flex;
            justify-content: space-between;
            gap: 1rem;
            padding: 0.2rem 0;
            color: $label-color;

            &.is-discount {
                color: #3f6b5a;
            }

            &.is-total {
                font-size: 1.15rem;
                font-weight: 700;
            }

            // 上方有原價/折扣時才加分隔線
            &.is-total:not(:first-child) {
                margin-top: 0.4rem;
                padding-top: 0.6rem;
                border-top: 1px solid $card-border;
            }
        }
    }

    .order-remark {
        margin: 0.75rem 0 0;
        font-size: 0.85rem;
        color: $muted-color;
    }

    .order-action {
        display: flex;
        justify-content: flex-end;
        margin-top: 1rem;

        .completed {
            display: inline-flex;
            align-items: center;
            gap: 0.35rem;
            font-weight: 700;
            color: #26800f;
        }

        .pending {
            font-weight: 600;
            color: #243f67;
        }

        @media screen and (max-width: 640px) {
            flex-direction: column-reverse;
            gap: 0.75rem;

            .pay-btn,
            .delete-btn {
                width: 100%;
                margin-left: 0;
            }
        }
    }

    .delete-btn {
        height: 44px;
        border-radius: 12px;
        font-weight: 700;
    }

    .pay-btn,
    .primary-btn {
        min-width: 10rem;
        height: 44px;
        border: none;
        border-radius: 12px;
        background-color: #e08a2c;
        font-weight: 700;

        &:hover:not(.is-disabled) {
            background-color: #c97519;
        }

        &.is-disabled {
            background-color: #e6c9a8;
        }
    }

    .primary-btn {
        background-color: $main-color;

        &:hover {
            background-color: #5b7a7d;
        }
    }
}
</style>
