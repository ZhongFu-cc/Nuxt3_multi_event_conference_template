<template>
    <div class="group-progress">
        <div class="banner" :class="reached ? 'is-ok' : 'is-warn'">{{ message }}</div>
        <el-progress :percentage="percent" :show-text="false" :stroke-width="6" color="#709194" />
    </div>
</template>

<script lang="ts" setup>
import type { GroupDiscountRule } from '@/composables/useRegistrationGroup'

// 與後端 RegistrationGroupVO 相同: rules 依最低人數由小到大; currentRule 為目前達到的規則, nextRule 為下一個更高優惠
const props = defineProps<{
    memberCount: number,
    currentRule: GroupDiscountRule | null,
    nextRule: GroupDiscountRule | null,
    rules: GroupDiscountRule[],
}>()

const { t } = useI18n()
const { formatDiscount } = useRegistrationGroup()

const reached = computed(() => !!props.currentRule)

const target = computed(() => {
    if (!props.currentRule) return props.rules[0]?.minCount ?? props.memberCount
    return props.nextRule ? props.nextRule.minCount : props.memberCount
})

const percent = computed(() => Math.min(100, Math.round(props.memberCount / Math.max(target.value, 1) * 100)))

const message = computed(() => {
    const n = props.memberCount
    if (!props.currentRule) {
        const first = props.rules[0]
        if (!first) return t('group.progress.count', { n })
        return t('group.progress.needMore', { n, lack: first.minCount - n, discount: formatDiscount(first.discountValue) })
    }
    if (props.nextRule) {
        return t('group.progress.upgrade', {
            n,
            current: formatDiscount(props.currentRule.discountValue),
            lack: props.nextRule.minCount - n,
            next: formatDiscount(props.nextRule.discountValue),
        })
    }
    return t('group.progress.max', { n, current: formatDiscount(props.currentRule.discountValue) })
})
</script>

<style lang="scss" scoped>
.group-progress {
    .banner {
        margin-bottom: 0.5rem;
        padding: 0.55rem 0.9rem;
        border-radius: 8px;
        font-size: 0.9rem;

        &.is-warn {
            background-color: #fdf3df;
            color: #8a5a0b;
        }

        &.is-ok {
            background-color: #e6efd3;
            color: #3f6b5a;
        }
    }
}
</style>
