const express = require('express');
const { body } = require('express-validator');
const router = express.Router();
const addressController = require('../controllers/address.controller');
const { authenticate } = require('../middlewares/auth.middleware');
const { validate } = require('../middlewares/validate.middleware');

router.use(authenticate);

router.get('/', addressController.getAll);
router.get('/:id', addressController.getOne);

router.post('/',
  validate([
    body('label').optional().trim(),
    body('recipient_name').trim().notEmpty().withMessage('Recipient name required'),
    body('phone').trim().notEmpty().withMessage('Phone required'),
    body('address').trim().notEmpty().withMessage('Address required'),
    body('city').trim().notEmpty().withMessage('City required'),
  ]),
  addressController.create
);

router.patch('/:id', addressController.update);
router.delete('/:id', addressController.remove);
router.patch('/:id/set-default', addressController.setDefault);

module.exports = router;
