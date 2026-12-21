<template>
    <div>
        <main class="common-section">
            <Banner />
            <div class="main-section">
                <Title :title="t('common.legacyActivateTitle')"></Title>

                <div v-if="isLoading" class="state-box" v-loading="true"></div>

                <!-- 連結無效或過期: 重新登入時系統會再寄一封 -->
                <el-result v-else-if="loadError" class="state-box" icon="warning"
                    :title="t('common.legacyLinkInvalidTitle')" :sub-title="loadError">
                    <template #extra>
                        <p class="hint">{{ t('common.legacyLinkInvalidHint') }}</p>
                        <el-button type="primary" class="primary-btn" @click="router.push(localePath('/login'))">
                            {{ t('common.signIn') }}
                        </el-button>
                    </template>
                </el-result>

                <el-form v-else :model="formData" class="form" ref="form" :rules="formRules" labelPosition="top"
                    require-asterisk-position="right" :scroll-to-error="true" :validate-on-rule-change="false">
                    <div class="registration-notice">
                        <el-icon class="notice-icon"><InfoFilled /></el-icon>
                        <p>{{ t('common.legacyActivateNotice') }}</p>
                    </div>

                    <!-- 1. 帳號資訊: 身分證字號與 E-Mail 沿用往年資料, 不可修改 -->
                    <section class="form-card">
                        <header class="card-header">
                            <span class="step">1</span>
                            <div>
                                <h3><el-icon><Lock /></el-icon>{{ t('common.sectionAccount') }}</h3>
                                <p>{{ t('common.legacyAccountDesc') }}</p>
                            </div>
                        </header>
                        <div class="card-grid">
                            <el-form-item :label="t('common.email')">
                                <el-input :model-value="legacy.email" disabled :prefix-icon="Message" />
                            </el-form-item>
                            <el-form-item :label="t('common.idCard')">
                                <el-input :model-value="legacy.idCard || '--'" disabled :prefix-icon="Postcard" />
                            </el-form-item>
                            <el-form-item :label="t('common.password')" prop="password">
                                <el-input v-model="formData.password" type="password" show-password
                                    :placeholder="t('common.password')" :prefix-icon="Lock" />
                            </el-form-item>
                            <el-form-item :label="t('common.confirmPassword')" prop="confirmPassword">
                                <el-input v-model="formData.confirmPassword" type="password" show-password
                                    :placeholder="t('common.confirmPassword')" :prefix-icon="Lock" />
                            </el-form-item>
                        </div>
                    </section>

                    <!-- 2. 個人資料 -->
                    <section class="form-card">
                        <header class="card-header">
                            <span class="step">2</span>
                            <div>
                                <h3><el-icon><User /></el-icon>{{ t('common.sectionPersonal') }}</h3>
                                <p>{{ t('common.sectionPersonalDesc') }}</p>
                            </div>
                        </header>
                        <div class="card-grid">
                            <el-form-item class="full" :label="t('common.country')" prop="country">
                                <el-select v-model="formData.country" filterable>
                                    <el-option v-for="country in countries" :key="country" :label="country"
                                        :value="country" />
                                </el-select>
                            </el-form-item>
                            <el-form-item class="full" :label="t('common.chineseName')" prop="chineseName">
                                <el-input v-model="formData.chineseName" :prefix-icon="User" />
                            </el-form-item>
                            <el-form-item :label="t('common.firstName')" prop="firstName">
                                <el-input v-model="formData.firstName" :prefix-icon="User" />
                            </el-form-item>
                            <el-form-item :label="t('common.lastName')" prop="lastName">
                                <el-input v-model="formData.lastName" :prefix-icon="User" />
                            </el-form-item>
                        </div>
                    </section>

                    <!-- 3. 單位與聯絡 -->
                    <section class="form-card">
                        <header class="card-header">
                            <span class="step">3</span>
                            <div>
                                <h3><el-icon><OfficeBuilding /></el-icon>{{ t('common.sectionContact') }}</h3>
                                <p>{{ t('common.sectionContactDesc') }}</p>
                            </div>
                        </header>
                        <div class="card-grid">
                            <el-form-item :label="t('common.affiliation')" prop="affiliation">
                                <el-input v-model="formData.affiliation" :prefix-icon="OfficeBuilding" />
                            </el-form-item>
                            <el-form-item :label="t('common.jobTitle')" prop="jobTitle">
                                <el-input v-model="formData.jobTitle" :prefix-icon="Briefcase" />
                            </el-form-item>
                            <div class="phone-row full">
                                <div class="phone-label">{{ t('common.phoneNum') }}<span class="required-mark">*</span></div>
                                <div class="phone-inputs">
                                    <el-form-item class="country-code" prop="countryCode">
                                        <el-input v-model="formData.countryCode" placeholder="886">
                                            <template #prefix>+</template>
                                        </el-input>
                                    </el-form-item>
                                    <el-form-item class="phone-num" prop="phoneNum">
                                        <el-input v-model="formData.phoneNum" :prefix-icon="Phone" />
                                    </el-form-item>
                                </div>
                            </div>
                            <el-form-item :label="t('common.receipt')" prop="receipt">
                                <el-input v-model="formData.receipt" :prefix-icon="Tickets" />
                            </el-form-item>
                            <el-form-item :label="t('common.taxId')" prop="taxId">
                                <el-input v-model="formData.taxId" :placeholder="t('common.taxIdPlaceholder')"
                                    maxlength="8" :prefix-icon="Document" />
                            </el-form-item>
                            <el-form-item :label="t('common.organizationNumber')" prop="organizationNumber">
                                <el-input v-model="formData.organizationNumber" :prefix-icon="Postcard" />
                            </el-form-item>
                            <el-form-item :label="t('common.professionalNumber')" prop="professionalNumber">
                                <el-input v-model="formData.professionalNumber" :prefix-icon="Postcard" />
                            </el-form-item>
                        </div>
                    </section>

                    <!-- 4. 今年身分與餐食 -->
                    <section class="form-card">
                        <header class="card-header">
                            <span class="step">4</span>
                            <div>
                                <h3><el-icon><Calendar /></el-icon>{{ t('common.sectionConference') }}</h3>
                                <p>{{ t('common.sectionConferenceDesc') }}</p>
                            </div>
                        </header>
                        <div class="card-grid">
                            <el-form-item class="full option-cards" :label="t('common.category')" prop="memberTypeId">
                                <el-radio-group v-model="formData.memberTypeId">
                                    <el-radio v-for="memberType in memberTypeList" :key="memberType.memberTypeId"
                                        :value="memberType.memberTypeId" border>
                                        {{ locale === 'zh-TW' ? memberType.labelZh : memberType.labelEn }}
                                    </el-radio>
                                </el-radio-group>
                            </el-form-item>
                            <el-form-item class="full option-cards" :label="t('common.food')" prop="food">
                                <el-radio-group v-model="formData.food">
                                    <el-radio value="葷" border>{{ t('common.foodRadio1') }}</el-radio>
                                    <el-radio value="素" border>{{ t('common.foodRadio2') }}</el-radio>
                                </el-radio-group>
                            </el-form-item>
                            <el-form-item class="full" :label="t('common.foodTaboo')" prop="foodTaboo">
                                <el-input v-model="formData.foodTaboo" :prefix-icon="Food" />
                            </el-form-item>
                        </div>
                    </section>

                    <section class="form-card submit-card">
                        <el-button class="submit-btn" type="primary" :loading="isSubmitting" @click="submit(form)">
                            {{ t('common.legacyActivateSubmit') }}
                        </el-button>
                    </section>
                </el-form>
            </div>
        </main>
    </div>
