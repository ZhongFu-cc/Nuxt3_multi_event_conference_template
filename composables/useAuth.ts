export const useAuth = () => {
    const isLogin = useState('isLogin', () => false)
    const memberInfo = useState('memberInfo', () => null) as Ref<any>
    const localePath = useLocalePath()

    const checkLoginState = async () => {
        const token = localStorage.getItem('Authorization-member')

        if (token) {
            try {
                const res = await CSRrequest.get('/member/getMemberInfo')

                if (res.code === 200) {
                    isLogin.value = true
                    memberInfo.value = res.data
                } else {
                    localStorage.removeItem('Authorization-member')
                    isLogin.value = false
                    memberInfo.value = null
                    useRouter().push(localePath('/login'))
                }
            } catch {
                // 401 等錯誤已由 CSRrequest 的攔截器處理登出/導頁，這裡只需同步本地狀態
                isLogin.value = false
                memberInfo.value = null
            }
        } else {
            isLogin.value = false
        }

    }

    const logout = () => {
        localStorage.removeItem('Authorization-member')
        isLogin.value = false
        useRouter().push(localePath('/'))
    }

    // 註冊 / 登入 / 往年會員開通成功後, 後端回傳 SaTokenInfo, 統一在這裡存 token
    const applyLoginToken = (data: { isLogin?: boolean, tokenName: string, tokenValue: string }) => {
        if (!data?.isLogin) return false
        localStorage.setItem(data.tokenName, `Bearer ${data.tokenValue}`)
        checkLoginState()
        return true
    }

    return { isLogin, checkLoginState, logout, memberInfo, applyLoginToken }
}