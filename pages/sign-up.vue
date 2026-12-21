<template>
    <div>
        <main class="common-section">
            <Banner />
            <div class="main-section">
                <Title :title="$t('common.registration')"></Title>
                <el-form :model="formData" class="form" ref="form" :rules="formRules" labelPosition="top"
                    require-asterisk-position="right" :show-message="true" :scroll-to-error="true"
                    :validate-on-rule-change="false">
                    <div class="registration-notice">
                        <el-icon class="notice-icon"><InfoFilled /></el-icon>
                        <p>{{ t('common.registrationReminder') }}</p>
                    </div>

                    <ClientOnly>
                        <!-- 1. 帳號資訊 -->
                        <section class="form-card">
                            <header class="card-header">
                                <span class="step">1</span>
                                <div>
                                    <h3><el-icon><Lock /></el-icon>{{ t('common.sectionAccount') }}</h3>
                                    <p>{{ t('common.sectionAccountDesc') }}</p>
                                </div>
                            </header>
                            <div class="card-grid">
                                <el-form-item class="full" :label="t('common.country')" prop="country">
                                    <el-select v-model="formData.country" placeholder="Select Country" filterable>
                                        <el-option v-for="country in countryList" :key="country" :label="country"
                                            :value="country"></el-option>
                                    </el-select>
                                </el-form-item>
                                <el-form-item :label="t('common.email')" prop="email" required>
                                    <el-input v-model="formData.email" :placeholder="t('common.email')"
                                        :prefix-icon="Message"></el-input>
                                </el-form-item>
                                <el-form-item :label="t('common.email2')" prop="confirmEmail" required>
                                    <el-input v-model="formData.confirmEmail" :placeholder="t('common.email2')"
                                        :prefix-icon="Message"></el-input>
                                </el-form-item>
                                <el-form-item :label="t('common.password')" prop="password">
                                    <el-input v-model="formData.password" type="password" show-password
                                        :placeholder="t('common.password')" :prefix-icon="Lock"></el-input>
                                </el-form-item>
                                <el-form-item :label="t('common.confirmPassword')" prop="confirmPassword">
                                    <el-input v-model="formData.confirmPassword" type="password" show-password
                                        :placeholder="t('common.confirmPassword')" :prefix-icon="Lock"></el-input>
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
                                <el-form-item class="full" :label="t('common.chineseName')" prop="chineseName"
                                    :style="{ order: getOrder('chineseName') }">
                                    <el-input v-model="formData.chineseName" :placeholder="t('common.chineseName')"
                                        :prefix-icon="User"></el-input>
                                </el-form-item>
                                <el-form-item required :label="t('common.firstName')" prop="firstName"
                                    :style="{ order: getOrder('englishName') }">
                                    <el-input v-model="formData.firstName" :placeholder="t('common.firstName')"
                                        :prefix-icon="User"></el-input>
                                </el-form-item>
                                <el-form-item required :label="t('common.lastName')" prop="lastName"
                                    :style="{ order: getOrder('englishName') }">
                                    <el-input v-model="formData.lastName" :placeholder="t('common.lastName')"
                                        :prefix-icon="User"></el-input>
                                </el-form-item>
                                <el-form-item class="full" :label="idCardLabel" prop="idCard"
                                    :style="{ order: 3 }">
                                    <el-input v-model="formData.idCard" :placeholder="idCardLabel"
                                        :prefix-icon="Postcard"></el-input>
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
                                    <el-input v-model="formData.affiliation" :placeholder="t('common.affiliation')"
                                        :prefix-icon="OfficeBuilding"></el-input>
                                </el-form-item>
                                <el-form-item :label="t('common.jobTitle')" prop="jobTitle">
                                    <el-input v-model="formData.jobTitle" :placeholder="t('common.jobTitle')"
                                        :prefix-icon="Briefcase"></el-input>
                                </el-form-item>
                                <!-- 國碼與電話共用一個標籤, 避免窄欄位內標籤折行造成兩個輸入框高低不齊 -->
                                <div class="phone-row full">
                                    <div class="phone-label">{{ t('common.phoneNum') }}<span class="required-mark">*</span></div>
                                    <div class="phone-inputs">
                                        <el-form-item class="country-code" prop="countryCode">
                                            <el-input :disabled="formData.country === 'Taiwan'"
                                                v-model="formData.countryCode" placeholder="886">
                                                <template #prefix>+</template>
                                            </el-input>
                                        </el-form-item>
                                        <el-form-item class="phone-num" prop="phoneNum">
                                            <el-input v-model="formData.phoneNum" :prefix-icon="Phone"
                                                :placeholder="locale === 'zh-TW' ? '0912345678' : 'Phone Number'"></el-input>
                                        </el-form-item>
                                    </div>
                                </div>
                                <el-form-item :label="t('common.receipt')" prop="receipt">
                                    <el-input v-model="formData.receipt" :placeholder="t('common.receipt')"
                                        :prefix-icon="Tickets"></el-input>
                                </el-form-item>
                                <el-form-item :label="t('common.taxId')" prop="taxId">
                                    <el-input v-model="formData.taxId" :placeholder="t('common.taxIdPlaceholder')"
                                        maxlength="8" :prefix-icon="Document"></el-input>
                                </el-form-item>
                                <el-form-item :label="t('common.organizationNumber')" prop="organizationNumber">
                                    <el-input v-model="formData.organizationNumber"
                                        :placeholder="t('common.organizationNumber')" :prefix-icon="Postcard"></el-input>
                                </el-form-item>
                                <el-form-item :label="t('common.professionalNumber')" prop="professionalNumber">
                                    <el-input v-model="formData.professionalNumber"
                                        :placeholder="t('common.professionalNumber')" :prefix-icon="Postcard"></el-input>
                                </el-form-item>
                            </div>
                        </section>

                        <!-- 4. 會議資訊 -->
                        <section class="form-card">
                            <header class="card-header">
                                <span class="step">4</span>
                                <div>
                                    <h3><el-icon><Calendar /></el-icon>{{ t('common.sectionConference') }}</h3>
                                    <p>{{ t('common.sectionConferenceDesc') }}</p>
                                </div>
                            </header>
                            <div class="card-grid">
                                <el-form-item class="full option-cards" :label="t('common.category')"
                                    prop="memberTypeId">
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
                                    <el-input v-model="formData.foodTaboo" :prefix-icon="Food"></el-input>
                                </el-form-item>
                            </div>
                        </section>
                    </ClientOnly>

                    <!-- 送出 -->
                    <section class="form-card submit-card">
                        <header class="card-header">
                            <span class="step"><el-icon><Check /></el-icon></span>
                            <div>
                                <h3>{{ t('common.sectionSubmit') }}</h3>
                            </div>
                        </header>
                        <el-form-item class="captcha" :label="t('common.captcha')" prop="verificationCode">
                            <el-input v-model="formData.verificationCode" :placeholder="t('common.captcha')"
                                :prefix-icon="Key"></el-input>
                            <div class="captcha-img">
                                <img v-if="captchaData.image" :src="captchaData.image" alt="captcha">
                                <el-button class="refresh-btn" circle @click="getCaptcha">
                                    <el-icon><RefreshRight /></el-icon>
                                </el-button>
                            </div>
                        </el-form-item>
                        <el-button class="submit-btn" type="primary" :disabled="isFormLocked"
                            @click="submit(form)">
                            {{ isFormLocked ? t('common.registrationClosed') : t('common.submit') }}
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
    Briefcase, Calendar, Check, Document, Food, InfoFilled, Key, Lock, Message,
    OfficeBuilding, Phone, Postcard, RefreshRight, Tickets, User
} from '@element-plus/icons-vue'
import Banner from '@/components/layout/Banner.vue';
import Title from '@/components/layout/Title.vue';
import countries from '@/assets/data/countries.json'



