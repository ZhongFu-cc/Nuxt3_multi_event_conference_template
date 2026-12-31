<template>
    <main class="common-section">
        <Banner />
        <Breadcrumbs :first-route="t('common.memberCenter')" first-to="/member-center" :secound-route="t('common.eventRegistration')" />

        <ClientOnly>
            <section class="event-section" v-loading="isLoading">
                <div class="intro">
                    <h1 class="intro-title">{{ t('common.eventRegistration') }}</h1>
                    <p class="intro-desc">{{ t('common.eventRegistrationDesc') }}</p>
                    <p class="group-entry">
                        {{ t('group.entryHint') }}
                        <NuxtLink :to="localePath('/group/create')">{{ t('group.createGroup') }}</NuxtLink>
                        ｜
                        <NuxtLink :to="localePath('/group/join')">{{ t('group.joinGroup') }}</NuxtLink>
                    </p>
                </div>

                <ReviewStatusAlert :status="reviewStatus" />

                <p v-if="!isLoading && eventTree.length === 0" class="empty">{{ t('common.noEvents') }}</p>

                <div class="event-list">
                    <template v-for="node in eventTree" :key="node.event.eventId">
                        <EventCard :event="node.event" />
                        <div v-if="node.children.length" class="child-list">
                            <EventCard v-for="child in node.children" :key="child.eventId" :event="child" />
                        </div>
                    </template>
                </div>
            </section>

            <!-- 送出列 -->
            <div v-if="eventTree.length" class="submit-bar">
                <span class="selected-count">{{ t('common.selectedEvents', { count: selectedIds.length }) }}</span>
                <el-button class="submit-btn" type="primary" :disabled="selectedIds.length === 0 || reviewPending"
                    :loading="isSubmitting"
                    @click="openConfirm">{{ t('common.confirmRegistration') }}</el-button>
            </div>

            <!-- 確認報名 (送出前的金額試算) -->
            <el-dialog v-model="confirmVisible" :title="t('common.confirmRegistrationTitle')"
                width="min(92vw, 480px)" align-center>
                <div class="confirm" v-loading="isPreviewing">
                    <PriceBreakdown v-if="preview" :order="preview" />
                    <div class="promo-row">
                        <el-input v-model="promoInput" :class="{ 'is-error': promoError }"
                            :placeholder="t('common.promoCodePlaceholder')" clearable
                            :disabled="isPreviewing || isSubmitting" @input="promoError = ''"
                            @keyup.enter="loadPreview" />
                        <el-button :disabled="isPreviewing || isSubmitting" @click="loadPreview">{{
                            t('common.applyPromoCode') }}</el-button>
                    </div>
                    <p v-if="promoError" class="promo-error" role="alert">{{ promoError }}</p>
                    <p v-else-if="preview && !codeInSync" class="promo-hint">{{ t('common.promoCodeNotApplied') }}</p>
                    <p class="fee-notice">{{ t('common.registrationFeeNotice') }}</p>
                </div>
                <template #footer>
                    <el-button @click="confirmVisible = false" :disabled="isSubmitting">{{ t('common.cancel')
                        }}</el-button>
                    <el-button type="primary" :loading="isSubmitting" :disabled="!preview || !codeInSync || isPreviewing"
                        @click="submit">{{ t('common.confirm') }}</el-button>
                </template>
            </el-dialog>

            <!-- 報名結果 -->
            <el-dialog v-model="resultVisible" :title="t('common.registrationResult')" width="min(92vw, 480px)"
                align-center>
                <div v-if="orderResult" class="result">
                    <PriceBreakdown :order="orderResult" />
                    <p v-if="isFreeOrder" class="free-notice">{{ t('common.registrationCompletedFree') }}</p>
                </div>
                <template #footer>
                    <el-button v-if="isFreeOrder" type="primary" @click="resultVisible = false">{{ t('common.confirm')
                        }}</el-button>
                    <el-button v-else type="primary" @click="router.push(localePath('/payment'))">{{
                        t('common.goToPayment') }}</el-button>
                </template>
            </el-dialog>
        </ClientOnly>
    </main>
</template>

<script lang="ts" setup>
definePageMeta({ middleware: 'require-auth' });

