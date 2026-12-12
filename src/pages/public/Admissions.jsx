import { useState, useEffect, useMemo } from 'react';
import { ref, onValue, push, set, serverTimestamp } from 'firebase/database';
import {
  FileCheck2,
  HelpCircle,
  CheckCircle2,
  Send,
  ChevronDown,
  ClipboardList,
  PhoneCall,
} from 'lucide-react';
import { db } from '../../firebase/config';
import PageHeader from '../../components/public/PageHeader';
import SectionTitle from '../../components/common/SectionTitle';
import './Admissions.css';

const INITIAL_FORM = {
  parentName: '',
  phone: '',
  email: '',
  childName: '',
  childAge: '',
  levelApplying: 'Nursery',
  notes: '',
};

function resolveCleanString(value, fallback = '') {
  if (typeof value === 'string') return value.trim() || fallback;
  if (typeof value === 'number' || typeof value === 'boolean') return String(value).trim() || fallback;
  if (!value || typeof value !== 'object') return fallback;

  if (typeof value.motto === 'string' && value.motto.trim()) return value.motto.trim();
  if (typeof value.text === 'string' && value.text.trim()) return value.text.trim();
  if (typeof value.value === 'string' && value.value.trim()) return value.value.trim();

  const numericKeys = Object.keys(value)
    .filter((key) => /^\d+$/.test(key))
    .sort((a, b) => Number(a) - Number(b));

  if (numericKeys.length > 0) {
    const joined = numericKeys.map((key) => String(value[key] ?? '')).join('').trim();
    if (joined) return joined;
  }

  return fallback;
}

function normalizeArray(raw) {
  if (Array.isArray(raw)) return raw.filter(Boolean);
  if (raw && typeof raw === 'object') return Object.values(raw).filter(Boolean);
  return [];
}