const { t, locale } = useI18n()
useSeoMeta({
    title: () => t('seo.registration.title'),
    description: () => t('seo.registration.description'),
    keywords: () => t('seo.registration.keywords'),
});
const countryList = ref(countries);
const router = useRouter()
const localePath = useLocalePath()
const { isLogin } = useAuth()

/**-------------------------------匯款帳號末5碼校驗----------------------------- */


const validateRemitAccount = (rule: any, value: string, callback: any) => {
    if (!value) {
        callback()
    } else if (value.length !== 5) {
        callback(new Error(t('common.remitAccountLast5Validate2')))
    } else if (!/^\d{5}$/.test(value)) {
        callback(new Error(t('common.remitAccountLast5Validate2')))
    }
    else {
        callback()
    }
}

const validateChineseName = (rule: any, value: string, callback: any) => {
    if (formData.country === 'Taiwan' && !value) {
        callback(new Error(t('common.pleaseEnterChineseName')))
    }
    else {
        callback()
    }
}

const cleanRemitAccount = () => {
    formData.remitAccountLast5 = ''
}

// 個人資料區塊內的姓名順序: 台灣中文姓名在前, 其他國家英文姓名在前
const getOrder = (field: string): number => {
    const country = formData.country;

    const sequence: Record<'Taiwan' | 'Other', Record<string, number>> = {
        'Taiwan': {
            'chineseName': 1,
            'englishName': 2,
        },
        'Other': {
            'englishName': 1,
            'chineseName': 2,
        }
    }

    const countryKey: 'Taiwan' | 'Other' = country === 'Taiwan' ? 'Taiwan' : 'Other';
    const contryConfig = sequence[countryKey];

    return contryConfig[field] || 0;
}

