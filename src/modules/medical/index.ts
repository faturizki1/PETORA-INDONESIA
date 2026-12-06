export { MedicalDomainError } from "./domain/errors";
export {
  boardingLogSchema,
  boardingSchema,
  groomingSchema,
  medicationSchema,
  vaccinationSchema,
} from "./validations/care";
export {
  correctMedicalRecordSchema,
  createMedicalRecordSchema,
  finalizeMedicalRecordSchema,
  updateMedicalRecordSchema,
} from "./validations/medical";
