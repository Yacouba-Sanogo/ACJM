import { ContentStatus, MembershipStatus, MessageStatus, ProjectPhase } from './models';

export const CONTENT_STATUS: Record<ContentStatus, string> = {
  DRAFT: 'Brouillon',
  PUBLISHED: 'Publié',
  ARCHIVED: 'Archivé',
};

export const PROJECT_PHASE: Record<ProjectPhase, string> = {
  PLANNED: 'À venir',
  ONGOING: 'En cours',
  COMPLETED: 'Terminé',
};

export const MESSAGE_STATUS: Record<MessageStatus, string> = {
  NEW: 'Nouveau',
  IN_PROGRESS: 'En cours',
  PROCESSED: 'Traité',
  ARCHIVED: 'Archivé',
};

export const MEMBERSHIP_STATUS: Record<MembershipStatus, string> = {
  PENDING: 'En attente',
  ACCEPTED: 'Acceptée',
  REJECTED: 'Refusée',
  COMPLEMENT_REQUIRED: 'Complément requis',
};

export const STATUS_TONE: Record<string, 'green' | 'yellow' | 'red' | 'gray' | 'blue'> = {
  PUBLISHED: 'green',
  DRAFT: 'yellow',
  ARCHIVED: 'gray',
  NEW: 'blue',
  IN_PROGRESS: 'yellow',
  PROCESSED: 'green',
  PENDING: 'yellow',
  ACCEPTED: 'green',
  REJECTED: 'red',
  COMPLEMENT_REQUIRED: 'blue',
  PLANNED: 'blue',
  ONGOING: 'green',
  COMPLETED: 'gray',
};
