<template>
    <main class="common-section">
        <Banner />
        <Breadcrumbs :first-route="t('group.myGroups')" first-to="/group" :secound-route="t('group.joinGroup')" />

        <ClientOnly>
            <section class="group-section" v-loading="isChecking">
                <!-- 輸入邀請碼 -->
                <div v-if="phase === 'input'" class="card">
                    <p class="lead">{{ t('group.join.enterCode') }}</p>
                    <div class="code-input">
                        <el-input v-model="codeInput" class="code-field" :placeholder="t('group.join.placeholder')"
                            maxlength="32" @input="onInput" @keyup.enter="lookup(codeInput)" />
                        <el-button type="primary" class="primary-btn" :disabled="!codeInput.trim()"
                            @click="lookup(codeInput)">{{ t('group.join.lookup') }}</el-button>
                    </div>
                    <p v-if="errorMsg" class="error" role="alert">{{ errorMsg }}</p>
                </div>

                <!-- 確認加入 -->
                <div v-else-if="phase === 'confirm' && preview" class="card">
                    <h2 class="group-title">{{ preview.eventTitle }}</h2>
                    <p class="note">{{ t('group.join.leaderInfo', { name: preview.leaderName, n: preview.memberCount }) }}</p>

                    <dl class="summary">
                        <div><dt>{{ t('group.join.payment') }}</dt><dd>{{ t('group.paidByLeader') }}</dd></div>
                    </dl>

                    <el-alert v-if="blockedReason" :title="blockedReason" type="warning" :closable="false" show-icon />

                    <el-checkbox v-model="agreed" class="agree" :disabled="!!blockedReason">{{ t('group.join.agree')
                        }}</el-checkbox>
                    <p v-if="agreeError" class="error" role="alert">{{ t('group.join.agreeRequired') }}</p>

                    <div class="footer-actions">
                        <el-button :disabled="isJoining" @click="reset">{{ t('common.cancel') }}</el-button>
                        <el-button type="primary" class="primary-btn" :loading="isJoining" :disabled="!!blockedReason"
                            @click="join">{{ t('group.joinGroup') }}</el-button>
                    </div>
                </div>

                <!-- 加入成功 -->
                <div v-else-if="phase === 'done'" class="card center">
                    <el-icon color="#3f6b5a" :size="40">
                        <ElIconCircleCheckFilled />
                    </el-icon>
                    <p class="success-title">{{ t('group.join.success') }}</p>
                    <p class="note">{{ t('group.join.successHint') }}</p>
                    <div class="footer-actions">
                        <el-button type="primary" class="primary-btn" @click="router.push(localePath('/group'))">{{
                            t('group.goToMyGroups') }}</el-button>
                    </div>
                </div>
            </section>
        </ClientOnly>
    </main>
</template>

<script lang="ts" setup>
definePageMeta({ middleware: 'require-auth' });

import Banner from '@/components/layout/Banner.vue';
import Breadcrumbs from '@/components/layout/Breadcrumbs.vue';
import type { GroupInvitePreview } from '@/composables/useRegistrationGroup';

const { t } = useI18n()
const route = useRoute()
const router = useRouter()
const localePath = useLocalePath()
const { fetchInvitePreview, joinGroup } = useRegistrationGroup()

const phase = ref<'input' | 'confirm' | 'done'>('input')
const codeInput = ref('')
const errorMsg = ref('')
const isChecking = ref(false)
const isJoining = ref(false)
const preview = ref<GroupInvitePreview | null>(null)
const agreed = ref(false)
const agreeError = ref(false)

// 後端邀請碼不分大小寫, 這裡統一轉大寫並去空白
const onInput = (value: string) => {
    errorMsg.value = ''
    codeInput.value = value.toUpperCase().replace(/\s/g, '')
}

// 不能加入的原因 (已是成員 / 已鎖定 / 已付款)
const blockedReason = computed(() => {
    if (!preview.value) return ''
    if (preview.value.alreadyJoined) return t('group.join.alreadyJoined')
    if (preview.value.status !== 'recruiting') return t('group.join.notRecruiting')
    return ''
})

const lookup = async (code: string) => {
    const value = code.trim()
    if (!value) {
        errorMsg.value = t('group.join.codeRequired')
        return
    }
    errorMsg.value = ''
    isChecking.value = true
    const res = await fetchInvitePreview(value)
    isChecking.value = false
    if (!res) {
        errorMsg.value = t('group.join.codeInvalid')
        phase.value = 'input'
        return
    }
    preview.value = res
    agreed.value = false
    agreeError.value = false
    phase.value = 'confirm'
}

const join = async () => {
    if (!agreed.value) {
        agreeError.value = true
        return
    }
    isJoining.value = true
    const res = await joinGroup(codeInput.value.trim())
    isJoining.value = false
    if (res) {
        phase.value = 'done'
    } else if (preview.value) {
        // 失敗 (例如剛好被鎖定) 時重新查詢最新狀態
        await lookup(codeInput.value)
    }
}

const reset = () => {
    preview.value = null
    phase.value = 'input'
}

onMounted(() => {
    const code = String(route.query.code ?? '').trim()
    if (code) {
        codeInput.value = code.toUpperCase()
        lookup(codeInput.value)
    }
})
</script>

<style lang="scss" scoped>
$card-border: #e4ebe9;
$label-color: #363838;
$muted-color: #8a9496;

.common-section {
    font-family: $common-section-font-family;

    .group-section {
        width: 100%;
        max-width: 560px;
        min-height: 14rem;
        margin: 1.5rem auto 4rem;
        padding: 0 1rem;
        box-sizing: border-box;
    }

    .card {
        padding: 1.5rem;
        border: 2px solid $card-border;
        border-radius: 16px;
        background-color: white;
        box-shadow: 0 4px 18px rgba(112, 145, 148, 0.08);

        &.center {
            display: flex;
            flex-direction: column;
            align-items: center;
            text-align: center;
        }
    }

    .lead {
        margin: 0 0 0.75rem;
        font-weight: 600;
        color: $label-color;
    }

    .code-input {
        display: flex;
        gap: 0.5rem;

        .code-field :deep(input) {
            font-family: ui-monospace, Menlo, Consolas, monospace;
            letter-spacing: 2px;
        }
    }

    .group-title {
        margin: 0 0 0.35rem;
        font-size: 1.25rem;
        font-weight: 700;
        color: $label-color;
    }

    .note {
        margin: 0.4rem 0 1rem;
        font-size: 0.9rem;
        color: $muted-color;
    }

    .summary {
        margin: 0 0 1rem;
        padding: 0.6rem 0.9rem;
        border-radius: 10px;
        background-color: #f6faf8;

        div {
            display: flex;
            justify-content: space-between;
            gap: 1rem;
            padding: 0.2rem 0;
        }

        dt {
            color: $muted-color;
        }

        dd {
            margin: 0;
        }
    }

    .agree {
        display: flex;
        margin-top: 1rem;
        height: auto;
        white-space: normal;
    }

    .error {
        margin: 0.5rem 0 0;
        color: #f56c6c;
        font-size: 0.85rem;
    }

    .footer-actions {
        display: flex;
        justify-content: flex-end;
        gap: 0.5rem;
        margin-top: 1.25rem;
    }

    .success-title {
        margin: 0.5rem 0 0;
        font-size: 1.2rem;
        font-weight: 700;
    }

    .primary-btn {
        border: none;
        background-color: $main-color;

        &:hover {
            background-color: #5b7a7d;
        }
    }
}
</style>
