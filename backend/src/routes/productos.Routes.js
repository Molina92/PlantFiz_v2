const { Router } = require('express');
const router = Router();
const {handleGetAllPlantas, handleGetPlanta, handlePostPlanta, handleDeletePlanta, handleEditPlanta} = require('../controllers/plantas.controller');
const { validateToken } = require('../middlewares/validationMiddleware');
const { requireAdmin } = require('../middlewares/requireAdmin');
const { uploader, recibirArchivos } = require('../middlewares/uploadMiddlewares');
const imagen = recibirArchivos(uploader.single('imagen'));


router.get('/plantas', handleGetAllPlantas); 
router.get('/planta/:id', handleGetPlanta); 
router.post('/planta', validateToken, requireAdmin, imagen, handlePostPlanta);
router.patch('/planta/:id', validateToken, requireAdmin, imagen, handleEditPlanta);
router.delete('/planta/:id', validateToken, requireAdmin, handleDeletePlanta);



module.exports = router;