const codeMap: Record<string, number> = {
    A: 10,
    B: 11,
    C: 12,
    D: 13,
    E: 14,
    F: 15,
    G: 16,
    H: 17,
    I: 34,
    J: 18,
    K: 19,
    L: 20,
    M: 21,
    N: 22,
    O: 35,
    P: 23,
    Q: 24,
    R: 25,
    S: 26,
    T: 27,
    U: 28,
    V: 29,
    W: 32,
    X: 30,
    Y: 31,
    Z: 33,
};

const checkCkDigit = (rule: any, value: string, callback: any) => {
    if (formData.country !== 'Taiwan') {
        callback()
        return
    }
    if (!value) callback(new Error(t('common.idCardValidate')))
    if (value && formData.country === 'Taiwan') {
        console.log('checkCkDigit', value)

        if (!/^[A-Z][0-9]{9}$/.test(value)) {
            callback({ valid: false, message: t('common.idCardValidate2') });
        }

        const placeCode = codeMap[value[0]];
        if (!placeCode) {
            callback({ valid: false, message: t('common.idCardValidate2') });
        }

        const bodyCode = value.substring(1, 9);
        const lastCode = value[9];
        const calHead = (num: number): number =>
            Math.floor(num / 10) * 1 + (num % 10) * 9;
        const calBody = (code: string): number => {
            let sum = 0;
            for (let i = 0; i < code.length; i++) {
                sum += parseInt(code[i]) * (8 - i);
            }
            return sum;
        };
        const idSum =
            calHead(placeCode) + calBody(bodyCode) + parseInt(lastCode) * 1;
        const isValid = idSum % 10 === 0;
        if (!isValid) {
            callback({ valid: false, message: t('common.idCardValidate2') });
        } else {
            callback();
        }
    } else {
        callback();
    }


}


/**-------------------------------取得驗證碼----------------------------- */

const captcha = ref('')
const captchaData = reactive({
    image: '',
    key: ''
})


const getCaptcha = async () => {
    let res = await CSRrequest.get('/member/captcha')
    console.log(res)
    Object.assign(captchaData, res.data)
    formData.verificationKey = captchaData.key
}






/**-------------------------------表單區塊----------------------------- */
interface formData {
    title: string,
    firstName: string,
    lastName: string,
    chineseName: string,
    email: string,
    confirmEmail: string,
    password: string,
    confirmPassword: string,
    affiliation: string,
    jobTitle: string,
    country: string,
    idCard: string,
    remitAccountLast5: string,
    phone: string,
    countryCode: string,
    phoneNum: string,
    memberTypeId?: string,
    receipt: string,
    taxId: string,
    organizationNumber: string,
    professionalNumber: string,
    food: string,
    foodTaboo: string,
    categoryExtra: string,
    verificationCode: string,
    verificationKey: string,
}

