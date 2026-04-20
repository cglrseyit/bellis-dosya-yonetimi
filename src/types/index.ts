import { Role, LogAction, BackupType } from "@prisma/client";

export type { Role, LogAction, BackupType };

export interface SessionUser {
  id: string;
  username: string;
  email: string;
  fullName: string;
  role: Role;
  departmentId?: string | null;
}

export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}

export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface UserWithDepartment {
  id: string;
  username: string;
  email: string;
  fullName: string;
  role: Role;
  departmentId: string | null;
  department: { id: string; name: string; color: string | null } | null;
  isActive: boolean;
  lastLoginAt: Date | null;
  createdAt: Date;
}

export interface CategoryWithChildren {
  id: string;
  name: string;
  description: string | null;
  icon: string | null;
  departmentId: string;
  parentId: string | null;
  children: CategoryWithChildren[];
  _count?: { files: number };
  createdAt: Date;
}

export interface FileWithMeta {
  id: string;
  originalName: string;
  storedName: string;
  mimeType: string;
  size: number;
  description: string | null;
  categoryId: string;
  uploadedById: string;
  uploadedBy: { id: string; fullName: string; username: string };
  createdAt: Date;
}

export interface LogEntry {
  id: string;
  userId: string;
  user: { id: string; fullName: string; username: string };
  action: LogAction;
  fileId: string | null;
  file: { id: string; originalName: string } | null;
  categoryId: string | null;
  category: { id: string; name: string } | null;
  details: string | null;
  ipAddress: string;
  userAgent: string | null;
  createdAt: Date;
}

export interface BackupEntry {
  id: string;
  filename: string;
  type: BackupType;
  size: number;
  notes: string | null;
  createdAt: Date;
  createdBy: { id: string; fullName: string; username: string };
}

export interface UserPermissionData {
  id: string;
  userId: string;
  categoryId: string;
  category: { id: string; name: string; department: { name: string } };
  canRead: boolean;
  canWrite: boolean;
  canDelete: boolean;
}
