export type ContentStatus = 'DRAFT' | 'PUBLISHED' | 'ARCHIVED';
export type ProjectPhase = 'PLANNED' | 'ONGOING' | 'COMPLETED';
export type MediaType = 'IMAGE' | 'VIDEO' | 'DOCUMENT';
export type MessageStatus = 'NEW' | 'IN_PROGRESS' | 'PROCESSED' | 'ARCHIVED';
export type MembershipStatus = 'PENDING' | 'ACCEPTED' | 'REJECTED' | 'COMPLEMENT_REQUIRED';
export type RoleName = 'ADMIN' | 'EDITOR';

export interface Page<T> {
  content: T[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
}

export interface ApiError {
  timestamp?: string;
  status: number;
  code: string;
  message: string;
  details?: Record<string, string>;
}

export interface PublicMedia {
  id: string;
  url: string;
  mediaType: MediaType;
  altText?: string | null;
  caption?: string | null;
}

export interface Media extends PublicMedia {
  contentType?: string | null;
  sizeBytes?: number | null;
  originalName?: string | null;
  inGallery: boolean;
  createdAt: string;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  description?: string | null;
}

export interface Mission {
  id: string;
  title: string;
  summary?: string | null;
  description?: string | null;
  icon?: string | null;
  displayOrder: number;
  active: boolean;
}

export interface Partner {
  id: string;
  name: string;
  description?: string | null;
  logo?: PublicMedia | null;
  websiteUrl?: string | null;
  active: boolean;
  displayOrder: number;
}

export interface ProjectRef {
  id: string;
  title: string;
  slug: string;
}

export interface ArticleCard {
  id: string;
  title: string;
  slug: string;
  summary?: string | null;
  category?: Category | null;
  coverMedia?: PublicMedia | null;
  publishedAt?: string | null;
}

export interface ArticleDetail extends ArticleCard {
  body?: string | null;
  media: PublicMedia[];
  seoTitle?: string | null;
  seoDescription?: string | null;
  authorName?: string | null;
}

export interface ProjectCard {
  id: string;
  title: string;
  slug: string;
  summary?: string | null;
  location?: string | null;
  startDate?: string | null;
  endDate?: string | null;
  phase: ProjectPhase;
  featured: boolean;
  coverMedia?: PublicMedia | null;
}

export interface ProjectDetail extends ProjectCard {
  description?: string | null;
  objectives?: string | null;
  results?: string | null;
  media: PublicMedia[];
  seoTitle?: string | null;
  seoDescription?: string | null;
  publishedAt?: string | null;
  activities: ActivityCard[];
}

export interface ActivityCard {
  id: string;
  title: string;
  slug: string;
  summary?: string | null;
  eventDate?: string | null;
  eventTime?: string | null;
  location?: string | null;
  project?: ProjectRef | null;
  coverMedia?: PublicMedia | null;
}

export interface ActivityDetail extends ActivityCard {
  description?: string | null;
  media: PublicMedia[];
  publishedAt?: string | null;
}

export interface HomeData {
  missions: Mission[];
  projects: ProjectCard[];
  articles: ArticleCard[];
  upcomingActivities: ActivityCard[];
  partners: Partner[];
}

export type SiteSettings = Record<string, string>;

// ---------- Administration ----------
export interface AdminBase {
  id: string;
  title: string;
  slug: string;
  summary?: string | null;
  status: ContentStatus;
  coverMedia?: Media | null;
  media: Media[];
  authorName?: string | null;
  publishedAt?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ArticleAdmin extends AdminBase {
  body?: string | null;
  category?: Category | null;
  seoTitle?: string | null;
  seoDescription?: string | null;
}

export interface ProjectAdmin extends AdminBase {
  description?: string | null;
  objectives?: string | null;
  results?: string | null;
  location?: string | null;
  startDate?: string | null;
  endDate?: string | null;
  phase: ProjectPhase;
  featured: boolean;
  seoTitle?: string | null;
  seoDescription?: string | null;
}

export interface ActivityAdmin extends AdminBase {
  description?: string | null;
  eventDate?: string | null;
  eventTime?: string | null;
  location?: string | null;
  project?: ProjectRef | null;
}

export interface User {
  id: string;
  fullName: string;
  email: string;
  active: boolean;
  roles: RoleName[];
  lastLoginAt?: string | null;
  createdAt: string;
  twoFactorEnabled?: boolean;
  passwordChangedAt?: string | null;
}

export interface TwoFactorSetup {
  secret: string;
  otpauthUri: string;
}

export interface LoginResponse {
  token: string;
  expiresAt: string;
  user: User;
}

export interface ContactMessage {
  id: string;
  reference: string;
  name: string;
  email: string;
  phone?: string | null;
  subject: string;
  message: string;
  status: MessageStatus;
  internalNote?: string | null;
  processedBy?: string | null;
  processedAt?: string | null;
  createdAt: string;
}

export interface MembershipEvent {
  fromStatus?: MembershipStatus | null;
  toStatus: MembershipStatus;
  note?: string | null;
  actorName?: string | null;
  createdAt: string;
}

export interface MembershipRequest {
  id: string;
  reference: string;
  fullName: string;
  email: string;
  phone: string;
  location: string;
  occupation?: string | null;
  motivation: string;
  status: MembershipStatus;
  internalNote?: string | null;
  reviewedBy?: string | null;
  reviewedAt?: string | null;
  submittedAt: string;
  consentAt: string;
  history: MembershipEvent[];
}

export interface Counter {
  published: number;
  draft: number;
  archived: number;
}

export interface Dashboard {
  articles: Counter;
  projects: Counter;
  activities: Counter;
  partners: number;
  media: number;
  newMessages: number;
  inProgressMessages: number;
  pendingMemberships?: number | null;
  complementMemberships?: number | null;
  acceptedMemberships?: number | null;
}

export interface AuditLog {
  id: string;
  userEmail?: string | null;
  action: string;
  entityType?: string | null;
  entityId?: string | null;
  metadata?: string | null;
  createdAt: string;
}

export interface Receipt {
  reference: string;
  message: string;
}