</template>

<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'
import {
    Briefcase, Calendar, Document, Food, InfoFilled, Lock, Message,
    OfficeBuilding, Phone, Postcard, Tickets, User
} from '@element-plus/icons-vue'
import Banner from '@/components/layout/Banner.vue'
import Title from '@/components/layout/Title.vue'
import countries from '@/assets/data/countries.json'

// 往年報名者開通: 登入時比對到往年資料, 系統寄出 {domain}/legacy-activate?token=xxx
// 連結 30 分鐘有效, 重新寄送後舊連結失效
const { t, locale } = useI18n()
useSeoMeta({ title: () => t('common.legacyActivateTitle') })
const router = useRouter()
const route = useRoute()
const localePath = useLocalePath()

const token = computed(() => String(route.query.token ?? ''))

interface LegacyInfo {
    idCard: string | null, email: string, title: string | null, chineseName: string | null,
    firstName: string | null, lastName: string | null, country: string | null,
    affiliation: string | null, jobTitle: string | null, phone: string | null,
    receipt: string | null, taxId: string | null, organizationNumber: string | null,
    professionalNumber: string | null, food: string | null, foodTaboo: string | null,
}

interface MemberType { memberTypeId: string, code: string, labelZh: string, labelEn: string }

const isLoading = ref(true)
const loadError = ref('')
const isSubmitting = ref(false)
const legacy = reactive<Partial<LegacyInfo>>({})
const memberTypeList = ref<MemberType[]>([])