const form = ref<FormInstance>()

const formData = reactive<formData>({
    title: 'Prof.',
    firstName: '',
    lastName: '',
    chineseName: '',
    email: '',
    confirmEmail: '',
    password: '',
    confirmPassword: '',
    affiliation: '',
    jobTitle: '',
    idCard: '',
    country: 'Taiwan',
    remitAccountLast5: '',
    phone: '',
    countryCode: '886',
    phoneNum: '',
    receipt: '',
    taxId: '',
    organizationNumber: '',
    professionalNumber: '',
    memberTypeId: undefined,
    food: '葷',
    foodTaboo: '',
    categoryExtra: '',
    verificationCode: '',
    verificationKey: '',
})

// 台灣籍填身分證, 其他國籍填護照號碼
const idCardLabel = computed(() =>
    formData.country === 'Taiwan' ? t('common.nationalIdCard') : t('common.passportNumber'))

/**-------------------------------會員類別----------------------------- */

// 後端 Long 會序列化為字串
interface MemberType {
    memberTypeId: string,
    code: string,
    labelZh: string,
    labelEn: string,
}

const memberTypeList = ref<MemberType[]>([])

const getMemberTypeList = async () => {
    const res: any = await CSRrequest.get('/member-type/frontend')
    if (res.code !== 200) return
    memberTypeList.value = res.data
    if (formData.memberTypeId === undefined && memberTypeList.value.length > 0) {
        formData.memberTypeId = memberTypeList.value[0].memberTypeId
    }
}


/**---------------------- */


const vaildConfirmPassword = (rule: any, value: string, callback: any) => {

    if (!value) {
        callback(new Error(t('common.confirmPasswordValidate')))
    } else if (value !== formData.password) {
        callback(new Error(t('common.confirmPasswordValidate2')))
    } else {
        callback()
    }
}


const checkEmail = (rule: any, value: string, callback: any) => {
    if (!value) {
        callback(new Error(t('common.confirmEmail')))
    } else if (value !== formData.email) {
        callback(new Error(t('common.confirmEmailValidate')))
    } else {
        callback()
    }
}


const formRules = computed<FormRules>(() => ({
    title: [{ required: true, message: t('common.titleValidate'), trigger: 'change' }],
    firstName: [{ required: true, message: t('common.firstNameValidate'), trigger: 'blur' }],
    lastName: [{ required: true, message: t('common.lastNameValidate'), trigger: 'blur' }],
    email: [{ required: true, message: t('common.emailValidate'), trigger: 'blur' }, { type: 'email', message: t('common.emailValidate2'), trigger: 'blur' }],
    confirmEmail: [{ validator: checkEmail, trigger: 'blur' }],
    password: [{ required: true, message: t('common.passwordValidate'), trigger: 'blur' }],
    chineseName: [{ required: formData.country === 'Taiwan', message: t('common.chineseNameValidate'), trigger: 'blur' }],
    confirmPassword: [{ required: true, validator: vaildConfirmPassword, trigger: 'blur' }],
    affiliation: [{ required: true, message: t('common.affiliationValidate'), trigger: 'blur' }],
    jobTitle: [{ required: true, message: t('common.jobTitleValidate'), trigger: 'blur' }],
    idCard: [{ required: formData.country === 'Taiwan', validator: checkCkDigit, trigger: 'blur' }],
    country: [{ required: true, message: t('common.countryValidate'), trigger: 'change' }],
    countryCode: [{ required: true, message: t('common.countryCodeValidate'), trigger: 'blur' }],
    phoneNum: [{ required: true, message: t('common.phoneNumValidate'), trigger: 'blur' }],
    memberTypeId: [{ required: true, message: t('common.categoryValidate'), trigger: 'change' }],
    remitAccountLast5: [{ required: false, validator: validateRemitAccount, trigger: 'blur' }],
    taxId: [{ pattern: TAX_ID_PATTERN, message: t('common.taxIdValidate'), trigger: 'blur' }],
    verificationCode: [{ required: true, message: t('common.captcha'), trigger: 'blur' }],
}))

