const multer = require('multer');

const storage = multer.memoryStorage();

const fileFilter = (req, file, cb) => {
  const types = ['image/png', 'image/jpeg', 'image/jpg'];

  if (types.includes(file.mimetype)) cb(null, true);
  else cb(new Error('Type de fichier non supporté'));
};

const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 5 * 1024 * 1024,
  },
});

const handleUpload = (fieldName) => (req, res, next) => {
  upload.single(fieldName)(req, res, (err) => {
    if (err) {
      if (err.code === 'LIMIT_FILE_SIZE') {
        return res.status(400).json({ message: 'Fichier trop volumineux (5 Mo maximum)' });
      }

      return res.status(400).json({ message: err.message });
    }

    next();
  });
};

module.exports = {
  upload,
  handleUpload,
};