const form = ref<FormInstance>()
const formData = reactive({
    password: '',
    confirmPassword: '',
    memberTypeId: undefined as string | undefined,
    title: '',
    country: 'Taiwan',
    chineseName: '',
    firstName: '',
    lastName: '',
    affiliation: '',
    jobTitle: '',
    countryCode: '886',
    phoneNum: '',
    receipt: '',
    taxId: '',
    organizationNumber: '',
    professionalNumber: '',
    food: '葷',
    foodTaboo: '',
})

// 往年電話格式為「國碼-號碼」; 沒有分隔符號時整段當作號碼
const splitPhone = (phone: string | null) => {
    if (!phone) return
    const index = phone.indexOf('-')
    if (index > 0) {
        formData.countryCode = phone.slice(0, index).replace('+', '')
        formData.phoneNum = phone.slice(index + 1)
    } else {
        formData.phoneNum = phone
    }
}

const loadData = async () => {
    if (!token.value) {
        loadError.value = t('common.legacyLinkMissing')
        isLoading.value = false
        return
    }
    let infoRes: any, typeRes: any
    try {
        [infoRes, typeRes] = await Promise.all([
            CSRrequest.get(`/member/legacy/activate/${encodeURIComponent(token.value)}`),
            CSRrequest.get('/member-type/frontend'),
        ])
    } catch {
        loadError.value = t('common.legacyLinkMissing')
        isLoading.value = false
        return
    }

    if (infoRes?.code !== 200) {
        loadError.value = infoRes?.msg || t('common.legacyLinkMissing')
        isLoading.value = false
        return
    }

    const info: LegacyInfo = infoRes.data
    Object.assign(legacy, info)
    const textFields = ['title', 'chineseName', 'firstName', 'lastName', 'affiliation', 'jobTitle', 'receipt',
        'taxId', 'organizationNumber', 'professionalNumber', 'foodTaboo'] as const
    textFields.forEach(key => { formData[key] = info[key] ?? '' })
    if (info.country) formData.country = info.country
    if (info.food === '葷' || info.food === '素') formData.food = info.food
    splitPhone(info.phone)

    memberTypeList.value = typeRes?.code === 200 ? typeRes.data : []
    isLoading.value = false
}

const validateConfirmPassword = (rule: any, value: string, callback: any) => {
    if (!value) callback(new Error(t('common.confirmPasswordValidate')))
    else if (value !== formData.password) callback(new Error(t('common.confirmPasswordValidate2')))
    else callback()
}

