import { useState } from 'react';
import {
  PhoneCall,
  AlertTriangle,
  HeartHandshake,
  Users,
  Stethoscope,
  HelpCircle,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  Copy,
  Check,
} from 'lucide-react';
import { INDIAN_SUPPORT_RESOURCES } from '../data/seedData';
import Card from '../components/common/Card';

const TRUSTED_PEOPLE_TIPS = [
  {
    title: 'Reaching out to a close friend or sibling',
    script:
      '"Hey, I have been feeling a bit overwhelmed lately and do not need solutions right now — could we talk or grab chai for 15 minutes?"',
  },
  {
    title: 'Talking with a parent or family elder',
    script:
      '"I want to share something I have been finding stressful so you know what I am navigating this week. Listening really helps me."',
  },
  {
    title: 'Connecting with a college mentor or workplace peer',
    script:
      '"Could we review my priorities for this week together? I want to make sure my workload stays realistic."',
  },
];

const FAQS = [
  {
    q: 'Is PGA (PGuidesA) a medical or therapy service?',
    a: 'No. PGA is a personal guidance, self-reflection, and productivity platform. It does not provide medical diagnoses, clinical therapy, or emergency crisis intervention. Always consult a qualified healthcare or mental health professional for clinical concerns.',
  },
  {
    q: 'When should I call 112 vs. Tele-MANAS (14416)?',
    a: 'Call 112 immediately if someone is in immediate physical danger, has a medical emergency, or needs urgent local police/ambulance response. Call Tele-MANAS (14416 or 1-800-891-4416) for free, 24/7 confidential mental health counselling and guidance in English or 20 Indian regional languages.',
  },
  {
    q: 'How can I find licensed professional therapy in India?',
    a: 'Look for clinical psychologists registered with the Rehabilitation Council of India (RCI), psychiatrists (MD Psychiatry), or trained counselling psychologists at accredited hospitals, university counselling cells, or verified directories. You can also ask Tele-MANAS or iCall (TISS) for referrals in your city.',
  },
  {
    q: 'Are the helplines listed here free and confidential?',
    a: 'Government initiatives like Tele-MANAS (14416) and KIRAN (1800-599-0019), as well as NGOs like iCall (022-25521111), Vandrevala Foundation (+91 9999 666 555), and AASRA (+91 9820466726), offer free confidential support. Standard telecom call charges may apply on non-toll-free numbers.',
  },
];

