// 僅用於需要登入身分的頁面:未登入(無 token)則導向登入頁
// token 過期由 CSRrequest 的 401 處理
// 導向時帶上原本要去的路徑 (redirect), 登入成功後回跳, 例如團體邀請連結
export default defineNuxtRouteMiddleware((to) => {
    if (import.meta.server) {
        return
    }

    if (!localStorage.getItem('Authorization-member')) {
        const localePath = useLocalePath()
        return navigateTo({ path: localePath('/login'), query: { redirect: to.fullPath } })
    }
})
