// 團體報名 (registration-group) API 封裝與共用工具
// 後端 Long 會序列化為字串; 所有 API 皆回傳 { code, msg, data }
// 要使用請在 onMounted / 事件處理內呼叫 (CSRrequest 需要 localStorage)

export type GroupStatus = 'recruiting' | 'locked' | 'paid'

export interface GroupDiscountRule {
    groupDiscountRuleId: string,
    eventId: string,
    name: string,
    minCount: number,
    // 折掉的百分比, 10 代表折 10% (9 折)
    discountValue: number,
}

export interface GroupMember {
    memberId: string,
    name: string,
    email: string,
    memberTypeLabel: string,
    role: 'leader' | 'member',
    joinDate: string,
}

export interface RegistrationGroup {
    registrationGroupId: string,
    eventId: string,
    eventTitle: string,
    name: string,
    status: GroupStatus,
    isLeader: boolean,
    leaderName: string,
    memberCount: number,
    // 以下三項僅負責人可見
    inviteCode?: string | null,
    ordersId?: string | null,
    members?: GroupMember[] | null,
    currentRule: GroupDiscountRule | null,
    nextRule: GroupDiscountRule | null,
    rules: GroupDiscountRule[],
    createDate: string,
}

export interface GroupInvitePreview {
    registrationGroupId: string,
    groupName: string,
    eventId: string,
    eventTitle: string,
    leaderName: string,
    memberCount: number,
    status: GroupStatus,
    alreadyJoined: boolean,
}

export interface GroupOrder {
    registrationGroupId: string,
    ordersId: string | null,
    memberCount: number,
    eligible: boolean,
    minCount: number,
    appliedRule: GroupDiscountRule | null,
    nextRule: GroupDiscountRule | null,
    originalTotal: number,
    totalDiscount: number,
    finalPrice: number,
    appliedDiscounts: { source: string, sourceId: string, name: string, discount: number, code?: string | null }[] | null,
    memberPrices: {
        memberId: string,
        memberName: string,
        memberTypeLabel: string,
        originalPrice: number,
        discount: number,
        payableAmount: number,
    }[],
}

interface ApiResult<T> {
    code: number,
    msg: string,
    data: T,
}

// 呼叫失敗 (HTTP 錯誤) 時 CSRrequest 已統一提示, 這裡回傳 null; code 不是 200 時則顯示後端訊息
const call = async <T>(
    fn: () => Promise<any>,
    options: { silent?: boolean } = {},
): Promise<T | null> => {
    let res: ApiResult<T> | null = null
    try {
        res = await fn()
    } catch {
        return null
    }
    if (res?.code === 200) return (res.data ?? true) as T
    if (res && !options.silent) {
        ElNotification.error({ title: 'Error', message: res.msg, duration: 3000 })
    }
    return null
}

export const useRegistrationGroup = () => {
    const { t, locale } = useI18n()
    const localePath = useLocalePath()

    /**-------------------------------API----------------------------- */

    const base = '/registration-group'

    const fetchRules = (eventId: string) =>
        call<GroupDiscountRule[]>(() => CSRrequest.get(`${base}/rules`, { params: { eventId } }))

    const createGroup = (eventId: string) =>
        call<RegistrationGroup>(() => CSRrequest.post(base, { body: { eventId } }))

    const fetchMyGroups = () =>
        call<RegistrationGroup[]>(() => CSRrequest.get(`${base}/mine`))

    const fetchGroup = (id: string) =>
        call<RegistrationGroup>(() => CSRrequest.get(`${base}/${id}`))

    // 邀請碼無效/已失效時由使用者畫面自行顯示提示, 不跳通知
    const fetchInvitePreview = (inviteCode: string) =>
        call<GroupInvitePreview>(() => CSRrequest.get(`${base}/invite/${encodeURIComponent(inviteCode)}`), { silent: true })

    const joinGroup = (inviteCode: string) =>
        call<RegistrationGroup>(() => CSRrequest.post(`${base}/join`, { body: { inviteCode } }))

    const leaveGroup = (id: string) =>
        call<boolean>(() => CSRrequest.delete(`${base}/${id}/leave`))

    const removeMember = (id: string, memberId: string) =>
        call<boolean>(() => CSRrequest.delete(`${base}/${id}/members/${memberId}`))

    const regenerateInviteCode = (id: string) =>
        call<string>(() => CSRrequest.put(`${base}/${id}/invite-code`))

    const previewGroupOrder = (id: string, silent = false) =>
        call<GroupOrder>(() => CSRrequest.get(`${base}/${id}/preview`), { silent })

    const lockGroup = (id: string) =>
        call<GroupOrder>(() => CSRrequest.post(`${base}/${id}/lock`))

    const unlockGroup = (id: string) =>
        call<boolean>(() => CSRrequest.post(`${base}/${id}/unlock`))

    const dissolveGroup = (id: string) =>
        call<boolean>(() => CSRrequest.delete(`${base}/${id}`))

    /**-------------------------------工具----------------------------- */

    // discountValue 10 -> zh「9 折」/ en「10% off」; 15 -> 「85 折」
    const formatDiscount = (discountValue: number) => {
        if (locale.value === 'en') return `${discountValue}% off`
        const pay = 100 - Number(discountValue)
        return pay % 10 === 0 ? t('group.zhe', { n: pay / 10 }) : t('group.zhe', { n: pay })
    }

    // 邀請連結由前端組成
    const buildInviteLink = (code: string) =>
        `${window.location.origin}${localePath('/group/join')}?code=${encodeURIComponent(code)}`

    const copyText = async (text: string) => {
        try {
            await navigator.clipboard.writeText(text)
            ElNotification.success({ title: t('group.copied'), message: '', duration: 1500 })
        } catch {
            ElNotification.error({ title: t('group.copyFailed'), message: text, duration: 3000 })
        }
    }

    const formatMoney = (value: number) => `NT$ ${Number(value ?? 0).toLocaleString()}`

    // "2026-10-07 09:00:00" -> "2026-10-07"
    const formatDate = (value?: string | null) => value ? value.slice(0, 10) : ''

    return {
        fetchRules, createGroup, fetchMyGroups, fetchGroup, fetchInvitePreview, joinGroup, leaveGroup,
        removeMember, regenerateInviteCode, previewGroupOrder, lockGroup, unlockGroup, dissolveGroup,
        formatDiscount, buildInviteLink, copyText, formatMoney, formatDate,
    }
}
