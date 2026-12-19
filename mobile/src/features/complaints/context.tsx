import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';
import { createComplaintRequest } from '@/services/complaints-api';

export const complaintCategoryKeys = [
  'pension',
  'healthcare',
  'publicServices',
  'other',
] as const;

export type ComplaintCategory = (typeof complaintCategoryKeys)[number];

export type ComplaintRecord = {
  id: string;
  category: ComplaintCategory;
  description: string;
  status: string;
  createdAt: string;
  updatedAt: string;
};

type ComplaintContextValue = {
  complaints: ComplaintRecord[];
  createComplaint: (category: ComplaintCategory, description: string) => Promise<ComplaintRecord>;
  findComplaint: (id: string) => ComplaintRecord | undefined;
};

const ComplaintContext = createContext<ComplaintContextValue | null>(null);

export function ComplaintProvider({ children }: { children: ReactNode }) {
  const [complaints, setComplaints] = useState<ComplaintRecord[]>([]);

  const createComplaint = useCallback(
    async (category: ComplaintCategory, description: string) => {
      const remoteRecord = await createComplaintRequest(category, description.trim());
      const now = new Date().toISOString();
      const record: ComplaintRecord = remoteRecord ?? {
        id: `SGT-DEMO-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).slice(2, 7).toUpperCase()}`,
        category,
        description: description.trim(),
        status: 'session_demo',
        createdAt: now,
        updatedAt: now,
      };
      setComplaints((current) => [record, ...current]);
      return record;
    },
    [],
  );

  const findComplaint = useCallback(
    (id: string) => complaints.find((complaint) => complaint.id === id.trim().toUpperCase()),
    [complaints],
  );

  const value = useMemo(
    () => ({ complaints, createComplaint, findComplaint }),
    [complaints, createComplaint, findComplaint],
  );

  return <ComplaintContext.Provider value={value}>{children}</ComplaintContext.Provider>;
}

export function useComplaints() {
  const value = useContext(ComplaintContext);
  if (!value) {
    throw new Error('useComplaints must be used within ComplaintProvider');
  }
  return value;
}