import { h, type PropType } from 'vue'
import Banner from '@/components/layout/Banner.vue';
import Breadcrumbs from '@/components/layout/Breadcrumbs.vue';
import ReviewStatusAlert from '@/components/member/ReviewStatusAlert.vue';
import type { ReviewStatus } from '@/composables/useMemberReview';
import PriceBreakdown, { type EventOrderResult } from '@/components/event/PriceBreakdown.vue';

const { t } = useI18n()
const localePath = useLocalePath()
const router = useRouter()

// 後端 Long 會序列化為字串, CommonStatusEnum 序列化為 0 / 1
interface EventItem {
    eventId: string,
    parentId: string | null,
    title: string,
    description: string,
    startAt: string,
    endAt: string,
    location: string,
    capacity: number,
    currentCount: number,
    registrationOpenAt: string,
    registrationCloseAt: string,
    isMain: number,
    isActive: number,
    isFull: number,
    isOverdue: number,
    isAvailable: number,
    // 與此活動互斥 (只能擇一) 的活動
    exclusiveEventIds: string[],
}

const isLoading = ref(true)
const isSubmitting = ref(false)
const events = ref<EventItem[]>([])
// 已報名的活動 eventId -> 是否已付款
const registeredMap = ref<Record<string, boolean>>({})
const selectedIds = ref<string[]>([])
// 身分待審核的會員不可報名 (後端試算與建立訂單都會回 500), 前端先停用勾選與送出
const reviewStatus = ref<ReviewStatus | null>(null)
const reviewPending = computed(() => reviewStatus.value === 'pending')

/**-------------------------------資料載入----------------------------- */

const loadData = async () => {
    isLoading.value = true
    let memberRes: any, eventRes: any
    try {
        [memberRes, eventRes] = await Promise.all([
            CSRrequest.get('/member/owner'),
            CSRrequest.get('/event/available'),
        ])
    } catch {
        // HTTP 錯誤 (例如 401) 由 CSRrequest 統一處理提示與導回登入頁
        isLoading.value = false
        return
    }

    // 未登入或 token 失效, 比照會員中心導回登入頁
    if (memberRes.code !== 200) {
        localStorage.removeItem('Authorization-member')
        router.push(localePath('/login'))
        return
    }

    reviewStatus.value = memberRes.data.reviewStatus ?? null
    registeredMap.value = Object.fromEntries(
        (memberRes.data.eventStatusList ?? []).map((status: any) => [String(status.eventId), Number(status.isPaid) === 1]))
    events.value = eventRes.code === 200 ? eventRes.data : []
    // 已報名或不可報名的活動不保留勾選
    selectedIds.value = selectedIds.value.filter(id => isSelectable(events.value.find(e => e.eventId === id)))
    isLoading.value = false
}

// 主活動排最前, 其餘依開始時間; 子活動掛在父活動下方
const eventTree = computed(() => {
    const sorted = [...events.value].sort((a, b) =>
        (Number(b.isMain) - Number(a.isMain)) || a.startAt.localeCompare(b.startAt))
    const ids = new Set(sorted.map(e => e.eventId))
    const roots = sorted.filter(e => !e.parentId || !ids.has(e.parentId))
    return roots.map(event => ({
        event,
        children: sorted.filter(e => e.parentId === event.eventId),
    }))
})

/**-------------------------------活動狀態----------------------------- */

type StatusType = 'registered' | 'available' | 'exclusive' | 'full' | 'notOpen' | 'outOfPeriod'

// 找出造成此活動不可選的互斥活動 (已勾選或已報名)
const findConflict = (event: EventItem) => {
    const conflictId = (event.exclusiveEventIds ?? []).find(id =>
        selectedIds.value.includes(id) || id in registeredMap.value)
    return conflictId ? events.value.find(e => e.eventId === conflictId) : undefined
}

const getStatus = (event: EventItem): { type: StatusType, label: string } => {
    if (event.eventId in registeredMap.value) {
        const payLabel = registeredMap.value[event.eventId] ? t('common.paid') : t('common.notPaid')
        return { type: 'registered', label: `${t('common.registered')}・${payLabel}` }
    }
    if (Number(event.isAvailable) === 1) {
        const conflict = findConflict(event)
        return conflict
            ? { type: 'exclusive', label: t('common.eventExclusive', { title: conflict.title }) }
            : { type: 'available', label: t('common.eventAvailable') }
    }
    if (Number(event.isActive) === 0) return { type: 'notOpen', label: t('common.eventNotOpen') }
    if (Number(event.isFull) === 1) return { type: 'full', label: t('common.eventFull') }
    return { type: 'outOfPeriod', label: t('common.eventOutOfPeriod') }
}