export default function Admissions({
  schoolInfo = null,
  admissionsData = null,
  onSubmitInquiry,
}) {
  const [liveSchoolInfo, setLiveSchoolInfo] = useState(null);
  const [liveAdmissions, setLiveAdmissions] = useState(null);
  const [formData, setFormData] = useState(INITIAL_FORM);
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [submitFeedback, setSubmitFeedback] = useState({ type: '', text: '' });
  const [openFaqIndex, setOpenFaqIndex] = useState(0);

  useEffect(() => {
    const unsubInfo = onValue(
      ref(db, 'schoolInfo'),
      (snap) => {
        setLiveSchoolInfo(snap.exists() && typeof snap.val() === 'object' ? snap.val() : null);
      },
      (err) => console.error('Admissions schoolInfo listener error:', err)
    );

    const unsubAdmissions = onValue(
      ref(db, 'admissions'),
      (snap) => {
        setLiveAdmissions(snap.exists() && typeof snap.val() === 'object' ? snap.val() : null);
      },
      (err) => console.error('Admissions data listener error:', err)
    );

    return () => {
      unsubInfo();
      unsubAdmissions();
    };
  }, []);

  const activeSchoolInfo = useMemo(() => {
    const combined = {
      ...(schoolInfo && typeof schoolInfo === 'object' ? schoolInfo : {}),
      ...(liveSchoolInfo && typeof liveSchoolInfo === 'object' ? liveSchoolInfo : {}),
    };
    return {
      ...combined,
      name: resolveCleanString(combined.name),
      address: resolveCleanString(combined.address),
      phone: resolveCleanString(combined.phone),
      hours: resolveCleanString(combined.hours),
    };
  }, [schoolInfo, liveSchoolInfo]);

  const activeAdmissions = useMemo(() => {
    const combined = {
      ...(admissionsData && typeof admissionsData === 'object' ? admissionsData : {}),
      ...(liveAdmissions && typeof liveAdmissions === 'object' ? liveAdmissions : {}),
    };

    const processSteps = normalizeArray(combined.processSteps)
      .map((st, idx) => ({
        step: resolveCleanString(st?.step, String(idx + 1)),
        title: resolveCleanString(st?.title),
        description: resolveCleanString(st?.description),
      }))
      .filter((st) => st.title || st.description);

    const requirements = normalizeArray(combined.requirements)
      .map((item) => resolveCleanString(typeof item === 'string' ? item : item?.title || item?.text))
      .filter(Boolean);

    const documents = normalizeArray(combined.documents)
      .map((item) => resolveCleanString(typeof item === 'string' ? item : item?.title || item?.text))
      .filter(Boolean);

    const faqs = normalizeArray(combined.faqs)
      .map((faq) => ({
        question: resolveCleanString(faq?.question),
        answer: resolveCleanString(faq?.answer),
      }))
      .filter((faq) => faq.question && faq.answer);

    return {
      academicYear: resolveCleanString(combined.academicYear),
      openStatus: combined.openStatus !== false,
      processSteps,
      requirements,
      documents,
      faqs,
    };
  }, [admissionsData, liveAdmissions]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: '' }));
    }
  };

  const validate = () => {
    const nextErrors = {};
    if (!formData.parentName.trim()) nextErrors.parentName = 'Parent or guardian name is required.';
    if (!formData.phone.trim()) nextErrors.phone = 'Telephone number is required.';
    if (!formData.childName.trim()) nextErrors.childName = 'Child’s name is required.';
    return nextErrors;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const validationErrors = validate();
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    setSubmitting(true);
    setSubmitFeedback({ type: '', text: '' });

    const payload = {
      parentName: formData.parentName.trim(),
      phone: formData.phone.trim(),
      email: formData.email.trim(),
      childName: formData.childName.trim(),
      childAge: formData.childAge.trim(),
      levelApplying: formData.levelApplying,
      notes: formData.notes.trim(),
      type: 'admission_inquiry',
      status: 'new',
      createdAt: Date.now(),
    };

    try {
      if (onSubmitInquiry) {
        await onSubmitInquiry(payload);
      } else {
        const newInquiryRef = push(ref(db, 'inquiries'));
        await set(newInquiryRef, {
          ...payload,
          serverTimestamp: serverTimestamp(),
        });
      }

      const schoolLabel = activeSchoolInfo.name ? ` at ${activeSchoolInfo.name}` : '';
      setSubmitFeedback({
        type: 'success',
        text: `Thank you! Your admission inquiry for ${payload.childName} has been received. Our admissions team${schoolLabel} will reach out soon.`,
      });
      setFormData(INITIAL_FORM);
    } catch (err) {
      console.error('Admission inquiry submit error:', err);
      setSubmitFeedback({
        type: 'error',
        text: 'Unable to submit your inquiry right now. Please try again or contact our school office directly.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const pageSubtitle = [
    activeSchoolInfo.name ? `Enroll your child at ${activeSchoolInfo.name}` : '',
    activeSchoolInfo.address,
    activeAdmissions.academicYear ? `Academic Year ${activeAdmissions.academicYear}` : '',
  ]
    .filter(Boolean)
    .join(' — ');

  return (
    <div className="admissions-page">
      <PageHeader
        title="Admissions & Enrollment"
        subtitle={pageSubtitle}
        currentLabel="Admissions"
      />

      {/* 1. Enrollment Steps */}
      {activeAdmissions.processSteps.length > 0 && (
        <section className="section section-alt">
          <div className="container">
            <SectionTitle
              title="How Enrollment Works"
              subtitle="A clear, supportive process to help families join our school community."
            />
            <div className="grid-4">
              {activeAdmissions.processSteps.map((st, idx) => (
                <div key={st.step || idx} className="card card-hover step-card">
                  <div className="step-number">{st.step}</div>
                  {st.title && <h3>{st.title}</h3>}
                  {st.description && <p>{st.description}</p>}
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 2. Requirements, Documents, FAQs & Inquiry Form */}
      <section className="section">
        <div className="container admissions-split">
          <div className="admissions-info-column">
            {activeAdmissions.requirements.length > 0 && (
              <div className="card admissions-info-card">
                <div className="admissions-card-heading">
                  <div className="admissions-icon-badge">
                    <ClipboardList size={18} />
                  </div>
                  <h3>Admission Requirements</h3>
                </div>
                <ul className="admissions-check-list">
                  {activeAdmissions.requirements.map((req, idx) => (
                    <li key={idx}>
                      <CheckCircle2
                        size={16}
                        color="var(--color-success)"
                        className="admissions-list-icon"
                      />
                      <span>{req}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {activeAdmissions.documents.length > 0 && (
              <div className="card admissions-info-card">
                <div className="admissions-card-heading">
                  <div className="admissions-icon-badge accent">
                    <FileCheck2 size={18} />
                  </div>
                  <h3>Required Documents</h3>
                </div>
                <ul className="admissions-check-list">
                  {activeAdmissions.documents.map((doc, idx) => (
                    <li key={idx}>
                      <CheckCircle2
                        size={16}
                        color="var(--color-primary)"
                        className="admissions-list-icon"
                      />
                      <span>{doc}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {activeAdmissions.faqs.length > 0 && (
              <div className="admissions-faq-section">
                <div className="admissions-card-heading">
                  <div className="admissions-icon-badge">
                    <HelpCircle size={18} />
                  </div>
                  <h3>Frequently Asked Questions</h3>
                </div>

                <div className="admissions-faq-list">
                  {activeAdmissions.faqs.map((faq, idx) => {
                    const isOpen = openFaqIndex === idx;
                    return (
                      <div key={idx} className={`card faq-item ${isOpen ? 'open' : ''}`}>
                        <button
                          type="button"
                          className="faq-toggle-btn"
                          aria-expanded={isOpen}
                          onClick={() => setOpenFaqIndex(isOpen ? -1 : idx)}
                        >
                          <span>{faq.question}</span>
                          <ChevronDown size={16} className="faq-chevron" />
                        </button>
                        {isOpen && <p className="faq-answer">{faq.answer}</p>}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Admission Inquiry Form */}
          <div className="card admissions-form-card">
            <div className="admissions-form-top">
              <span className={`badge ${activeAdmissions.openStatus ? 'badge-success' : 'badge-primary'}`}>
                {activeAdmissions.openStatus ? 'Admissions Open' : 'Inquiry Desk'}
              </span>
              {activeSchoolInfo.phone && (
                <a href={`tel:${activeSchoolInfo.phone}`} className="admissions-phone-link">
                  <PhoneCall size={14} /> {activeSchoolInfo.phone}
                </a>
              )}
            </div>

            <h2>Admission Inquiry Form</h2>
            <p className="admissions-form-subtitle">
              Share your details below and our admissions office will guide you through the next steps.
            </p>

            {submitFeedback.text && (
              <div className={`admissions-feedback ${submitFeedback.type}`}>
                {submitFeedback.text}
              </div>
            )}

            <form onSubmit={handleSubmit} noValidate>
              <div className="form-group">
                <label className="form-label" htmlFor="parentName">
                  Parent / Guardian Full Name *
                </label>
                <input
                  id="parentName"
                  name="parentName"
                  type="text"
                  className="form-control"
                  value={formData.parentName}
                  onChange={handleChange}
                  placeholder="Enter parent or guardian name"
                />
                {errors.parentName && <span className="form-error">{errors.parentName}</span>}
              </div>

              <div className="grid-2 admissions-form-row">
                <div className="form-group">
                  <label className="form-label" htmlFor="phone">
                    Phone Number *
                  </label>
                  <input
                    id="phone"
                    name="phone"
                    type="tel"
                    className="form-control"
                    value={formData.phone}
                    onChange={handleChange}
                    placeholder="+250 7XX XXX XXX"
                  />
                  {errors.phone && <span className="form-error">{errors.phone}</span>}
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="email">
                    Email Address (Optional)
                  </label>
                  <input
                    id="email"
                    name="email"
                    type="email"
                    className="form-control"
                    value={formData.email}
                    onChange={handleChange}
                    placeholder="parent@example.com"
                  />
                </div>
              </div>

              <div className="grid-2 admissions-form-row">
                <div className="form-group">
                  <label className="form-label" htmlFor="childName">
                    Child’s Full Name *
                  </label>
                  <input
                    id="childName"
                    name="childName"
                    type="text"
                    className="form-control"
                    value={formData.childName}
                    onChange={handleChange}
                    placeholder="Enter child’s full name"
                  />
                  {errors.childName && <span className="form-error">{errors.childName}</span>}
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="levelApplying">
                    Program / Level
                  </label>
                  <select
                    id="levelApplying"
                    name="levelApplying"
                    className="form-control"
                    value={formData.levelApplying}
                    onChange={handleChange}
                  >
                    <option value="Nursery">Nursery</option>
                    <option value="Primary 1">Primary 1</option>
                    <option value="Primary 2">Primary 2</option>
                    <option value="Primary 3">Primary 3</option>
                    <option value="Primary 4">Primary 4</option>
                    <option value="Primary 5">Primary 5</option>
                    <option value="Primary 6">Primary 6</option>
                  </select>
                </div>
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="notes">
                  Additional Questions or Notes
                </label>
                <textarea
                  id="notes"
                  name="notes"
                  rows="3"
                  className="form-control"
                  value={formData.notes}
                  onChange={handleChange}
                  placeholder="Preferred visit time, child’s age, or any questions..."
                />
              </div>

              <button
                type="submit"
                className="btn btn-primary admissions-submit-btn"
                disabled={submitting}
              >
                <Send size={16} />
                {submitting ? 'Submitting Inquiry...' : 'Submit Admission Inquiry'}
              </button>
            </form>
          </div>
        </div>
      </section>
    </div>
  );
}