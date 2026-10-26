// Types for the helpers the app imports from medex_shared.js (the scripts themselves stay plain JS).
import type { FormGroup } from '../../src/types';

export function formGroup(form?: string): FormGroup;
export function brandKey(name?: string, strength?: string, form?: string): string;
export function baseGenericKey(generic?: string): string;
export function genericKey(generic?: string): string;
export function shortCompany(company?: string): string;
export function slug(s: string): string;
export const COMPANY_RANK: string[];