const isSelectable = (event?: EventItem) => !!event && !reviewPending.value && getStatus(event).type === 'available'

const toggleSelect = (event: EventItem) => {
    if (!isSelectable(event)) return
    const index = selectedIds.value.indexOf(event.eventId)
    if (index === -1) selectedIds.value.push(event.eventId)
    else selectedIds.value.splice(index, 1)
}

/**-------------------------------格式化----------------------------- */

// "2026-10-07 09:00:00" -> "2026-10-07 09:00"
const formatDateTime = (value: string) => value ? value.slice(0, 16) : ''

// 同一天只顯示一次日期
const formatRange = (start: string, end: string) => {
    if (!start) return ''
    if (!end) return formatDateTime(start)
    return start.slice(0, 10) === end.slice(0, 10)
        ? `${formatDateTime(start)} – ${end.slice(11, 16)}`
        : `${formatDateTime(start)} – ${formatDateTime(end)}`
}

/**-------------------------------活動卡片----------------------------- */

const EventCard = defineComponent({
    props: { event: { type: Object as PropType<EventItem>, required: true } },
    setup(props) {
        return () => {
            const event = props.event
            const status = getStatus(event)
            const selectable = isSelectable(event)
            const checked = selectedIds.value.includes(event.eventId)
            const capacityText = Number(event.capacity) === 0
                ? t('common.unlimited')
                : `${event.currentCount} / ${event.capacity}`

            return h('div', {
                class: ['event-card', { 'is-selectable': selectable, 'is-checked': checked, 'is-disabled': !selectable }],
                onClick: () => toggleSelect(event),
            }, [
                h('span', { class: ['check', { 'is-checked': checked }] }),
                h('div', { class: 'event-body' }, [
                    h('div', { class: 'event-head' }, [
                        h('h3', { class: 'event-title' }, event.title),
                        Number(event.isMain) === 1 ? h('span', { class: 'tag tag-main' }, t('common.mainEvent')) : null,
                        h('span', { class: ['tag', `tag-${status.type}`] }, status.label),
                    ]),
                    event.description ? h('p', { class: 'event-desc' }, event.description) : null,
                    h('dl', { class: 'event-meta' }, [
                        h('div', [h('dt', t('common.eventTime')), h('dd', formatRange(event.startAt, event.endAt))]),
                        event.location ? h('div', [h('dt', t('common.eventLocation')), h('dd', event.location)]) : null,
                        h('div', [h('dt', t('common.eventCapacity')), h('dd', capacityText)]),
                        h('div', [h('dt', t('common.registrationPeriod')),
                        h('dd', formatRange(event.registrationOpenAt, event.registrationCloseAt))]),
                    ]),
                ]),
            ])
        }
    },
})

/**-------------------------------送出報名----------------------------- */

const orderResult = ref<EventOrderResult | null>(null)
const resultVisible = ref(false)
const isFreeOrder = computed(() => Number(orderResult.value?.finalPrice ?? 0) === 0)

// 送出前的金額試算 (不建立訂單、不占用優惠碼額度)
const confirmVisible = ref(false)
const isPreviewing = ref(false)
const preview = ref<EventOrderResult | null>(null)
const promoInput = ref('')
// 最近一次試算成功時使用的優惠碼, 送出時以此為準, 確保與畫面金額一致
const appliedPromoCode = ref('')
const codeInSync = computed(() => promoInput.value.trim() === appliedPromoCode.value)
// 優惠碼無效 (不存在、過期、額度用完、不適用所選活動...) 時顯示在輸入框下方
const promoError = ref('')

