<template>
    <div>
        <main class="common-section">
            <Banner></Banner>
            <Breadcrumbs firstRoute="About" secoundRoute="List of Sponsors"></Breadcrumbs>
            <Title title="List of Sponsors"></Title>

            <div class="content" v-loading="isLoading">
                <p v-if="!isLoading && tierGroups.length === 0" class="empty">{{ t('common.noSponsors') }}</p>

                <!-- 後端 GET /sponsor 已依等級分組 (鑽石 > 白金 > 金 > 銀 > 銅 > 無級別), 沒有贊助商的等級不回傳 -->
                <div v-for="(group, index) in tierGroups" :key="group.tier" class="level-box"
                    :class="`tier-${group.tier}`">
                    <div v-if="tierBadges[group.tier]" class="level-svg-box">
                        <img :src="tierBadges[group.tier]" :alt="group.tierLabel">
                    </div>
                    <div class="sponsor-logo-box">
                        <div v-for="sponsor in group.sponsorList" :key="sponsor.sponsorId" class="sponsor-logo-item">
                            <img v-if="sponsor.logoUrl" :src="envMinio + sponsor.logoUrl" :alt="sponsor.name"
                                :title="sponsor.name" :style="{ width: `${sponsor.scale || 100}%` }">
                            <span v-else class="sponsor-name">{{ sponsor.name }}</span>
                        </div>
                    </div>
                    <el-divider v-if="index < tierGroups.length - 1"></el-divider>
                </div>
            </div>
        </main>

    </div>
</template>
<script setup lang="ts">
import Breadcrumbs from '@/components/layout/Breadcrumbs.vue'
import Banner from '@/components/layout/Banner.vue'
import Title from '@/components/layout/Title.vue'

import DiamondLogo from '../assets/img/sponsors/level-svg/diamond.png'
import PlatinumLogo from '../assets/img/sponsors/level-svg/platinum.png'
import GoldLogo from '../assets/img/sponsors/level-svg/gold.png'
import SilverLogo from '../assets/img/sponsors/level-svg/silver.png'
import BronzeLogo from '../assets/img/sponsors/level-svg/bronze.png'

const { t } = useI18n();
useSeoMeta({
    title: () => t('seo.sponsorList.title'),
    description: () => t('seo.sponsorList.description'),
    keywords: () => t('seo.sponsorList.keywords'),
});

const envMinio = useRuntimeConfig().public.minio

type SponsorTier = 'diamond' | 'platinum' | 'gold' | 'silver' | 'bronze' | 'none'

interface Sponsor {
    sponsorId: string,
    name: string,
    logoUrl: string | null,
    // Logo 縮放比例 1-100
    scale: number | null,
    sort: number | null,
}

interface SponsorTierGroup {
    tier: SponsorTier,
    tierLabel: string,
    sponsorList: Sponsor[],
}

// 無級別不顯示等級圖示
const tierBadges: Record<SponsorTier, string> = {
    diamond: DiamondLogo,
    platinum: PlatinumLogo,
    gold: GoldLogo,
    silver: SilverLogo,
    bronze: BronzeLogo,
    none: '',
}

const isLoading = ref(true)
const tierGroups = ref<SponsorTierGroup[]>([])

const getSponsorList = async () => {
    isLoading.value = true
    try {
        const res: any = await CSRrequest.get('/sponsor')
        tierGroups.value = res.code === 200 ? res.data : []
    } catch {
        tierGroups.value = []
    } finally {
        isLoading.value = false
    }
}

onMounted(getSponsorList)
</script>
<style lang="scss" scoped>
.common-section {
    font-family: $common-section-font-family;

    .content {
        min-height: 12rem;
        margin: 1rem auto;
        text-align: center;
        width: 90%;

        .empty {
            margin: 3rem 0;
            color: #8a9496;
        }

        .level-box {
            display: flex;
            justify-content: center;
            align-items: center;
            flex-wrap: wrap;
            gap: 2rem;

            .level-svg-box {
                width: 10rem;
                height: auto;

                img {
                    width: 100%;
                    height: auto;
                }

                @media screen and (max-width: 810px) {
                    width: 8rem;
                }
            }

            .sponsor-logo-box {
                width: 100%;
                display: flex;
                justify-content: center;
                align-items: center;
                gap: 2rem;
                flex-wrap: wrap;
                margin-top: 1rem;
            }

            // 一般等級: 每列 4 / 3 / 2 / 1 個
            .sponsor-logo-item {
                width: calc(100% / 4 - 2rem);
                aspect-ratio: 600 / 400;
                display: flex;
                justify-content: center;
                align-items: center;

                img {
                    max-width: 100%;
                    max-height: 100%;
                    height: auto;
                    object-fit: contain;
                }

                .sponsor-name {
                    font-weight: 600;
                    color: #363838;
                }

                @media screen and (max-width: 1024px) {
                    width: calc(100% / 3 - 2rem);
                }

                @media screen and (max-width: 810px) {
                    width: calc(100% / 2 - 2rem);
                }

                @media screen and (max-width: 425px) {
                    width: calc(100% - 2rem);
                }
            }

            // 鑽石級: 每列 3 個, Logo 較大
            &.tier-diamond .sponsor-logo-item {
                width: calc(100% / 3 - 2rem);

                @media screen and (max-width: 1024px) {
                    width: 100%;
                }
            }

            // 無級別: Logo 較小, 每列 8 / 5 / 3 個
            &.tier-none .sponsor-logo-item {
                width: calc(100% / 8 - 1rem);

                @media screen and (max-width: 810px) {
                    width: calc(100% / 5 - 1rem);
                }

                @media screen and (max-width: 425px) {
                    width: calc(100% / 3 - 1rem);
                }
            }
        }
    }
}

.el-divider {
    border-width: 10px;
}
</style>
