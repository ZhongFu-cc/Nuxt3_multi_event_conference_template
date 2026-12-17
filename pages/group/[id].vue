<template>
    <main class="common-section">
        <Banner />
        <Breadcrumbs :first-route="t('group.myGroups')" first-to="/group" :secound-route="group?.eventTitle || t('group.detail')" />

        <ClientOnly>
            <section class="group-section" v-loading="isLoading">
                <el-button class="back-btn" text @click="router.push(localePath('/group'))">
                    <el-icon>
                        <ElIconArrowLeft />
                    </el-icon>
                    {{ t('group.myGroups') }}
                </el-button>

                <p v-if="!isLoading && !group" class="empty">{{ t('group.notFound') }}</p>

                <article v-if="group" class="card">
                    <header class="card-head">
                        <div>
                            <h1 class="group-name">{{ group.name }}</h1>
                            <p class="sub">{{ group.isLeader ? t('group.youAreLeader') : t('group.leaderIs', { name: group.leaderName }) }}</p>
                        </div>
                        <GroupStatusTag :status="group.status" />
                    </header>

                    <!-- ===== 負責人視角 ===== -->
                    <template v-if="group.isLeader">
                        <div v-if="group.status === 'recruiting'" class="code-row">
                            <div class="code-box">
                                <span class="code-label">{{ t('group.inviteCode') }}</span>
                                <span class="code">{{ group.inviteCode }}</span>
                            </div>
                            <div class="code-actions">
                                <el-button @click="copyText(buildInviteLink(group.inviteCode || ''))">{{ t('group.copyLink')
                                    }}</el-button>
                                <el-button :loading="isRegenerating" @click="regenerate">{{ t('group.regenerate')
                                    }}</el-button>
                            </div>
                        </div>

                        <p v-if="group.status === 'paid'" class="note">{{ t('group.paidDone') }}</p>
                        <GroupProgress v-else :member-count="group.memberCount" :current-rule="group.currentRule"
                            :next-rule="group.nextRule" :rules="group.rules" />

                        <ul class="member-list">
                            <li v-for="m in group.members || []" :key="m.memberId">
                                <span class="name">
                                    {{ m.name }}
                                    <em>{{ m.email }}</em>
                                    <span v-if="m.role === 'leader'" class="role-tag">{{ t('group.leader') }}</span>
                                </span>
                                <span class="type">
                                    {{ m.memberTypeLabel }}
                                    <el-button v-if="m.role !== 'leader' && group.status === 'recruiting'" text
                                        type="danger" size="small" :aria-label="t('group.removeMember')"
                                        @click="remove(m)">
                                        <el-icon>
                                            <ElIconDelete />
                                        </el-icon>
                                    </el-button>
                                </span>
                            </li>
                        </ul>

                        <!-- 試算結果 -->
                        <div v-if="order" class="order-box">
                            <GroupPriceBreakdown :order="order" />
                        </div>

                        <footer class="actions">
                            <template v-if="group.status === 'recruiting'">
                                <el-button type="danger" plain :loading="isBusy" @click="dissolve">{{ t('group.dissolve')
                                    }}</el-button>
                                <span class="spacer"></span>
                                <el-button :loading="isPreviewing" @click="loadPreview(false)">{{ order ? t('group.rePreview') : t('group.preview') }}</el-button>
                                <el-button type="primary" class="primary-btn" :loading="isBusy" @click="lock">{{
                                    t('group.lockAndPay') }}</el-button>
                            </template>
                            <template v-else-if="group.status === 'locked'">
                                <el-button :loading="isBusy" @click="unlock">{{ t('group.unlock') }}</el-button>
                                <span class="spacer"></span>
                                <el-button type="primary" class="primary-btn" @click="router.push(localePath('/payment'))">{{
                                    t('group.goToPay') }}</el-button>
                            </template>
                        </footer>
                    </template>

                    <!-- ===== 團員視角 ===== -->
                    <template v-else>
                        <dl class="info-box">
                            <div><dt>{{ t('group.currentCount') }}</dt><dd>{{ t('group.memberCount', { n: group.memberCount }) }}</dd></div>
                            <div>
                                <dt>{{ t('group.currentDiscount') }}</dt>
                                <dd>{{ group.currentRule ? formatDiscount(group.currentRule.discountValue) : t('group.notReached') }}</dd>
                            </div>
                            <div><dt>{{ t('group.join.payment') }}</dt><dd>{{ t('group.paidByLeader') }}</dd></div>
                        </dl>
                        <p class="note">{{ t('group.memberCannotSee') }}</p>

                        <footer v-if="group.status === 'recruiting'" class="actions">
                            <span class="spacer"></span>
                            <el-button :loading="isBusy" @click="leave">{{ t('group.leaveGroup') }}</el-button>
                        </footer>
                    </template>
                </article>
            </section>
        </ClientOnly>
    </main>