const formRules = computed<FormRules>(() => ({
    password: [{ required: true, message: t('common.passwordValidate'), trigger: 'blur' }],
    confirmPassword: [{ required: true, validator: validateConfirmPassword, trigger: 'blur' }],
    country: [{ required: true, message: t('common.countryValidate'), trigger: 'change' }],
    chineseName: [{ required: formData.country === 'Taiwan', message: t('common.chineseNameValidate'), trigger: 'blur' }],
    firstName: [{ required: true, message: t('common.firstNameValidate'), trigger: 'blur' }],
    lastName: [{ required: true, message: t('common.lastNameValidate'), trigger: 'blur' }],
    affiliation: [{ required: true, message: t('common.affiliationValidate'), trigger: 'blur' }],
    jobTitle: [{ required: true, message: t('common.jobTitleValidate'), trigger: 'blur' }],
    countryCode: [{ required: true, message: t('common.countryCodeValidate'), trigger: 'blur' }],
    phoneNum: [{ required: true, message: t('common.phoneNumValidate'), trigger: 'blur' }],
    taxId: [{ pattern: TAX_ID_PATTERN, message: t('common.taxIdValidate'), trigger: 'blur' }],
    memberTypeId: [{ required: true, message: t('common.categoryValidate'), trigger: 'change' }],
}))

const submit = async (formEl: FormInstance | undefined) => {
    if (!formEl) return
    const valid = await formEl.validate().catch(() => false)
    if (!valid) return

    isSubmitting.value = true
    let res: any = null
    try {
        res = await CSRrequest.post('/member/legacy/activate', {
            body: {
                token: token.value,
                password: formData.password,
                memberTypeId: formData.memberTypeId,
                title: formData.title || null,
                chineseName: formData.chineseName,
                firstName: formData.firstName,
                lastName: formData.lastName,
                country: formData.country,
                affiliation: formData.affiliation,
                jobTitle: formData.jobTitle,
                phone: `${formData.countryCode}-${formData.phoneNum}`,
                receipt: formData.receipt,
                taxId: formData.taxId.trim(),
                organizationNumber: formData.organizationNumber.trim(),
                professionalNumber: formData.professionalNumber.trim(),
                food: formData.food,
                foodTaboo: formData.foodTaboo,
            },
        })
    } catch {
        // HTTP 錯誤由 CSRrequest 處理
    } finally {
        isSubmitting.value = false
    }

    if (res?.code !== 200) {
        if (res) ElNotification.error({ title: 'Failed', message: res.msg, duration: 4000 })
        return
    }

    if (useAuth().applyLoginToken(res.data)) {
        await notifyReviewStatusAfterSignUp()
        router.push(localePath('/member-center'))
    }
}

onMounted(loadData)
</script>

<style lang="scss" scoped>
$card-border: #e4ebe9;
$label-color: #363838;
$muted-color: #8a9496;

