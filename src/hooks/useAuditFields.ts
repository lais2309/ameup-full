import { useAuth } from '@/context/AuthContext';

export interface AuditFields {
  created_by?: string;
  updated_by?: string;
  created_at?: string;
  updated_at?: string;
  version?: number;
  is_active?: boolean;
}

export interface CreateAuditFields extends AuditFields {
  created_by: string;
  created_at: string;
  version: number;
  is_active: boolean;
}

export interface UpdateAuditFields extends AuditFields {
  updated_by: string;
  updated_at: string;
}

export const useAuditFields = () => {
  const { user } = useAuth();
  
  const getCreateAuditFields = (): CreateAuditFields => {
    const now = new Date().toISOString();
    return {
      created_by: user?.id || '',
      created_at: now,
      version: 1,
      is_active: true,
    };
  };

  const getUpdateAuditFields = (): UpdateAuditFields => {
    const now = new Date().toISOString();
    return {
      updated_by: user?.id || '',
      updated_at: now,
    };
  };

  const getAuditFieldsForInsert = (data: any): any => {
    return {
      ...data,
      ...getCreateAuditFields(),
    };
  };

  const getAuditFieldsForUpdate = (data: any): any => {
    return {
      ...data,
      ...getUpdateAuditFields(),
    };
  };

  return {
    getCreateAuditFields,
    getUpdateAuditFields,
    getAuditFieldsForInsert,
    getAuditFieldsForUpdate,
    currentUserId: user?.id,
  };
};