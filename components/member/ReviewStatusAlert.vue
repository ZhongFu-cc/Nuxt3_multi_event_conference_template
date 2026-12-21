<template>
    <!-- 會員身分審核狀態提示: approved 不顯示 -->
    <el-alert v-if="status === 'pending'" class="review-alert" type="warning" show-icon :closable="false"
        :title="t('common.reviewPendingTitle')" :description="t('common.reviewPendingDesc')" />
    <el-alert v-else-if="status === 'rejected'" class="review-alert" type="info" show-icon :closable="false"
        :title="t('common.reviewRejectedTitle')" :description="t('common.reviewRejectedDesc')" />
</template>

<script lang="ts" setup>
// status: approved | pending | rejected (見 composables/useMemberReview.ts)
defineProps<{ status?: string | null }>()
const { t } = useI18n()
</script>

<style lang="scss" scoped>
.review-alert {
    max-width: 960px;
    margin: 1rem auto;
    box-sizing: border-box;
    border-radius: 10px;

    :deep(.el-alert__description) {
        line-height: 1.6;
    }
}
</style>
