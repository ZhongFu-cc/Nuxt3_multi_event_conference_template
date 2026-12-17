<template>
    <span class="group-status" :class="`is-${status}`">{{ t(`group.status.${status}`) }}</span>
</template>

<script lang="ts" setup>
import type { GroupStatus } from '@/composables/useRegistrationGroup'

defineProps<{ status: GroupStatus }>()

const { t } = useI18n()
</script>

<style lang="scss" scoped>
.group-status {
    display: inline-flex;
    align-items: center;
    padding: 0.15rem 0.7rem;
    border-radius: 999px;
    font-size: 0.8rem;
    font-weight: 600;
    white-space: nowrap;

    &.is-recruiting {
        background-color: #fdf3df;
        color: #b9770e;
    }

    &.is-locked {
        background-color: #e8eef7;
        color: #243f67;
    }

    &.is-paid {
        background-color: #e6efd3;
        color: #3f6b5a;
    }
}
</style>
