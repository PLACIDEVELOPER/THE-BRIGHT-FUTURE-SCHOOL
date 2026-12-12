import { useState } from 'react';
import { UploadCloud, Image as ImageIcon } from 'lucide-react';
import { uploadImageToCloudinary } from '../../services/cloudinaryService';

export default function ImageUploadField({
  label = 'Image',
  value = '',
  onChange,
  placeholder = 'https://... or upload an image',
}) {
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState('');

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadError('');
    setUploading(true);
    try {
      const url = await uploadImageToCloudinary(file);
      onChange(url);
    } catch (err) {
      setUploadError(err.message || 'Upload failed.');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  return (
    <div className="form-group">
      <label className="form-label">{label}</label>

      <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap', marginBottom: '0.5rem' }}>
        <input
          type="text"
          className="form-control"
          style={{ flex: 1, minWidth: '220px' }}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
        />

        <label
          className="btn btn-outline btn-sm"
          style={{ cursor: uploading ? 'not-allowed' : 'pointer', position: 'relative' }}
        >
          <UploadCloud size={16} />
          <span>{uploading ? 'Uploading...' : 'Upload Photo'}</span>
          <input
            type="file"
            accept="image/*"
            disabled={uploading}
            onChange={handleFileChange}
            style={{
              position: 'absolute',
              inset: 0,
              opacity: 0,
              cursor: uploading ? 'not-allowed' : 'pointer',
            }}
          />
        </label>
      </div>

      {uploadError && <span className="form-error">{uploadError}</span>}

      {value ? (
        <div
          style={{
            marginTop: '0.4rem',
            width: '140px',
            height: '90px',
            borderRadius: 'var(--radius-sm)',
            overflow: 'hidden',
            border: '1px solid var(--color-border)',
            backgroundColor: 'var(--color-bg-subtle)',
          }}
        >
          <img
            src={value}
            alt="Preview"
            style={{ width: '100%', height: '100%', objectFit: 'cover' }}
          />
        </div>
      ) : (
        <div
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.35rem',
            fontSize: '0.8rem',
            color: 'var(--color-text-muted)',
          }}
        >
          <ImageIcon size={14} />
          <span>No image selected</span>
        </div>
      )}
    </div>
  );
}