import { useState } from 'react';
import { Send } from 'lucide-react';

const INITIAL_CONTACT = {
  name: '',
  email: '',
  phone: '',
  subject: '',
  message: '',
};

export default function ContactForm({ schoolInfo, onSubmitMessage }) {
  const [formData, setFormData] = useState(INITIAL_CONTACT);
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: '' }));
    }
  };

  const validate = () => {
    const next = {};
    if (!formData.name.trim()) next.name = 'Your name is required.';
    if (!formData.email.trim() && !formData.phone.trim()) {
      next.email = 'Please provide an email address or phone number.';
    }
    if (!formData.message.trim()) next.message = 'Please enter your message.';
    return next;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const validation = validate();
    if (Object.keys(validation).length > 0) {
      setErrors(validation);
      return;
    }

    setSubmitting(true);
    setStatusMsg('');

    try {
      if (onSubmitMessage) {
        await onSubmitMessage({
          ...formData,
          read: false,
          createdAt: Date.now(),
        });
      }
      setStatusMsg(
        `Thank you! Your message has been sent to ${schoolInfo.name} (${schoolInfo.address}).`
      );
      setFormData(INITIAL_CONTACT);
    } catch {
      setStatusMsg('Could not send message right now. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="card" style={{ padding: '2rem', borderTop: '4px solid var(--color-primary)' }}>
      <h3 style={{ color: 'var(--color-primary)', fontSize: '1.35rem', marginBottom: '0.4rem' }}>
        Send Us a Message
      </h3>
      <p style={{ color: 'var(--color-text-secondary)', fontSize: '0.92rem', marginBottom: '1.35rem' }}>
        Have questions about Nursery or Primary education, school visits, or general matters? Write to us.
      </p>

      {statusMsg && (
        <div
          style={{
            backgroundColor: 'var(--color-success-bg)',
            color: 'var(--color-success)',
            padding: '0.9rem 1rem',
            borderRadius: 'var(--radius-md)',
            marginBottom: '1.2rem',
            fontSize: '0.92rem',
            fontWeight: 500,
          }}
        >
          {statusMsg}
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate>
        <div className="form-group">
          <label className="form-label" htmlFor="contact-name">Full Name *</label>
          <input
            id="contact-name"
            name="name"
            type="text"
            className="form-control"
            value={formData.name}
            onChange={handleChange}
            placeholder="Your full name"
          />
          {errors.name && <span className="form-error">{errors.name}</span>}
        </div>

        <div className="grid-2" style={{ gap: '1rem' }}>
          <div className="form-group">
            <label className="form-label" htmlFor="contact-email">Email Address</label>
            <input
              id="contact-email"
              name="email"
              type="email"
              className="form-control"
              value={formData.email}
              onChange={handleChange}
              placeholder="you@example.com"
            />
            {errors.email && <span className="form-error">{errors.email}</span>}
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="contact-phone">Phone Number</label>
            <input
              id="contact-phone"
              name="phone"
              type="tel"
              className="form-control"
              value={formData.phone}
              onChange={handleChange}
              placeholder="+250 788 ..."
            />
          </div>
        </div>

        <div className="form-group">
          <label className="form-label" htmlFor="contact-subject">Subject</label>
          <input
            id="contact-subject"
            name="subject"
            type="text"
            className="form-control"
            value={formData.subject}
            onChange={handleChange}
            placeholder="e.g. School Visit, Academics, General Inquiry"
          />
        </div>

        <div className="form-group">
          <label className="form-label" htmlFor="contact-message">Message *</label>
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

        <button type="submit" className="btn btn-primary" disabled={submitting} style={{ width: '100%' }}>
          <Send size={17} />
          {submitting ? 'Sending...' : 'Send Message'}
        </button>
      </form>
    </div>
  );
}