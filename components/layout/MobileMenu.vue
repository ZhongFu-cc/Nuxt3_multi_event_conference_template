<template>
    <div class="mobile-section">
        <div class="mobile-menu">
            <ol>
                <div v-for="item in menu">
                    <li v-if="!item.submenu && item.isShow" @click="handleClick(item.path)"
                        :class="activeClass(item.path)">
                        {{ item.title }}
                    </li>
                    <li v-if="item.submenu && item.isShow" @click="setActiveItem(item)"
                        :class="{ 'active': item.isActive || isGroupActive(item) }">
                        {{ item.title }}
                        <el-icon class="arrow" :class="{ 'is-active': item.isActive }">
                            <ElIconArrowDown />
                        </el-icon>
                        <ul class="submenu" :class="{ 'is-open': item.isActive }">
                            <li v-for="subItem in item.submenu" :key="subItem.path">
                                <nuxt-link class="sub-menu-item" :to="localePath(subItem.path)"
                                    @click="handleClick(subItem.path)" :class="subActiveClass(subItem.path)">{{
                                        subItem.title }}</nuxt-link>
                            </li>
                        </ul>
                    </li>
                </div>
                <li v-if="isLogin" @click="handleLogout">登出</li>
                <li v-else>
                    <nuxt-link :to="localePath('/login')" @click="closeMenu">{{ t('common.login') }}</nuxt-link>
                </li>
                <el-card class="translation-card">
                    <p>Translation</p>
                    <ol>
                        <li @click="setLang('zh-TW')">繁體中文</li>
                        <li @click="setLang('en')">English</li>
                    </ol>
                </el-card>
            </ol>

        </div>
        <div class="gray-section" @click="closeMenu"></div>

    </div>
</template>
<script lang="ts" setup>

const { t, setLocale } = useI18n()
const localePath = useLocalePath()
const emits = defineEmits(['closeMenu']);

const closeMenu = () => {
    emits('closeMenu');
}

const isLogin = useState('isLogin', () => false)

const setLang = (lang: string) => {
    setLocale(lang)
    localStorage.setItem('lang', lang)
    closeMenu()
}


const menu = reactive<any>([
    { title: t('common.home'), path: '/', isActive: false, isShow: true },
    { title: t('common.aboutUs'), path: '/about-us', isActive: false, isShow: true },
    { title: t('common.news'), path: '/news', isActive: false, isShow: true },
    { title: t('common.invitedSpeaker'), path: '/invited-speakers', isActive: false, isShow: true },
    {
        title: t('common.conferenceInformation'), path: '', isActive: false, isShow: true, submenu: [
            { title: t('common.conferenceInformation'), path: '/conference-information', isActive: false },
            { title: t('common.transportation'), path: '/transportation', isActive: false },
            { title: t('common.accommodation'), path: '/accommodation', isActive: false },
        ]
    },
    {
        title: t('common.seminarRegistration'), path: '', isActive: false, isShow: true, submenu: [
            { title: t('common.registrationFee'), path: '/registration-fee', isActive: false },
            { title: t('common.registrationForm'), path: '/login', isActive: false },
        ]
    },
    {
        title: t('common.abstract'), path: '', isActive: false, isShow: true, submenu: [
            { title: t('common.submissionGuidelines'), path: '/submission-guidelines', isActive: false },
            { title: t('common.abstractSubmission'), path: '/abstract-submission', isActive: false },
        ]
    },
    { title: t('common.sponsorList'), path: '/sponsor-list', isActive: false, isShow: true },
])


const activeItem = ref('')
const setActiveItem = (item: any) => {
    item.isActive = !item.isActive
    activeItem.value = item.title
}

const router = useRouter()
const route = useRoute()

// 高亮依目前路由推算, 英文版 /en 前綴與子頁 (如 /news-item/3) 都能對應
const { activeMenuKey, getMenuKeyByPath, stripLocale } = useActiveMenuKey()

// 一般項目: 同一個選單 key 即高亮 (例: /news-item/3 讓「最新消息」亮)
const activeClass = (path: string) => {
    return activeMenuKey.value !== '' && getMenuKeyByPath(path) === activeMenuKey.value ? 'active' : ''
}

