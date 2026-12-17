// 路徑完全相等, 或為其子路徑 (前綴 + '/') 才算命中, 避免 /abstract 誤中 /abstract-submission
// exact: 只允許完全相等 (首頁)
const MENU_ROUTE_RULES: { key: string, paths: string[], exact?: boolean }[] = [
    { key: 'home', paths: ['/'], exact: true },
    { key: 'aboutUs', paths: ['/about-us'] },
    { key: 'news', paths: ['/news', '/news-item'] },
    { key: 'invitedSpeakers', paths: ['/invited-speakers'] },
    // 交通、住宿屬於年會資訊子選單
    { key: 'conferenceInformation', paths: ['/conference-information', '/transportation', '/accommodation', '/hotel1', '/hotel2', '/hotel3'] },
    { key: 'seminarRegistration', paths: ['/registration-fee', '/sign-up', '/payment'] },
    { key: 'abstract', paths: ['/submission-guidelines', '/abstract-submission', '/abstract-list', '/abstract-item', '/abstract-file'] },
    { key: 'sponsorList', paths: ['/sponsor-list'] },
    // 「線上註冊」也連到 /login, 同一頁無法區分, 歸在會員
    { key: 'member', paths: ['/login', '/member-center', '/event-registration', '/group', '/payment-success', '/profile', '/retrieve-password'] },
]

/**
 * 依目前路由推算選單應高亮的 key, 任何方式跳轉 (點選單、router.push、上一頁、重新整理) 都會同步
 */
export const useActiveMenuKey = () => {
    const route = useRoute()
    const { locales, defaultLocale } = useI18n()

    // 去掉非預設語系的路徑前綴, 例: /en/news-item/3 -> /news-item/3, /en -> /
    const stripLocale = (path: string) => {
        const prefixes = (locales.value as Array<string | { code: string }>)
            .map(locale => typeof locale === 'string' ? locale : locale.code)
            .filter(code => code !== defaultLocale)

        for (const code of prefixes) {
            if (path === `/${code}` || path === `/${code}/`) return '/'
            if (path.startsWith(`/${code}/`)) return path.slice(code.length + 1)
        }
        return path
    }

    // 回傳路徑對應的選單 key, 沒有對應時為空字串
    const getMenuKeyByPath = (path: string) => {
        const target = stripLocale(path)
        const rule = MENU_ROUTE_RULES.find(({ paths, exact }) =>
            paths.some(p => target === p || (!exact && target.startsWith(`${p}/`))))
        return rule?.key ?? ''
    }

    const activeMenuKey = computed(() => getMenuKeyByPath(route.path))

    return { activeMenuKey, getMenuKeyByPath, stripLocale }
}
