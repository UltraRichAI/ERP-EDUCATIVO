import { Institution, UserSession } from "../types";

/**
 * Clean baseline definitions for first-time institution setup.
 * All academic, student, teacher, guardian, and attendance records start 100% EMPTY.
 */
export const defaultInstitution: Institution = {
  id: "inst-default",
  name: "Institución Educativa",
  modularCode: "",
  ugel: "",
  address: "",
  phone: "",
  email: "henrrycamposdj@gmail.com",
  principalName: "Director(a) General",
  currentAcademicPeriodId: "",
};

export const defaultAdminUser: UserSession = {
  id: "usr-admin",
  email: "henrrycamposdj@gmail.com",
  name: "Administrador del Sistema",
  role: "admin",
  avatar: "",
};