</template>

<script lang="ts" setup>
definePageMeta({ middleware: 'require-auth' });

import Banner from '@/components/layout/Banner.vue';
import Breadcrumbs from '@/components/layout/Breadcrumbs.vue';
import GroupStatusTag from '@/components/group/GroupStatusTag.vue';
import GroupProgress from '@/components/group/GroupProgress.vue';
import GroupPriceBreakdown from '@/components/group/GroupPriceBreakdown.vue';
import type { GroupMember, GroupOrder, RegistrationGroup } from '@/composables/useRegistrationGroup';

const { t } = useI18n()
const route = useRoute()
const router = useRouter()
const localePath = useLocalePath()
const {
    fetchGroup, previewGroupOrder, regenerateInviteCode, removeMember, lockGroup, unlockGroup,
    leaveGroup, dissolveGroup, formatDiscount, buildInviteLink, copyText,
} = useRegistrationGroup()

const id = String(route.params.id)
const isLoading = ref(true)
const isBusy = ref(false)
const isPreviewing = ref(false)
const isRegenerating = ref(false)
const group = ref<RegistrationGroup | null>(null)
const order = ref<GroupOrder | null>(null)

const confirm = async (message: string, title = t('group.confirmTitle')) => {
    try {
        await ElMessageBox.confirm(message, title, {
            confirmButtonText: t('common.confirm'),
            cancelButtonText: t('common.cancel'),
            type: 'warning',
        })
        return true
    } catch {
        return false
    }
}

// silent: 載入時的自動試算失敗不跳通知
const loadPreview = async (silent: boolean) => {
    isPreviewing.value = true
    order.value = await previewGroupOrder(id, silent)
    isPreviewing.value = false
}

const loadGroup = async () => {
    group.value = await fetchGroup(id)
    // 已鎖定的團體直接顯示應付金額
    order.value = null
    if (group.value?.isLeader && group.value.status === 'locked') await loadPreview(true)
}

const regenerate = async () => {
    if (!await confirm(t('group.regenerateConfirm'))) return
    isRegenerating.value = true
    const code = await regenerateInviteCode(id)
    isRegenerating.value = false
    if (code && group.value) {
        group.value.inviteCode = code
        ElNotification.success({ title: t('group.regenerated'), message: '', duration: 2000 })
    }
}

const remove = async (m: GroupMember) => {
    if (!await confirm(t('group.removeConfirm', { name: m.name }))) return
    if (await removeMember(id, m.memberId)) {
        order.value = null
        await loadGroup()
    }
}

const lock = async () => {
    if (!await confirm(t('group.lockConfirm'))) return
    isBusy.value = true
    const res = await lockGroup(id)
    isBusy.value = false
    if (!res) {
        // 例如人數未達門檻: 顯示最新試算與名單
        await loadGroup()
        await loadPreview(true)
        return
    }
    router.push(localePath('/payment'))
}

