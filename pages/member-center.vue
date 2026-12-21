<template>
    <main class="common-section">
        <ClientOnly>
            <Banner />
            <div class="title-section">
                <h1 class="title">{{ $t('common.memberCenter') }}</h1>
                <ReviewStatusAlert :status="reviewStatus" />
            </div>

            <div class="select-section">
                <div v-if="!isReady" class="loading" role="status" aria-live="polite">
                    <span class="spinner" aria-hidden="true"></span>
                </div>
                <div v-else class="select-item-box">
                    <nuxt-link v-for="item in menuItems" :key="item.to" class="select-box" :to="localePath(item.to)">
                        <img :src="item.icon" :alt="$t(item.labelKey)">
                        <div class="label-box">
                            <p>{{ $t(item.labelKey) }}</p>
                        </div>
                    </nuxt-link>
                </div>
            </div>
        </ClientOnly>
    </main>
</template>
<script lang="ts" setup>
definePageMeta({ middleware: 'require-auth' });

import Banner from '@/components/layout/Banner.vue';
import ReviewStatusAlert from '@/components/member/ReviewStatusAlert.vue';
import type { ReviewStatus } from '@/composables/useMemberReview';
import profileIcon from '@/assets/img/user-edit.svg';
import registrationIcon from '@/assets/img/Online registration-01.svg';
import submissionIcon from '@/assets/img/Online submission-01.svg';
import paymentIcon from '@/assets/img/payment-icon.png';

const localePath = useLocalePath();
const router = useRouter();

const menuItems = [
    { to: '/profile', icon: profileIcon, labelKey: 'common.profile' },
    { to: '/event-registration', icon: registrationIcon, labelKey: 'common.eventRegistration' },
    { to: '/group', icon: registrationIcon, labelKey: 'group.myGroups' },
    { to: '/abstract-list', icon: submissionIcon, labelKey: 'common.submission' },
    { to: '/payment', icon: paymentIcon, labelKey: 'common.payment' },
];

const isReady = ref(false);
// 審核狀態以 /member/owner 為準 (審核後即時更新, 不需重新登入)
const reviewStatus = ref<ReviewStatus | null>(null);

// 驗證登入狀態,失敗則清除 token 並導向登入頁
const checkAuth = async () => {
    const res = await CSRrequest.get('/member/owner');
    if (res.code !== 200) {
        localStorage.removeItem('Authorization-member');
        router.push(localePath('/login'));
        return;
    }
    reviewStatus.value = res.data?.reviewStatus ?? null;
    isReady.value = true;
};

onMounted(checkAuth);
</script>
<style lang="scss" scoped>
.common-section {
    font-family: $common-section-font-family;

    .title-section {
        margin-top: 1rem;
        padding: 0 1rem;
        text-align: center;

        .title {
            font-size: clamp(2rem, 4vw, 2.7rem);
            font-weight: 600;
        }
    }

    .select-section {
        background: url('assets/img/background-image.png') repeat center;
        padding: clamp(1.5rem, 4vw, 3rem);
        margin: 3rem auto;
        box-sizing: border-box;
        min-height: 20rem;
        display: flex;
        justify-content: center;
        align-items: center;

        @media screen and (max-width: 640px) {
            padding: 1rem;
        }
    }

    .loading {
        display: flex;
        justify-content: center;
    }

    .spinner {
        width: 2.5rem;
        height: 2.5rem;
        border: 3px solid #ccc;
        border-top-color: #537676;
        border-radius: 50%;
        animation: spin 0.8s linear infinite;
    }

    @keyframes spin {
        to {
            transform: rotate(360deg);
        }
    }

    .select-item-box {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(14rem, 20rem));
        justify-content: center;
        gap: clamp(1rem, 3vw, 3rem);
        width: 100%;
        padding: 1rem 0;

        @media screen and (max-width: 640px) {
            grid-template-columns: minmax(0, 22rem);
        }
    }

    .select-box {
        aspect-ratio: 1 / 1;
        border: 2px solid #ccc;
        background-color: white;
        display: flex;
        flex-direction: column;
        justify-content: center;
        align-items: center;
        border-radius: 15px;
        font-weight: 600;
        padding: clamp(1rem, 3vw, 1.5rem);
        box-sizing: border-box;
        text-align: center;
        transition: transform 0.3s ease-in-out, border-color 0.3s ease-in-out;

        @media screen and (max-width: 640px) {
            aspect-ratio: auto;
            min-height: 12rem;
        }

        &:hover,
        &:focus-visible {
            border-color: #537676;
            outline: none;
        }

        @media (hover: hover) and (min-width: 641px) {
            &:hover {
                transform: scale(1.05);
            }
        }

        img {
            margin-bottom: 5%;
            width: min(60%, 9rem);
            height: auto;
            object-fit: contain;
        }

        .label-box p {
            margin: 0;
            overflow-wrap: anywhere;
            line-height: 1.4;
        }
    }
}
</style>
