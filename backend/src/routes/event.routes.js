import { Router } from 'express';
import {
  addSeatsHandler,
  createEventHandler,
  deleteEventHandler,
  getEventHandler,
  listEventsHandler,
  searchEventsHandler,
  updateEventHandler,
} from '../controllers/event.controller.js';
import { bookEventHandler } from '../controllers/booking.controller.js';
import { authenticate } from '../middlewares/auth.middleware.js';
import { authorizeAdmin } from '../middlewares/admin.middleware.js';
import { validateRequest } from '../middlewares/validate.middleware.js';
import {
  addSeatsSchema,
  createEventSchema,
  eventIdParamSchema,
  searchEventsSchema,
  updateEventSchema,
} from '../validators/event.validator.js';
import { bookEventSchema } from '../validators/booking.validator.js';

const router = Router();

router.use(authenticate);

router.get('/search', validateRequest(searchEventsSchema), searchEventsHandler);
router.get('/', listEventsHandler);
router.get('/:id', validateRequest(eventIdParamSchema), getEventHandler);
router.post('/:id/book', validateRequest(bookEventSchema), bookEventHandler);

router.post('/', authorizeAdmin, validateRequest(createEventSchema), createEventHandler);
router.put('/:id', authorizeAdmin, validateRequest(updateEventSchema), updateEventHandler);
router.delete('/:id', authorizeAdmin, validateRequest(eventIdParamSchema), deleteEventHandler);
router.post('/:id/add-seats', authorizeAdmin, validateRequest(addSeatsSchema), addSeatsHandler);

export default router;
