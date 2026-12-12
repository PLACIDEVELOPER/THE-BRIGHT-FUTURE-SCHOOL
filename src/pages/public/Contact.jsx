import { useState, useEffect, useMemo } from 'react';
import { ref, onValue, push, set, serverTimestamp } from 'firebase/database';
import { MapPin, Phone, Mail, Clock, Send } from 'lucide-react';
import { db } from '../../firebase/config';
import PageHeader from '../../components/public/PageHeader';
import './Contact.css';

const INITIAL_MESSAGE = {
  fullName: '',
  phone: '',
  email: '',
  subject: '',
  message: '',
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

export default function Contact({ schoolInfo = null, onSubmitMessage }) {
  const [liveSchoolInfo, setLiveSchoolInfo] = useState(null);
  const [formData, setFormData] = useState(INITIAL_MESSAGE);
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState({ type: '', text: '' });

  useEffect(() => {
    const unsubInfo = onValue(
      ref(db, 'schoolInfo'),
      (snap) => {
        setLiveSchoolInfo(snap.exists() && typeof snap.val() === 'object' ? snap.val() : null);
      },
      (err) => console.error('Contact schoolInfo listener error:', err)
    );

    return () => unsubInfo();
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
      motto: resolveCleanString(combined.motto),
      phone: resolveCleanString(combined.phone),
      email: resolveCleanString(combined.email),
      hours: resolveCleanString(combined.hours),
      mapEmbedUrl: resolveCleanString(combined.mapEmbedUrl),
    };
  }, [schoolInfo, liveSchoolInfo]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: '' }));
    }
  };

  const validate = () => {
    const nextErrors = {};
    if (!formData.fullName.trim()) nextErrors.fullName = 'Full name is required.';
    if (!formData.phone.trim() && !formData.email.trim()) {
      nextErrors.phone = 'Provide a phone number or email address.';
    }
    if (!formData.message.trim()) nextErrors.message = 'Message is required.';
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
    setFeedback({ type: '', text: '' });

    const payload = {
      fullName: formData.fullName.trim(),
      phone: formData.phone.trim(),
      email: formData.email.trim(),
      subject: formData.subject.trim(),
      message: formData.message.trim(),
      type: 'contact_message',
      status: 'new',
      createdAt: Date.now(),
    };

    try {
      if (onSubmitMessage) {
        await onSubmitMessage(payload);
      } else {
        const msgRef = push(ref(db, 'messages'));
        await set(msgRef, {
          ...payload,
          serverTimestamp: serverTimestamp(),
        });
      }

      setFeedback({
        type: 'success',
        text: `Thank you, ${payload.fullName}. Your message has been sent to ${
          activeSchoolInfo.name || 'our school office'
        }.`,
      });
      setFormData(INITIAL_MESSAGE);
    } catch (err) {
      console.error('Contact message submit error:', err);
      setFeedback({
        type: 'error',
        text: 'Unable to send your message right now. Please try again or call our office.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const pageSubtitle = [
    activeSchoolInfo.name ? `Reach ${activeSchoolInfo.name}` : '',
    activeSchoolInfo.address,
    activeSchoolInfo.motto ? `"${activeSchoolInfo.motto}"` : '',
  ]
    .filter(Boolean)
    .join(' — ');

  return (
    <div className="contact-page">
      <PageHeader
        title="Contact Us"
        subtitle={pageSubtitle}
        currentLabel="Contact Us"
      />

      <section className="section section-alt">
        <div className="container contact-layout">
          <div className="contact-sidebar">
            <div className="card contact-info-card">
              <h3>School Contact Details</h3>
              <p className="contact-info-lead">
                Visit or contact our office during regular working hours.
              </p>

              {activeSchoolInfo.address && (
                <div className="contact-info-row">
                  <div className="contact-icon-box">
                    <MapPin size={17} />
                  </div>
                  <div>
                    <strong>Location</strong>
                    <span>{activeSchoolInfo.address}</span>
                  </div>
                </div>
              )}

              {activeSchoolInfo.phone && (
                <div className="contact-info-row">
                  <div className="contact-icon-box">
                    <Phone size={17} />
                  </div>
                  <div>
                    <strong>Telephone</strong>
                    <a href={`tel:${activeSchoolInfo.phone}`}>{activeSchoolInfo.phone}</a>
                  </div>
                </div>
              )}

              {activeSchoolInfo.email && (
                <div className="contact-info-row">
                  <div className="contact-icon-box">
                    <Mail size={17} />
                  </div>
                  <div>
                    <strong>Email</strong>
                    <a href={`mailto:${activeSchoolInfo.email}`}>{activeSchoolInfo.email}</a>
                  </div>
                </div>
              )}

              {activeSchoolInfo.hours && (
                <div className="contact-info-row">
                  <div className="contact-icon-box accent">
                    <Clock size={17} />
                  </div>
                  <div>
                    <strong>Office Hours</strong>
                    <span>{activeSchoolInfo.hours}</span>
                  </div>
                </div>
              )}
            </div>

            {activeSchoolInfo.mapEmbedUrl && (
              <div className="card contact-map-card">
                <h4>
                  {activeSchoolInfo.address
                    ? `${activeSchoolInfo.address} Location Map`
                    : 'School Location Map'}
                </h4>
                <iframe
                  title={`${activeSchoolInfo.name || 'School'} Location Map`}
                  src={activeSchoolInfo.mapEmbedUrl}
                  className="map-frame"
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                />
              </div>
            )}
          </div>

          <div className="card contact-form-card">
            <h3>Send a Message</h3>
            <p className="contact-form-lead">
              Have a question about admissions, academics, or school visits? Write to us below.
            </p>

            {feedback.text && (
              <div className={`contact-feedback ${feedback.type}`}>
                {feedback.text}
              </div>
            )}

            <form onSubmit={handleSubmit} noValidate>
              <div className="form-group">
                <label className="form-label" htmlFor="contact-fullName">
                  Full Name *
                </label>
                <input
                  id="contact-fullName"
                  name="fullName"
                  type="text"
                  className="form-control"
                  value={formData.fullName}
                  onChange={handleChange}
                  placeholder="Enter your full name"
                />
                {errors.fullName && <span className="form-error">{errors.fullName}</span>}
              </div>

              <div className="grid-2 contact-form-row">
                <div className="form-group">
                  <label className="form-label" htmlFor="contact-phone">
                    Phone Number
                  </label>
                  <input
                    id="contact-phone"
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
                  <label className="form-label" htmlFor="contact-email">
                    Email Address
                  </label>
                  <input
                    id="contact-email"
                    name="email"
                    type="email"
                    className="form-control"
                    value={formData.email}
                    onChange={handleChange}
                    placeholder="name@example.com"
                  />
                </div>
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="contact-subject">
                  Subject
                </label>
                <input
                  id="contact-subject"
                  name="subject"
                  type="text"
                  className="form-control"
                  value={formData.subject}
                  onChange={handleChange}
                  placeholder="Topic or inquiry subject"
                />
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="contact-message">
                  Message *
                </label>
                <textarea
                  id="contact-message"
                  name="message"
                  rows="4"
                  className="form-control"
                  value={formData.message}
                  onChange={handleChange}
                  placeholder="Write your message here..."
                />
                {errors.message && <span className="form-error">{errors.message}</span>}
              </div>

              <button
                type="submit"
                className="btn btn-primary contact-submit-btn"
                disabled={submitting}
              >
                <Send size={16} />
                {submitting ? 'Sending Message...' : 'Send Message'}
              </button>
            </form>
          </div>
        </div>
      </section>
    </div>
  );
}