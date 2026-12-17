<template>
    <div class="group-price">
        <ul class="member-list">
            <li v-for="item in order.memberPrices" :key="item.memberId">
                <span>{{ item.memberName }}<em>{{ item.memberTypeLabel }}</em></span>
                <span>{{ formatMoney(item.originalPrice) }}</span>
            </li>
        </ul>
        <div class="row">
            <span>{{ t('group.originalTotal', { n: order.memberCount }) }}</span>
            <span>{{ formatMoney(order.originalTotal) }}</span>
        </div>
        <div v-if="order.eligible" class="row is-discount">
            <span>{{ t('group.groupDiscount') }}<template v-if="order.appliedRule">・{{ order.appliedRule.name }}</template></span>
            <span>- {{ formatMoney(order.totalDiscount) }}</span>
        </div>
        <div v-else class="row is-muted" role="alert">
            <span>{{ t('group.groupDiscount') }}</span>
            <span>{{ t('group.notEligible', { min: order.minCount, n: order.memberCount }) }}</span>
        </div>
        <div class="row is-total">
            <span>{{ t('group.payable') }}</span>
            <span>{{ formatMoney(order.finalPrice) }}</span>
        </div>
    </div>
</template>

<script lang="ts" setup>
import type { GroupOrder } from '@/composables/useRegistrationGroup'

defineProps<{ order: GroupOrder }>()

const { t } = useI18n()
const { formatMoney } = useRegistrationGroup()
</script>

<style lang="scss" scoped>
$card-border: #e4ebe9;

.member-list {
    margin: 0 0 1rem;
    padding: 0;
    list-style: none;

    li {
        display: flex;
        justify-content: space-between;
        gap: 1rem;
        padding: 0.5rem 0;
        border-bottom: 1px dashed $card-border;

        em {
            margin-left: 0.6rem;
            font-style: normal;
            font-size: 0.85rem;
            color: #8a9496;
        }
    }
}

.row {
    display: flex;
    justify-content: space-between;
    gap: 1rem;
    padding: 0.25rem 0;

    &.is-discount {
        color: #3f6b5a;
    }

    &.is-muted {
        color: #c0842b;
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