// Combined submit function
const submit = async (formEl: FormInstance | undefined) => {
    if (!formEl) return;

    // Use promise-based validation
    const valid = await formEl.validate().catch(() => false);
    if (!valid) {
        console.log('error submit!!');
        return;
    }

    formData.phone = `${formData.countryCode}-${formData.phoneNum}`;

    // 只送 AddMemberDTO 有的欄位; idCard 空值送 null, 後端只對非 null 的 idCard 查重
    const payload = {
        idCard: formData.idCard.trim() || null,
        memberTypeId: formData.memberTypeId,
        title: formData.title,
        chineseName: formData.chineseName,
        firstName: formData.firstName,
        lastName: formData.lastName,
        email: formData.email,
        password: formData.password,
        country: formData.country,
        remitAccountLast5: formData.remitAccountLast5,
        categoryExtra: formData.categoryExtra,
        affiliation: formData.affiliation,
        jobTitle: formData.jobTitle,
        phone: formData.phone,
        receipt: formData.receipt,
        taxId: formData.taxId.trim(),
        organizationNumber: formData.organizationNumber.trim(),
        professionalNumber: formData.professionalNumber.trim(),
        food: formData.food,
        foodTaboo: formData.foodTaboo,
        verificationKey: formData.verificationKey,
        verificationCode: formData.verificationCode,
    };
    const res = await CSRrequest.post('/member', { body: payload });

    if (res.code !== 200) {
        getCaptcha();
        formData.verificationCode = '';
        ElNotification.error({
            title: 'Failed',
            message: res.msg,
            type: 'error',
            duration: 3000,
        });
        return;
    }

    // 成功直接回傳登入 token; 所選身分需審核時會員為 pending, 提示後仍導向會員中心
    if (useAuth().applyLoginToken(res.data)) {
        await notifyReviewStatusAfterSignUp();
        router.push(localePath('/member-center'));
    }

    formEl.resetFields();
};


// const submit = async (formEl: FormInstance | undefined) => {
//     if (!formEl) return;
//     formEl.validate(async (valid) => {
//         if (valid) {

//             const feeConfirmed = await confirmFeePreview();
//             if (!feeConfirmed) return;

//             formData.phone = formData.countryCode + '-' + formData.phoneNum;
//             let res = await CSRrequest.post('/member', {
//                 body: formData
//             })
//             if (res.code === 500) {
//                 getCaptcha()
//                 formData.verificationCode = ''
//                 ElNotification.error({
//                     title: 'Failed',
//                     message: res.msg,
//                     type: 'error',
//                     duration: 3000,
//                 });

//             }

//             if (res.data.isLogin) {
//                 localStorage.setItem(res.data.tokenName, 'Bearer ' + res.data.tokenValue);
//                 ElNotification.success({
//                     title: 'Success',
//                     message: t('common.registrationSuccess'),
//                     type: 'success',
//                     duration: 3000,
//                 });
//                 useAuth().checkLoginState();

//                 router.push('/member-center');
//             }

//             formEl.resetFields()
//         } else {
//             console.log('error submit!!')
//             return false;
//         }
//     })
// }

const listenKeydown = (event: KeyboardEvent) => {
    if (event.key === 'Enter') {
        submit(form.value)
    }
}

const { setting, fetchSetting } = useSetting();
watch(() => setting.value, () => {
    if (setting.value && !setting.value.isRegistrationOpen) {
        // router.push("/registration-fee");
        ElNotification({
            title: 'Notice',
            message: t('common.registrationClosed'),
            type: 'warning',
            duration: 5000
        });
    }
}, { immediate: true })




/**---------------------- */
// const isFormLocked = ref(false);
const isFormLocked = computed(() => {
    if (!setting.value) return false; // 如果設定尚未加載，預設為不鎖定
    return !setting.value.isRegistrationOpen;
});

