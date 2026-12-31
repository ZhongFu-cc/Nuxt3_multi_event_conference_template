<template>
    <main class="common-section">
        <Banner />
        <Breadcrumbs :first-route="t('group.myGroups')" first-to="/group" :secound-route="t('group.createGroup')" />

        <ClientOnly>
            <section class="group-section" v-loading="isLoading">
                <el-steps :active="step" finish-status="success" align-center class="steps">
                    <el-step :title="t('group.create.step1')" />
                    <el-step :title="t('group.create.step2')" />
                    <el-step :title="t('group.create.step3')" />
                </el-steps>

                <!-- Step 1: 選擇活動 + 優惠說明 -->
                <div v-if="step === 0" class="card">
                    <p v-if="!isLoading && events.length === 0" class="empty">{{ t('group.create.noEvents') }}</p>

                    <template v-else>
                        <label class="field-label">{{ t('group.create.selectEvent') }}</label>
                        <el-select v-model="eventId" class="event-select" :placeholder="t('group.create.selectEvent')"
                            @change="loadRules">
                            <el-option v-for="e in events" :key="e.eventId" :label="optionLabel(e)" :value="e.eventId"
                                :disabled="!!findConflict(e)" />
                        </el-select>

                        <template v-if="selectedEvent">
                            <p v-if="selectedEvent.registrationCloseAt" class="note">
                                {{ t('group.create.deadline', { date: formatDate(selectedEvent.registrationCloseAt) }) }}
                            </p>

                            <div class="tiers" v-loading="isRulesLoading">
                                <p v-if="!isRulesLoading && rules.length === 0" class="empty">{{ t('group.create.noRules') }}
                                </p>
                                <div v-for="r in rules" :key="r.groupDiscountRuleId" class="tier">
                                    <span>{{ t('group.create.tier', { n: r.minCount }) }}</span>
                                    <span class="badge">{{ formatDiscount(r.discountValue) }}</span>
                                </div>
                            </div>

                            <ul class="notes">
                                <li>{{ t('group.create.note1') }}</li>
                                <li>{{ t('group.create.note2') }}</li>
                                <li>{{ t('group.create.note3') }}</li>
                                <li v-if="rules.length">{{ t('group.create.note4', { min: rules[0].minCount }) }}</li>
                            </ul>
                        </template>

                        <div class="footer-actions">
                            <el-button type="primary" class="primary-btn" :disabled="!canCreate"
                                @click="confirmVisible = true">{{ t('group.createGroup') }}</el-button>
                        </div>
                    </template>
                </div>

                <!-- Step 3: 建立成功 -->
                <div v-else-if="created" class="card">
                    <p class="success-title">
                        <el-icon color="#3f6b5a" :size="24">
                            <ElIconCircleCheckFilled />
                        </el-icon>
                        {{ t('group.create.success') }}
                    </p>
                    <p class="group-name">{{ created.name }}</p>
                    <p class="note">{{ t('group.create.shareHint') }}</p>

                    <div class="code-row">
                        <div class="code-box">
                            <span class="code-label">{{ t('group.inviteCode') }}</span>
                            <span class="code">{{ created.inviteCode }}</span>
                        </div>
                        <div class="code-actions">
                            <el-button @click="copyText(created.inviteCode || '')">{{ t('group.copyCode') }}</el-button>
                            <el-button @click="copyText(buildInviteLink(created.inviteCode || ''))">{{ t('group.copyLink')
                                }}</el-button>
                        </div>
                    </div>

                    <GroupProgress :member-count="created.memberCount" :current-rule="created.currentRule"
                        :next-rule="created.nextRule" :rules="created.rules" />

                    <div class="footer-actions">
                        <el-button type="primary" class="primary-btn"
                            @click="router.push(localePath(`/group/${created.registrationGroupId}`))">{{
                                t('group.goToGroup') }}</el-button>
                    </div>
                </div>
            </section>

            <!-- Step 2: 確認建立 -->
            <el-dialog v-model="confirmVisible" :title="t('group.create.confirmTitle')" width="min(92vw, 440px)"
                align-center>
                <p class="note">{{ t('group.create.nameAuto') }}</p>
                <dl class="summary">
                    <div><dt>{{ t('group.create.event') }}</dt><dd>{{ selectedEvent?.title }}</dd></div>
                    <div><dt>{{ t('group.leader') }}</dt><dd>{{ t('group.you') }}</dd></div>
                </dl>
                <template #footer>
                    <el-button :disabled="isSubmitting" @click="confirmVisible = false">{{ t('common.cancel') }}</el-button>
                    <el-button type="primary" :loading="isSubmitting" @click="submit">{{ t('group.create.confirm') }}</el-button>
                </template>
            </el-dialog>
        </ClientOnly>
    </main>
</template>

<script lang="ts" setup>
definePageMeta({ middleware: 'require-auth' });

import Banner from '@/components/layout/Banner.vue';
import Breadcrumbs from '@/components/layout/Breadcrumbs.vue';
import GroupProgress from '@/components/group/GroupProgress.vue';
import type { GroupDiscountRule, RegistrationGroup } from '@/composables/useRegistrationGroup';

const { t } = useI18n()
const route = useRoute()
const router = useRouter()
const localePath = useLocalePath()
const { fetchRules, createGroup, formatDiscount, formatDate, buildInviteLink, copyText } = useRegistrationGroup()

interface EventItem {
    eventId: string,
    title: string,
    registrationCloseAt: string,
    // 與此活動互斥 (只能擇一) 的活動
    exclusiveEventIds: string[],
}

