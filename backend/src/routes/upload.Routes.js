const { Router } = require('express');
const { uploader, recibirArchivos } = require('../middlewares/uploadMiddlewares');
const { validateToken } = require('../middlewares/validationMiddleware');
const { requireAdmin } = require('../middlewares/requireAdmin');
const {uploadSingle,
	uploadMultiple,
	getPublicFile,
	getPrivateFile
} = require('../controllers/upload.controller');

const router = Router();

router.post('/', validateToken, requireAdmin, recibirArchivos(uploader.single('file')), uploadSingle);
router.post('/multiple', validateToken, requireAdmin, recibirArchivos(uploader.array('files', 4)), uploadMultiple);

router.get('/public/:filename', getPublicFile); 
router.get('/private/:filename', validateToken, requireAdmin, getPrivateFile);

module.exports = router;
