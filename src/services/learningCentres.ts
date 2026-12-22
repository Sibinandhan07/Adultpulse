import { supabase } from './supabase';

export type CentreSummary = {
  id: number;
  name: string;
  address: string | null;
  contactPhone: string | null;
  status: 'active' | 'inactive';
  learnerCount: number;
  trainerCount: number;
  todayAttendancePercent: number;
};

export type CentreInput = {
  name: string;
  address: string;
  contact_phone: string;
  status: 'active' | 'inactive';
};

export async function listCentreSummaries() {
  if (!supabase) return { data: [] as CentreSummary[], error: 'Supabase is not configured.' };
  const { data, error } = await supabase.rpc('learning_centre_summary');
  return { data: (data ?? []) as CentreSummary[], error: error?.message };
}

export async function listCentres() {
  if (!supabase) return { data: [] as (CentreSummary & { id: number })[], error: 'Supabase is not configured.' };
  const { data, error } = await supabase
    .from('learning_centres')
    .select('id, name, address, contact_phone, status')
    .order('name');
  return {
    data: (data ?? []).map((centre) => ({
      id: centre.id as number,
      name: centre.name as string,
      address: (centre.address as string | null) ?? null,
      contactPhone: (centre.contact_phone as string | null) ?? null,
      status: (centre.status as 'active' | 'inactive') ?? 'active',
      learnerCount: 0,
      trainerCount: 0,
      todayAttendancePercent: 0,
    })) as CentreSummary[],
    error: error?.message,
  };
}

export async function saveCentre(input: CentreInput, id?: number) {
  if (!supabase) return { error: 'Supabase is not configured.' };
  const result = id
    ? await supabase.from('learning_centres').update(input).eq('id', id)
    : await supabase.from('learning_centres').insert(input);
  return { error: result.error?.message };
}