const isLoading = ref(true)
const isRulesLoading = ref(false)
const isSubmitting = ref(false)
const confirmVisible = ref(false)
const step = ref(0)

const events = ref<EventItem[]>([])
// 已報名的活動
const registeredIds = ref<string[]>([])
const eventId = ref('')
const rules = ref<GroupDiscountRule[]>([])
const created = ref<RegistrationGroup | null>(null)

const selectedEvent = computed(() => events.value.find(e => e.eventId === eventId.value))
// 沒有團體優惠規則的活動不能開團
const canCreate = computed(() => !!selectedEvent.value && !isRulesLoading.value && rules.value.length > 0)

// 找出已報名、且與此活動互斥的活動
const findConflict = (event: EventItem) => {
    const conflictId = (event.exclusiveEventIds ?? []).find(id => registeredIds.value.includes(id))
    return conflictId ? events.value.find(e => e.eventId === conflictId) : undefined
}

const optionLabel = (event: EventItem) => {
    const conflict = findConflict(event)
    return conflict ? `${event.title} (${t('common.eventExclusive', { title: conflict.title })})` : event.title
}

const loadRules = async () => {
    rules.value = []
    if (!eventId.value) return
    isRulesLoading.value = true
    rules.value = (await fetchRules(eventId.value)) ?? []
    isRulesLoading.value = false
}

const submit = async () => {
    isSubmitting.value = true
    const group = await createGroup(eventId.value)
    isSubmitting.value = false
    confirmVisible.value = false
    if (!group) return
    created.value = group
    step.value = 3
}

onMounted(async () => {
    try {
        const [res, memberRes]: any[] = await Promise.all([
            CSRrequest.get('/event/available'),
            // 會員資料只用來反灰互斥活動, 載入失敗不影響開團, 後端仍會檢查
            CSRrequest.get('/member/owner').catch(() => null),
        ])
        registeredIds.value = (memberRes?.data?.eventStatusList ?? []).map((status: any) => String(status.eventId))
        events.value = res.code === 200 ? res.data : []
    } catch {
        events.value = []
    }
    isLoading.value = false

    // 由活動頁帶入 eventId 時預選; 與已報名活動互斥的不預選
    const selectable = events.value.filter(e => !findConflict(e))
    const queryId = String(route.query.eventId ?? '')
    if (queryId && selectable.some(e => e.eventId === queryId)) {
        eventId.value = queryId
    } else if (events.value.length === 1 && selectable.length === 1) {
        eventId.value = selectable[0].eventId
    }
    await loadRules()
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
        max-width: 640px;
        min-height: 16rem;
        margin: 1.5rem auto 4rem;
        padding: 0 1rem;
        box-sizing: border-box;
    }

    .steps {
        margin-bottom: 1.5rem;
    }

    .card {
        padding: 1.5rem;
        border: 2px solid $card-border;
        border-radius: 16px;
        background-color: white;
        box-shadow: 0 4px 18px rgba(112, 145, 148, 0.08);
    }

    .field-label {
        display: block;
        margin-bottom: 0.4rem;
        font-weight: 600;
        color: $label-color;
    }

    .event-select {
        width: 100%;
    }

    .note {
        margin: 0.6rem 0;
        font-size: 0.9rem;
        color: $muted-color;
        line-height: 1.6;
    }

    .empty {
        padding: 1rem 0;
        text-align: center;
        color: $muted-color;
    }

    .tiers {
        display: flex;
        flex-direction: column;
        gap: 0.5rem;
        min-height: 2rem;
        margin: 1rem 0;

        .tier {
            display: flex;
            align-items: center;
            justify-content: space-between;
            padding: 0.65rem 0.9rem;
            border: 1px solid $card-border;
            border-radius: 10px;
        }

        .badge {
            padding: 0.1rem 0.6rem;
            border-radius: 6px;
            background-color: $main-hover-bg;
            color: #3f6b5a;
            font-weight: 600;
        }
    }

    .notes {
        margin: 0 0 1rem;
        padding: 0.75rem 1rem 0.75rem 2rem;
        border-radius: 10px;
        background-color: #f6faf8;
        color: $label-color;
        font-size: 0.9rem;
        line-height: 1.8;
    }

    .footer-actions {
        display: flex;
        justify-content: flex-end;
        margin-top: 1rem;
    }

    .primary-btn {
        border: none;
        background-color: $main-color;

        &:hover {
            background-color: #5b7a7d;
        }
    }

    .success-title {
        display: flex;
        align-items: center;
        gap: 0.5rem;
        margin: 0 0 0.5rem;
        font-size: 1.2rem;
        font-weight: 700;
    }

    .group-name {
        margin: 0;
        overflow-wrap: anywhere;
    }

    .code-row {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 0.9rem;
        margin: 1rem 0;
    }

    .code-box {
        display: flex;
        flex-direction: column;
        padding: 0.6rem 1rem;
        border-radius: 10px;
        background-color: #f6faf8;

        .code-label {
            font-size: 0.8rem;
            color: $muted-color;
        }

        .code {
            font-family: ui-monospace, Menlo, Consolas, monospace;
            font-size: 1.6rem;
            font-weight: 600;
            letter-spacing: 2px;
        }
    }
}

.summary {
    margin: 0;

    div {
        display: flex;
        justify-content: space-between;
        gap: 1rem;
        padding: 0.35rem 0;
    }

    dt {
        color: #8a9496;
    }

    dd {
        margin: 0;
        text-align: right;
        overflow-wrap: anywhere;
    }
}
</style>
