import { ArrowUpRight, BadgeCheck, Link2, MapPin, MousePointer2 } from 'lucide-react'
import { useLocale } from '../i18n/LocaleContext'
import { DEMO_PRICING } from '../booking/pricing'
import { SectionLabel } from './ui'

function ProfileSample() {
  const { t } = useLocale()
  return <div className="eq-sample eq-profile-sample" aria-hidden="true">
    <div className="eq-profile-card">
      <div><span className="eq-company-avatar">{t('ЧД', 'CD')}</span><span><strong>{t('ЧистоДом ', 'ChistoDom ')}<BadgeCheck size={13} /></strong><small>{t('Химчистка мебели', 'Upholstery cleaning')}</small></span></div>
      <div className="eq-profile-locale"><MapPin size={11} />{t('Алматы и область', 'Almaty and nearby areas')}</div>
    </div>
  </div>
}

function PriceSample() {
  const { t, money } = useLocale()
  const base = DEMO_PRICING.basePrices['sofa-2-seater']
  const extra = DEMO_PRICING.extras['pet-hair']
  return <div className="eq-sample eq-calc-sample" aria-hidden="true">
    <div className="eq-receipt">
      <div><span>{t('Чистка дивана', 'Sofa cleaning')}</span><span>{money(base, 'KZT')}</span></div>
      <div><span>{t('Удаление шерсти', 'Pet hair removal')}</span><span>{money(extra, 'KZT')}</span></div>
      <div className="eq-receipt-total"><strong>{t('Итого', 'Total')}</strong><strong>{money(base + extra, 'KZT')}</strong></div>
    </div>
  </div>
}

function LinkSample() {
  const { t } = useLocale()
  return <div className="eq-sample eq-link-sample" aria-hidden="true">
    <div className="eq-link-token"><span><Link2 size={17} /></span>endquote.kz/<b>{t('ваше-имя', 'your-name')}</b><ArrowUpRight size={13} /></div>
    <div className="eq-client-pointer"><MousePointer2 size={19} fill="currentColor" /><span>{t('Ваш клиент', 'Your customer')}</span></div>
  </div>
}

export default function Workflow() {
  const { t } = useLocale()
  const steps = [
    { visual: ProfileSample, title: t('Создайте страницу', 'Create your page'), text: t('Название, контакты и зона работы — всё, что нужно, чтобы узнать ваш бизнес.', 'Introduce your business with a name, contact details and service area.') },
    { visual: PriceSample, title: t('Добавьте услуги и цены', 'Set your services and prices'), text: t('Задайте базовую стоимость и доплаты. Клиент сам настроит услугу под свою задачу.', 'Set your base prices and extras. Customers can tailor each service to their needs.') },
    { visual: LinkSample, title: t('Поделитесь ссылкой', 'Share your link'), text: t('Разместите витрину в профиле или отправьте в чат. Она откроется прямо в браузере.', 'Add your storefront to your bio or share it in a chat. It opens in any browser.') },
  ]
  return <section className="eq-container eq-section eq-workflow" id="how-it-works" aria-labelledby="eq-workflow-title">
    <SectionLabel index="01">{t('Как это работает', 'How it works')}</SectionLabel>
    <div className="eq-section-heading">
      <h2 id="eq-workflow-title">{t('От профиля до заявки.', 'From your profile to a booking.')}</h2>
      <p>{t('Три шага, чтобы за ссылкой в профиле появился ваш каталог услуг.', 'Give customers access to your service menu in three steps.')}</p>
    </div>
    <div className="eq-step-grid">{steps.map((step, i) =>
      <article className="eq-step" key={step.title}>
        <span className="eq-step-tag">{t('ШАГ ', 'STEP ')}<b>0{i + 1}</b></span>
        <step.visual />
        <div className="eq-step-body"><h3>{step.title}</h3><p>{step.text}</p></div>
      </article>
    )}</div>
    <p className="eq-roadmap"><i className="eq-hollow-dot" />{t('Посмотрите в демо, как клиент оформляет заявку.', 'Explore the customer demo to see how a booking works.')}</p>
  </section>
}
