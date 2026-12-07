import { Router } from "express";

import { container } from "../container/index.js";
import { TYPES } from "../container/types.js";
import { ROUTES } from "../constants/routes.js";
import { isUser } from "../middleware/auth.middleware.js";
import {
  validateBody,
  validateParams,
} from "../middleware/validate.middleware.js";
import type { ISymptomController } from "../controllers/symptom/interface/ISymptom.controller.js";
import {
  createSymptomSchema,
  symptomIdParamSchema,
  updateSymptomSchema,
} from "../validators/symptom.validator.js";

const router = Router();
const symptomController = container.get<ISymptomController>(
  TYPES.SymptomController
);

// Analytics route must precede /:id so "analytics" is not matched as an ID.
router.get(
  ROUTES.SYMPTOMS.ANALYTICS,
  isUser,
  symptomController.getAnalytics
);

router.get(
  ROUTES.SYMPTOMS.LIST,
  isUser,
  symptomController.getSymptoms
);

router.post(
  ROUTES.SYMPTOMS.LIST,
  isUser,
  validateBody(createSymptomSchema),
  symptomController.createSymptom
);

router.get(
  ROUTES.SYMPTOMS.ITEM,
  isUser,
  validateParams(symptomIdParamSchema),
  symptomController.getSymptomById
);

router.patch(
  ROUTES.SYMPTOMS.ITEM,
  isUser,
  validateParams(symptomIdParamSchema),
  validateBody(updateSymptomSchema),
  symptomController.updateSymptom
);

router.delete(
  ROUTES.SYMPTOMS.ITEM,
  isUser,
  validateParams(symptomIdParamSchema),
  symptomController.deleteSymptom
);

export default router;