.common-section {
    font-family: $common-section-font-family;

    .state-box {
        min-height: 16rem;
        max-width: 640px;
        margin: 2rem auto 4rem;

        .hint {
            margin: 0 0 1rem;
            color: $muted-color;
        }

        .primary-btn {
            background-color: $main-color;
            border-color: $main-color;
        }
    }

    .form {
        width: 100%;
        max-width: 960px;
        margin: 1.5rem auto 3rem;
        box-sizing: border-box;
        display: flex;
        flex-direction: column;
        gap: 1.5rem;

        @media screen and (max-width: 768px) {
            padding: 0 1rem;
        }

        .registration-notice {
            display: flex;
            align-items: flex-start;
            gap: 0.75rem;
            padding: 1rem 1.25rem;
            border-left: 4px solid $main-color;
            border-radius: 10px;
            background-color: $main-hover-bg;
            color: $label-color;
            font-size: 0.95rem;
            line-height: 1.6;

            p {
                margin: 0;
            }

            .notice-icon {
                flex-shrink: 0;
                margin-top: 0.2rem;
                font-size: 1.2rem;
                color: $main-color;
            }
        }

        .form-card {
            padding: 1.75rem 2rem 0.75rem;
            border: 1px solid $card-border;
            border-radius: 16px;
            background-color: white;
            box-shadow: 0 4px 18px rgba(112, 145, 148, 0.08);

            @media screen and (max-width: 768px) {
                padding: 1.25rem 1rem 0.5rem;
            }
        }

        .card-header {
            display: flex;
            align-items: center;
            gap: 1rem;
            padding-bottom: 1rem;
            margin-bottom: 1.25rem;
            border-bottom: 1px dashed $card-border;

            .step {
                display: inline-flex;
                align-items: center;
                justify-content: center;
                flex-shrink: 0;
                width: 2.25rem;
                height: 2.25rem;
                border-radius: 50%;
                background-color: $main-color;
                color: white;
                font-weight: 700;
            }

            h3 {
                display: flex;
                align-items: center;
                gap: 0.4rem;
                margin: 0;
                font-size: 1.15rem;
                font-weight: 700;
                color: $label-color;

                .el-icon {
                    color: $main-color;
                }
            }

            p {
                margin: 0.2rem 0 0;
                font-size: 0.85rem;
                color: $muted-color;
            }
        }

        .card-grid {
            display: grid;
            grid-template-columns: repeat(2, minmax(0, 1fr));
            column-gap: 1.5rem;

            @media screen and (max-width: 768px) {
                grid-template-columns: minmax(0, 1fr);
            }

            .full {
                grid-column: 1 / -1;
            }
        }

        :deep(.el-form-item) {
            margin-bottom: 1.25rem;
        }

        :deep(.el-form-item__label) {
            font-size: 0.95rem;
            font-weight: 600;
            color: $label-color;
        }

        :deep(.el-select) {
            width: 100%;
        }

        :deep(.el-input__wrapper),
        :deep(.el-select__wrapper) {
            min-height: 40px;
            border-radius: 10px;
        }

        .phone-row {
            .phone-label {
                margin-bottom: 8px;
                font-size: 0.95rem;
                font-weight: 600;
                line-height: 22px;
                color: $label-color;

                .required-mark {
                    margin-left: 4px;
                    color: var(--el-color-danger);
                }
            }

            .phone-inputs {
                display: flex;
                align-items: flex-start;
                gap: 0.75rem;
            }

            .country-code {
                width: 8rem;
                flex-shrink: 0;
            }

            .phone-num {
                flex: 1;
                min-width: 0;
            }
        }

        .option-cards {
            :deep(.el-radio-group) {
                display: flex;
                flex-wrap: wrap;
                gap: 0.75rem;
            }

            :deep(.el-radio.is-bordered) {
                height: auto;
                min-width: 9rem;
                margin: 0;
                padding: 0.75rem 1.25rem;
                border-radius: 12px;
                border-color: $card-border;

                &.is-checked {
                    border-color: $main-color;
                    background-color: $main-hover-bg;
                }

                .el-radio__label {
                    color: $label-color;
                    font-weight: 600;
                }

                .el-radio__input.is-checked .el-radio__inner {
                    border-color: $main-color;
                    background-color: $main-color;
                }

                @media screen and (max-width: 768px) {
                    flex: 1 1 100%;
                }
            }
        }

        .submit-card {
            padding-bottom: 1.75rem;

            .submit-btn {
                display: block;
                width: 100%;
                max-width: 320px;
                height: 48px;
                margin: 0 auto;
                border: none;
                border-radius: 12px;
                background-color: $main-color;
                font-size: 1.05rem;
                font-weight: 700;
                letter-spacing: 0.1rem;

                &:hover {
                    background-color: #5b7a7d;
                }
            }
        }
    }
}
</style>
