// scripts/test-cloudinary-upload.js
require('dotenv').config();
const { v2: cloudinary } = require('cloudinary');

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

(async () => {
  try {
    const filePath = "C:/Users/B.SHIVAKUMAR - Personal/Pictures/Saved Pictures/DSC_0119-1.jpg";


    console.log('Uploading file:', filePath);

    const res = await cloudinary.uploader.upload(filePath, {
      folder: (process.env.CLOUDINARY_UPLOAD_FOLDER || 'way2news') + '/test'
    });

    console.log('UPLOAD OK:', {
      url: res.secure_url,
      public_id: res.public_id
    });

  } catch (err) {
    console.error('UPLOAD ERROR:', err.message || err);
    console.error(err);
  }

  process.exit(0);
})();
