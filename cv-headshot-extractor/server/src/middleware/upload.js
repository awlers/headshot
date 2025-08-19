import multer from 'multer';

const MAX_FILE_SIZE_MB = Number(process.env.MAX_FILE_SIZE_MB || 15);

const storage = multer.memoryStorage();
const fileFilter = (req, file, cb) => {
  const ok = file.mimetype === 'application/pdf' || file.originalname.toLowerCase().endsWith('.pdf');
  if (!ok) return cb(new Error('Only PDF files are allowed'), false);
  cb(null, true);
};

export const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: MAX_FILE_SIZE_MB * 1024 * 1024 }
});