function FindSupport() {
  const [openFaq, setOpenFaq] = useState(0);
  const [copiedId, setCopiedId] = useState(null);

  const copyNumber = (id, number) => {
    navigator.clipboard?.writeText(number);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  return (
    <div className="space-y-5">
      {/* Clear Non-Replacement & Emergency Notice */}
      <Card className="border-l-4 border-l-[#E89997] bg-gradient-to-r from-[#F2DDDC]/95 to-[#F4E7F8]/90 dark:from-[#492F3B] dark:to-[#30273D]">
        <div className="flex items-start gap-3">
          <AlertTriangle
            size={22}
            className="text-[#9B3B3B] dark:text-[#F6BCBA] shrink-0 mt-0.5"
          />
          <div className="space-y-1">
            <h2 className="text-base font-extrabold m-0 text-[#483957] dark:text-[#F4E7F8]">
              Important Care &amp; Safety Notice
            </h2>
            <p className="text-xs sm:text-sm text-[#5E4B70] dark:text-[#E6D6F3] m-0 leading-relaxed">
              PGA is a personal guidance and reflection tool —{' '}
              <strong>it is not a replacement for professional medical care, therapy, or emergency services</strong>. If you or someone near you is in immediate danger or acute crisis, please call{' '}
              <strong>112</strong> (National Emergency) or <strong>14416</strong>{' '}
              (Tele-MANAS 24/7) right away.
            </p>
          </div>
        </div>
      </Card>

      {/* Emergency Support (India) */}
      <section className="space-y-3">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <h3 className="text-base font-extrabold flex items-center gap-2 m-0">
            <PhoneCall size={18} className="text-[#9B3B3B] dark:text-[#F6BCBA]" />
            Emergency &amp; 24/7 Crisis Services (India)
          </h3>
          <span className="px-3 py-1 rounded-full bg-[#F6BCBA]/50 text-[#7A2828] dark:text-[#FFD6D5] text-[11px] font-extrabold">
            Immediate Assistance
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {INDIAN_SUPPORT_RESOURCES.emergency.map((res) => (
            <Card
              key={res.id}
              className="border-[#F6BCBA]/70 dark:border-[#F6BCBA]/30 flex flex-col justify-between gap-3"
            >
              <div>
                <div className="flex items-start justify-between gap-2 mb-1.5">
                  <span className="px-2.5 py-0.5 rounded-full bg-[#F6BCBA]/45 text-[#7A2828] dark:text-[#FFD6D5] text-[10px] font-extrabold">
                    {res.type}
                  </span>
                  <span className="text-[11px] font-bold text-[#8E7E98] dark:text-[#C3B3CD]">
                    {res.availability}
                  </span>
                </div>

                <h4 className="text-base font-extrabold mb-1">{res.name}</h4>
                <p className="text-xs text-[#6E5C7E] dark:text-[#C3B3CD] leading-relaxed m-0">
                  {res.description}
                </p>
                <p className="text-[11px] text-[#8E7E98] dark:text-[#C3B3CD] mt-2 mb-0">
                  <strong>Languages:</strong> {res.languages}
                </p>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-[#C8A8E9]/20">
                <a
                  href={`tel:${res.number.split('/')[0].replace(/[^+\d]/g, '')}`}
                  className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#F6BCBA] text-[#3A274B] text-xs font-extrabold no-underline hover:brightness-95 transition"
                >
                  <PhoneCall size={14} /> {res.number}
                </a>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => copyNumber(res.id, res.number)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-[#F4E7F8] dark:bg-[#3A2F4B] text-xs font-bold"
                  >
                    {copiedId === res.id ? <Check size={13} /> : <Copy size={13} />}
                    {copiedId === res.id ? 'Copied' : 'Copy'}
                  </button>
                  {res.website && (
                    <a
                      href={res.website}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-white/80 dark:bg-[#201B2B] text-xs font-bold text-[#6B4894] dark:text-[#E3AADD] no-underline border border-[#C8A8E9]/30"
                    >
                      Official Site <ExternalLink size={12} />
                    </a>
                  )}
                </div>
              </div>
            </Card>
          ))}
        </div>
      </section>

      {/* Non-Emergency Counselling & Emotional Support */}
      <section className="space-y-3">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <h3 className="text-base font-extrabold flex items-center gap-2 m-0">
            <HeartHandshake size={18} className="text-[#76569A] dark:text-[#E3AADD]" />
            Non-Emergency Counselling &amp; Helplines (India)
          </h3>
          <span className="px-3 py-1 rounded-full bg-[#C3C7F4]/50 text-[#3B4275] dark:text-[#E6E8FF] text-[11px] font-extrabold">
            Verified Helplines
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {INDIAN_SUPPORT_RESOURCES.counselling.map((res) => (
            <Card key={res.id} className="flex flex-col justify-between gap-3">
              <div>
                <div className="flex items-start justify-between gap-2 mb-1.5">
                  <span className="px-2.5 py-0.5 rounded-full bg-[#F4E7F8] dark:bg-[#3A2F4B] text-[#6B4894] dark:text-[#E3AADD] text-[10px] font-extrabold">
                    {res.type}
                  </span>
                  <span className="text-[11px] font-bold text-[#8E7E98] dark:text-[#C3B3CD]">
                    {res.availability}
                  </span>
                </div>

                <h4 className="text-base font-extrabold mb-1">{res.name}</h4>
                <p className="text-xs text-[#6E5C7E] dark:text-[#C3B3CD] leading-relaxed m-0">
                  {res.description}
                </p>
                <p className="text-[11px] text-[#8E7E98] dark:text-[#C3B3CD] mt-2 mb-0">
                  <strong>Languages:</strong> {res.languages}
                </p>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-[#C8A8E9]/20">
                <a
                  href={`tel:${res.number.replace(/[^+\d]/g, '')}`}
                  className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-gradient-to-r from-[#C8A8E9] to-[#E3AADD] text-[#3A274B] text-xs font-extrabold no-underline hover:brightness-95 transition"
                >
                  <PhoneCall size={14} /> {res.number}
                </a>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => copyNumber(res.id, res.number)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-[#F4E7F8] dark:bg-[#3A2F4B] text-xs font-bold"
                  >
                    {copiedId === res.id ? <Check size={13} /> : <Copy size={13} />}
                    {copiedId === res.id ? 'Copied' : 'Copy'}
                  </button>
                  {res.website && (
                    <a
                      href={res.website}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-white/80 dark:bg-[#201B2B] text-xs font-bold text-[#6B4894] dark:text-[#E3AADD] no-underline border border-[#C8A8E9]/30"
                    >
                      Website <ExternalLink size={12} />
                    </a>
                  )}
                </div>
              </div>
            </Card>
          ))}
        </div>
      </section>

      {/* Professional Help & Trusted Person Support */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card>
          <h3 className="text-base font-extrabold flex items-center gap-2 mb-3">
            <Users size={18} /> Reaching Out to a Trusted Person
          </h3>
          <p className="text-xs text-[#6E5C7E] dark:text-[#C3B3CD] mb-3">
            Starting a conversation when you feel drained can be hard. Here are gentle openers you can adapt:
          </p>
          <div className="space-y-2.5">
            {TRUSTED_PEOPLE_TIPS.map((tip) => (
              <div
                key={tip.title}
                className="p-3 rounded-xl bg-[#F4E7F8]/75 dark:bg-[#201B2B]/70 border border-[#C8A8E9]/20"
              >
                <div className="text-xs font-extrabold mb-1">{tip.title}</div>
                <p className="text-xs italic text-[#5E4B70] dark:text-[#D9CBE6] m-0">
                  {tip.script}
                </p>
              </div>
            ))}
          </div>
        </Card>

        <Card>
          <h3 className="text-base font-extrabold flex items-center gap-2 mb-3">
            <Stethoscope size={18} /> Seeking Professional Help
          </h3>
          <ul className="space-y-2.5 pl-4 text-xs sm:text-sm text-[#5E4B70] dark:text-[#D9CBE6] m-0 leading-relaxed">
            <li>
              <strong>Campus &amp; Workplace Support:</strong> Many Indian universities, IITs/NITs, and employers provide free, confidential student or employee counselling cells (EAP).
            </li>
            <li>
              <strong>Qualified Specialists:</strong> Look for RCI-registered Clinical Psychologists, M.Phil/MA Counselling Psychologists, or Psychiatrists at trusted hospitals or clinics.
            </li>
            <li>
              <strong>Preparing for Your First Session:</strong> Note 2–3 key stressors, sleep/energy patterns, and what kind of support feels most helpful — you do not need everything figured out beforehand.
            </li>
          </ul>
        </Card>
      </div>

      {/* FAQs */}
      <Card>
        <h3 className="text-base font-extrabold flex items-center gap-2 mb-3">
          <HelpCircle size={18} /> Frequently Asked Questions
        </h3>
        <div className="space-y-2">
          {FAQS.map((faq, idx) => {
            const isOpen = openFaq === idx;
            return (
              <div
                key={faq.q}
                className="rounded-xl border border-[#C8A8E9]/25 bg-white/60 dark:bg-[#201B2B]/60 overflow-hidden"
              >
                <button
                  type="button"
                  onClick={() => setOpenFaq(isOpen ? -1 : idx)}
                  aria-expanded={isOpen}
                  className="w-full flex items-center justify-between gap-2 px-4 py-3 text-left text-xs sm:text-sm font-extrabold"
                >
                  <span>{faq.q}</span>
                  {isOpen ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                </button>
                {isOpen && (
                  <div className="px-4 pb-3 text-xs text-[#6E5C7E] dark:text-[#C3B3CD] leading-relaxed">
                    {faq.a}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </Card>
    </div>
  );
}

export default FindSupport;