const loadPreview = async () => {
    const code = promoInput.value.trim()
    promoError.value = ''
    isPreviewing.value = true
    let res: any
    try {
        res = await CSRrequest.post('/event/registration/preview', {
            body: { eventIds: selectedIds.value, promoCode: code || undefined },
        })
    } catch {
        // HTTP 錯誤的提示由 CSRrequest 處理
        promoError.value =  res?.msg || t('common.promoCodeInvalid')
        res = null
    } finally {
        isPreviewing.value = false
    }

    console.log(res)

    if (res?.code === 200) {
        preview.value = res.data
        appliedPromoCode.value = code
        return
    }

    if (res && code) {
        promoError.value = res.msg || t('common.promoCodeInvalid')
    } else if (res) {
        ElNotification.error({ title: t('common.previewFailed'), message: res.msg, duration: 3000 })
    }
    // 還沒有任何成功的試算 (例如活動已無法報名), 無法繼續確認, 關閉並重新載入活動狀態
    if (!preview.value) {
        confirmVisible.value = false
        await loadData()
    }
}

const openConfirm = () => {
    preview.value = null
    promoInput.value = ''
    appliedPromoCode.value = ''
    promoError.value = ''
    confirmVisible.value = true
    loadPreview()
}

const submit = async () => {
    isSubmitting.value = true
    let res: any
    try {
        res = await CSRrequest.post('/event/individual', {
            body: { eventIds: selectedIds.value, promoCode: appliedPromoCode.value || undefined },
        })
    } catch {
        // HTTP 錯誤的提示由 CSRrequest 處理
        res = null
    } finally {
        isSubmitting.value = false
    }

    confirmVisible.value = false

    if (res?.code !== 200) {
        if (res) ElNotification.error({ title: 'Failed', message: res.msg, duration: 3000 })
        await loadData()
        return
    }

    orderResult.value = res.data
    resultVisible.value = true
    selectedIds.value = []
    await loadData()
}

onMounted(() => {
    loadData()
})
</script>

<style lang="scss" scoped>
$card-border: #e4ebe9;
$label-color: #363838;
$muted-color: #8a9496;