const unlock = async () => {
    if (!await confirm(t('group.unlockConfirm'))) return
    isBusy.value = true
    const ok = await unlockGroup(id)
    isBusy.value = false
    if (ok) await loadGroup()
}

const leave = async () => {
    if (!await confirm(t('group.leaveConfirm'))) return
    isBusy.value = true
    const ok = await leaveGroup(id)
    isBusy.value = false
    if (ok) router.push(localePath('/group'))
}

const dissolve = async () => {
    if (!await confirm(t('group.dissolveConfirm'))) return
    isBusy.value = true
    const ok = await dissolveGroup(id)
    isBusy.value = false
    if (ok) router.push(localePath('/group'))
}

onMounted(async () => {
    await loadGroup()
    isLoading.value = false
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
        max-width: 760px;
        min-height: 16rem;
        margin: 1rem auto 4rem;
        padding: 0 1rem;
        box-sizing: border-box;
    }

    .back-btn {
        margin-bottom: 0.5rem;
    }

    .empty {
        padding: 3rem 0;
        text-align: center;
        color: $muted-color;
    }

    .card {
        padding: 1.5rem;
        border: 2px solid $card-border;
        border-radius: 16px;
        background-color: white;
        box-shadow: 0 4px 18px rgba(112, 145, 148, 0.08);
    }

    .card-head {
        display: flex;
        flex-wrap: wrap;
        align-items: flex-start;
        justify-content: space-between;
        gap: 0.75rem;
        margin-bottom: 1rem;

        .group-name {
            margin: 0;
            font-size: 1.2rem;
            font-weight: 700;
            color: $label-color;
            overflow-wrap: anywhere;
        }

        .sub {
            margin: 0.3rem 0 0;
            font-size: 0.9rem;
            color: $muted-color;
        }
    }

    .note {
        margin: 0.75rem 0;
        font-size: 0.9rem;
        color: $muted-color;
    }

    .code-row {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 0.9rem;
        margin-bottom: 1rem;
    }

    .code-box {
        display: flex;
        flex-direction: column;
        padding: 0.5rem 1rem;
        border-radius: 10px;
        background-color: #f6faf8;

        .code-label {
            font-size: 0.8rem;
            color: $muted-color;
        }

        .code {
            font-family: ui-monospace, Menlo, Consolas, monospace;
            font-size: 1.4rem;
            font-weight: 600;
            letter-spacing: 2px;
        }
    }

    .member-list {
        margin: 1rem 0 0;
        padding: 0;
        list-style: none;

        li {
            display: flex;
            flex-wrap: wrap;
            align-items: center;
            justify-content: space-between;
            gap: 0.5rem;
            padding: 0.55rem 0;
            border-top: 1px solid $card-border;
            font-size: 0.9rem;
        }

        em {
            margin-left: 0.5rem;
            font-style: normal;
            color: $muted-color;
        }

        .type {
            display: inline-flex;
            align-items: center;
            gap: 0.3rem;
            color: $muted-color;
        }
    }

    .role-tag {
        display: inline-block;
        margin-left: 0.4rem;
        padding: 0.05rem 0.5rem;
        border-radius: 999px;
        background-color: $sub-color;
        color: white;
        font-size: 0.75rem;
        font-weight: 600;
    }

    .order-box {
        margin-top: 1rem;
        padding: 0.9rem 1rem;
        border: 1px solid $card-border;
        border-radius: 10px;
    }

    .info-box {
        margin: 0;
        padding: 0.7rem 1rem;
        border-radius: 10px;
        background-color: #f6faf8;

        div {
            display: flex;
            justify-content: space-between;
            gap: 1rem;
            padding: 0.25rem 0;
        }

        dt {
            color: $muted-color;
        }

        dd {
            margin: 0;
        }
    }

    .actions {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 0.5rem;
        margin-top: 1.25rem;

        .spacer {
            flex: 1;
        }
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
