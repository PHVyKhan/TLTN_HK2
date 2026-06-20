import '../../styles/admin/ImageUploader.css';
﻿import React, { useState, useRef } from 'react';
import { FiUpload, FiX } from 'react-icons/fi';

interface ImageUploaderProps {
  value: string;
  onChange: (url: string) => void;
  placeholder?: string;
}

const ImageUploader: React.FC<ImageUploaderProps> = ({ value, onChange, placeholder = 'https://...' }) => {
  const [tempPreview, setTempPreview] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const objectUrl = URL.createObjectURL(file);
    setTempPreview(objectUrl);

    onChange(`/images/product/${file.name}`);

    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleClear = () => {
    onChange('');
    setTempPreview(null);
  };

  return (
    <div className="image-uploader">
      <div className="imageuploader-auto-2">
        <input
          type="text"
          value={value}
          onChange={e => {
            onChange(e.target.value);
            setTempPreview(null);
          }}
          placeholder={placeholder}
          className="imageuploader-auto-3"
        />
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="imageuploader-auto-4"
        >
          <FiUpload /> Chọn file
        </button>
        {value && (
          <button
            type="button"
            onClick={handleClear}
            className="imageuploader-auto-5"
          >
            <FiX />
          </button>
        )}
      </div>
      <input
        type="file"
        ref={fileInputRef}
        onChange={handleFileChange}
        accept="image/*"
        className="imageuploader-auto-6"
      />
      {(value || tempPreview) && (
        <div className="imageuploader-auto-7">
          <img
            src={tempPreview || value}
            alt="preview"
            className="imageuploader-auto-8"
            onError={e => {
              if (!tempPreview) {
                e.currentTarget.src = 'https://placehold.co/72x72?text=?';
              }
            }}
          />
        </div>
      )}
    </div>
  );
};

export default ImageUploader;