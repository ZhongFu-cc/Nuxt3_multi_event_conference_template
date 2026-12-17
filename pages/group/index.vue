<template>
    <main class="common-section">
        <Banner />
        <Breadcrumbs :first-route="t('common.memberCenter')" first-to="/member-center" :secound-route="t('group.myGroups')" />

        <ClientOnly>
            <section class="group-section" v-loading="isLoading">
                <div class="head">
                    <h1 class="title">{{ t('group.myGroups') }}</h1>
                    <div class="actions">
                        <el-button @click="router.push(localePath('/group/join'))">{{ t('group.joinGroup') }}</el-button>
                        <el-button type="primary" class="primary-btn" @click="router.push(localePath('/group/create'))">{{
                            t('group.createGroup') }}</el-button>
                    </div>
                </div>

                <div v-if="!isLoading && groups.length === 0" class="empty">
                    <p>{{ t('group.noGroups') }}</p>
                </div>

                <div class="group-list">
                    <article v-for="g in groups" :key="g.registrationGroupId" class="group-card"
                        @click="router.push(localePath(`/group/${g.registrationGroupId}`))">
                        <div class="info">
                            <h3 class="event-title">{{ g.eventTitle }}</h3>
                            <p class="meta">
                                <span v-if="g.isLeader" class="role-tag">{{ t('group.leader') }}</span>
                                <span v-else>{{ t('group.leaderIs', { name: g.leaderName }) }}・</span>
                                {{ t('group.memberCount', { n: g.memberCount }) }}・{{ hint(g) }}
                            </p>
                        </div>
                        <div class="side">
                            <GroupStatusTag :status="g.status" />
                            <el-icon>
                                <ElIconArrowRight />
                            </el-icon>
                        </div>
                    </article>
                </div>
            </section>
        </ClientOnly>
    </main>
</template>

<script lang="ts" setup>
definePageMeta({ middleware: 'require-auth' });

import Banner from '@/components/layout/Banner.vue';
import Breadcrumbs from '@/components/layout/Breadcrumbs.vue';
import GroupStatusTag from '@/components/group/GroupStatusTag.vue';
import type { RegistrationGroup } from '@/composables/useRegistrationGroup';

const { t } = useI18n()
const localePath = useLocalePath()
const router = useRouter()
const { fetchMyGroups, formatDiscount } = useRegistrationGroup()

const isLoading = ref(true)
const groups = ref<RegistrationGroup[]>([])

// 新團體在前
const sortByNewest = (list: RegistrationGroup[]) =>
    [...list].sort((a, b) => (b.createDate ?? '').localeCompare(a.createDate ?? ''))

// 列表第二行的優惠提示
const hint = (g: RegistrationGroup) => {
    if (g.status === 'paid') return t('group.hint.paid')
    if (g.currentRule) {
        const base = t('group.hint.enjoy', { discount: formatDiscount(g.currentRule.discountValue) })
        return g.nextRule
            ? `${base}${t('group.hint.upgrade', { lack: g.nextRule.minCount - g.memberCount, next: formatDiscount(g.nextRule.discountValue) })}`
            : base
    }
    const first = g.rules[0]
    return first
        ? t('group.hint.need', { lack: first.minCount - g.memberCount, discount: formatDiscount(first.discountValue) })
        : ''
}

onMounted(async () => {
    const list = await fetchMyGroups()
    groups.value = sortByNewest(list ?? [])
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
        max-width: 860px;
        min-height: 16rem;
        margin: 1.5rem auto 4rem;
        padding: 0 1rem;
        box-sizing: border-box;
    }

    .head {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: space-between;
        gap: 0.75rem;
        margin-bottom: 1.25rem;

        .title {
            margin: 0;
            font-size: clamp(1.6rem, 3vw, 2.2rem);
            font-weight: 700;
            color: $label-color;
        }
    }

    .primary-btn {
        border: none;
        background-color: $main-color;

        &:hover {
            background-color: #5b7a7d;
        }
    }

    .empty {
        padding: 3rem 0;
        text-align: center;
        color: $muted-color;
    }

    .group-list {
        display: flex;
        flex-direction: column;
        gap: 0.9rem;
    }

    .group-card {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 1rem;
        padding: 1.1rem 1.4rem;
        border: 2px solid $card-border;
        border-radius: 16px;
        background-color: white;
        box-shadow: 0 4px 18px rgba(112, 145, 148, 0.08);
        cursor: pointer;
        transition: border-color 0.2s ease;

        &:hover {
            border-color: $main-color;
        }

        .info {
            min-width: 0;
        }

        .event-title {
            margin: 0 0 0.35rem;
            font-size: 1.1rem;
            font-weight: 700;
            color: $label-color;
            overflow-wrap: anywhere;
        }

        .meta {
            margin: 0;
            font-size: 0.9rem;
            color: $muted-color;
        }

        .role-tag {
            display: inline-block;
            margin-right: 0.35rem;
            padding: 0.05rem 0.5rem;
            border-radius: 999px;
            background-color: $sub-color;
            color: white;
            font-size: 0.75rem;
            font-weight: 600;
        }

        .side {
            display: flex;
            flex-shrink: 0;
            align-items: center;
            gap: 0.6rem;
            color: $muted-color;
        }
    }
}
</style>
