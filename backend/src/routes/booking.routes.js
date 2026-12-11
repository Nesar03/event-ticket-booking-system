import { Router } from 'express';
import { cancelBookingHandler, getMyBookingsHandler } from '../controllers/booking.controller.js';
import { authenticate } from '../middlewares/auth.middleware.js';
import { validateRequest } from '../middlewares/validate.middleware.js';
import { bookingIdParamSchema } from '../validators/booking.validator.js';

const router = Router();

router.use(authenticate);

router.get('/me', getMyBookingsHandler);
router.post('/:id/cancel', validateRequest(bookingIdParamSchema), cancelBookingHandler);

export default router;
