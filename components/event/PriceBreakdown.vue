<template>
    <div class="price-breakdown">
        <ul class="result-list">
            <li v-for="item in order.eventPrices" :key="item.eventId || item.eventTitle">
                <span>{{ item.eventTitle }}</span>
                <span>{{ isFree(item) ? t('common.freeEvent') : formatMoney(item.originalPrice) }}</span>
            </li>
        </ul>
        <div class="result-row">
            <span>{{ t('common.originalTotal') }}</span>
            <span>{{ formatMoney(order.originalTotal) }}</span>
        </div>
        <div v-for="discount in order.appliedDiscounts || []" :key="`${discount.source}-${discount.sourceId}`"
            class="result-row is-discount">
            <span>{{ t('common.discount') }}・{{ discount.name }}<template v-if="discount.code"> ({{ discount.code
                    }})</template></span>
            <span>- {{ formatMoney(discount.discount) }}</span>
        </div>
        <div class="result-row is-total">
            <span>{{ t('common.finalPrice') }}</span>
            <span>{{ formatMoney(order.finalPrice) }}</span>
        </div>
    </div>
</template>

<script lang="ts" setup>
export interface EventOrderResult {
    originalTotal: number,
    totalDiscount: number,
    finalPrice: number,
    eventPrices: {
        eventId: string,
        eventTitle: string,
        originalPrice: number,
        discount: number,
        payableAmount: number,
    }[],
    appliedDiscounts: {
        source: 'bundle' | 'promo-code',
        sourceId: string,
        name: string,
        discount: number,
        code?: string | null,
    }[] | null,
}

defineProps<{ order: EventOrderResult }>()

const { t } = useI18n()

const formatMoney = (value: number) => `NT$ ${Number(value ?? 0).toLocaleString()}`

// 後端定義: payableAmount 為 0 且有折抵, 代表該場活動被折為免費
const isFree = (item: EventOrderResult['eventPrices'][number]) =>
    Number(item.payableAmount) === 0 && Number(item.discount) > 0
</script>

<style lang="scss" scoped>
$card-border: #e4ebe9;

.result-list {
    margin: 0 0 1rem;
    padding: 0;
    list-style: none;

    li {
        display: flex;
        justify-content: space-between;
        gap: 1rem;
        padding: 0.5rem 0;
        border-bottom: 1px dashed $card-border;
    }
}

.result-row {
    display: flex;
    justify-content: space-between;
    gap: 1rem;
    padding: 0.25rem 0;

    &.is-discount {
        color: #3f6b5a;
    }

    &.is-total {
        margin-top: 0.5rem;
        padding-top: 0.75rem;
        border-top: 1px solid $card-border;
        font-size: 1.1rem;
        font-weight: 700;
    }
}
</style>