.common-section {
    font-family: $common-section-font-family;

    .event-section {
        width: 100%;
        max-width: 960px;
        margin: 1.5rem auto 0;
        padding: 0 1rem 7rem;
        box-sizing: border-box;
        min-height: 20rem;
    }

    .intro {
        margin-bottom: 1.5rem;

        .intro-title {
            margin: 0 0 0.5rem;
            font-size: clamp(1.6rem, 3vw, 2.2rem);
            font-weight: 700;
            color: $label-color;
        }

        .intro-desc {
            margin: 0;
            padding: 1rem 1.25rem;
            border-left: 4px solid $main-color;
            border-radius: 10px;
            background-color: $main-hover-bg;
            color: $label-color;
            line-height: 1.6;
        }
    }

    .group-entry {
        margin: 0.75rem 0 0;
        font-size: 0.95rem;
        color: $label-color;

        a {
            color: $main-color;
            font-weight: 600;
            text-decoration: underline;
        }
    }

    .empty {
        padding: 3rem 0;
        text-align: center;
        color: $muted-color;
    }

    .event-list {
        display: flex;
        flex-direction: column;
        gap: 1rem;
    }

    .child-list {
        display: flex;
        flex-direction: column;
        gap: 0.75rem;
        margin-left: 2rem;
        padding-left: 1rem;
        border-left: 2px dashed $card-border;

        @media screen and (max-width: 768px) {
            margin-left: 0.75rem;
        }
    }

    :deep(.event-card) {
        display: flex;
        gap: 1rem;
        padding: 1.25rem 1.5rem;
        border: 2px solid $card-border;
        border-radius: 16px;
        background-color: white;
        box-shadow: 0 4px 18px rgba(112, 145, 148, 0.08);
        transition: border-color 0.2s ease, background-color 0.2s ease;

        @media screen and (max-width: 768px) {
            padding: 1rem;
        }

        &.is-selectable {
            cursor: pointer;

            &:hover {
                border-color: $main-color;
            }
        }

        &.is-checked {
            border-color: $main-color;
            background-color: #f6faf8;
        }

        &.is-disabled {
            background-color: #fafafa;

            .event-title,
            .event-desc,
            .event-meta {
                opacity: 0.7;
            }
        }

        .check {
            flex-shrink: 0;
            position: relative;
            width: 1.4rem;
            height: 1.4rem;
            margin-top: 0.2rem;
            border: 2px solid #c8d0d1;
            border-radius: 6px;
            background-color: white;
            transition: all 0.2s ease;

            &.is-checked {
                border-color: $main-color;
                background-color: $main-color;

                &::after {
                    content: '✓';
                    position: absolute;
                    inset: 0;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    color: white;
                    font-size: 0.9rem;
                    font-weight: 700;
                }
            }
        }

        &.is-disabled .check {
            background-color: #eef1f1;
            border-color: #dde3e3;
        }

        .event-body {
            flex: 1;
            min-width: 0;
        }

        .event-head {
            display: flex;
            flex-wrap: wrap;
            align-items: center;
            gap: 0.5rem;
        }

        .event-title {
            margin: 0 0.25rem 0 0;
            font-size: 1.15rem;
            font-weight: 700;
            color: $label-color;
            overflow-wrap: anywhere;
        }

        .tag {
            display: inline-flex;
            align-items: center;
            padding: 0.15rem 0.6rem;
            border-radius: 999px;
            font-size: 0.8rem;
            font-weight: 600;
            white-space: nowrap;
        }

        .tag-main {
            background-color: $sub-color;
            color: white;
        }

        .tag-available {
            background-color: $main-hover-bg;
            color: #3f6b5a;
        }

        .tag-registered {
            background-color: #e8eef7;
            color: #243f67;
        }

        .tag-exclusive {
            background-color: #fdf3e1;
            color: #8a5a12;
            // 內含活動名稱, 過長時換行
            white-space: normal;
            overflow-wrap: anywhere;
        }

        .tag-full,
        .tag-notOpen,
        .tag-outOfPeriod {
            background-color: #f1f1f1;
            color: #7a7a7a;
        }

        .event-desc {
            margin: 0.5rem 0 0;
            color: #5a5a5a;
            line-height: 1.6;
            white-space: pre-line;
        }

        .event-meta {
            display: grid;
            grid-template-columns: repeat(2, minmax(0, 1fr));
            gap: 0.4rem 1.5rem;
            margin: 0.75rem 0 0;

            @media screen and (max-width: 768px) {
                grid-template-columns: minmax(0, 1fr);
            }

            div {
                display: flex;
                gap: 0.5rem;
                font-size: 0.9rem;
            }

            dt {
                flex-shrink: 0;
                color: $muted-color;
            }

            dd {
                margin: 0;
                color: $label-color;
                overflow-wrap: anywhere;
            }
        }
    }

    .submit-bar {
        position: fixed;
        left: 0;
        right: 0;
        bottom: 0;
        z-index: 5;
        display: flex;
        justify-content: center;
        align-items: center;
        gap: 1.5rem;
        padding: 0.9rem 1rem;
        background-color: rgba(255, 255, 255, 0.96);
        border-top: 1px solid $card-border;
        box-shadow: 0 -4px 18px rgba(0, 0, 0, 0.06);

        .selected-count {
            font-weight: 600;
            color: $label-color;
        }

        .submit-btn {
            min-width: 10rem;
            height: 44px;
            border: none;
            border-radius: 12px;
            background-color: $main-color;
            font-weight: 700;

            &:hover:not(.is-disabled) {
                background-color: #5b7a7d;
            }

            &.is-disabled {
                background-color: #c8d0d1;
            }
        }
    }

}

// el-dialog 會被 teleport 到 body, 不能巢狀在 .common-section 下
.confirm {
    min-height: 4rem;

    .promo-row {
        display: flex;
        gap: 0.5rem;
        margin-top: 1rem;
    }

    .is-error :deep(.el-input__wrapper) {
        box-shadow: 0 0 0 1px #f56c6c inset;
    }

    .promo-error {
        margin: 0.5rem 0 0;
        color: #f56c6c;
        font-size: 0.85em;
    }

    .promo-hint {
        margin: 0.5rem 0 0;
        color: #c0842b;
        font-size: 0.85em;
    }

    .fee-notice {
        margin: 0.75rem 0 0;
        color: $muted-color;
        font-size: 0.9em;
    }
}

.result {
    .free-notice {
        margin: 1rem 0 0;
        color: #3f6b5a;
        font-weight: 600;
    }
}
</style>