onMounted(() => {
    getCaptcha()
    getMemberTypeList()
    fetchSetting()
    window.addEventListener('keydown', listenKeydown)

    if (isLogin.value) {
        ElNotification.info({
            title: 'Info',
            message: t('common.alreadyLogin'),
            type: 'info',
            duration: 3000,
        });
        router.push(localePath('/'))
    }
})

onUnmounted(() => {
    window.removeEventListener('keydown', listenKeydown)
})
</script>
<style lang="scss" scoped>
$card-border: #e4ebe9;
$label-color: #363838;
$muted-color: #8a9496;

.common-section {
    font-family: $common-section-font-family;

    .form {
        width: 100%;
        max-width: 960px;
        margin: 1.5rem auto 3rem;
        box-sizing: border-box;

        // 手機版卡片不要貼齊螢幕邊緣
        @media screen and (max-width: 768px) {
            padding: 0 1rem;
        }
        display: flex;
        flex-direction: column;
        gap: 1.5rem;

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
            transition: box-shadow 0.2s ease;

            &:focus-within {
                box-shadow: 0 6px 24px rgba(112, 145, 148, 0.18);
            }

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

        :deep(.el-input__wrapper.is-focus),
        :deep(.el-select__wrapper.is-focused) {
            box-shadow: 0 0 0 1px $main-color inset;
        }

        .phone-row {
            // 與 el-form-item__label 外觀一致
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

                @media screen and (max-width: 768px) {
                    width: 6.5rem;
                }
            }

            .phone-num {
                flex: 1;
                min-width: 0;
            }
        }

        // 會員類別、餐食: 卡片式選項
        .option-cards {
            :deep(.el-radio-group) {
                display: flex;
                flex-wrap: wrap;
                gap: 0.75rem;
            }

            :deep(.el-radio.is-bordered) {
                position: relative;
                height: auto;
                min-width: 9rem;
                margin: 0;
                padding: 0.75rem 1.25rem;
                border-radius: 12px;
                border-color: $card-border;
                transition: all 0.2s ease;

                &:hover {
                    border-color: $main-color;
                }

                &.is-checked {
                    border-color: $main-color;
                    background-color: $main-hover-bg;

                    &::after {
                        content: '✓';
                        position: absolute;
                        top: -0.5rem;
                        right: -0.5rem;
                        display: flex;
                        align-items: center;
                        justify-content: center;
                        width: 1.25rem;
                        height: 1.25rem;
                        border-radius: 50%;
                        background-color: $main-color;
                        color: white;
                        font-size: 0.75rem;
                    }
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

            .captcha {
                :deep(.el-form-item__content) {
                    display: flex;
                    flex-wrap: wrap;
                    align-items: center;
                    gap: 1rem;
                }

                :deep(.el-input) {
                    width: 14rem;

                    @media screen and (max-width: 768px) {
                        width: 100%;
                    }
                }

                .captcha-img {
                    display: flex;
                    align-items: center;
                    gap: 0.5rem;

                    img {
                        height: 40px;
                        border: 1px solid $card-border;
                        border-radius: 8px;
                    }

                    .refresh-btn {
                        color: $main-color;
                        border-color: $card-border;

                        &:hover {
                            background-color: $main-hover-bg;
                            border-color: $main-color;
                        }
                    }
                }
            }

            .submit-btn {
                display: block;
                width: 100%;
                max-width: 320px;
                height: 48px;
                margin: 0.5rem auto 0;
                border: none;
                border-radius: 12px;
                background-color: $main-color;
                font-size: 1.05rem;
                font-weight: 700;
                letter-spacing: 0.1rem;
                transition: background-color 0.2s ease, transform 0.1s ease;

                &:hover:not(.is-disabled) {
                    background-color: #5b7a7d;
                }

                &:active:not(.is-disabled) {
                    transform: translateY(1px);
                }

                &.is-disabled {
                    background-color: #c8d0d1;
                    cursor: not-allowed;
                }
            }
        }
    }
}
</style>
