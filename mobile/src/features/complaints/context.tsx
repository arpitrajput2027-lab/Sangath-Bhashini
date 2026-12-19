import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';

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
  createdAt: string;
};

type ComplaintContextValue = {
  complaints: ComplaintRecord[];
  createComplaint: (category: ComplaintCategory, description: string) => ComplaintRecord;
  findComplaint: (id: string) => ComplaintRecord | undefined;
};

const ComplaintContext = createContext<ComplaintContextValue | null>(null);

export function ComplaintProvider({ children }: { children: ReactNode }) {
  const [complaints, setComplaints] = useState<ComplaintRecord[]>([]);

  const createComplaint = useCallback(
    (category: ComplaintCategory, description: string) => {
      const record: ComplaintRecord = {
        id: `SGT-DEMO-${Date.now().toString(36).toUpperCase()}`,
        category,
        description: description.trim(),
        createdAt: new Date().toISOString(),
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
