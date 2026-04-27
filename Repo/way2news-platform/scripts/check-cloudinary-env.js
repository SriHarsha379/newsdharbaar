// scripts/check-cloudinary-env.js
require('dotenv').config();
console.log('CLOUDINARY_CLOUD_NAME=', process.env.CLOUDINARY_CLOUD_NAME || '(missing)');
console.log('CLOUDINARY_API_KEY=', process.env.CLOUDINARY_API_KEY ? process.env.CLOUDINARY_API_KEY.slice(0,6) + '...' : '(missing)');
console.log('CLOUDINARY_API_SECRET=', process.env.CLOUDINARY_API_SECRET ? '***present***' : '(missing)');
