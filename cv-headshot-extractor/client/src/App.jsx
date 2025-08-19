import React, { useRef, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { uploadResume, reset } from './features/uploadSlice';

export default function App() {
  const dispatch = useDispatch();
  const fileRef = useRef(null);
  const [selectedName, setSelectedName] = useState('');
  const { status, error, found, headshotUrl, filename, width, height } = useSelector(s => s.upload);

  const onFileChange = (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    setSelectedName(f.name);
  };

  const onSubmit = (e) => {
    e.preventDefault();
    const f = fileRef.current?.files?.[0];
    if (!f) return;
    dispatch(uploadResume(f));
  };

  const onClear = () => {
    dispatch(reset());
    if (fileRef.current) fileRef.current.value = '';
    setSelectedName('');
  };

  const triggerDownload = () => {
    if (!headshotUrl) return;
    const a = document.createElement('a');
    a.href = headshotUrl;
    a.download = filename || 'headshot.jpg';
    document.body.appendChild(a);
    a.click();
    a.remove();
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-6">
      <div className="w-full max-w-2xl bg-white shadow-lg rounded-xl p-8">
        <h1 className="text-2xl font-semibold mb-1">CV headshot extractor</h1>
        <p className="text-sm text-gray-500 mb-6">
          Upload a PDF resume. If it contains a headshot, we’ll extract just that image as a JPEG.
        </p>

        <form onSubmit={onSubmit} className="space-y-4">
          <div className="border-2 border-dashed rounded-lg p-6 flex flex-col items-center justify-center">
            <input
              ref={fileRef}
              type="file"
              accept="application/pdf,.pdf"
              onChange={onFileChange}
              className="block w-full text-sm text-gray-700 file:mr-4 file:py-2 file:px-4
                         file:rounded-md file:border-0 file:text-sm file:font-medium
                         file:bg-gray-100 file:hover:bg-gray-200"
            />
            {selectedName && (
              <p className="text-xs text-gray-500 mt-2">Selected: {selectedName}</p>
            )}
          </div>

          <div className="flex items-center gap-3">
            <button
              type="submit"
              className="px-4 py-2 rounded-md bg-black text-white disabled:opacity-50"
              disabled={status === 'loading'}
            >
              {status === 'loading' ? 'Processing…' : 'Upload & extract'}
            </button>
            <button
              type="button"
              className="px-4 py-2 rounded-md border"
              onClick={onClear}
            >
              Clear
            </button>
          </div>
        </form>

        {error && (
          <div className="mt-4 p-3 rounded-md bg-red-50 text-red-700 text-sm">
            {error}
          </div>
        )}

        {status === 'succeeded' && !found && (
          <div className="mt-6 p-4 rounded-md bg-yellow-50 text-yellow-700">
            No headshot found in the CV.
          </div>
        )}

        {found && headshotUrl && (
          <div className="mt-8">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-lg font-medium">Extracted headshot</h2>
              <button
                onClick={triggerDownload}
                className="px-3 py-1.5 rounded-md bg-black text-white"
              >
                Download JPEG
              </button>
            </div>
            <div className="rounded-lg border p-4 bg-gray-50">
              <img
                src={headshotUrl}
                alt="Extracted headshot"
                className="max-h-96 object-contain mx-auto rounded-md"
              />
              {width && height && (
                <p className="text-xs text-gray-500 mt-2 text-center">
                  {width} × {height} px • JPEG
                </p>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

