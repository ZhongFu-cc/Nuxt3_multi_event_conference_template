// 會員身分審核狀態
// approved: 通過或不需審核; pending: 待審核, 不可報名活動; rejected: 不通過, 已改為其他身分, 可報名
// 審核狀態以 GET /member/owner 為準; /member/getMemberInfo 是登入當下的快照, 審核後不會更新
export type ReviewStatus = 'approved' | 'pending' | 'rejected'

export const isReviewPending = (member: { reviewStatus?: ReviewStatus } | null | undefined) =>
    member?.reviewStatus === 'pending'

// 統一編號: 空白或 8 位數字 (與後端 @Pattern 相同)
export const TAX_ID_PATTERN = /^$|^\d{8}$/

// 註冊 / 往年會員開通後, 依審核狀態提示並導向會員中心
export const notifyReviewStatusAfterSignUp = async () => {
    const { t } = useNuxtApp().$i18n
    let res: any = null
    try {
        res = await CSRrequest.get('/member/owner')
    } catch {
        // HTTP 錯誤由 CSRrequest 處理
    }
    const pending = res?.code === 200 && isReviewPending(res.data)
    ElNotification({
        title: pending ? t('common.reviewPendingTitle') : 'Success',
        message: pending ? t('common.reviewPendingAfterSignUp') : t('common.registrationSuccess'),
        type: pending ? 'warning' : 'success',
        duration: pending ? 6000 : 3000,
    })
}