// 子選單項目: 同組項目共用 key, 改用路徑精確比對, 避免同組全部一起亮
const isSubPathActive = (path: string) => {
    const current = stripLocale(route.path)
    return current === path || current.startsWith(`${path}/`)
}
const subActiveClass = (path: string) => isSubPathActive(path) ? 'active' : ''

// 有子選單的父項: 任一子項對應目前頁面即高亮
const isGroupActive = (item: any) => {
    return item.submenu.some((sub: any) => activeMenuKey.value !== '' && getMenuKeyByPath(sub.path) === activeMenuKey.value)
}

// 打開選單時, 自動展開包含目前頁面的子選單
menu.forEach((item: any) => {
    if (item.submenu) item.isActive = isGroupActive(item)
})

const handleClick = (path: string) => {
    router.push(localePath(path))
    closeMenu()
}

const handleLogout = () => {
    ElMessageBox.confirm(t('common.logoutConfirmation'), t('common.logoutTitle'), {
        confirmButtonText: t('common.confirm'),
        cancelButtonText: t('common.cancel'),
        type: 'warning',
    }).then(() => {
        const token = ref<string | null>(localStorage.getItem('Authorization-member') || null);
        token.value = null;
        isLogin.value = false;
        router.push(localePath('/login'));
        console.log('登出成功');
    }).catch(() => {
        // 取消登出
    });
}





router.beforeEach(async (to, from, next) => {
    next();
});

const logout = async () => {
    let res = await CSRrequest.post('/member/logout');
    if (res.code === 200) {
        localStorage.removeItem('Authorization-member');
        isLogin.value = false;
        router.push(localePath('/login'));
    }
}


</script>
<style lang="scss" scoped>
.mobile-menu {
    background-color: black;
    height: 100vh;
    // 英文標籤較長, 60% 寬會讓子選單折行, 改為較寬的抽屜並可捲動
    width: min(85vw, 320px);
    overflow-y: auto;
    position: fixed;
    top: 0rem;
    left: 0rem;
    z-index: 10;
    transition: 0.5s;


    ol {
        list-style: none;
        padding: 2rem 1.25rem 3rem;

        li {
            padding: 1.25rem 0.75rem 0;
            font-size: 1.3rem;
            font-weight: bold;
            color: white;

            img {
                width: 1.5rem;
                margin-right: 0.5rem;
                position: relative;
                top: 3px;
            }

            .arrow {
                width: 1rem;
                margin-left: 1rem;
                transform: rotateZ(-90deg);
                position: relative;
                top: 1px;
            }

            .is-active {
                transform: rotateZ(0deg);
            }

            &:hover {
                cursor: pointer;
            }

            &.active {
                color: $main-color;
                border-radius: 10px;
            }
        }

        .submenu {
            padding-left: 1rem;

            li {
                list-style: none;
            }

            overflow: hidden;
            max-height: 0px;
            transition: 0.5s;
            font-size: 16px;

            a {
                font-size: 1.2rem;
                font-weight: bold;
                display: block;
                color: $main-content-color;
                padding: 0.5rem 0 0;
                line-height: 1.4;
            }

            &.is-open {
                overflow: auto !important;
                max-height: none !important;
                // margin-left: 5vw;
                font-size: 16px;
            }
        }
    }
}

.gray-section {
    background-color: #F0F0F0;
    opacity: 0.5;
    height: 100vh;
    width: calc(100% - min(85vw, 320px));
    position: fixed;
    top: 0rem;
    right: 0rem;
    z-index: 10;
}

.translation-card {
    border: none;
    border-radius: 8px;
    color: white;
    background-color: #242424;
    display: flex;
    flex-direction: column;
    align-items: center;
    margin-top: 2rem;

    :deep(.el-card__body) {
        padding: 0.5rem;
        background-color: #242424;
        display: flex;
        flex-direction: column;
        align-items: flex-start;

        li {
            padding: 0.5rem 0;
            color: white;

        }
    }
}
</style>