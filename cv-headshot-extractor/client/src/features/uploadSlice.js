import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';

const API_BASE = import.meta.env.VITE_API_BASE || '/api';

export const uploadResume = createAsyncThunk(
  'upload/uploadResume',
  async (file, { rejectWithValue }) => {
    try {
      const form = new FormData();
      form.append('file', file);
      const res = await fetch(`${API_BASE}/extract-headshot`, {
        method: 'POST',
        body: form
      });
      const data = await res.json();
      if (!res.ok) return rejectWithValue(data?.error || 'Upload failed');
      return data;
    } catch (err) {
      return rejectWithValue(err.message || 'Network error');
    }
  }
);

const slice = createSlice({
  name: 'upload',
  initialState: {
    status: 'idle',
    error: null,
    found: false,
    headshotUrl: null,
    width: null,
    height: null,
    filename: null
  },
  reducers: {
    reset: (state) => {
      state.status = 'idle';
      state.error = null;
      state.found = false;
      state.headshotUrl = null;
      state.width = null;
      state.height = null;
      state.filename = null;
    }
  },
  extraReducers: (builder) => {
    builder
      .addCase(uploadResume.pending, (state) => {
        state.status = 'loading';
        state.error = null;
        state.found = false;
        state.headshotUrl = null;
      })
      .addCase(uploadResume.fulfilled, (state, action) => {
        state.status = 'succeeded';
        state.found = Boolean(action.payload?.found);
        if (action.payload?.found) {
          const base64 = action.payload.jpegBase64;
          state.headshotUrl = `data:image/jpeg;base64,${base64}`;
          state.filename = action.payload.filename || 'headshot.jpg';
          state.width = action.payload.width;
          state.height = action.payload.height;
        }
      })
      .addCase(uploadResume.rejected, (state, action) => {
        state.status = 'failed';
        state.error = action.payload || 'Something went wrong';
      });
  }
});

export const { reset } = slice.actions;
export default slice.reducer;

